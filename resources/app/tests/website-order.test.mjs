// Website orders -> online orders (functions/website-order.js, 2 Dec 2026): the webhook's and the
// morning sync's shared rules. Made-up orders and people.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const wo = require('../functions/website-order.js');

const NOW = Date.parse('2026-12-02T10:00:00Z');
const products = [
    { _id: 'se4', code: '1.081-150.0', name: 'SE 4', stock: 2 },
    { _id: 'wd3', code: '1.628-104.0', name: 'WD 3 V-15/4/20', stock: 0 },
    { _id: 'rm', code: '6.295-771.0', name: 'RM 519 1L', stock: 5 }
];

// A WooCommerce REST order as the webhook sends it.
const wooOrder = (over = {}) => ({
    id: 17400, number: '17400', status: 'processing',
    date_created: '2026-12-02T10:55:00', date_created_gmt: '2026-12-02T09:55:00',
    total: '420.00', shipping_total: '0.00', currency: 'EUR', payment_method_title: 'Para në dorë',
    customer_note: 'Telefononi para se të vini',
    billing: { first_name: 'Arta', last_name: 'Test', address_1: 'Rr. e Kavajës 10', address_2: 'Ap. 4', city: 'Tiranë', phone: '069 123 4567', email: 'arta@example.com' },
    shipping: { first_name: 'Arta', last_name: 'Test', address_1: 'Rr. e Kavajës 10', address_2: 'Ap. 4', city: 'Tiranë' },
    meta_data: [{ key: '_wc_order_attribution_source_type', value: 'organic' }, { key: '_wc_order_attribution_utm_source', value: 'google' }, { key: '_wc_order_attribution_device_type', value: 'Mobile' }],
    line_items: [
        { product_id: 16250, sku: 'SE4-WEB', name: 'Karcher SE 4', quantity: 1, total: '390.00', total_tax: '0.00' },
        { product_id: 16182, sku: '6.295-771.0', name: 'Karcher RM 519 Carpet &amp; Upholstery 1L', quantity: 2, total: '30.00', total_tax: '0.00' },
        { product_id: 99999, sku: '', name: 'Dhuratë', quantity: 1, total: '0', total_tax: '0' }
    ],
    ...over
});
const LINKS = { 16250: '1.081-150.0' };   // AI Commerce link for the SE 4; the RM 519 matches by its SKU

test('the signature WooCommerce sends: base64 HMAC-SHA256 of the raw body', () => {
    const body = Buffer.from('{"id":1}');
    const sig = createHmac('sha256', 's3cret').update(body).digest('base64');
    assert.equal(wo.verifyWooSignature(body, sig, 's3cret'), true);
    assert.equal(wo.verifyWooSignature(body, sig, 'other'), false);
    assert.equal(wo.verifyWooSignature(Buffer.from('{"id":2}'), sig, 's3cret'), false);
    assert.equal(wo.verifyWooSignature(body, '', 's3cret'), false);
    assert.equal(wo.verifyWooSignature(body, sig, ''), false, 'no secret set: nothing passes');
});

test('a WooCommerce order read like AI Commerce reads it: name, email, full address, link or SKU, UTC time, where they came from', () => {
    const w = wo.fromWoo(wooOrder(), LINKS);
    assert.equal(w.customer_name, 'Arta Test');
    assert.equal(w.email, 'arta@example.com');
    assert.equal(w.address, 'Rr. e Kavajës 10, Ap. 4');
    assert.equal(w.city, 'Tiranë');
    assert.equal(w.via, 'google · Mobile');
    assert.deepEqual(w.items.map(i => i.code), ['1.081-150.0', '6.295-771.0', null]);
    assert.equal(w.items[1].name, 'Karcher RM 519 Carpet & Upholstery 1L');
    assert.equal(wo.orderTimeOf(w), Date.parse('2026-12-02T09:55:00Z'));
});

