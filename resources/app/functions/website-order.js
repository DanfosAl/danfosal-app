// Website orders (danfosal.com, WooCommerce) -> Danfosal's online orders (owner, 2 Dec 2026).
//
// One module for both ways an order comes in:
// - the cloud function websiteOrderWebhook (index.js): WooCommerce sends each order the moment it is
//   placed or changes, signed with a shared secret;
// - the shop PC's morning website sync (tools/website-sync/website-sync.mjs): reads the last 45 days
//   through AI Commerce and catches anything the webhook missed.
// Both write the same record, `onlineOrders/web-<WooCommerce id>`, so an order is never there twice.
//
// A new website order is filled in like one typed by hand, plus what the website knows: name, phone,
// email, address, city, items matched to the shop's products (through AI Commerce's confirmed links,
// else the website SKU), prices, shipping, total, payment method, the customer's note, the website
// order number and where the buyer came from - and, for an order the website took in Lek, what the
// customer pays in Lek (lekTotal, lekShipping, lekRate; each line's priceLek), while the euro figures
// stay what Danfosal counts with. It starts as "Ordered" and TAKES ITS ITEMS FROM STOCK
// (stockDeducted), like a typed order; cancelled or refunded on the website -> the items go back.
// Linking its easyPOS receipt later hands the stock over as for any order (receiptlink.js).
//
// Pure functions (tests: resources/app/tests/website-order.test.mjs) plus applyWebOrder, which writes
// one order and its stock in one Firestore transaction (Admin SDK; db and FieldValue passed in).
'use strict';

const crypto = require('crypto');

// WooCommerce status -> Danfosal status. WooCommerce's "processing" is a placed order nobody has
// prepared yet: Danfosal's "Ordered" ("Processing" here means the easyPOS receipt is printed, and the
// automatic receipt linking only looks at Ordered / Pending orders).
const STATUS_MAP = {
    pending: 'Pending', 'on-hold': 'Pending', processing: 'Ordered', completed: 'Paid',
    cancelled: 'Cancelled', failed: 'Cancelled', refunded: 'Returned'
};
const GIVES_BACK = new Set(['Returned', 'Cancelled']);
const OPEN = new Set(['Ordered', 'Pending']);
const FURTHER = new Set(['Processing', 'Shipped', 'Delivered', 'Paid']);
const DAY = 86400000;
// The webhook creates only orders placed in the last 3 days: opening and saving an old order in
// WooCommerce must not bring it in now (and take stock for a sale long done).
const NEW_ORDER_DAYS = 3;

const r2 = n => Math.round(n * 100) / 100;
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const digits = s => String(s || '').replace(/\D+/g, '').slice(-8);
const codeOf = p => String(p.code || '').trim() || `id:${p._id}`;
const toMs = t => t == null || t === '' ? NaN : typeof t.toMillis === 'function' ? t.toMillis() : typeof t.seconds === 'number' ? t.seconds * 1000
    : t instanceof Date ? t.getTime() : typeof t === 'number' ? (t < 1e12 ? t * 1000 : t) : new Date(t).getTime();
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = s => String(s || '').replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENTITIES[e.toLowerCase()] ?? m))
    .trim();

