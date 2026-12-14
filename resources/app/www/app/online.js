// Sell > Online orders: Instagram, phone and web orders, from first message to paid.
//
// Same onlineOrders records as the classic page and the Instagram webhook: {clientName, telephone,
// address, items[{name, quantity, price, id}], shippingFee, price (items total), status, timestamp,
// activityLog[{status, timestamp}], source}. Statuses are unchanged: New Lead (chatbot), Ordered,
// Pending, Processing, Shipped, Delivered, Paid, Returned, Cancelled.
//
// Stock, fixed: the classic page never took stock when an order was created, yet put stock back
// when one was cancelled - so every cancellation inflated stock. New orders now take their items
// off stock in the same batch and are marked stockDeducted; only those give stock back when
// cancelled or returned. Older orders offer "Take from stock" instead of guessing.
//
// Website orders (2 Dec 2026) arrive by themselves within moments (cloud function websiteOrderWebhook,
// functions/website-order.js): every detail filled in, Ordered, stock taken. The order shows what the
// website knows (order #, payment, the customer's note, email, where they came from); opening it
// marks it seen, which clears the "New website order" item on Today.
import { db, collection, doc, getDoc, setDoc, writeBatch, increment, updateDoc, deleteDoc } from './firebase.js';
import { esc, eur, int, icon, plural, day, fold, money2, dateTime, toast, openDrawer, openModal } from './ui.js';
import { DAY, WALKIN, orderTime, orderTotal, orderCosting, receiptOf, rankProducts, customerDirectory, toMs, realSerial, saleTime, shortInvoice, saleInvoiceNumber
} from './data.js';
import { warrantyDialog } from './warranty.js';
import { orderChat, withPhones } from './igcustomers.js';
import { orderChecks, agreedPrices } from './ordercheck.js';
import { aliasFromCorrection, aliasKey, changedFields } from './iginsights.js';
import { withCourier } from './courier.js';
import { linkReceipt, unlinkReceipt, notSamePair } from './receiptlink.js';
import { matchKind } from './orderreceipts.js';
import { chatLink } from './followups.js';
import { lekText } from './lek.js';
import { mountCourier } from './couriercalc.js';

// What a website customer pays in Lek (3 Dec 2026): an order the website took in Lek carries lekTotal
// (and each line priceLek) beside the euros Danfosal counts with - the cash to collect on delivery.
const lekPaid = o => (o && Number(o.lekTotal) > 0 ? Math.round(Number(o.lekTotal)) : 0);

const r2 = n => Math.round(n * 100) / 100;
export const ORDER_STATUSES = ['New Lead', 'Ordered', 'Pending', 'Processing', 'Shipped', 'Delivered', 'Paid', 'Returned', 'Cancelled'];
const CLOSED = new Set(['Paid', 'Returned', 'Cancelled']);
const GIVES_BACK = new Set(['Returned', 'Cancelled']);
const CHIP = { 'New Lead': 'vio', Ordered: '', Pending: '', Processing: 'warn', Shipped: 'warn', Delivered: 'warn', Paid: 'ok', Returned: 'bad', Cancelled: 'bad' };
const SOURCES = ['Instagram', 'Phone', 'Web', 'Walk-in pickup', 'Other'];
const sourceOf = o => o.source === 'Instagram Chatbot' ? 'Instagram bot' : o.source === 'imported' ? 'Imported' : o.source || '–';
const who = o => o.clientName || o.customerName || '';
const phoneOf = o => o.telephone || o.phoneNumber || '';
const addressOf = o => [o.address || o.deliveryAddress, o.city].filter(Boolean).join(', ');
const itemsTotal = items => r2(items.reduce((a, i) => a + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0));
const productFor = (products, it) => (it.id && products.find(p => p._id === it.id)) || products.find(p => p.name === it.name) || null;

const on = { filter: 'open', q: '', opened: false };

// Orders that may also have an easyPOS receipt, where the receipt has no buyer name or the order
// was already further along: the owner says whether it's the same sale (Finding #87).
const receiptLabel = s => `${saleInvoiceNumber(s) ? 'receipt ' + shortInvoice(saleInvoiceNumber(s)) : 'a till sale'} of ${day(saleTime(s))}, €${money2(Number(s.total) || 0)}${s.clientName && !WALKIN.test(s.clientName) ? ', ' + s.clientName : ''}`;
function maybePanel(list) {
    if (!list.length) return '';
    return `<div class="panel" id="on-maybe" style="border-color:#5a4320">
        <div class="viz-head"><h2 class="panel-title">${icon('receipt_long')} Counted twice?</h2><span class="muted" style="font-size:12.5px">${plural(list.length, 'online order', 'online orders')} may also have an easyPOS receipt</span></div>
        <div class="lines">${list.slice(0, 12).map((x, i) => `<div class="line" style="display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap">
            <div style="flex:1 1 260px;min-width:0"><b>${esc(who(x.order) || 'Order')} · ${esc(day(orderTime(x.order)))} · €${money2(orderTotal(x.order))}</b><span>${esc((x.order.items || []).map(it => it.name).join(', '))} – and ${esc(receiptLabel(x.sale))}</span></div>
            <span style="display:flex;gap:6px;margin-left:auto"><button class="btn small primary" type="button" data-same="${i}">${icon('link')}Same sale</button>
            <button class="btn small ghost" type="button" data-notsame="${i}">Not the same</button></span></div>`).join('')}</div>
        <p class="chart-note">Same products and money, a day or two apart. If you rang the order through easyPOS, it’s one sale: “Same sale” counts it once, as an online sale.</p>
    </div>`;
}