test('a new website order: every detail filled in, Ordered, its items taken from stock', () => {
    const plan = wo.planWebOrder(wo.fromWoo(wooOrder(), LINKS), { products, now: NOW, by: 'webhook', maxAgeDays: 3 });
    assert.equal(plan.kind, 'create');
    assert.equal(plan.id, 'web-17400');
    const d = plan.data;
    assert.equal(d.status, 'Ordered', 'WooCommerce "processing" is a placed order: Ordered here');
    assert.deepEqual([d.clientName, d.telephone, d.email, d.address, d.city], ['Arta Test', '069 123 4567', 'arta@example.com', 'Rr. e Kavajës 10, Ap. 4', 'Tiranë']);
    assert.deepEqual([d.source, d.paymentMethod, d.note, d.webVia, d.wooNumber, d.importedBy], ['Web', 'Para në dorë', 'Telefononi para se të vini', 'google · Mobile', '17400', 'webhook']);
    assert.deepEqual(d.items, [
        { name: 'SE 4', quantity: 1, price: 390, id: 'se4', productId: 'se4' },
        { name: 'RM 519 1L', quantity: 2, price: 15, id: 'rm', productId: 'rm' },
        { name: 'Dhuratë', quantity: 1, price: 0 }
    ]);
    assert.equal(d.total, 420);
    assert.equal(d.price, 420);
    assert.equal(d.stockDeducted, true);
    assert.deepEqual(plan.stock, [{ productId: 'se4', delta: -1 }, { productId: 'rm', delta: -2 }], 'the gift is not a shop product: no stock line');
});

test('not brought in: checkout drafts, and (webhook) orders placed days ago that were only edited now', () => {
    assert.equal(wo.planWebOrder(wo.fromWoo(wooOrder({ status: 'checkout-draft' })), { products, now: NOW }).kind, 'skip');
    const old = wo.fromWoo(wooOrder({ date_created_gmt: '2026-08-18T09:37:00' }), LINKS);
    assert.equal(wo.planWebOrder(old, { products, now: NOW, maxAgeDays: 3 }).kind, 'skip');
    assert.equal(wo.planWebOrder(old, { products, now: NOW }).kind, 'create', 'the morning sync (45-day window) still catches a missed one');
});

test('already typed in by hand (same phone, within 4 days): linked, not added twice, no stock taken again', () => {
    const typed = { _id: 'abc', clientName: 'Arta T.', telephone: '+355 69 123 4567', timestamp: new Date('2026-12-02T12:00:00Z'), stockDeducted: true };
    const plan = wo.planWebOrder(wo.fromWoo(wooOrder(), LINKS), { products, now: NOW, handTyped: [typed] });
    assert.equal(plan.kind, 'link');
    assert.equal(plan.id, 'abc');
    assert.deepEqual(plan.fields, { wooOrderId: 17400, wooNumber: '17400', wooStatus: 'processing', email: 'arta@example.com', webVia: 'google · Mobile' });
    assert.deepEqual(plan.stock, []);
});

test('status changes on the website: cancelled gives the stock back, completed is Paid, never back from Shipped', () => {
    const known = { _id: 'web-17400', status: 'Ordered', wooStatus: 'processing', stockDeducted: true, activityLog: [],
        items: [{ name: 'SE 4', quantity: 1, id: 'se4' }, { name: 'RM 519 1L', quantity: 2, id: 'rm' }, { name: 'Dhuratë', quantity: 1 }] };
    const w = s => wo.fromWoo(wooOrder({ status: s }), LINKS);
    assert.equal(wo.planWebOrder(w('processing'), { existing: known, now: NOW }).kind, 'none');
    const cancelled = wo.planWebOrder(w('cancelled'), { existing: known, now: NOW });
    assert.equal(cancelled.fields.status, 'Cancelled');
    assert.deepEqual(cancelled.stock, [{ productId: 'se4', delta: 1 }, { productId: 'rm', delta: 2 }]);
    assert.deepEqual(wo.planWebOrder(w('cancelled'), { existing: { ...known, stockDeducted: false }, now: NOW }).stock, [], 'took no stock (receipt linked): gives none back');
    const back = wo.planWebOrder(w('processing'), { existing: { ...known, status: 'Cancelled', wooStatus: 'cancelled' }, now: NOW });
    assert.deepEqual([back.fields.status, back.stock], ['Ordered', [{ productId: 'se4', delta: -1 }, { productId: 'rm', delta: -2 }]]);
    assert.equal(wo.planWebOrder(w('completed'), { existing: known, now: NOW }).fields.status, 'Paid');
    const shipped = wo.planWebOrder(w('on-hold'), { existing: { ...known, status: 'Shipped' }, now: NOW });
    assert.deepEqual(shipped.fields, { wooStatus: 'on-hold' }, 'WooCommerce on-hold does not pull a shipped order back');
});

