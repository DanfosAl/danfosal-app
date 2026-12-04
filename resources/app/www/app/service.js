// Service workspace: repair tickets, warranty cards, Find the sale (who bought a machine that came back)
// and Leases (machines rented out by the day - lease/lease-ui.js, shared with Danfos Garanci).
//
// Tickets are the same serviceTickets records Danfos Garanci and the classic Service page use,
// with the same status values. Saves follow Garanci's rule (WarrantyApp/www/js/service-model.js):
// inside a transaction, re-read the ticket, refuse if someone else changed the same fields, and
// append to the *current* timeline. Completing a ticket records the repair on the machine's
// warranty card, once per ticket, exactly as Garanci does.
import { bootWorkspace } from './workspace.js';
import { mountLeases } from './lease/lease-ui.js';
import { warrantyRemoveDialog } from './warrantyreturn.js';
import { nextCertNo, addMonths, PARTS_MONTHS, LABOUR_MONTHS } from './warranty.js';
import { db, collection, doc, addDoc, runTransaction, writeBatch, deleteDoc, deleteField, Timestamp, getDocs, query, where } from './firebase.js';
import { machineDirectory, findSales, serialIndex } from './findsale.js';
import { esc, int, icon, plural, day, fold, money2, eur, toast, openDrawer, openModal } from './ui.js';
import { DAY, toMs, saleTime, orderTime, customerDirectory, realSerial, soldOrder, saleInvoiceNumber, shortInvoice
} from './data.js';

// Status values are shared with Garanci and the classic page; the timeline stays in Albanian like theirs.
const STATUS = {
    received: { en: 'Not started', sq: 'Pa caktuar', chip: '' },
    in_progress: { en: 'In service', sq: 'Në servis', chip: 'vio' },
    waiting_parts: { en: 'Waiting for parts', sq: 'Presin pjesë', chip: 'warn' },
    parts_received: { en: 'Parts received', sq: 'Pjesët mbërritën', chip: 'ok' },
    completed: { en: 'Completed', sq: 'Përfunduar', chip: 'ok' },
    rejected: { en: 'Rejected', sq: 'Refuzuar', chip: 'bad' },
    cancelled: { en: 'Cancelled', sq: 'Anuluar', chip: 'bad' }
};
const CLOSED = new Set(['completed', 'rejected', 'cancelled']);
const FIELD_SQ = { status: 'statusi', tech: 'tekniku', promisedBy: 'afati', notes: 'shënimet' };
const statusChip = s => { const x = STATUS[s] || { en: String(s || 'unknown').replace(/_/g, ' '), chip: '' }; return `<span class="chip ${x.chip}">${esc(x.en)}</span>`; };

// What the warranty card says about a finished repair: what was replaced (the ticket's parts that
// arrived - Purchases fills them in from Kärcher's invoice) and nothing else - the service notes
// are the shop's own; without parts, the problem and the notes as before.
// Garanci builds it the same way (WarrantyApp/www/js/service-model.js).
function repairDescription(ticket, notes) {
    const changed = (ticket.parts || []).filter(p => p && p.name && p.status === 'received').map(p => `${p.name}${Number(p.quantity) > 1 ? ' ×' + p.quantity : ''}`);
    if (changed.length) return `U ndërrua: ${changed.join(', ')}`;
    return [ticket.issueDescription, notes].filter(Boolean).join(' — ');
}

const pad = n => String(n).padStart(2, '0');
const nowLabel = () => { const d = new Date(); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const entry = (title, who = 'Servisi') => ({ title, when: nowLabel(), who });

// Same comparison Garanci uses: Timestamps by millis, objects by sorted keys.
const canonical = v => v == null ? null : v.toMillis ? v.toMillis() : Array.isArray(v) ? v.map(canonical)
    : typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canonical(v[k])])) : v;
const same = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

// ================================================================== tickets

const FILTERS = [
    ['open', 'Open', t => !CLOSED.has(t.status)],
    ['received', 'Not started', t => t.status === 'received'],
    ['in_progress', 'In service', t => t.status === 'in_progress'],
    ['waiting_parts', 'Waiting for parts', t => t.status === 'waiting_parts'],
    ['parts_received', 'Parts received', t => t.status === 'parts_received'],
    ['late', 'Past promised date', t => !CLOSED.has(t.status) && t.promisedBy && new Date(t.promisedBy + 'T23:59') < new Date()],
    ['closed', 'Closed', t => CLOSED.has(t.status)],
    ['all', 'All', () => true]
];
const tk = { filter: 'open', q: '', opened: false };