// Cash still with the courier (Finding #85): Shipped or Delivered, not Paid - oldest first.
function courierPanel(c, now) {
    if (!c.list.length) return '';
    const shown = c.list.slice(0, 10);
    const inLek = c.list.filter(x => lekPaid(x.o));
    return `<div class="panel" id="on-courier">
        <div class="viz-head"><h2 class="panel-title">${icon('local_shipping')} Cash with the courier</h2><span class="muted" style="font-size:12.5px">${eur(c.total)} from ${plural(c.list.length, 'order', 'orders')}${inLek.length ? ` · ${lekText(inLek.reduce((s, x) => s + lekPaid(x.o), 0))} of it to collect in Lek` : ''}${c.late ? ` · ${c.late} over a week` : ''}</span></div>
        <div class="lines">${shown.map(x => `<div class="line" style="display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap">
            <div style="flex:1 1 200px;min-width:0"><b>${esc(who(x.o) || 'Order')}</b><span${x.days > 7 ? ' style="color:var(--warn)"' : ''}>${esc(x.o.status)} ${x.since ? esc(day(x.since)) : ''}${x.days !== null ? ' · ' + (x.days === 0 ? 'today' : plural(x.days, 'day', 'days') + ' ago') : ''}</span></div>
            <span class="n" style="margin-left:auto">${lekPaid(x.o) ? `<b title="The customer pays in Lek">${lekText(lekPaid(x.o))}</b> <span class="muted">${eur(x.amount, 2)}</span>` : eur(x.amount, 2)}</span>
            <button class="btn small" type="button" data-paid="${esc(x.o._id)}">${icon('payments')}Paid</button></div>`).join('')}</div>
        ${c.list.length > shown.length ? `<p class="muted" style="margin:6px 0 0">and ${plural(c.list.length - shown.length, 'more order', 'more orders')} – filter by Shipped or Delivered below.</p>` : ''}
        <p class="chart-note">Orders marked Shipped or Delivered but not Paid: the courier still holds that cash. Press Paid when it’s handed over.</p>
    </div>`;
}

// Bot orders worth a second look before shipping (Finding #84): a "Check" chip, reasons on hover.
function checkChip(o, orders) {
    const c = orderChecks(o, orders, orderTime);
    return c.length ? ` <span class="chip warn" title="${esc(c.map(x => x.text).join(' · '))}">Check</span>` : '';
}