// A tiny stand-in for Firestore: enough for applyWebOrder's transaction.
function fakeDb(seed = {}) {
    const store = new Map(Object.entries(seed));
    const ref = (coll, id) => ({ kind: 'doc', coll, id, path: `${coll}/${id}` });
    const query = (coll, filters = [], lim = Infinity) => ({
        kind: 'query', coll, filters, lim,
        where: (f, op, v) => query(coll, [...filters, [f, op, v]], lim),
        limit: n => query(coll, filters, n)
    });
    const val = v => v instanceof Date ? v.getTime() : v;
    const ok = (d, [f, op, v]) => op === '==' ? d[f] === v : op === '>=' ? val(d[f]) >= val(v) : op === '<=' ? val(d[f]) <= val(v) : false;
    const snapOf = r => ({ id: r.id, exists: store.has(r.path), data: () => store.get(r.path) });
    return {
        store,
        collection: coll => ({ doc: id => ref(coll, id), where: (f, op, v) => query(coll).where(f, op, v) }),
        async runTransaction(fn) {
            const writes = [];
            const tx = {
                async get(r) {
                    if (r.kind === 'doc') return snapOf(r);
                    const docs = [...store].filter(([p, d]) => p.startsWith(r.coll + '/') && r.filters.every(f => ok(d, f))).slice(0, r.lim)
                        .map(([p, d]) => ({ id: p.split('/')[1], data: () => d }));
                    return { empty: !docs.length, docs };
                },
                create: (r, d) => writes.push(() => { if (store.has(r.path)) throw new Error('exists'); store.set(r.path, { ...d }); }),
                set: (r, d) => writes.push(() => store.set(r.path, { ...(store.get(r.path) || {}), ...d })),
                update: (r, d) => writes.push(() => {
                    if (!store.has(r.path)) throw new Error('no doc ' + r.path);
                    const cur = { ...store.get(r.path) };
                    for (const [k, v] of Object.entries(d)) cur[k] = v && v.__inc !== undefined ? (Number(cur[k]) || 0) + v.__inc : v;
                    store.set(r.path, cur);
                })
            };
            const out = await fn(tx);
            writes.forEach(w => w());
            return out;
        }
    };
}
const FieldValue = { increment: n => ({ __inc: n }) };

test('written once: the webhook twice, then the morning sync - one order, stock taken once; a cancellation puts it back', async () => {
    const db = fakeDb({ 'products/se4': { stock: 2 }, 'products/rm': { stock: 5 }, 'products/wd3': { stock: 0 } });
    const w = wo.fromWoo(wooOrder(), LINKS);
    const first = await wo.applyWebOrder(db, FieldValue, w, { products, by: 'webhook', maxAgeDays: 3, now: NOW });
    const again = await wo.applyWebOrder(db, FieldValue, w, { products, by: 'webhook', maxAgeDays: 3, now: NOW });
    const sync = await wo.applyWebOrder(db, FieldValue, w, { products, by: 'sync', now: NOW });
    assert.deepEqual([first.kind, again.kind, sync.kind], ['create', 'none', 'none']);
    assert.equal(db.store.get('products/se4').stock, 1);
    assert.equal(db.store.get('products/rm').stock, 3);
    assert.equal(db.store.get('onlineOrders/web-17400').status, 'Ordered');
    await wo.applyWebOrder(db, FieldValue, wo.fromWoo(wooOrder({ status: 'cancelled' }), LINKS), { products, by: 'webhook', now: NOW });
    assert.equal(db.store.get('onlineOrders/web-17400').status, 'Cancelled');
    assert.equal(db.store.get('products/se4').stock, 2);
    assert.equal(db.store.get('products/rm').stock, 5);
});

test('a website order typed in by hand earlier is found by its WooCommerce id and only follows the status', async () => {
    const db = fakeDb({ 'products/se4': { stock: 1 }, 'onlineOrders/typed1': { clientName: 'Arta Test', wooOrderId: 17400, wooStatus: 'processing', status: 'Shipped', stockDeducted: true, items: [{ name: 'SE 4', quantity: 1, id: 'se4' }] } });
    const plan = await wo.applyWebOrder(db, FieldValue, wo.fromWoo(wooOrder({ status: 'completed' }), LINKS), { products, now: NOW });
    assert.deepEqual([plan.kind, plan.id, plan.fields.status], ['update', 'typed1', 'Paid']);
    assert.equal(db.store.has('onlineOrders/web-17400'), false);
    assert.equal(db.store.get('products/se4').stock, 1);
});