function renderTickets(ctx) {
    const tickets = ctx.model.tickets.slice().sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
    const open = tickets.filter(t => !CLOSED.has(t.status));
    ctx.setSub(`${plural(open.length, 'repair', 'repairs')} open${open.length ? ` · oldest ${plural(Math.floor((ctx.a.now - Math.min(...open.map(t => toMs(t.createdAt)))) / DAY), 'day', 'days')} old` : ''}`);
    const actions = ctx.setActions(`<button class="btn primary" type="button" id="new-ticket">${icon('add')}New repair</button>`);
    actions.querySelector('#new-ticket').addEventListener('click', () => newTicketDrawer(ctx, {}));

    ctx.body.innerHTML = `
        <div class="toolbar">
            <label class="field-search">${icon('search')}<input id="tk-q" type="search" placeholder="Customer, machine, serial or phone" value="${esc(tk.q)}" aria-label="Search repairs"></label>
            <div class="filters" id="tk-f" role="group" aria-label="Filter repairs"></div>
        </div>
        <div class="table-wrap" style="max-height:calc(100vh - 290px)"><table class="dt"><thead><tr>
            <th>Customer and machine</th><th>Problem</th><th>Status</th><th class="n">Open for</th><th class="n">Promised</th><th>Last step</th><th></th></tr></thead>
            <tbody id="tk-body"></tbody></table></div>`;
    const draw = () => {
        const terms = fold(tk.q).trim().split(/\s+/).filter(Boolean);
        const searched = tickets.filter(t => { const hay = fold(`${t.customerName} ${t.productName} ${realSerial(t.serialNumber)} ${t.customerPhone} ${t.claimNo || ''} ${t.tech || ''}`); return terms.every(x => hay.includes(x)); });
        ctx.body.querySelector('#tk-f').innerHTML = FILTERS.map(([id, label, test]) =>
            `<button class="filter${id === 'late' ? ' alert' : ''}" type="button" data-f="${id}" aria-pressed="${id === tk.filter}">${esc(label)}<span class="n">${int(searched.filter(test).length)}</span></button>`).join('');
        const f = FILTERS.find(x => x[0] === tk.filter) || FILTERS[0];
        const rows = searched.filter(f[2]);
        ctx.body.querySelector('#tk-body').innerHTML = rows.map(t => {
            const age = Math.floor(((CLOSED.has(t.status) ? toMs(t.completedAt) || toMs(t.updatedAt) || ctx.a.now : ctx.a.now) - toMs(t.createdAt)) / DAY);
            const last = (t.timeline || []).slice(-1)[0];
            const late = !CLOSED.has(t.status) && t.promisedBy && new Date(t.promisedBy + 'T23:59') < new Date();
            return `<tr data-id="${esc(t._id)}" tabindex="0">
                <td class="name"><b>${esc(t.customerName || '?')}</b><span>${esc([t.productName, realSerial(t.serialNumber) ? 'S/N ' + realSerial(t.serialNumber) : '', t.claimNo].filter(Boolean).join(' · '))}</span></td>
                <td style="max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(t.issueDescription || '')}">${esc(t.issueDescription || '–')}</td>
                <td>${statusChip(t.status)}${t.tech ? ` <span class="muted" style="font-size:12px">${esc(t.tech)}</span>` : ''}</td>
                <td class="n ${age > 14 && !CLOSED.has(t.status) ? 'zero' : ''}">${isNaN(age) ? '–' : plural(age, 'day', 'days')}</td>
                <td class="n ${late ? 'zero' : 'muted'}">${t.promisedBy ? esc(day(new Date(t.promisedBy).getTime())) : '–'}</td>
                <td class="muted" style="font-size:12px">${last ? esc(last.title) + ' · ' + esc(last.when) : '–'}</td>
                <td class="n">${cardOf(ctx, t) ? `<button class="btn small ghost" type="button" data-print="${esc(cardOf(ctx, t)._id)}" title="Print the warranty card, with its repairs">${icon('print')}Warranty card</button>` : ''}</td></tr>`;
        }).join('') || `<tr><td colspan="7" class="muted" style="padding:18px">${tickets.length ? 'No repair matches.' : 'No repairs yet.'}</td></tr>`;
    };
    draw();
    ctx.body.querySelector('#tk-q').addEventListener('input', e => { tk.q = e.target.value; draw(); });
    ctx.body.querySelector('#tk-f').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { tk.filter = b.dataset.f; draw(); } });
    const openRow = e => {
        const pr = e.target.closest('[data-print]'); if (pr) { printCard(pr.dataset.print); return; }
        const tr = e.target.closest('tr[data-id]'); if (tr) ticketDrawer(ctx, ctx.model.tickets.find(t => t._id === tr.dataset.id));
    };
    ctx.body.querySelector('#tk-body').addEventListener('click', openRow);
    ctx.body.querySelector('#tk-body').addEventListener('keydown', e => { if (e.key === 'Enter') openRow(e); });
    // Deep links: ?id= opens a ticket (from a customer's history), ?customer= starts a new one.
    if (!tk.opened) {
        tk.opened = true;
        const id = ctx.params.get('id'), customer = ctx.params.get('customer');
        if (id) { const t = ctx.model.tickets.find(x => x._id === id); if (t) ticketDrawer(ctx, t); }
        else if (customer) newTicketDrawer(ctx, { customerName: customer });
    }
}

// The machine's warranty card: the one the repair is linked to, else the one issued on its sale.
function cardOf(ctx, t) {
    return ctx.model.warranties.find(w => w._id === t.warrantyCardId) || (t.linkedSaleId && ctx.model.warranties.find(w => w.saleId === t.linkedSaleId && !w.cancelledAt)) || null;
}
const printCard = id => window.open(`warranty-card.html?id=${encodeURIComponent(id)}`, '_blank');

// A repair finished on a machine that never got a warranty card: issue one now, as Sell would have
// on the day of the sale - its number, the sale's date (the warranty runs from the purchase, not
// from the repair), the invoice, the catalogue number and the usual terms.
async function newCardFrom(ctx, t) {
    const sale = t.linkedSaleType === 'onlineOrder' ? ctx.model.orders.find(o => o._id === t.linkedSaleId) : ctx.model.sales.find(s => s._id === t.linkedSaleId);
    const soldAt = (sale && (saleTime(sale) || orderTime(sale))) || toMs(t.createdAt) || Date.now();
    const items = sale?.items || [];
    const item = (Number.isInteger(t.linkedItemIndex) && items[t.linkedItemIndex]) || items.find(i => fold(i.name) === fold(t.productName)) || null;
    const product = item && ctx.model.products.find(p => p._id === item.productId);
    return { soldAt, code: item?.code || product?.code || '', fields: { certNo: await nextCertNo(), invoiceNumber: sale ? shortInvoice(saleInvoiceNumber(sale)) || '' : '',
        purchaseDate: Timestamp.fromDate(new Date(soldAt)), partsMonths: PARTS_MONTHS, labourMonths: LABOUR_MONTHS, warrantyUntil: Timestamp.fromDate(addMonths(soldAt, PARTS_MONTHS)) } };
}