export function renderOnline(ctx) {
    const orders = ctx.model.orders.slice().sort((a, b) => (orderTime(b) || 0) - (orderTime(a) || 0));
    const open = orders.filter(o => !CLOSED.has(o.status || 'Ordered'));
    const last = orders.find(o => !isNaN(orderTime(o)));
    const since = last ? Math.floor((ctx.a.now - orderTime(last)) / DAY) : null;
    ctx.setSub(`${plural(open.length, 'order', 'orders')} open · ${last ? `last order ${since === 0 ? 'today' : plural(since, 'day', 'days') + ' ago'}` : 'no orders yet'}`);
    const actions = ctx.setActions(`<button class="btn primary" type="button" id="new-order">${icon('add')}New order</button>`);
    actions.querySelector('#new-order').addEventListener('click', () => orderDrawer(ctx, null));

    const FILTERS = [['open', 'Open', o => !CLOSED.has(o.status || 'Ordered')], ...ORDER_STATUSES.map(s => [s, s, o => (o.status || 'Ordered') === s]), ['all', 'All', () => true]];
    const month = new Date(ctx.a.now); month.setDate(1); month.setHours(0, 0, 0, 0);
    const thisMonth = orders.filter(o => orderTime(o) >= month.getTime() && !GIVES_BACK.has(o.status));
    const courier = withCourier(ctx.model.orders, ctx.a.now, { orderTime, orderTotal });
    const maybe = ((ctx.model.receiptPairs || {}).suggestions || []);
    ctx.body.innerHTML = `
        ${maybePanel(maybe)}
        ${courierPanel(courier, ctx.a.now)}
        ${since !== null && since > 30 ? `<div class="panel" style="padding:12px 16px;display:flex;gap:12px;align-items:center">${icon('info')}<span class="muted" style="flex:1">No online order has been recorded for ${plural(since, 'day', 'days')}. If Instagram sales are still happening, record them here with “New order” so they count in stock, customers and Insights.</span></div>` : ''}
        <div class="kpis">
            <div class="kpi"><small>Open orders</small><span class="v">${int(open.length)}</span><span class="d">${eur(open.reduce((a, o) => a + orderTotal(o), 0))} not yet paid</span></div>
            <div class="kpi"><small>To ship</small><span class="v">${int(open.filter(o => ['Ordered', 'Pending', 'Processing'].includes(o.status || 'Ordered')).length)}</span><span class="d">ordered or being prepared</span></div>
            <div class="kpi"><small>This month</small><span class="v">${eur(thisMonth.reduce((a, o) => a + orderTotal(o), 0))}</span><span class="d">${plural(thisMonth.length, 'order', 'orders')}</span></div>
            <div class="kpi"><small>Chatbot leads</small><span class="v">${int(orders.filter(o => o.status === 'New Lead').length)}</span><span class="d">waiting to become orders</span></div>
        </div>
        <div class="toolbar">
            <label class="field-search">${icon('search')}<input id="on-q" type="search" placeholder="Customer, phone, city or product" value="${esc(on.q)}" aria-label="Search orders"></label>
            <div class="filters" id="on-f"></div>
            <a class="btn small" href="#courier" style="margin-left:auto">${icon('local_shipping')}Courier fee</a>
        </div>
        <div class="table-wrap" style="max-height:calc(100vh - 380px)"><table class="dt"><thead><tr><th>Date</th><th>Customer</th><th>Items</th><th class="n">Total</th><th>Source</th><th>Status</th></tr></thead><tbody id="on-body"></tbody></table></div>`;
    const draw = () => {
        const terms = fold(on.q).trim().split(/\s+/).filter(Boolean);
        const searched = orders.filter(o => { const hay = fold(`${who(o)} ${phoneOf(o)} ${addressOf(o)} ${o.email || ''} ${o.wooNumber || ''} ${(o.items || []).map(i => i.name).join(' ')}`); return terms.every(t => hay.includes(t)); });
        ctx.body.querySelector('#on-f').innerHTML = FILTERS.filter(([id, , t]) => id === 'open' || id === 'all' || searched.some(t))
            .map(([id, label, t]) => `<button class="filter" type="button" data-f="${esc(id)}" aria-pressed="${id === on.filter}">${esc(label)}<span class="n">${int(searched.filter(t).length)}</span></button>`).join('');
        const f = FILTERS.find(x => x[0] === on.filter) || FILTERS[0];
        ctx.body.querySelector('#on-body').innerHTML = searched.filter(f[2]).slice(0, 300).map(o => `
            <tr data-id="${esc(o._id)}" tabindex="0">
                <td class="muted" style="white-space:nowrap">${isNaN(orderTime(o)) ? '–' : esc(day(orderTime(o))) + ' ' + new Date(orderTime(o)).getFullYear()}</td>
                <td class="name"><b>${esc(who(o) || '?')}</b><span>${esc([phoneOf(o), o.city].filter(Boolean).join(' · '))}</span></td>
                <td style="max-width:320px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc((o.items || []).map(i => `${Number(i.quantity) > 1 ? i.quantity + ' × ' : ''}${i.name}`).join(', ') || o.productName || '–')}</td>
                <td class="n">${eur(orderTotal(o), 2)}${lekPaid(o) ? `<span class="muted" style="display:block;font-size:11.5px" title="The customer pays in Lek">${lekText(lekPaid(o))}</span>` : ''}</td>
                <td class="muted">${esc(sourceOf(o))}</td>
                <td><span class="chip ${CHIP[o.status || 'Ordered'] ?? ''}">${esc(o.status || 'Ordered')}</span>${checkChip(o, orders)}${o.receiptSaleId || o._receipt ? ` <span class="chip" title="Rung through easyPOS: counted once, with its receipt">${icon('receipt_long')}</span>` : ''}</td></tr>`).join('')
            || '<tr><td colspan="6" class="muted" style="padding:18px">No orders match.</td></tr>';
    };
    draw();
    ctx.body.querySelector('#on-q').addEventListener('input', e => { on.q = e.target.value; draw(); });
    ctx.body.querySelector('#on-f').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { on.filter = b.dataset.f; draw(); } });
    const mp = ctx.body.querySelector('#on-maybe');
    if (mp) mp.addEventListener('click', async e => {
        const same = e.target.closest('[data-same]'), not = e.target.closest('[data-notsame]');
        const x = maybe[Number((same || not || {}).dataset ? (same || not).dataset.same || (same || not).dataset.notsame : -1)];
        if (!x) return;
        (same || not).disabled = true;
        try {
            if (same) { await linkReceipt(ctx.model, x.order, x.sale); toast(`${who(x.order) || 'Order'} and its receipt now count once`); }
            else { await notSamePair(x.order._id, x.sale._id); toast('Kept as two separate sales'); }
            await ctx.reload();
        } catch (err) { (same || not).disabled = false; toast(`Couldn't save: ${err.message}`, { bad: true }); }
    });
    const cp = ctx.body.querySelector('#on-courier');
    if (cp) cp.addEventListener('click', async e => {
        const b = e.target.closest('[data-paid]'); if (!b) return;
        const o = ctx.model.orders.find(x => x._id === b.dataset.paid); if (!o) return;
        b.disabled = true;
        try {
            const logNow = [{ status: 'Paid', timestamp: new Date() }, ...(o.activityLog && o.activityLog.length ? o.activityLog : [{ status: 'Order Placed', timestamp: o.timestamp || new Date() }])];
            await updateDoc(doc(db, 'onlineOrders', o._id), { status: 'Paid', activityLog: logNow });
            toast(`${who(o) || 'Order'} marked Paid – ${lekPaid(o) ? `${lekText(lekPaid(o))} (€${money2(orderTotal(o))})` : '€' + money2(orderTotal(o))} in`);
            await ctx.reload();
        } catch (x) { b.disabled = false; toast(`Couldn't save: ${x.message}`, { bad: true }); }
    });
    const openRow = e => { const tr = e.target.closest('tr[data-id]'); if (tr) orderDetail(ctx, ctx.model.orders.find(o => o._id === tr.dataset.id)); };
    ctx.body.querySelector('#on-body').addEventListener('click', openRow);
    ctx.body.querySelector('#on-body').addEventListener('keydown', e => { if (e.key === 'Enter') openRow(e); });
    // Deep link: ?id= opens that order (Danfos HQ's dispatch bay).
    if (!on.opened) {
        on.opened = true;
        const id = ctx.params.get('id'), o = id && ctx.model.orders.find(x => x._id === id);
        if (o) orderDetail(ctx, o);
    }
}

