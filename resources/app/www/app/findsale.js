// Find the sale (Service › Find the sale, owner's choice 30 Nov 2026): a machine comes back, and the
// question is who bought it, when, on which receipt, and whether it is still in warranty. The search
// takes whatever the customer brings - a receipt or invoice number, a phone, the model ("sc3" finds
// "SC 3 EasyFix"), a serial number, a name, a date - and every word must fit the same sale line.
//
// A walk-in receipt names nobody ("Pa klient"), so the receipt number, the model and the date carry
// the search. A serial number Kärcher's invoice lists (purchaseDocs, kind "invoice", line serials)
// says which delivery brought that machine: the sales of that product from that day on are the ones
// it can be. Warranty: the card's own end date, else 12 months from the sale (Finding #63).
//
// Pure: no Firestore, no DOM (tests/findsale.test.mjs). data.js can't be imported here (it loads
// Firebase), so the few helpers it needs are repeated below with the same meaning.

export const WARRANTY_MONTHS = 12;
const DAY = 86400000;
const WALKIN = /walk.?in|klient.*(pa|i )|klien(t)?\s+privat|^pa\s+klient|anonim|^-+$|^\?+$|^n\/?a$/i;

const squash = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const digits = s => String(s || '').replace(/\D+/g, '');
export function toMs(t) {
    if (t == null || t === '') return NaN;
    if (typeof t.toMillis === 'function') return t.toMillis();
    if (typeof t.seconds === 'number') return t.seconds * 1000;
    if (typeof t === 'number') return t < 1e12 ? t * 1000 : t;
    return new Date(t).getTime();
}
const saleTime = s => toMs(s.timestamp) || toMs(s.date);
const orderTime = o => toMs(o.timestamp) || toMs(o.orderDate);
const realSerial = v => { const s = String(v || '').trim(); return !s || /^x+$/i.test(s) || /^[-_.?*\s]+$/.test(s) || /^(n\/?a|none|no serial|pa numer|pa seri)$/i.test(s) ? '' : s; };
const invoiceOf = s => s.invoiceNumber || (s.easypos && s.easypos.invoiceNumber) || '';
const shortInvoice = n => String(n || '').split('/').slice(0, 2).join('/');
const named = n => { const s = String(n || '').trim(); return s && !WALKIN.test(s) ? s : ''; };
const pad = n => String(n).padStart(2, '0');

export function addMonths(t, months) {
    const d = new Date(t), day = d.getDate();
    d.setMonth(d.getMonth() + months);
    if (d.getDate() < day) d.setDate(0);           // 31 Jan + 1 month = 28/29 Feb, not 3 Mar
    return d.getTime();
}

// The ways a date is written on paper and said aloud: 12.03.2025, 12/03/2025, 12.3.2025, 03/2025, 3/2025, 2025.
function dateWords(t) {
    if (!t || isNaN(t)) return '';
    const d = new Date(t), dd = d.getDate(), mm = d.getMonth() + 1, y = d.getFullYear();
    return [`${pad(dd)}.${pad(mm)}.${y}`, `${pad(dd)}/${pad(mm)}/${y}`, `${dd}.${mm}.${y}`, `${dd}/${mm}/${y}`, `${pad(mm)}/${y}`, `${mm}/${y}`, `${pad(mm)}.${y}`, String(y)].join(' ');
}

// "SC 3", "k 5", "hd 5/15" are one word to the search: "sc3", "k5", "hd5/15". Years stay apart
// ("ana 2025" is a name and a year). A phone typed in groups ("069 123 4567") is one number.
export function queryWords(text) {
    return fold(text)
        .replace(/\+?\d[\d\s-]{6,}\d/g, m => digits(m).length >= 8 && /\s|-/.test(m) && !/\d{1,2}[./]\d{1,2}[./]\d{2,4}/.test(m) ? digits(m) : m)
        .replace(/\b([a-z]{1,4})\s+(\d{1,3})(?!\d)/g, '$1$2')
        .split(/\s+/).map(w => w.replace(/^[,;:]+|[,;:]+$/g, '')).filter(Boolean);
}

// A model word matches where a model starts and ends: "sc3" finds "SC 3 EasyFix" and "sc-3", not
// "SC 30" or "HDSC 3". Spaces, dashes, dots and slashes inside it don't matter ("hd5/15" = "HD 5/15").
function modelPattern(word) {
    const chars = squash(word).split('').map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return new RegExp(`(?<![a-z0-9])${chars.join('[\\s\\-/.]*')}(?![0-9])`);
}

