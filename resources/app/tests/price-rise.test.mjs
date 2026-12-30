// The one-time price rise of 1 January 2027 (tools/price-rise/price-rise.mjs), on made-up products.
import test from 'node:test';
import assert from 'node:assert/strict';
import { isMachine, raiseLek, raiseEuro, planRise, applyRise, undoRise, inWindow } from '../../../tools/price-rise/price-rise.mjs';

const NOW = Date.parse('2026-12-31T20:00:00+01:00');
const GONE = Symbol('delete');
const deleteField = () => GONE;

// A small stand-in for Firestore: a transaction's writes land together, or not at all.
function fakeDb(data) {
    const ref = (c, id) => ({ c, id });
    const snap = (c, id) => ({ id, exists: !!data[c]?.[id], data: () => data[c]?.[id] });
    return {
        data,
        collection: c => ({ c, doc: id => ref(c, id) }),
        async runTransaction(fn) {
            const writes = [];
            const out = await fn({
                get: async r => r.id ? snap(r.c, r.id) : { docs: Object.keys(data[r.c] || {}).map(id => snap(r.c, id)) },
                update: (r, d) => writes.push([r, d, false]),
                create: (r, d) => { if (data[r.c]?.[r.id]) throw new Error('exists'); writes.push([r, d, true]); }
            });
            for (const [r, d] of writes) {
                data[r.c] ??= {};
                const next = { ...data[r.c][r.id], ...d };
                Object.keys(next).forEach(k => next[k] === GONE && delete next[k]);
                data[r.c][r.id] = next;
            }
            return out;
        }
    };
}
const shop = () => fakeDb({
    settings: { exchangeRate: { lekPerEur: 90 } },
    products: {
        a: { name: 'Lek machine', code: '1.513-650.0', priceCurrency: 'ALL', priceLek: 18500, price: 205.56, stock: 3 },
        b: { name: 'Small Lek machine', code: '1.000-001.0', priceCurrency: 'ALL', priceLek: 300, price: 3.33 },
        c: { name: 'Euro machine', code: 'B40', price: 100, priceHistory: [{ price: 100, was: 90, at: 1, why: 'old' }] },
        d: { name: 'No price', code: '1.000-002.0', price: 0 },
        e: { name: 'Bags', code: '2.863-314.0', priceCurrency: 'ALL', priceLek: 1800, price: 20 },
        f: { name: 'Detergent', code: '6.295-847.0', price: 165 },
        g: { name: 'Trolley', code: 'H 1201 0L2KD', price: 468 },
        h: { name: 'WV6', price: 110 }
    }
});

test('rounding: the agreed examples', () => {
    assert.deepEqual([18500, 14500, 300].map(raiseLek), [20000, 15700, 320]);
    assert.equal(raiseEuro(100), 108.1);
    assert.equal(raiseEuro(3), 3.24);
});

test('machines only: accessories, detergents and trolleys keep their price', async () => {
    const db = shop(), { e, f, g } = structuredClone(db.data.products);
    await applyRise(db, { now: NOW });
    assert.deepEqual([db.data.products.e, db.data.products.f, db.data.products.g], [e, f, g]);
    assert.equal(db.data.products.h.price, 118.91);
    assert.equal(isMachine({ name: 'Something new' }), false);
});

test('only inside the window', async () => {
    assert.equal(inWindow(NOW), true);
    for (const t of ['2026-12-29T23:59:00+01:00', '2027-01-16T00:01:00+01:00', '2027-12-31T20:00:00+01:00']) {
        const db = shop();
        await assert.rejects(applyRise(db, { now: Date.parse(t) }), /Not now/);
        assert.equal(db.data.products.c.price, 100);
    }
});

test('a missing rate stops everything', () => assert.throws(() => planRise([{ code: 'B40', priceCurrency: 'ALL', priceLek: 100 }], 0), /rate/));

test('raises once, keeps a backup and the history, never twice', async () => {
    const db = shop();
    const done = await applyRise(db, { now: NOW });
    const { a, b, c, d } = db.data.products;
    assert.equal(done.changes.length, 4);
    assert.deepEqual([a.priceLek, a.price, a.stock, b.priceLek, c.price, d.price], [20000, 222.22, 3, 320, 108.1, 0]);
    assert.equal(c.priceLek, undefined);
    assert.equal(c.priceHistory.length, 2);
    assert.deepEqual([c.priceHistory[1].price, c.priceHistory[1].was], [108.1, 100]);
    assert.equal(a.priceRise.id, '2027-01');
    assert.equal(db.data.dataFixes['price-rise-2027-01'].changes.length, 4);
    await assert.rejects(applyRise(db, { now: NOW }), /Already done/);
    delete db.data.dataFixes['price-rise-2027-01'];                 // even with the backup gone, the marks hold
    assert.equal((await applyRise(db, { now: NOW })).changes.length, 0);
    assert.equal(db.data.products.a.priceLek, 20000);
});

test('undo puts the old prices back, at the new rate, and leaves later changes alone', async () => {
    const db = shop();
    await assert.rejects(undoRise(db, { now: NOW, deleteField }), /Nothing to undo/);
    await applyRise(db, { now: NOW });
    db.data.settings.exchangeRate.lekPerEur = 89;                   // the morning sync moved the rate and the euro price
    db.data.products.a.price = 224.72;
    db.data.products.c.price = 120;                                 // the owner changed this one since
    const { back, left } = await undoRise(db, { now: NOW, deleteField });
    assert.deepEqual([back.length, left.length], [3, 1]);
    assert.deepEqual([db.data.products.a.priceLek, db.data.products.a.price, db.data.products.c.price], [18500, 207.87, 120]);
    assert.equal('priceRise' in db.data.products.a, false);
    await assert.rejects(undoRise(db, { now: NOW, deleteField }), /Already undone/);
});