// 3 Dec 2026: an order the website took in Lek (danfos-lek-price 1.3.0 puts danfos_lek on the order JSON).
const lekOrder = (over = {}) => wooOrder({
    line_items: [
        { id: 501, product_id: 16250, sku: 'SE4-WEB', name: 'Karcher SE 4', quantity: 1, total: '334.00', total_tax: '0.00' },
        { id: 502, product_id: 16182, sku: '6.295-771.0', name: 'Karcher RM 519 Carpet &amp; Upholstery 1L', quantity: 2, total: '26.00', total_tax: '0.00' }
    ],
    total: '360.00',
    danfos_lek: { total: 32400, subtotal: 32400, shipping: 0, fees: 0, discount: 0, rate: 89.72, lines: [{ id: 501, product_id: 16250, quantity: 1, unit: 30000 }, { id: 502, product_id: 16182, quantity: 2, unit: 1200 }] },
    ...over
});

test('Lek: what the customer pays reaches the order - total, rate and each line, euros unchanged', () => {
    const w = wo.fromWoo(lekOrder(), LINKS);
    assert.deepEqual(w.lek, { total: 32400, shipping: 0, rate: 89.72 });
    assert.deepEqual(w.items.map(i => i.lek_unit), [30000, 1200]);
    const d = wo.planWebOrder(w, { products, now: NOW, by: 'webhook', maxAgeDays: 3 }).data;
    assert.deepEqual([d.lekTotal, d.lekShipping, d.lekRate, d.total], [32400, 0, 89.72, 360]);
    assert.deepEqual(d.items.map(i => [i.name, i.price, i.priceLek]), [['SE 4', 334, 30000], ['RM 519 1L', 13, 1200]]);
});

test('Lek: older order JSON (only the order meta) still gives the total; an order in euros gets no Lek fields', () => {
    const metaOnly = wooOrder({ meta_data: [...wooOrder().meta_data, { key: '_danfos_lek_total', value: '37700' }, { key: '_danfos_lek_rate', value: '89.72' }] });
    const w = wo.fromWoo(metaOnly, LINKS);
    assert.deepEqual(w.lek, { total: 37700, shipping: 0, rate: 89.72 });
    assert.deepEqual(w.items.map(i => i.lek_unit), [null, null, null]);
    const d = wo.planWebOrder(w, { products, now: NOW }).data;
    assert.equal(d.lekTotal, 37700);
    assert.equal('priceLek' in d.items[0], false);
    const euro = wo.planWebOrder(wo.fromWoo(wooOrder(), LINKS), { products, now: NOW }).data;
    assert.equal('lekTotal' in euro, false);
    assert.equal(wo.fromWoo(wooOrder(), LINKS).lek, null);
});

test('Lek: an order already in Danfosal without it gets it on the next delivery, once; a typed order linked gets it too', () => {
    const known = { _id: 'web-17400', status: 'Ordered', wooStatus: 'processing', stockDeducted: true, activityLog: [], items: [] };
    const same = wo.planWebOrder(wo.fromWoo(lekOrder(), LINKS), { existing: known, now: NOW });
    assert.deepEqual([same.kind, same.fields, same.stock], ['update', { lekTotal: 32400, lekShipping: 0, lekRate: 89.72 }, []]);
    assert.equal(wo.planWebOrder(wo.fromWoo(lekOrder(), LINKS), { existing: { ...known, lekTotal: 32400 }, now: NOW }).kind, 'none');
    const paid = wo.planWebOrder(wo.fromWoo(lekOrder({ status: 'completed' }), LINKS), { existing: known, now: NOW });
    assert.deepEqual([paid.fields.status, paid.fields.lekTotal], ['Paid', 32400]);
    const typed = { _id: 'abc', clientName: 'Arta Test', telephone: '', timestamp: new Date('2026-12-02T12:00:00Z') };
    const link = wo.planWebOrder(wo.fromWoo(lekOrder(), LINKS), { products, now: NOW, handTyped: [typed] });
    assert.deepEqual([link.kind, link.fields.lekTotal], ['link', 32400]);
});
