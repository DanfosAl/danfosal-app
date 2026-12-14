// Warranty card: the same record the classic till and Danfos Garanci read - warrantyCards
// {saleId, saleType, customerName, items[{name, modelCode, serialNumber, sourceItemIndex}], location,
// createdAt} - with the serials written back onto the sale (storeSales) or online order
// (onlineOrders), then the print page. modelCode is the catalogue number the card prints ("Numri i
// katalogut"), as Garanci saves it: until 14 Dec 2026 this dialog left it out, so its cards printed
// that line empty.
// A sale made without a name takes the card's buyer, and a buyer with no customer profile gets one
// (owner, 14 Dec 2026: a till sale stayed "walk-in" though its card named the buyer). A sale already
// in someone else's name keeps it: the card may be for whoever uses the machine.
import { db, collection, doc, addDoc, updateDoc, runTransaction, Timestamp } from './firebase.js';
import { esc, int, toast, openModal } from './ui.js';
import { WALKIN, saleTime, orderTime, saleInvoiceNumber, shortInvoice, customerKey } from './data.js';
import { productForRow } from './warrantysale.js';

// The catalogue number of a sold line: its own code, else the code of the product it points at
// (a till line's productId, an owner-linked costProductId, an online order line's id), else the
// catalogue's one product with exactly that name.
export function catalogueNumber(it, products = []) {
    const own = String(it.code || it.productCode || it.modelCode || '').trim();
    if (own) return own;
    const id = it.productId || it.costProductId || it.id;
    const p = (id && products.find(x => x._id === id)) || productForRow({ name: it.name || '' }, products);
    return p && p.code ? String(p.code).trim() : '';
}

// Danfos gives 12 months on a machine, counted from the day of the sale (the owner, 7 Oct 2026);
// Danfos Garanci issues on the same terms. Both fields stay on the card for the apps that read them.
export const PARTS_MONTHS = 12, LABOUR_MONTHS = 12;

// The shop has one series of certificate numbers, kept in counters/warrantyCertNo and shared with
// Garanci - GAR-2026-0015 follows GAR-2026-0014 whichever app issued it. The transaction is what
// makes that safe when both are open, and the sequence restarts each year.
export async function nextCertNo() {
    const ref = doc(db, 'counters', 'warrantyCertNo');
    const year = new Date().getFullYear();
    let out = null;
    await runTransaction(db, async tx => {
        const snap = await tx.get(ref);
        const data = snap.exists() ? snap.data() : {};
        const seq = (data.year === year ? (data.seq || 0) : 0) + 1;
        tx.set(ref, { year, seq });
        out = `GAR-${year}-${String(seq).padStart(4, '0')}`;
    });
    return out;
}

export const addMonths = (ms, months) => { const d = new Date(ms); d.setMonth(d.getMonth() + months); return d; };

// Whether a customer profile already carries this name (its own, an alias, or one merged into another).
export const hasProfile = (customers, name) => { const k = customerKey(name); return !!k && (customers || []).some(c => [c.name, ...(c.aliases || [])].some(n => customerKey(n) === k)); };