function ticketDrawer(ctx, t) {
    const closed = CLOSED.has(t.status);
    const card = cardOf(ctx, t);
    const until = card && toMs(card.warrantyUntil);
    const { el, close } = openDrawer({
        title: esc(t.productName || 'Repair'),
        sub: `${esc(t.customerName || '?')}${t.customerPhone ? ' · <a href="tel:' + esc(t.customerPhone.replace(/\s/g, '')) + '">' + esc(t.customerPhone) + '</a>' : ''}${t.claimNo ? ' · ' + esc(t.claimNo) : ''}`,
        body: `
            <div class="kv">
                <div><small>Status</small><b>${statusChip(t.status)}</b></div>
                <div><small>Opened</small><b>${toMs(t.createdAt) ? esc(day(toMs(t.createdAt))) : '–'}</b></div>
                <div><small>Warranty</small><b>${card ? (until ? (until > Date.now() ? `<span class="chip ok">until ${esc(day(until))} ${new Date(until).getFullYear()}</span>` : '<span class="chip bad">expired</span>') : '<span class="chip ok">card issued</span>') : '<span class="chip">none found</span>'}</b></div>
            </div>
            <section><h3>Problem</h3><p style="margin:0">${esc(t.issueDescription || '–')}</p>
                <p class="empty" style="margin:4px 0 0">${realSerial(t.serialNumber) ? 'Serial ' + esc(realSerial(t.serialNumber)) : 'No serial number recorded'}${t.lastCustomerContactAt ? ' · customer last contacted ' + esc(day(toMs(t.lastCustomerContactAt))) : ''}${(t.supplierClaimNos || []).length ? ' · Kärcher claim ' + esc(t.supplierClaimNos.join(', ')) : ''}</p></section>
            ${(t.parts || []).length ? `<section><h3>Parts</h3><div class="lines">${t.parts.map(p => `<div class="line"><div><b>${esc(p.name)}${Number(p.quantity) > 1 ? ' × ' + int(p.quantity) : ''}</b><span>${esc({ needed: 'needed', ordered: 'ordered', received: 'arrived' }[p.status] || p.status || '')}${p.expectedOn ? ' · expected ' + esc(p.expectedOn) : ''}</span></div></div>`).join('')}</div>
                ${closed ? '' : `<p class="empty" style="margin:6px 0 0">On Completed, the warranty card records: “${esc(repairDescription(t, t.notes))}”</p>`}</section>` : ''}
            <form class="form-grid" id="tf" novalidate>
                <label class="fld">Status<select id="tf-status">${STATUS[t.status] ? '' : `<option value="${esc(t.status || '')}" selected>${esc(String(t.status || 'unknown').replace(/_/g, ' '))}</option>`}${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === t.status ? ' selected' : ''}>${esc(v.en)}</option>`).join('')}</select></label>
                <label class="fld">Technician<input id="tf-tech" value="${esc(t.tech || '')}" placeholder="Name"></label>
                <label class="fld">Promised to the customer by<input id="tf-promised" type="date" value="${esc(t.promisedBy || '')}"></label>
                <label class="fld wide">Service notes<textarea id="tf-notes" rows="3">${esc(t.notes || '')}</textarea>
                    <span class="hint" id="tf-hint">${closed ? '' : 'Setting Completed records this repair on the machine’s warranty card.'}</span></label>
                <p class="err wide" id="tf-err" hidden></p>
            </form>
            <section><h3>Timeline</h3>${(t.timeline || []).length ? `<div class="lines">${t.timeline.slice().reverse().map(x => `
                <div class="line"><div><b>${esc(x.title)}</b><span>${esc(x.when || '')}${x.who ? ' · ' + esc(x.who) : ''}</span></div></div>`).join('')}</div>` : '<p class="empty">No steps recorded.</p>'}</section>`,
        foot: `<button class="btn primary" type="button" id="tf-save">${icon('check')}Save</button>
               <button class="btn" type="button" id="tf-contact">${icon('call')}Customer contacted</button>
               ${card ? `<button class="btn" type="button" id="tf-print">${icon('print')}Warranty card</button>` : ''}
               <button class="btn ghost" type="button" id="tf-msg" style="margin-left:auto">${icon('content_copy')}Copy update message</button>`
    });

    if (card) el.querySelector('#tf-print').addEventListener('click', () => printCard(card._id));
    const err = el.querySelector('#tf-err');
    const fail = x => { err.textContent = x.message; err.hidden = false; };

    el.querySelector('#tf-save').addEventListener('click', async () => {
        const after = { status: el.querySelector('#tf-status').value, tech: el.querySelector('#tf-tech').value.trim(), promisedBy: el.querySelector('#tf-promised').value, notes: el.querySelector('#tf-notes').value.trim() };
        const changes = Object.fromEntries(Object.entries(after).filter(([k, v]) => !same(t[k] ?? '', v)));
        if (!Object.keys(changes).length) { close(); return; }
        const completing = changes.status === 'completed';
        const btn = el.querySelector('#tf-save'); btn.disabled = true;
        try {
            const fresh = completing && !card ? await newCardFrom(ctx, t) : null;
            const ticketRef = doc(db, 'serviceTickets', t._id);
            const cardRef = completing ? (card ? doc(db, 'warrantyCards', card._id) : doc(collection(db, 'warrantyCards'))) : null;
            await runTransaction(db, async tx => {
                const snap = await tx.get(ticketRef);
                if (!snap.exists()) throw new Error('This repair no longer exists. Close it and refresh.');
                const current = snap.data();
                const conflicts = Object.keys(changes).filter(k => !same(t[k] ?? '', current[k] ?? ''));
                if (conflicts.length) throw new Error(`Someone else changed the ${conflicts.map(k => ({ promisedBy: 'promised date', tech: 'technician' }[k] || k)).join(', ')} meanwhile. Close this panel to see their change, then try again.`);
                const cardSnap = cardRef ? await tx.get(cardRef) : null;
                const steps = [];
                if (changes.status) steps.push(entry(`Statusi u ndryshua: ${STATUS[changes.status].sq}`));
                const others = Object.keys(changes).filter(k => k !== 'status');
                if (others.length) steps.push(entry('U përditësua servisi: ' + others.map(k => FIELD_SQ[k] || k).join(', ')));
                const update = { ...changes, updatedAt: Timestamp.now(), timeline: [...(current.timeline || []), ...steps] };
                if (completing) {
                    update.completedAt = Timestamp.now();
                    update.warrantyCardId = cardRef.id;
                    const repair = { ticketId: t._id, createdAt: Timestamp.now(), date: new Date().toLocaleDateString('en-GB'),
                        description: repairDescription(current, changes.notes ?? current.notes),
                        serialNumber: current.serialNumber || '', productName: current.productName || '' };
                    if (cardSnap.exists()) {
                        const old = cardSnap.data().repairs || [];
                        if (!old.some(r => r.ticketId === t._id)) tx.update(cardRef, { repairs: [...old, repair] });
                    } else {
                        tx.set(cardRef, { saleId: current.linkedSaleId || '', saleType: current.linkedSaleType || 'manual', customerName: current.customerName || '',
                            items: [{ name: current.productName || '', serialNumber: current.serialNumber || '', ...(fresh?.code ? { code: fresh.code } : {}) }], location: 'Danfos', createdAt: Timestamp.now(), repairs: [repair],
                            ...(fresh?.fields || {}) });
                    }
                }
                tx.update(ticketRef, update);
            });
            toast(completing ? 'Repair completed and recorded on the warranty card' : 'Repair saved');
            close(); await ctx.reload();
            // The card now carries this repair: offer it for printing straight away.
            if (completing && await openModal({ title: 'Print the warranty card?', confirmLabel: 'Print it', cancelLabel: 'Not now',
                body: `<p>${fresh ? `This machine had no warranty card yet: ${esc(fresh.fields.certNo)} was issued, dated from its sale on ${esc(day(fresh.soldAt))} ${new Date(fresh.soldAt).getFullYear()}.` : 'The repair is on its warranty card.'} Print it for the customer?</p>` })) printCard(cardRef.id);
        } catch (x) { btn.disabled = false; fail(x); }
    });

    el.querySelector('#tf-contact').addEventListener('click', async () => {
        try {
            const ref = doc(db, 'serviceTickets', t._id);
            await runTransaction(db, async tx => {
                const snap = await tx.get(ref);
                if (!snap.exists()) throw new Error('This repair no longer exists.');
                tx.update(ref, { lastCustomerContactAt: Timestamp.now(), timeline: [...(snap.data().timeline || []), entry('Klienti u kontaktua')] });
            });
            toast('Contact recorded'); close(); await ctx.reload();
        } catch (x) { fail(x); }
    });

    // Same wording as Garanci's customer message, ready to paste into WhatsApp or SMS.
    el.querySelector('#tf-msg').addEventListener('click', async () => {
        const due = t.promisedBy ? ` Afati i planifikuar: ${t.promisedBy}.` : '';
        const text = `Përshëndetje ${t.customerName || ''}, ju informojmë për ${t.productName || 'makinën tuaj'} (${t.claimNo || 'kërkesa e servisit'}). Statusi: ${(STATUS[t.status] || {}).sq || 'Në shqyrtim'}.${due} Për pyetje, na kontaktoni. Faleminderit, Danfos.`;
        try { await navigator.clipboard.writeText(text); toast('Message copied'); } catch { fail(new Error('Couldn’t reach the clipboard.')); }
    });
}

// New ticket, in the classic shape so Garanci and the classic page read it. Picking a machine the
// customer bought links the ticket to that sale, which is how Garanci finds the warranty.
function newTicketDrawer(ctx, preset) {
    const dir = ctx.model._directory || (ctx.model._directory = customerDirectory(ctx.model));
    const named = dir.filter(e => e.count > 0 || e.profile).sort((a, b) => (b.last || 0) - (a.last || 0));
    const { el, close } = openDrawer({
        title: 'New repair',
        sub: 'Customer, machine and the problem are required.',
        body: `<form class="form-grid" id="nt" novalidate>
                <label class="fld wide">Customer<input id="nt-name" list="nt-customers" value="${esc(preset.customerName || '')}" autocomplete="off" required></label>
                <datalist id="nt-customers">${named.slice(0, 600).map(e => `<option value="${esc(e.name)}">`).join('')}</datalist>
                <label class="fld">Phone<input id="nt-phone" type="tel" placeholder="+355 6…" value="${esc(preset.phone || '')}"></label>
                <label class="fld">Serial number<input id="nt-serial" value="${esc(preset.serial || '')}"></label>
                <div class="wide" id="nt-machines"></div>
                <label class="fld wide">Machine<input id="nt-product" list="nt-products" autocomplete="off" value="${esc(preset.productName || '')}" required></label>
                <datalist id="nt-products">${ctx.model.products.map(p => `<option value="${esc(p.name)}">`).join('')}</datalist>
                <label class="fld wide">What's wrong<textarea id="nt-issue" rows="3" required></textarea></label>
                <p class="err wide" id="nt-err" hidden></p>
            </form>`,
        foot: `<button class="btn primary" type="button" id="nt-save">${icon('check')}Create repair</button>`
    });
    let link = preset.link || null;
    const machinesBox = el.querySelector('#nt-machines');
    const fixed = !!(preset.link || preset.cardId);    // started from Find the sale: that sale, not a guess from the name
    const fillFromCustomer = () => {
        const e = named.find(x => fold(x.name) === fold(el.querySelector('#nt-name').value.trim()));
        link = null;
        if (!e) { machinesBox.innerHTML = ''; return; }
        const phone = el.querySelector('#nt-phone'); if (!phone.value && e.phone) phone.value = e.phone;
        const bought = [];
        e.sales.filter(s => !s.isReturn).forEach(s => (s.items || []).forEach((it, i) => { if (!it.isService) bought.push({ name: it.name || it.productName, serial: it.serialNumber || '', t: saleTime(s), saleId: s._id, type: 'storeSale', index: i }); }));
        e.orders.filter(o => soldOrder(o) && !o.receiptSaleId && !o._receipt).forEach(o => (o.items || []).forEach((it, i) => bought.push({ name: it.name || it.productName, serial: it.serialNumber || '', t: orderTime(o), saleId: o._id, type: 'onlineOrder', index: i })));
        bought.sort((a, b) => (b.t || 0) - (a.t || 0));
        machinesBox.innerHTML = bought.length ? `<p class="empty" style="margin:0 0 6px">Bought by ${esc(e.name)}, pick one to link the sale:</p><div class="filters">${bought.slice(0, 12).map((b, i) =>
            `<button class="filter" type="button" data-b="${i}" aria-pressed="false">${esc(b.name || '?')}<span class="n">${b.t ? esc(day(b.t)) : ''}</span></button>`).join('')}</div>` : '';
        machinesBox.querySelectorAll('[data-b]').forEach(btn => btn.addEventListener('click', () => {
            const b = bought[Number(btn.dataset.b)];
            link = b;
            machinesBox.querySelectorAll('[data-b]').forEach(x => x.setAttribute('aria-pressed', String(x === btn)));
            el.querySelector('#nt-product').value = b.name || '';
            if (b.serial) el.querySelector('#nt-serial').value = b.serial;
        }));
    };
    if (fixed) machinesBox.innerHTML = `<p class="empty" style="margin:0">Linked to ${esc(preset.linkLabel || 'the sale you found')}.</p>`;
    else el.querySelector('#nt-name').addEventListener('change', fillFromCustomer);
    el.querySelector('#nt-product').addEventListener('input', () => { if (link && fold(link.name) !== fold(el.querySelector('#nt-product').value)) { link = null; machinesBox.querySelectorAll('[data-b]').forEach(x => x.setAttribute('aria-pressed', 'false')); } });
    if (preset.customerName && !fixed) fillFromCustomer();

    el.querySelector('#nt-save').addEventListener('click', async () => {
        const v = id => el.querySelector(id).value.trim();
        const err = el.querySelector('#nt-err');
        const problem = !v('#nt-name') ? 'Enter the customer.' : !v('#nt-product') ? 'Enter the machine.' : !v('#nt-issue') ? 'Describe the problem.' : '';
        if (problem) { err.textContent = problem; err.hidden = false; return; }
        const btn = el.querySelector('#nt-save'); btn.disabled = true;
        try {
            const ref = await addDoc(collection(db, 'serviceTickets'), {
                customerName: v('#nt-name'), customerPhone: v('#nt-phone'), productName: v('#nt-product'), serialNumber: v('#nt-serial'),
                issueDescription: v('#nt-issue'), status: 'received', notes: '',
                linkedSaleId: link ? link.saleId : null, linkedSaleType: link ? link.type : null, ...(link ? { linkedItemIndex: link.index } : {}),
                ...(preset.cardId ? { warrantyCardId: preset.cardId } : {}),
                timeline: [entry('Kërkesa u regjistruar', 'Recepsioni')], createdAt: Timestamp.now()
            });
            toast('Repair created');
            close(); await ctx.reload();
            const t = ctx.model.tickets.find(x => x._id === ref.id); if (t) ticketDrawer(ctx, t);
        } catch (x) { btn.disabled = false; err.textContent = `Couldn't save: ${x.message}`; err.hidden = false; }
    });
}