// Every machine (sale line) the shop sold, with what identifies it.
// model: {sales, orders, warranties, tickets, products, customers, returns}; invoices: Kärcher
// purchase invoices [{date, invoiceNo, items: [{code, name, serials}]}].
export function machineDirectory(model) {
    const products = model.products || [];
    const byId = new Map(products.map(p => [p._id, p]));
    const byCode = new Map(products.filter(p => p.code).map(p => [String(p.code).trim(), p]));
    const phoneOfName = new Map();
    (model.customers || []).filter(c => c.name && c.phone).forEach(c => phoneOfName.set(fold(c.name).trim(), c.phone));
    (model.tickets || []).filter(t => t.customerName && t.customerPhone).forEach(t => { const k = fold(t.customerName).trim(); if (!phoneOfName.has(k)) phoneOfName.set(k, t.customerPhone); });
    const ordersByReceipt = new Map();
    (model.orders || []).forEach(o => { const r = o.receiptSaleId || o._receipt; if (r) ordersByReceipt.set(r, o); });
    const refunded = new Set((model.returns || []).map(r => r.linkedSaleId).filter(Boolean));
    const cards = (model.warranties || []).filter(w => !w.cancelledAt);
    const tickets = model.tickets || [];

    const rows = [];
    const add = (base, items) => items.forEach((it, index) => {
        if (!it || it.isService || it.isPrepaymentDeduction) return;
        const name = String(it.name || it.productName || it.product || '').trim();
        if (!name) return;
        const product = byId.get(it.productId) || byId.get(it.costProductId) || byCode.get(String(it.code || it.productCode || '').trim()) || null;
        rows.push({ ...base, index, name, product, code: String((product && product.code) || it.code || it.productCode || '').trim(),
            qty: Number(it.quantity) || 1, price: Number(it.price) || 0, lineSerial: realSerial(it.serialNumber) });
    });
    for (const s of model.sales || []) {
        if (s.isReturn) continue;
        const order = ordersByReceipt.get(s._id);
        const buyer = named(s.clientName || s.customerName) || named(order && (order.clientName || order.customerName));
        add({ kind: 'sale', saleId: s._id, saleType: 'storeSale', t: saleTime(s), buyer,
            phone: (order && (order.telephone || order.phoneNumber)) || phoneOfName.get(fold(buyer).trim()) || '',
            invoice: invoiceOf(s), source: s.type === 'easypos' ? 'easyPOS receipt' : invoiceOf(s) ? 'Invoice' : s.source === 'imported' ? '2025 record' : 'Till',
            nipt: s.customerNipt || (s.easypos && s.easypos.customerNIPT) || '', refunded: refunded.has(s._id) }, s.items && s.items.length ? s.items : [{ name: s.productName, code: s.productCode, quantity: s.quantity, price: s.price }]);
    }
    for (const o of model.orders || []) {
        if (o.receiptSaleId || o._receipt || o.status === 'Cancelled' || o.status === 'Returned') continue;
        add({ kind: 'order', saleId: o._id, saleType: 'onlineOrder', t: orderTime(o), buyer: named(o.clientName || o.customerName),
            phone: o.telephone || o.phoneNumber || '', invoice: o.linkedInvoiceNumber || '', source: o.source === 'Web' ? 'Website order' : 'Online order', nipt: '', refunded: false }, o.items || []);
    }
    // The card issued on a sale belongs to the machine it names, not to the bags sold with it: each
    // card item goes to the sale line with the same name, else the same model, else the dearest line.
    for (const r of rows) { r.card = null; r.serials = r.lineSerial ? [r.lineSerial] : []; }
    const rowsOfSale = new Map();
    rows.forEach(r => { if (r.saleId) { const l = rowsOfSale.get(r.saleId) || []; l.push(r); rowsOfSale.set(r.saleId, l); } });
    for (const c of cards) {
        const lines = rowsOfSale.get(c.saleId);
        if (!lines) continue;
        for (const it of c.items || []) {
            const n = fold(it.name).trim(), key = squash(it.name), code = String(it.modelCode || it.code || '').trim();
            const r = lines.find(x => fold(x.name).trim() === n || (x.product && fold(x.product.name).trim() === n))
                || lines.find(x => code && x.code === code)
                || lines.find(x => key.length >= 3 && (squash(x.name).includes(key) || key.includes(squash(x.name))))
                || lines.slice().sort((a, b) => b.price - a.price)[0];
            if (!r.card) r.card = c;
            const sn = realSerial(it.serialNumber);
            if (sn && !r.serials.includes(sn)) r.serials.push(sn);
        }
    }
    for (const r of rows) {
        r.repairs = tickets.filter(t => t.linkedSaleId === r.saleId && (!Number.isInteger(t.linkedItemIndex) || t.linkedItemIndex === r.index));
        r.serials.push(...r.repairs.map(t => realSerial(t.serialNumber)).filter(x => x && !r.serials.includes(x)));
    }
    // A card with no sale behind it (written by hand) is a machine too.
    const linked = new Set(rows.filter(r => r.card).map(r => r.card._id));
    for (const c of cards) {
        if (linked.has(c._id) || (c.saleId && rows.some(r => r.saleId === c.saleId))) continue;
        (c.items || []).forEach((it, index) => {
            const product = byCode.get(String(it.modelCode || it.code || '').trim()) || null;
            rows.push({ kind: 'card', saleId: null, saleType: null, index, t: toMs(c.purchaseDate) || toMs(c.createdAt), buyer: named(c.customerName), phone: '',
                invoice: c.invoiceNumber || '', source: 'Warranty card', nipt: '', refunded: false, name: String(it.name || '').trim(), product,
                code: String((product && product.code) || it.modelCode || '').trim(), qty: 1, price: 0, lineSerial: '', card: c,
                serials: [realSerial(it.serialNumber)].filter(Boolean), repairs: tickets.filter(t => t.warrantyCardId === c._id) });
        });
    }
    for (const r of rows) {
        r.machine = isMachine(r);
        const words = [r.buyer, r.nipt, r.invoice, shortInvoice(r.invoice), r.name, r.product && r.product.name, r.code, r.card && r.card.certNo,
            ...r.serials, dateWords(r.t), r.source];
        r.hay = fold(words.filter(Boolean).join(' '));
        r.squashed = squash(words.filter(Boolean).join(' '));
        r.phoneDigits = digits(r.phone);
    }
    return rows;
}