export async function warrantyDialog(ctx, sale, { customer = '', saleType = 'storeSale', coll = 'storeSales' } = {}) {
    const items = sale.items || [];
    const codes = items.map(it => catalogueNumber(it, (ctx.model && ctx.model.products) || []));
    const ok = await openModal({
        title: 'Warranty card', confirmLabel: 'Save and print',
        body: `<div style="display:grid;gap:8px">${items.map((it, i) => `<label class="check"><input type="checkbox" data-wi="${i}" checked><span><b style="font-weight:500">${esc(it.name)}</b> × ${int(Number(it.quantity) || 1)}${codes[i] ? ` <span class="muted">· ${esc(codes[i])}</span>` : ''}</span></label>`).join('')}</div>
            <label class="fld">Customer<input id="w-customer" value="${esc(customer || ((sale.clientName || sale.customerName) && !WALKIN.test(sale.clientName || sale.customerName) ? (sale.clientName || sale.customerName) : ''))}"></label>
            <label class="fld">Serial numbers<input id="w-serial" placeholder="One per machine, separated by commas" value="${esc(items.map(i => i.serialNumber).filter(Boolean).join(', '))}"><span class="hint">In the same order as the ticked items.</span></label>`,
        validate: m => !m.querySelectorAll('[data-wi]:checked').length ? 'Tick at least one item.' : !m.querySelector('#w-customer').value.trim() ? 'Enter the customer name.' : !m.querySelector('#w-serial').value.trim() ? 'Enter the serial number.' : ''
    });
    if (!ok) return;
    const picked = [...ok.querySelectorAll('[data-wi]:checked')].map(c => Number(c.dataset.wi));
    let cardRef = null;
    const customerName = ok.querySelector('#w-customer').value.trim();
    const serialText = ok.querySelector('#w-serial').value.trim();
    const serials = serialText.split(',').map(s => s.trim()).filter(Boolean);
    const cardItems = picked.map((idx, n) => ({ name: items[idx].name, modelCode: codes[idx], serialNumber: serials[n] || (serials.length === 1 ? serials[0] : ''), sourceItemIndex: idx }));
    try {
        // The day of the sale is what the warranty runs from, not the day the card was printed:
        // a certificate written a week later still covers the machine from when it was bought.
        const soldAt = saleTime(sale) || orderTime(sale) || Date.now();
        const certNo = await nextCertNo();
        cardRef = await addDoc(collection(db, 'warrantyCards'), {
            certNo,
            saleId: sale._id || null, saleType, customerName, items: cardItems, location: 'Danfos',
            invoiceNumber: shortInvoice(saleInvoiceNumber(sale)) || '',
            purchaseDate: Timestamp.fromDate(new Date(soldAt)),
            partsMonths: PARTS_MONTHS, labourMonths: LABOUR_MONTHS,
            warrantyUntil: Timestamp.fromDate(addMonths(soldAt, PARTS_MONTHS)),
            createdAt: Timestamp.now()
        });
        const had = String(sale.clientName || sale.customerName || '').trim();
        const nameless = !had || WALKIN.test(had);
        if (sale._id) {
            const updated = items.map((it, i) => { const pos = picked.indexOf(i); return pos === -1 ? it : { ...it, serialNumber: cardItems[pos].serialNumber }; });
            await updateDoc(doc(db, coll, sale._id), nameless ? { items: updated, clientName: customerName } : { items: updated });
            if (nameless) sale.clientName = customerName;
        }
        let profiled = false;
        if ((nameless || customerKey(had) === customerKey(customerName)) && !hasProfile(ctx.model && ctx.model.customers, customerName)) {
            try {
                await addDoc(collection(db, 'customers'), { name: customerName, phone: '', email: '', address: '', nipt: '', status: 'Active', image: '', source: 'warranty', createdAt: Timestamp.now() });
                profiled = true;
            } catch (e) { toast(`Card saved, but the customer profile didn't save: ${e.message}`, { bad: true }); }
        }
        toast(`${certNo} saved · covered to ${addMonths(soldAt, PARTS_MONTHS).toLocaleDateString('en-GB')}${sale._id && nameless ? ` · sale now in ${customerName}'s name` : ''}${profiled ? ' · new customer' : ''}`);
    } catch (e) { toast(`Couldn't save the warranty card: ${e.message}`, { bad: true }); return; }
    const dateStr = new Date(saleTime(sale) || orderTime(sale) || Date.now()).toLocaleDateString('en-GB');
    const catalog = cardItems.map(c => c.modelCode).filter(Boolean).join(', ');
    window.open(`warranty-card.html?product=${encodeURIComponent(cardItems.map(c => c.name).join(', '))}${catalog ? `&catalog=${encodeURIComponent(catalog)}` : ''}&serial=${encodeURIComponent(serialText)}&buyer=${encodeURIComponent(customerName)}&date=${dateStr}&location=Danfos${cardRef ? `&id=${encodeURIComponent(cardRef.id)}` : ''}`, '_blank');
    await ctx.reload();
}