// ================================================================== find the sale

// A machine comes back: who bought it, when, on which receipt, is it still in warranty (owner,
// 30 Nov 2026). The rules are in findsale.js; this is the screen. Kärcher's invoices (for serial
// numbers) are read once, when the tab first opens.
const fs = { q: null, everything: false, invoices: null, loading: false };

function renderFind(ctx) {
    if (fs.q === null) fs.q = ctx.params.get('q') || '';
    const rows = ctx.model._machines || (ctx.model._machines = machineDirectory(ctx.model));
    ctx.setSub(`${int(rows.length)} machines and items sold · search by receipt, phone, model, serial, name or date`);
    ctx.setActions('');
    ctx.body.innerHTML = `
        <div class="toolbar">
            <label class="field-search" style="max-width:560px;flex:1">${icon('search')}<input id="fs-q" type="search" placeholder="Receipt no., phone, model (sc3), serial number, name or date" value="${esc(fs.q)}" aria-label="Find the sale" autocomplete="off"></label>
            <div class="filters" id="fs-kind" role="group" aria-label="Show"></div>
        </div>
        <p class="muted" style="margin:-4px 0 10px;font-size:12.5px">Every word must fit: <b>351/2026</b> · <b>sc3 03/2026</b> · <b>069 123 4567</b> · <b>k5 agim</b> · a serial number. A serial from a Kärcher invoice shows that product's sales from its delivery on.</p>
        <div id="fs-note"></div>
        <div class="table-wrap" style="max-height:calc(100vh - 320px);min-height:200px"><table class="dt"><thead><tr>
            <th>Sold</th><th>Buyer</th><th>Machine</th><th>Receipt</th><th>Warranty</th><th class="n">Repairs</th><th></th></tr></thead>
            <tbody id="fs-body"></tbody></table><div class="table-foot" id="fs-foot"></div></div>`;
    let shown = [];
    const draw = () => {
        const opts = { serials: fs.invoices ? serialIndex(fs.invoices) : new Map(), now: Date.now() };
        let res = findSales(rows, fs.q, { ...opts, machinesOnly: !fs.everything });
        // A receipt of bags and detergent has no machine on it: show what it has rather than nothing.
        const widened = !fs.everything && !res.machines && res.everything > 0;
        if (widened) res = findSales(rows, fs.q, opts);
        shown = res.rows;
        ctx.body.querySelector('#fs-kind').innerHTML = [[false, 'Machines', res.machines, 'Leaves out bags, filters, detergents and parts'], [true, 'Everything', res.everything, 'Every item sold']]
            .map(([v, label, n, tip]) => `<button class="filter" type="button" data-all="${v}" aria-pressed="${(fs.everything || widened) === v}" title="${tip}">${label}${fs.q.trim() ? `<span class="n">${int(n)}</span>` : ''}</button>`).join('');
        ctx.body.querySelector('#fs-note').innerHTML = res.deliveries.map(d => `<div class="panel" style="padding:10px 14px;margin-bottom:10px;display:flex;gap:10px;align-items:center">${icon('local_shipping')}
            <span class="muted">Serial <b>${esc(d.serial)}</b> came on Kärcher invoice ${esc(d.invoiceNo || '')}${d.t ? ` of ${esc(day(d.t))} ${new Date(d.t).getFullYear()}` : ''} (${esc(d.name || d.code)}): below are that product's sales from then on.</span></div>`).join('');
        const body = ctx.body.querySelector('#fs-body');
        if (!fs.q.trim()) {
            body.innerHTML = '<tr><td colspan="7" class="muted" style="padding:18px">Type what the customer brings - the receipt, a phone, the model, the serial number or a name.</td></tr>';
            ctx.body.querySelector('#fs-foot').textContent = '';
            return;
        }
        body.innerHTML = shown.map((r, i) => {
            const w = r.warranty;
            const until = isNaN(w.until) ? '' : `${day(w.until)} ${new Date(w.until).getFullYear()}`;
            const open = r.saleType === 'onlineOrder' ? `sell.html?id=${encodeURIComponent(r.saleId)}#online` : r.invoice ? `sell.html?q=${encodeURIComponent(shortInvoice(r.invoice))}#sales` : '';
            const lastRepair = r.repairs.slice().sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt))[0];
            return `<tr>
                <td style="white-space:nowrap">${r.t ? `${esc(day(r.t))} ${new Date(r.t).getFullYear()}` : '–'}<span class="muted" style="display:block;font-size:11px">${esc(r.source)}</span></td>
                <td class="name"><b>${r.buyer ? esc(r.buyer) : '<span class="muted" style="font-weight:400">No name on the receipt</span>'}</b><span>${esc(r.phone || '')}</span></td>
                <td>${esc(r.name)}${r.qty > 1 ? ` <span class="muted">×${int(r.qty)}</span>` : ''}${r.price ? ` <span class="muted" style="font-size:12px">${eur(r.price)}</span>` : ''}
                    <span class="muted" style="display:block;font-size:11.5px">${esc([r.product && fold(r.product.name) !== fold(r.name) ? r.product.name : '', ...r.serials.map(x => 'S/N ' + x)].filter(Boolean).join(' · '))}${r.refunded ? ' <span class="chip bad">refund on this sale</span>' : ''}</span></td>
                <td>${r.invoice ? esc(shortInvoice(r.invoice)) : '<span class="muted">–</span>'}${r.card ? `<span class="muted" style="display:block;font-size:11px">${esc(r.card.certNo || 'card')}</span>` : ''}</td>
                <td>${until ? `<span class="chip ${w.active ? 'ok' : 'bad'}">${w.active ? 'until' : 'ended'} ${esc(until)}</span>${w.fromCard ? '' : '<span class="muted" style="display:block;font-size:11px">12 months from the sale</span>'}` : '<span class="muted">–</span>'}</td>
                <td class="n">${r.repairs.length ? `<a href="service.html?id=${encodeURIComponent(lastRepair._id)}#tickets">${int(r.repairs.length)}</a><span class="muted" style="display:block;font-size:11px">${esc((STATUS[lastRepair.status] || {}).en || lastRepair.status || '')}</span>` : '<span class="muted">–</span>'}</td>
                <td class="n" style="white-space:nowrap"><button class="btn small" type="button" data-repair="${i}">${icon('build')}Start repair</button>
                    ${r.card ? `<button class="btn small ghost" type="button" data-card="${esc(r.card._id)}" title="Print the warranty card" aria-label="Print the warranty card">${icon('print')}</button>` : ''}
                    ${open ? `<a class="btn small ghost" href="${open}" title="Open the sale" aria-label="Open the sale">${icon('open_in_new')}</a>` : ''}</td></tr>`;
        }).join('') || `<tr><td colspan="7" class="muted" style="padding:18px">${!fs.everything && res.everything ? `No machine fits all of these words - ${plural(res.everything, 'other item does', 'other items do')}: press <b>Everything</b>.` : 'No sale fits all of these words. Try fewer words, or the model alone.'}</td></tr>`;
        ctx.body.querySelector('#fs-foot').textContent = res.total > shown.length ? `The newest ${shown.length} of ${res.total} - add a word (a month, a name) to narrow it.` : res.total ? `${plural(res.total, 'sale line fits', 'sale lines fit')}.` : '';
    };
    draw();
    const input = ctx.body.querySelector('#fs-q');
    input.addEventListener('input', e => { fs.q = e.target.value; draw(); });
    ctx.body.querySelector('#fs-kind').addEventListener('click', e => { const b = e.target.closest('[data-all]'); if (b) { fs.everything = b.dataset.all === 'true'; draw(); } });
    input.focus();
    ctx.body.querySelector('#fs-body').addEventListener('click', e => {
        const card = e.target.closest('[data-card]'); if (card) { printCard(card.dataset.card); return; }
        const b = e.target.closest('[data-repair]'); if (!b) return;
        const r = shown[Number(b.dataset.repair)];
        newTicketDrawer(ctx, { customerName: r.buyer, phone: r.phone, productName: r.product ? r.product.name : r.name, serial: r.serials[0] || '',
            link: r.saleId ? { saleId: r.saleId, type: r.saleType, index: r.index } : null, cardId: r.card && !r.saleId ? r.card._id : null,
            linkLabel: `${r.source}${r.invoice ? ' ' + shortInvoice(r.invoice) : ''}${r.t ? ' of ' + day(r.t) + ' ' + new Date(r.t).getFullYear() : ''}` });
    });
    // Kärcher's invoices list every machine's serial number: read once, then search again with them.
    if (!fs.invoices && !fs.loading) {
        fs.loading = true;
        getDocs(query(collection(db, 'purchaseDocs'), where('kind', '==', 'invoice')))
            .then(snap => { fs.invoices = snap.docs.map(d => d.data()); if (ctx.body.querySelector('#fs-body')) draw(); })
            .catch(e => console.warn('Kärcher invoices not readable; serial numbers from them are not searched', e))
            .finally(() => { fs.loading = false; });
    }
}