// ------------------------------------------------------------------ one order

// The bot couldn't place a product and the owner picked the right one: remember the word
// (productAliases), so the bot and the reports match it next time (Finding #84).
async function learnFromCorrection(before, after, products) {
    const a = aliasFromCorrection(before, after);
    const p = a && products.find(x => x._id === a.productId);
    if (!a || !p || !aliasKey(a.text)) return;
    try {
        await setDoc(doc(db, 'productAliases', aliasKey(a.text)), { text: a.text, productId: p._id, productName: p.name, source: 'correction', at: Date.now() });
        toast(`Learned: “${a.text.toLowerCase()}” means ${p.name}`);
    } catch (e) { console.warn('Word not learned', e); }
}

// The easyPOS receipt this order is on (counted once), or the receipts it could be (Finding #87).
function receiptCandidates(o, m) {
    return m.sales.filter(s => !s.isReturn && !s.onlineOrderId && !s._onlineOrder && matchKind({ ...o, status: o.status === 'Paid' ? 'Ordered' : o.status }, s, { orderTime, saleTime }))
        .slice(0, 5);
}
function receiptBox(o, m) {
    const sid = o.receiptSaleId || o._receipt;
    if (sid) {
        const s = m.sales.find(x => x._id === sid);
        return `<section><h3>easyPOS receipt</h3><p style="margin:0">${icon('receipt_long')} ${s ? esc(receiptLabel(s)) : 'linked'} – counted once, as an online sale${o.receiptLinkedBy === 'strong' || o.receiptLinkedBy === 'exact' || o._receipt && !o.receiptSaleId ? ' (linked automatically)' : ''}.</p>
            <button class="btn small ghost" type="button" id="od-unlink" style="margin-top:6px">${icon('link_off')}Not this receipt</button></section>`;
    }
    const c = receiptCandidates(o, m);
    if (!c.length) return '';
    return `<section><h3>easyPOS receipt</h3><p class="muted" style="margin:0 0 6px">If you rang this order through easyPOS, link its receipt so it counts once:</p>
        <div class="lines">${c.map((s, i) => `<div class="line" style="display:flex;align-items:center;gap:8px"><div style="flex:1"><b>${esc(receiptLabel(s))}</b></div>
            <button class="btn small" type="button" data-link="${i}">${icon('link')}This one</button></div>`).join('')}</div></section>`;
}

// What danfosal.com knows about an order from the website: its number there, how it's paid, where the
// buyer came from and the note they wrote at checkout.
function websiteBox(o) {
    if (!o.wooOrderId && o.importedFrom !== 'website') return '';
    const facts = [`Order #${esc(o.wooNumber || o.wooOrderId)}`, o.paymentMethod ? esc(o.paymentMethod) : '',
        lekPaid(o) ? `priced in Lek: the customer pays ${lekText(lekPaid(o))}${Number(o.lekRate) > 0 ? ` (1 € = ${esc(String(o.lekRate))} L)` : ''}` : '',
        o.webVia ? `came via ${esc(o.webVia)}` : '',
        o.importedBy === 'webhook' ? 'arrived by itself' : o.importedFrom === 'website' ? 'brought in by the morning sync' : 'typed in here, linked to the website order'].filter(Boolean);
    return `<section><h3>From danfosal.com</h3><p style="margin:0">${facts.join(' · ')}</p>
        ${o.note ? `<p style="margin:6px 0 0;white-space:pre-wrap"><span class="muted">Customer’s note:</span> ${esc(o.note)}</p>` : ''}</section>`;
}

function checkBox(o, orders) {
    const c = orderChecks(o, orders, orderTime), agreed = agreedPrices(o);
    if (!c.length && !agreed.length) return '';
    return `<section class="panel" style="padding:10px 14px;border-color:#5a4320">
        ${c.length ? `<h3 style="margin:0 0 4px">${icon('warning')} Check before shipping</h3><p style="margin:0">${esc(c.map(x => x.text).join(' · '))}.</p>` : ''}
        ${agreed.length ? `<p class="muted" style="margin:${c.length ? '6px' : '0'} 0 0">Price agreed in the chat: ${agreed.map(a => `${esc(a.name)} €${money2(a.price)} (catalogue €${money2(a.catalogPrice)})`).join(' · ')}</p>` : ''}
    </section>`;
}