// WooCommerce signs the raw body: base64(HMAC-SHA256(body, secret)) in X-WC-Webhook-Signature.
function verifyWooSignature(rawBody, signature, secret) {
    if (!secret || !signature) return false;
    const want = crypto.createHmac('sha256', secret).update(rawBody).digest('base64');
    const a = Buffer.from(String(signature)), b = Buffer.from(want);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// When the order was placed. WooCommerce's date_created is the site's local time without a zone;
// date_created_gmt is UTC (the cloud function runs in UTC, the shop PC in Albanian time).
function orderTimeOf(w) {
    if (w.date_created_gmt) return Date.parse(String(w.date_created_gmt).replace(/Z?$/, 'Z'));
    return Date.parse(w.date_created);
}

const joinLine = (...parts) => parts.map(x => String(x || '').trim()).filter(Boolean).join(', ');
const fullName = a => [a.first_name, a.last_name].map(x => String(x || '').trim()).filter(Boolean).join(' ');

// What the customer pays in Lek (3 Dec 2026): when the cart held a Lek-priced product the website shows
// and takes the order in Lek (danfos-lek-price 1.1.0+), saved on the order; 1.3.0 puts it on the order JSON
// as danfos_lek { total, shipping, rate, lines: [{ id, unit }] }. Older JSON: the order meta, no lines.
// -> { total, shipping, rate, units: { line item id: Lek each } } or null (an order in euros).
function lekOf(o) {
    const d = o.danfos_lek && typeof o.danfos_lek === 'object' ? o.danfos_lek : null;
    const meta = k => { const m = (o.meta_data || []).find(x => x && x.key === k); return m ? m.value : null; };
    const total = Math.round(Number(d ? d.total : meta('_danfos_lek_total')) || 0);
    if (total <= 0) return null;
    const units = {};
    ((d && d.lines) || []).forEach(l => { if (l && Number(l.unit) > 0) units[String(l.id)] = Math.round(Number(l.unit)); });
    return { total, shipping: Math.round(Number(d ? d.shipping : meta('_danfos_lek_shipping')) || 0), rate: Number(d ? d.rate : meta('_danfos_lek_rate')) || null, units };
}

// A WooCommerce order as the webhook sends it (REST v3) -> the shape AI Commerce's website_orders
// returns, so both ways in share everything after this. codeByWooId: website product id -> the shop
// product's code, from the AI Commerce links (websiteSync/links, written by the morning sync).
function fromWoo(o, codeByWooId = {}) {
    const b = o.billing || {}, s = o.shipping || {};
    const meta = k => { const m = (o.meta_data || []).find(x => x && x.key === k); return m && m.value != null ? String(m.value) : ''; };
    const via = [meta('_wc_order_attribution_utm_source') || meta('_wc_order_attribution_source_type'), meta('_wc_order_attribution_device_type')]
        .filter(v => v && v !== '(none)').join(' · ');
    const lek = lekOf(o);
    return {
        id: Number(o.id),
        number: String(o.number || o.id || ''),
        status: String(o.status || ''),
        date_created: o.date_created || '',
        date_created_gmt: o.date_created_gmt || '',
        total: Number(o.total) || 0,
        shipping_total: Number(o.shipping_total) || 0,
        currency: String(o.currency || ''),
        payment_method_title: String(o.payment_method_title || ''),
        customer_name: fullName(b) || fullName(s),
        phone: String(b.phone || s.phone || ''),
        email: String(b.email || ''),
        city: String(s.city || b.city || ''),
        address: joinLine(s.address_1, s.address_2) || joinLine(b.address_1, b.address_2),
        customer_note: String(o.customer_note || ''),
        via,
        lek: lek ? { total: lek.total, shipping: lek.shipping, rate: lek.rate } : null,
        items: (o.line_items || []).map(i => ({
            product_id: Number(i.product_id) || 0,
            code: codeByWooId[String(i.product_id)] || (String(i.sku || '').trim() || null),
            name: decode(i.name),
            quantity: Number(i.quantity) || 0,
            total: (Number(i.total) || 0) + (Number(i.total_tax) || 0),
            lek_unit: lek && lek.units[String(i.id)] ? lek.units[String(i.id)] : null
        }))
    };
}

// The Danfosal order fields for what the customer pays in Lek; none for an order in euros.
const lekOrderFields = w => (w && w.lek && Number(w.lek.total) > 0
    ? { lekTotal: Math.round(Number(w.lek.total)), lekShipping: Math.round(Number(w.lek.shipping) || 0), lekRate: Number(w.lek.rate) || null }
    : {});

// The order's lines, matched to the shop's products by code (as for typed orders: name, quantity,
// price each incl. VAT, id).
function orderItems(w, products) {
    const byCode = new Map(products.map(p => [fold(codeOf(p)), p]));
    return (w.items || []).map(i => {
        const p = i.code ? byCode.get(fold(i.code)) : null;
        const quantity = Number(i.quantity) || 1;
        return { name: p ? p.name : decode(i.name), quantity, price: r2((Number(i.total) || 0) / quantity), ...(Number(i.lek_unit) > 0 ? { priceLek: Math.round(Number(i.lek_unit)) } : {}), ...(p ? { id: p._id, productId: p._id } : {}) };
    });
}
const itemProduct = i => i.id || i.productId || null;
const stockMoves = (items, sign) => {
    const byId = new Map();
    (items || []).forEach(i => { const id = itemProduct(i); if (id) byId.set(id, (byId.get(id) || 0) + sign * (Number(i.quantity) || 1)); });
    return [...byId].filter(([, d]) => d).map(([productId, delta]) => ({ productId, delta }));
};

// A website order Danfosal has already (made by the webhook or the sync, or typed by hand and linked):
// follow WooCommerce's status when it changes. WooCommerce's open statuses never move an order back
// from Processing / Shipped / Delivered / Paid; cancelled or refunded give the stock back (only what
// the order took); an order brought back from cancelled takes it again.
function statusUpdate(known, w, now) {
    // An order that came in before its Lek amount reached Danfosal gets it on the next delivery.
    const lekFill = known.lekTotal == null ? lekOrderFields(w) : {};
    if (known.wooStatus === w.status) {
        return Object.keys(lekFill).length
            ? { kind: 'update', id: known._id, number: w.number, fields: lekFill, stock: [], from: known.status || 'Ordered', to: known.status || 'Ordered' }
            : { kind: 'none', id: known._id };
    }
    const fields = { wooStatus: w.status, ...lekFill };
    const prev = known.status || 'Ordered';
    const next = STATUS_MAP[w.status];
    let stock = [];
    if (next && next !== prev && !(OPEN.has(next) && FURTHER.has(prev))) {
        fields.status = next;
        const log = Array.isArray(known.activityLog) ? known.activityLog : [];
        fields.activityLog = [{ status: next, timestamp: new Date(now), by: 'website' }, ...log];
        if (known.stockDeducted) {
            if (GIVES_BACK.has(next) && !GIVES_BACK.has(prev)) stock = stockMoves(known.items, +1);
            else if (GIVES_BACK.has(prev) && !GIVES_BACK.has(next)) stock = stockMoves(known.items, -1);
        }
    }
    return { kind: 'update', id: known._id, number: w.number, fields, stock, from: prev, to: fields.status || prev };
}

// What to do with one website order. ctx: { existing (the Danfosal order with this WooCommerce id, or
// null), handTyped (orders typed by hand around that time), products, now, by ('webhook' | 'sync'),
// maxAgeDays (webhook: NEW_ORDER_DAYS) }.
// -> { kind: 'create' | 'update' | 'link' | 'none' | 'skip', id, data / fields, stock: [{ productId, delta }] }
function planWebOrder(w, ctx) {
    const { existing = null, handTyped = [], products = [], now = Date.now(), by = 'sync', maxAgeDays = 0 } = ctx || {};
    if (existing) return statusUpdate(existing, w, now);
    const status = STATUS_MAP[w.status];
    if (!status) return { kind: 'skip', id: null, why: `website status "${w.status}"` };            // checkout drafts and the like
    const t = orderTimeOf(w);
    if (!Number.isFinite(t)) return { kind: 'skip', id: null, why: 'no order date' };
    if (maxAgeDays && now - t > maxAgeDays * DAY) return { kind: 'skip', id: null, why: `placed more than ${maxAgeDays} days ago` };
    // Typed in by hand already (same name or phone, within 4 days): link it, don't add a second one.
    const same = handTyped.find(o => {
        if (o.wooOrderId) return false;
        const ot = toMs(o.timestamp) || toMs(o.orderDate);
        const nameMatch = fold(o.clientName || o.customerName) && fold(o.clientName || o.customerName) === fold(w.customer_name);
        const phoneMatch = digits(w.phone) && digits(o.telephone || o.phoneNumber) === digits(w.phone);
        return (nameMatch || phoneMatch) && Math.abs(ot - t) < 4 * DAY;
    });
    if (same) {
        const fields = { wooOrderId: w.id, wooNumber: w.number, wooStatus: w.status };
        if (w.email && !same.email) fields.email = w.email;
        if (w.via && !same.webVia) fields.webVia = w.via;
        if (same.lekTotal == null) Object.assign(fields, lekOrderFields(w));
        return { kind: 'link', id: same._id, number: w.number, fields, stock: [] };
    }
    const items = orderItems(w, products);
    const takes = GIVES_BACK.has(status) ? [] : stockMoves(items, -1);
    const placed = new Date(t);
    const data = {
        clientName: w.customer_name || `Porosi web #${w.number}`, telephone: w.phone || '', email: w.email || '',
        address: w.address || '', city: w.city || '',
        items, shippingFee: r2(Number(w.shipping_total) || 0), price: r2(items.reduce((a, i) => a + i.price * i.quantity, 0)),
        total: r2(Number(w.total) || 0), status, source: 'Web', note: w.customer_note || '', paymentMethod: w.payment_method_title || '',
        webVia: w.via || '', ...lekOrderFields(w),
        timestamp: placed, activityLog: [{ status, timestamp: placed, by: 'website' }],
        wooOrderId: w.id, wooNumber: w.number, wooStatus: w.status,
        importedFrom: 'website', importedBy: by, importedAt: new Date(now),
        stockDeducted: takes.length > 0, ...(takes.length ? { stockTakenAt: new Date(now) } : {})
    };
    return { kind: 'create', id: `web-${w.id}`, number: w.number, data, stock: takes };
}

// Writes one website order in one transaction: finds the Danfosal order for it (its own record, or a
// typed one linked earlier), plans, and writes the order and its stock together - so the webhook and
// the morning sync, or two deliveries of one order, can't add it twice or take stock twice.
async function applyWebOrder(db, FieldValue, w, opts = {}) {
    const col = db.collection('onlineOrders');
    const ref = col.doc(`web-${w.id}`);
    const now = opts.now || Date.now();
    return db.runTransaction(async tx => {
        const snap = await tx.get(ref);
        let existing = snap.exists ? { _id: snap.id, ...snap.data() } : null;
        if (!existing) {
            const linked = await tx.get(col.where('wooOrderId', '==', w.id).limit(1));
            if (!linked.empty) existing = { _id: linked.docs[0].id, ...linked.docs[0].data() };
        }
        let handTyped = [];
        const t = orderTimeOf(w);
        if (!existing && Number.isFinite(t)) {
            const near = await tx.get(col.where('timestamp', '>=', new Date(t - 4 * DAY)).where('timestamp', '<=', new Date(t + 4 * DAY)));
            handTyped = near.docs.map(d => ({ _id: d.id, ...d.data() }));
        }
        const plan = planWebOrder(w, { existing, handTyped, products: opts.products || [], now, by: opts.by || 'sync', maxAgeDays: opts.maxAgeDays || 0 });
        if (plan.kind === 'create') tx.create(ref, plan.data);
        else if (plan.kind === 'update') tx.update(col.doc(plan.id), plan.fields);
        else if (plan.kind === 'link') tx.set(col.doc(plan.id), plan.fields, { merge: true });
        (plan.stock || []).forEach(m => tx.update(db.collection('products').doc(m.productId), { stock: FieldValue.increment(m.delta) }));
        return plan;
    });
}

module.exports = { STATUS_MAP, NEW_ORDER_DAYS, verifyWooSignature, orderTimeOf, fromWoo, lekOf, lekOrderFields, orderItems, statusUpdate, planWebOrder, applyWebOrder, fold, codeOf };