// ================================================================== warranty cards

function renderWarranties(ctx) {
    const now = Date.now();
    const cards = ctx.model.warranties.slice().sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
    const active = cards.filter(c => !c.cancelledAt && toMs(c.warrantyUntil) > now).length;
    const waiting = ctx.a.warrantyToFix || [];
    ctx.setSub(`${plural(cards.length, 'warranty card', 'warranty cards')} · ${int(active)} with a known end date still active${waiting.length ? ` · ${plural(waiting.length, 'cancelled invoice needs', 'cancelled invoices need')} a certificate changed` : ''}`);
    ctx.setActions(`<a class="btn" href="sell.html#sales">${icon('receipt_long')}Issue from a sale</a>`);
    ctx.body.innerHTML = `
        ${waiting.map((w, i) => `<div class="panel" style="padding:12px 16px;display:flex;gap:12px;align-items:center;border-color:#5a4320">${icon('warning')}
            <span class="muted" style="flex:1">${esc(w.refund.customerName || 'A customer')} was refunded €${money2(Math.abs(Number(w.refund.total) || 0))} on ${esc(day(toMs(w.refund.timestamp)))}, and ${esc(w.cards[0].certNo || 'their certificate')} still covers ${esc((w.cards[0].items || []).map(x => x.name).join(', ') || 'nothing')}. Which machine came back?</span>
            <button class="btn" type="button" data-fix="${i}">${icon('rule')}Take it off</button></div>`).join('')}
        <div class="table-wrap" style="max-height:calc(100vh - 250px)"><table class="dt"><thead><tr>
            <th>Certificate</th><th>Customer</th><th>Machine</th><th class="n">Issued</th><th class="n">Covered until</th><th class="n">Repairs</th><th></th></tr></thead>
            <tbody id="wc-body">${cards.map(c => {
                const until = toMs(c.warrantyUntil);
                const dead = !!c.cancelledAt;
                return `<tr data-id="${esc(c._id)}" tabindex="0"${dead ? ' style="opacity:.55"' : ''}>
                    <td class="name"><b>${esc(c.certNo || 'No number')}</b><span>${dead ? '<span class="chip bad">cancelled</span> ' : ''}${esc(c.invoiceNumber ? 'Invoice ' + c.invoiceNumber : c.saleType || '')}</span></td>
                    <td>${esc(c.customerName || '–')}</td>
                    <td>${(c.items || []).map(i => `${esc(i.name || '?')}${realSerial(i.serialNumber) ? ` <span class="muted" style="font-family:var(--mono);font-size:11.5px">S/N ${esc(realSerial(i.serialNumber))}</span>` : ' <span class="muted" style="font-size:11.5px">no serial number</span>'}`).join('<br>')}</td>
                    <td class="n muted">${toMs(c.createdAt) ? esc(day(toMs(c.createdAt))) + ' ' + new Date(toMs(c.createdAt)).getFullYear() : '–'}</td>
                    <td class="n">${until ? `<span class="chip ${until > now ? 'ok' : 'bad'}">${esc(day(until))} ${new Date(until).getFullYear()}</span>` : '<span class="muted">not set</span>'}</td>
                    <td class="n">${(c.repairs || []).length || ''}</td>
                    <td class="n" style="white-space:nowrap">${dead || !(c.items || []).length ? '' : `<button class="btn small ghost" type="button" data-remove="${esc(c._id)}" title="Take a machine off this certificate" aria-label="Take a machine off ${esc(c.certNo || 'this certificate')}">${icon('rule')}</button>`}
                        <button class="btn small ghost" type="button" data-del="${esc(c._id)}" style="color:var(--bad)" title="Delete this certificate" aria-label="Delete certificate ${esc(c.certNo || 'without a number')}">${icon('delete')}</button></td></tr>`;
            }).join('') || '<tr><td colspan="7" class="muted" style="padding:18px">No warranty cards yet.</td></tr>'}</tbody></table>
            <div class="table-foot">Click a card to open it for printing. Cards with a certificate number come from Danfos Garanci, which sets the 24-month parts and 12-month labour term.</div></div>`;
    const openCard = e => {
        if (e.target.closest('[data-del], [data-remove]')) return;   // a button in the row is not "open this card"
        const tr = e.target.closest('tr[data-id]');
        if (tr) window.open(`warranty-card.html?id=${encodeURIComponent(tr.dataset.id)}`, '_blank');
    };
    ctx.body.querySelector('#wc-body').addEventListener('click', openCard);
    ctx.body.querySelector('#wc-body').addEventListener('keydown', e => { if (e.key === 'Enter') openCard(e); });
    ctx.body.querySelector('#wc-body').addEventListener('click', e => {
        const del = e.target.closest('[data-del]'), rm = e.target.closest('[data-remove]');
        if (del) deleteCard(ctx, cards.find(c => c._id === del.dataset.del));
        else if (rm) warrantyRemoveDialog(ctx, { card: cards.find(c => c._id === rm.dataset.remove) });
    });
    ctx.body.querySelectorAll('[data-fix]').forEach(b => b.addEventListener('click', () => {
        const w = waiting[Number(b.dataset.fix)];
        warrantyRemoveDialog(ctx, { card: w.cards[0], refund: w.refund });
    }));
}