// A bot order: the messages it came from, beside the name, phone and address it wrote down, so a
// misread can be caught before shipping (Finding #83). Read from the bot's memory when opened.
async function showOrderChat(box, o) {
    if (!box) return;
    try {
        const snap = await getDoc(doc(db, 'instagramBotChats', String(o.instagramId)));
        const chat = snap.exists() ? snap.data() : null;
        const lines = chat ? orderChat(chat.messages || [], orderTime(o) || Date.now()) : [];
        if (!lines.length) { box.innerHTML = `<h3>From the Instagram chat</h3><p class="empty">${chat && chat.ignored ? 'This chat is marked private.' : 'The bot no longer has these messages.'}</p>`; return; }
        const text = t => withPhones(t).map(x => x.phone ? `<b style="color:var(--ink)">${esc(x.text)}</b>` : esc(x.text)).join('');
        box.innerHTML = `<h3>From the Instagram chat</h3>
            <div class="lines">${lines.map(m => `<div class="line" style="display:block"><span class="muted" style="font-size:11px">${esc(dateTime(m.at))} · ${m.role === 'shop' ? 'You' : 'Customer'}</span>
                <div style="white-space:pre-wrap;${m.role === 'shop' ? 'color:var(--muted)' : ''}">${text(m.text)}</div></div>`).join('')}</div>
            <p class="chart-note">Check the name, phone and address above against what was written. <a href="${esc(chatLink({ _id: String(o.instagramId), username: chat.username || '' }))}" target="_blank" rel="noopener" style="color:var(--violet-2)">Open the chat</a></p>`;
    } catch (e) {
        box.innerHTML = `<h3>From the Instagram chat</h3><p class="empty">Couldn't read the chat: ${esc(e.message)}</p>`;
    }
}

// The order's margin on its goods (delivery fee left out), or why there is none.
function marginText(m, o) {
    if (receiptOf(o)) return '<span class="muted">on its receipt</span>';
    const c = orderCosting(m)(o);
    if (c.cost === null) return '<span style="color:var(--warn)">a cost is unknown</span>';
    return `€${money2(c.goodsNet - c.cost)} · ${c.goodsNet > 0 ? Math.round(100 * (c.goodsNet - c.cost) / c.goodsNet) : 0}%`;
}