// A machine, not a bag or a filter for one: Kärcher numbers machines 1.xxx-xxx.x; other makes have
// no such rule, so a line priced from €60 a piece counts. A warranty card always names a machine.
export const MACHINE_FROM_EUR = 60;
export function isMachine(r) {
    if (r.card || r.kind === 'card') return true;
    if (/^1\.\d{3}-\d{3}/.test(r.code || '')) return true;
    if (/^[2-9]\.\d{3}-\d{3}/.test(r.code || '')) return false;
    return (Number(r.price) || 0) >= MACHINE_FROM_EUR;
}

// Kärcher's invoices: the serial number -> the delivery that brought it.
export function serialIndex(invoices = []) {
    const out = new Map();
    for (const inv of invoices) {
        const t = toMs(inv.date);
        for (const it of inv.items || []) for (const s of it.serials || []) {
            const k = squash(s);
            if (k.length >= 4 && !out.has(k)) out.set(k, { serial: String(s), code: String(it.code || '').trim(), name: it.name || '', t, invoiceNo: inv.invoiceNo || '' });
        }
    }
    return out;
}

export function warrantyOf(row, now = Date.now()) {
    const fromCard = row.card && toMs(row.card.warrantyUntil);
    const until = fromCard || (row.t ? addMonths(row.t, WARRANTY_MONTHS) : NaN);
    return { until, active: !isNaN(until) && until >= now, fromCard: !!fromCard };
}

// The search. Every word must fit the row: its words (buyer, receipt, product, code, serials, card,
// dates), its phone, or a serial on a Kärcher invoice for the same product delivered before the sale.
// machinesOnly leaves out bags, filters and detergents (isMachine).
// -> {rows (newest first), deliveries: the serials found on Kärcher invoices, total, machines, everything}
export function findSales(rows, text, { serials = new Map(), now = Date.now(), limit = 60, machinesOnly = false } = {}) {
    const words = queryWords(text);
    if (!words.length) return { rows: [], deliveries: [], total: 0, machines: 0, everything: 0 };
    const deliveries = [];
    const tests = words.map(w => {
        const sq = squash(w), dg = digits(w);
        const delivery = sq.length >= 4 ? serials.get(sq) : null;
        if (delivery) deliveries.push(delivery);
        const model = /[a-z]/.test(sq) && /\d/.test(sq) ? modelPattern(w) : null;
        // A number stands whole: "35/2026" is not "135/2026", "2025" is not "20251".
        const number = !model && /\d/.test(w) ? new RegExp(`(?<![a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![0-9])`) : null;
        const phone = dg.length >= 8 && dg.length === sq.length;
        const text = r => model ? model.test(r.hay) || (sq.length >= 6 && r.squashed.includes(sq))
            : number ? number.test(r.hay) : r.hay.includes(w) || (sq.length >= 3 && r.squashed.includes(sq));
        return r => text(r) || (phone && !!r.phoneDigits && r.phoneDigits.includes(dg.slice(-8)))
            || (!!delivery && !!r.code && r.code === delivery.code && r.t >= delivery.t - DAY);
    });
    const all = rows.filter(r => tests.every(t => t(r))).sort((a, b) => (b.t || 0) - (a.t || 0));
    const machines = all.filter(r => r.machine);
    const hits = machinesOnly ? machines : all;
    return { rows: hits.slice(0, limit).map(r => ({ ...r, warranty: warrantyOf(r, now) })), deliveries, total: hits.length, machines: machines.length, everything: all.length };
}