// Deleting a certificate. The sale it came from is not touched - only this piece of paper. A repair
// ticket that points at the card is unlinked in the same batch, so no ticket is left pointing at
// something that no longer exists.
async function deleteCard(ctx, card) {
    if (!card) return;
    const machine = (card.items || []).map(i => `${i.name || '?'}${realSerial(i.serialNumber) ? ` (S/N ${realSerial(i.serialNumber)})` : ''}`).join(', ');
    const tickets = ctx.model.tickets.filter(t => t.warrantyCardId === card._id);
    const repairs = (card.repairs || []).length;
    const ok = await openModal({
        title: `Delete ${card.certNo || 'this certificate'}?`,
        confirmLabel: 'Delete certificate', confirmClass: 'money',
        body: `<p>${esc(card.customerName || 'No customer')}${machine ? ' · ' + esc(machine) : ''}.
            ${repairs ? `<b>${plural(repairs, 'repair is', 'repairs are')} recorded on it</b> and will be lost with it. ` : ''}
            ${tickets.length ? `${plural(tickets.length, 'repair ticket', 'repair tickets')} linked to it will keep ${tickets.length === 1 ? 'its' : 'their'} own history but lose the link. ` : ''}
            The sale itself is not touched. This can't be undone.</p>`
    });
    if (!ok) return;
    try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'warrantyCards', card._id));
        tickets.forEach(t => batch.update(doc(db, 'serviceTickets', t._id), { warrantyCardId: deleteField() }));
        await batch.commit();
        toast(`${card.certNo || 'Certificate'} deleted`);
        await ctx.reload();
    } catch (e) { toast(`Couldn't delete it: ${e.message}`, { bad: true }); }
}