export function orderDetail(ctx, o) {
    const status = o.status || 'Ordered';
    const log = (o.activityLog || []).slice().sort((a, b) => toMs(b.timestamp) - toMs(a.timestamp));
    const products = ctx.model.products;
    const { el, close } = openDrawer({
        title: esc(who(o) || 'Online order'),
        sub: `${esc(sourceOf(o))} · ${isNaN(orderTime(o)) ? '' : esc(dateTime(orderTime(o)))}`,
        body: `
            <div class="kv">
                ${lekPaid(o) ? `<div><small>Customer pays</small><b>${lekText(lekPaid(o))}</b></div>` : ''}
                <div><small>Total</small><b>€${money2(orderTotal(o))}</b></div>
                <div><small>Shipping</small><b>${Number(o.shippingFee) ? '€' + money2(o.shippingFee) + (Number(o.lekShipping) > 0 ? ' · ' + lekText(o.lekShipping) : '') : '–'}</b></div>
                <div><small>Stock</small><b>${o.stockDeducted ? '<span class="chip ok">taken</span>' : '<span class="chip">not taken</span>'}</b></div>
                <div><small>Margin</small><b>${marginText(ctx.model, o)}</b></div>
            </div>
            <label class="fld">Status<select id="od-status">${ORDER_STATUSES.map(s => `<option${s === status ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
                <span class="hint" id="od-hint">${o.stockDeducted ? 'Returned or Cancelled puts the items back in stock.' : 'This order never took stock, so changing its status doesn’t change stock.'}</span></label>
            <section><h3>Customer</h3><p style="margin:0">${esc(who(o) || '–')}${phoneOf(o) ? ` · <a href="tel:${esc(phoneOf(o).replace(/\s/g, ''))}">${esc(phoneOf(o))}</a>` : ''}${o.email ? ` · <a href="mailto:${esc(o.email)}">${esc(o.email)}</a>` : ''}</p>
                <p class="empty" style="margin:2px 0 0">${esc(addressOf(o) || 'No address')}</p></section>
            ${websiteBox(o)}
            ${checkBox(o, ctx.model.orders)}
            ${receiptBox(o, ctx.model)}
            ${o.instagramId ? `<section id="od-chat"><h3>From the Instagram chat</h3><p class="empty">Reading the chat…</p></section>` : ''}
            <section><h3>Items</h3><div class="lines">${(o.items || []).map(i => { const p = productFor(products, i); return `
                <div class="line"><div><b>${Number(i.quantity) > 1 ? int(i.quantity) + ' × ' : ''}${esc(i.name)}</b><span>${p ? `${int(Number(p.stock) || 0)} in stock` : 'not in the catalogue'}${realSerial(i.serialNumber) ? ' · S/N ' + esc(realSerial(i.serialNumber)) : ''}</span></div><span class="n">${Number(i.priceLek) > 0 ? `<b>${lekText(Number(i.priceLek) * (Number(i.quantity) || 1))}</b> <span class="muted">€${money2((Number(i.price) || 0) * (Number(i.quantity) || 1))}</span>` : '€' + money2((Number(i.price) || 0) * (Number(i.quantity) || 1))}</span></div>`; }).join('') || '<p class="empty">No items recorded.</p>'}</div></section>
            ${log.length ? `<section><h3>History</h3><div class="lines">${log.map(x => `<div class="line"><div><b>${esc(x.status)}</b><span>${isNaN(toMs(x.timestamp)) ? '' : esc(dateTime(toMs(x.timestamp)))}</span></div></div>`).join('')}</div></section>` : ''}`,
        foot: `<button class="btn primary" type="button" id="od-save">${icon('check')}Save status</button>
            ${!o.stockDeducted && !CLOSED.has(status) && (o.items || []).length ? `<button class="btn" type="button" id="od-take">${icon('inventory_2')}Take from stock</button>` : ''}
            <button class="btn" type="button" id="od-edit">${icon('edit')}Edit</button>
            <button class="btn" type="button" id="od-warranty">${icon('verified')}Warranty</button>
            <button class="btn ghost" type="button" id="od-del" style="margin-left:auto;color:var(--bad)">${icon('delete')}Delete order</button>`
    });

    if (o.instagramId) showOrderChat(el.querySelector('#od-chat'), o);
    // A website order that came in by itself: seen now (clears the Today item).
    if (o.importedFrom === 'website' && !o.seenAt) {
        o.seenAt = Date.now();
        updateDoc(doc(db, 'onlineOrders', o._id), { seenAt: o.seenAt }).catch(e => console.warn('Couldn’t mark the website order seen', e));
    }
    const unlink = el.querySelector('#od-unlink');
    if (unlink) unlink.addEventListener('click', async () => {
        try { await unlinkReceipt(o, o.receiptSaleId || o._receipt); toast('Unlinked – the order and the receipt count as two sales again'); close(); await ctx.reload(); }
        catch (x) { toast(`Couldn't save: ${x.message}`, { bad: true }); }
    });
    const cands = (o.receiptSaleId || o._receipt) ? [] : receiptCandidates(o, ctx.model);
    el.querySelectorAll('[data-link]').forEach(b => b.addEventListener('click', async () => {
        b.disabled = true;
        try { await linkReceipt(ctx.model, o, cands[Number(b.dataset.link)]); toast('Linked – counted once, as an online sale'); close(); await ctx.reload(); }
        catch (x) { b.disabled = false; toast(`Couldn't save: ${x.message}`, { bad: true }); }
    }));

    el.querySelector('#od-save').addEventListener('click', async () => {
        const next = el.querySelector('#od-status').value;
        if (next === status) return close();
        const giveBack = o.stockDeducted && GIVES_BACK.has(next) && !GIVES_BACK.has(status);
        const takeAgain = o.stockDeducted && GIVES_BACK.has(status) && !GIVES_BACK.has(next);
        if (giveBack || takeAgain) {
            const ok = await openModal({ title: `Mark as ${next}?`, confirmLabel: `Mark as ${next}`,
                body: `<p>${giveBack ? 'The items go back into stock' : 'The items are taken from stock again'}: ${(o.items || []).map(i => `${int(i.quantity || 1)} × ${esc(i.name)}`).join(', ')}.</p>` });
            if (!ok) return;
        }
        const batch = writeBatch(db);
        const logNow = [{ status: next, timestamp: new Date() }, ...(o.activityLog && o.activityLog.length ? o.activityLog : [{ status: 'Order Placed', timestamp: o.timestamp || new Date() }])];
        batch.update(doc(db, 'onlineOrders', o._id), { status: next, activityLog: logNow });
        if (giveBack || takeAgain) (o.items || []).forEach(i => { const p = productFor(products, i); if (p) batch.update(doc(db, 'products', p._id), { stock: increment((giveBack ? 1 : -1) * (Number(i.quantity) || 1)) }); });
        try { await batch.commit(); toast(`Order marked ${next}${giveBack ? ', stock restored' : takeAgain ? ', stock taken' : ''}`); close(); await ctx.reload(); }
        catch (x) { toast(`Couldn't save: ${x.message}`, { bad: true }); }
    });
    const take = el.querySelector('#od-take');
    if (take) take.addEventListener('click', async () => {
        const missing = (o.items || []).filter(i => !productFor(products, i));
        const ok = await openModal({ title: 'Take these items from stock?', confirmLabel: 'Take from stock', confirmClass: 'money',
            body: `<p>Online orders recorded before this screen never lowered stock. This takes ${(o.items || []).filter(i => productFor(products, i)).map(i => `${int(i.quantity || 1)} × ${esc(i.name)}`).join(', ')} off stock now.${missing.length ? ` Not in the catalogue, so skipped: ${missing.map(i => esc(i.name)).join(', ')}.` : ''}</p>` });
        if (!ok) return;
        const batch = writeBatch(db);
        (o.items || []).forEach(i => { const p = productFor(products, i); if (p) batch.update(doc(db, 'products', p._id), { stock: increment(-(Number(i.quantity) || 1)) }); });
        batch.update(doc(db, 'onlineOrders', o._id), { stockDeducted: true });
        try { await batch.commit(); toast('Stock updated for this order'); close(); await ctx.reload(); }
        catch (x) { toast(`Couldn't save: ${x.message}`, { bad: true }); }
    });
    el.querySelector('#od-edit').addEventListener('click', () => { close(); orderDrawer(ctx, o); });
    el.querySelector('#od-warranty').addEventListener('click', () => warrantyDialog(ctx, o, { customer: who(o), saleType: 'onlineOrder', coll: 'onlineOrders' }));
    el.querySelector('#od-del').addEventListener('click', async () => {
        const back = o.stockDeducted && !GIVES_BACK.has(status);
        const ok = await openModal({ title: 'Delete this order?', confirmLabel: 'Delete order', confirmClass: 'money',
            body: `<p>${esc(who(o) || 'This order')}, €${money2(orderTotal(o))}. ${back ? 'Its items go back into stock. ' : ''}It disappears from sales, customers and Insights. This can't be undone; for a cancelled order, use the Cancelled status instead.</p>` });
        if (!ok) return;
        const batch = writeBatch(db);
        batch.delete(doc(db, 'onlineOrders', o._id));
        if (back) (o.items || []).forEach(i => { const p = productFor(products, i); if (p) batch.update(doc(db, 'products', p._id), { stock: increment(Number(i.quantity) || 1) }); });
        try { await batch.commit(); toast('Order deleted'); close(); await ctx.reload(); }
        catch (x) { toast(`Couldn't delete: ${x.message}`, { bad: true }); }
    });
}

// ------------------------------------------------------------------ new or edited order

// A new order can arrive with items already chosen - Sell > Instagram opens it that way from a
// question somebody asked the chatbot.
export function openNewOrder(ctx, prefill) { orderDrawer(ctx, null, prefill); }

function orderDrawer(ctx, existing, prefill) {
    const isNew = !existing;
    const o = existing || { clientName: '', telephone: '', address: '', items: (prefill && prefill.items) || [], shippingFee: 0, source: (prefill && prefill.source) || 'Instagram' };
    const products = ctx.model.products;
    let items = (o.items || []).map(i => ({ ...i }));
    const dir = ctx.model._directory || (ctx.model._directory = customerDirectory(ctx.model));
    const { el, close } = openDrawer({
        title: isNew ? 'New online order' : `Edit order · ${esc(who(o))}`,
        sub: isNew ? 'The items are taken from stock when you save.' : o.stockDeducted ? 'Changing items adjusts stock by the difference.' : 'This order never took stock; editing it doesn’t either.',
        body: `<form class="form-grid" id="no" novalidate>
                <label class="fld wide">Customer<input id="no-name" list="no-names" value="${esc(who(o))}" autocomplete="off"></label>
                <datalist id="no-names">${dir.filter(e => e.count > 0 || e.profile).sort((a, b) => (b.last || 0) - (a.last || 0)).slice(0, 600).map(e => `<option value="${esc(e.name)}">`).join('')}</datalist>
                <label class="fld">Phone<input id="no-phone" type="tel" value="${esc(phoneOf(o))}" placeholder="+355 6…"></label>
                <label class="fld">Came from<select id="no-src">${SOURCES.map(s => `<option${(o.source || 'Instagram') === s ? ' selected' : ''}>${s}</option>`).join('')}${o.source && !SOURCES.includes(o.source) ? `<option selected>${esc(o.source)}</option>` : ''}</select></label>
                <label class="fld wide">Delivery address<input id="no-addr" value="${esc(o.address || o.deliveryAddress || '')}"></label>
            </form>
            <section><h3>Items</h3>
                <label class="field-search" style="max-width:none">${icon('search')}<input id="no-q" type="search" placeholder="Add a product: type its name or code" aria-label="Search products"></label>
                <div class="results" id="no-res" style="max-height:200px;overflow:auto"></div>
                <div id="no-items" style="margin-top:8px"></div></section>
            <section><h3>Courier</h3><div id="no-courier"></div></section>
            <div class="form-grid"><label class="fld">Shipping fee (€)<input id="no-ship" type="number" min="0" step="0.01" value="${Number(o.shippingFee) || ''}"></label></div>
            <p class="err" id="no-err" hidden></p>`,
        foot: `<button class="btn primary" type="button" id="no-save">${icon('check')}${isNew ? 'Save order' : 'Save changes'}</button><span class="muted" id="no-total" style="margin-left:auto;font-family:var(--mono)"></span>`
    });
    const name = el.querySelector('#no-name'), phone = el.querySelector('#no-phone'), addr = el.querySelector('#no-addr');
    // What the courier charges for these items to this address (Sell › Courier fee).
    let courier = null;
    name.addEventListener('change', () => { const e = dir.find(x => fold(x.name) === fold(name.value.trim())); if (e) { if (!phone.value) phone.value = e.phone || ''; if (!addr.value) { addr.value = e.address || ''; if (courier) courier.guess(); } } });
    const drawItems = () => {
        el.querySelector('#no-items').innerHTML = items.map((i, n) => { const p = productFor(products, i); return `<div class="cart-line"><div><b>${esc(i.name)}</b><span class="sub">${p ? `${int(Number(p.stock) || 0)} in stock` : 'not in the catalogue'}</span></div>
            <span class="qty"><button type="button" data-d="${n}" aria-label="One less">−</button><span>${int(i.quantity)}</span><button type="button" data-u="${n}" aria-label="One more">+</button></span>
            <input class="inp" type="number" min="0" step="0.01" data-p="${n}" value="${Number(i.price) || 0}" style="width:90px;text-align:right" aria-label="Price each, incl. VAT"></div>`; }).join('') || '<p class="empty">No items yet.</p>';
        el.querySelector('#no-total').textContent = `Items €${money2(itemsTotal(items))}`;
        if (courier) courier.refresh();
    };
    drawItems();
    courier = mountCourier(el.querySelector('#no-courier'), { model: ctx.model, lines: items, address: () => [o.city || '', addr.value],
        onUse: eur => { el.querySelector('#no-ship').value = eur; toast(`Shipping fee set to €${money2(eur)}`); } });
    addr.addEventListener('input', () => courier.guess());
    const q = el.querySelector('#no-q'), res = el.querySelector('#no-res');
    q.addEventListener('input', () => {
        const list = q.value.trim() ? rankProducts(products, q.value, ctx.a.soldUnits, 6) : [];
        res.innerHTML = list.map(p => `<div class="res" data-id="${esc(p._id)}"><div><b>${esc(p.name)}</b><span class="sub">${esc(p.code || '')}</span></div><span class="stk ${Number(p.stock) > 0 ? '' : 'zero'}">${int(Number(p.stock) || 0)} in stock</span><span class="pr">€${money2(p.price)}</span></div>`).join('');
    });
    res.addEventListener('click', e => {
        const r = e.target.closest('[data-id]'); if (!r) return;
        const p = products.find(x => x._id === r.dataset.id);
        const have = items.find(i => i.id === p._id);
        if (have) have.quantity = (Number(have.quantity) || 1) + 1; else items.push({ name: p.name, quantity: 1, price: Number(p.price) || 0, id: p._id });
        q.value = ''; res.innerHTML = ''; q.focus(); drawItems();
    });
    el.querySelector('#no-items').addEventListener('click', e => {
        const d = e.target.closest('[data-d]'), u = e.target.closest('[data-u]');
        if (u) items[Number(u.dataset.u)].quantity = (Number(items[Number(u.dataset.u)].quantity) || 1) + 1;
        if (d) { const i = Number(d.dataset.d); items[i].quantity = (Number(items[i].quantity) || 1) - 1; if (items[i].quantity <= 0) items.splice(i, 1); }
        if (u || d) drawItems();
    });
    el.querySelector('#no-items').addEventListener('change', e => { const p = e.target.closest('[data-p]'); if (p) { items[Number(p.dataset.p)].price = r2(Number(p.value) || 0); drawItems(); } });

    el.querySelector('#no-save').addEventListener('click', async () => {
        const err = el.querySelector('#no-err');
        const fail = m => { err.textContent = m; err.hidden = false; };
        if (!name.value.trim() || WALKIN.test(name.value)) return fail('Enter the customer’s name.');
        if (!items.length) return fail('Add at least one item.');
        const short = items.map(i => ({ i, p: productFor(products, i) })).filter(x => x.p && isNew && (Number(x.p.stock) || 0) < x.i.quantity);
        if (short.length && !await openModal({ title: 'Not enough in stock', confirmLabel: 'Save anyway',
            body: `<p>${short.map(x => `${esc(x.p.name)}: ${int(Number(x.p.stock) || 0)} in stock, ${int(x.i.quantity)} ordered`).join('; ')}. Stock will go below zero until it's corrected.</p>` })) return;
        const data = { clientName: name.value.trim(), telephone: phone.value.trim(), address: addr.value.trim(), items, shippingFee: r2(Number(el.querySelector('#no-ship').value) || 0),
            price: itemsTotal(items), source: el.querySelector('#no-src').value };
        // A correction to an order the bot wrote counts on its report card (Finding #85).
        if (!isNew && o.source === 'Instagram Chatbot') {
            const fields = changedFields(o, data);
            if (fields.length) data.ownerEdits = { at: Date.now(), fields: [...new Set([...((o.ownerEdits && o.ownerEdits.fields) || []), ...fields])] };
        }
        const batch = writeBatch(db);
        const fresh = isNew ? doc(collection(db, 'onlineOrders')) : null;
        if (isNew) {
            const now = new Date();
            batch.set(fresh, { ...data, status: 'Ordered', timestamp: now, activityLog: [{ status: 'Ordered', timestamp: now }], stockDeducted: true });
            items.forEach(i => { const p = productFor(products, i); if (p) batch.update(doc(db, 'products', p._id), { stock: increment(-(Number(i.quantity) || 1)) }); });
        } else {
            batch.update(doc(db, 'onlineOrders', o._id), data);
            // Stock follows the difference in quantities, only for orders that took stock.
            if (o.stockDeducted && !GIVES_BACK.has(o.status)) {
                const delta = new Map();
                (o.items || []).forEach(i => { const p = productFor(products, i); if (p) delta.set(p._id, (delta.get(p._id) || 0) + (Number(i.quantity) || 1)); });
                items.forEach(i => { const p = productFor(products, i); if (p) delta.set(p._id, (delta.get(p._id) || 0) - (Number(i.quantity) || 1)); });
                delta.forEach((d, id) => { if (d) batch.update(doc(db, 'products', id), { stock: increment(d) }); });
            }
        }
        const btn = el.querySelector('#no-save'); btn.disabled = true;
        try {
            await batch.commit();
            toast(isNew ? `Order saved for ${data.clientName}, stock updated` : 'Order updated');
            if (!isNew && o.source === 'Instagram Chatbot') await learnFromCorrection(o.items || [], items, products);
            // Whoever opened this drawer may need to know which order it became.
            if (fresh && prefill && typeof prefill.onSaved === 'function') await prefill.onSaved(fresh.id);
            close(); await ctx.reload();
        }
        catch (x) { btn.disabled = false; fail(`Couldn't save: ${x.message}`); }
    });
}