// ================================================================== leases

// The agreement prints from its own page: a window of its own on this PC (Save PDF there), the
// browser on the phone (which can't print inside the app).
function openLeasePrint(id) {
    const page = `lease-agreement.html?id=${encodeURIComponent(id)}`;
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
        const a = Object.assign(document.createElement('a'), { href: `https://danfosal-app.web.app/${page}`, target: '_blank', rel: 'noopener' });
        document.body.appendChild(a); a.click(); a.remove();
        return;
    }
    window.open(page, '_blank');
}

function renderLeases(ctx) {
    ctx.setSub('Machines rented out by the day: the agreement, deposit, photos and the return');
    ctx.setActions('');
    ctx.body.innerHTML = '<div id="lease-root"></div>';
    mountLeases(ctx.body.querySelector('#lease-root'), { db, lang: 'en', app: 'Danfosal', openPrint: openLeasePrint });
}

// ================================================================== boot

bootWorkspace({
    active: 'service', title: 'Service', defaultTab: 'tickets',
    tabs: [
        { id: 'tickets', label: 'Repairs', icon: 'build', render: renderTickets, count: a => a.openTickets.length },
        { id: 'warranties', label: 'Warranty cards', icon: 'verified', render: renderWarranties },
        { id: 'find', label: 'Find the sale', icon: 'manage_search', render: renderFind },
        { id: 'leases', label: 'Leases', icon: 'handshake', render: renderLeases }
    ]
});
