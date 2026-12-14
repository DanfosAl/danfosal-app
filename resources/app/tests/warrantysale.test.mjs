// Checks for warranty sales: a machine sold with a Garanci card before its EasyPOS receipt is printed,
// and joining that sale to its receipt later (www/app/warrantysale.js).
// Run from resources/app: node --test tests/warrantysale.test.mjs
// Every name, number, price and product below is made up. This repository is public.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { saleFromCard, productForRow, shopPrice, saleForInvoice, matchKind, pairWarrantySales, mergeUpdates, coversAll, isWaiting } from '../www/app/warrantysale.js';

const NOW = new Date(2026, 11, 8, 12).getTime();
const H = 3600000, D = 24 * H;
const saleTime = s => s.timestamp;
const products = [
    { _id: 'p-sc', name: 'Test Steam Cleaner 3', code: '1.000-001.0', price: 150, cost: 96, baseCost: 80 },
    { _id: 'p-wd', name: 'Test Wet Dry 3', code: '1.000-002.0', price: 90, priceCurrency: 'ALL', priceLek: 9900, baseCost: 55 },
    { _id: 'p-noz', name: 'Test Foam Nozzle', code: '2.000-003.0', price: 25, baseCost: 12 }
];
const knownIds = new Set(products.map(p => p._id));
const opt = { knownIds, saleTime };

// A warranty sale as Garanci writes it.
const wsale = (id, extra = {}, rows = [{ name: 'Test Steam Cleaner 3', modelCode: '1.000-001.0', serial: 'SN-1', price: 150 }]) => {
    const { sale } = saleFromCard({ rows, products, customerName: 'Test Arben Hoxha', certNo: 'GAR-TEST-1', cardId: 'card-' + id });
    return { _id: id, ...sale, timestamp: NOW, ...extra };
};
// A receipt as the till bridge writes it: matched lines carry the product (and took stock).
const receipt = (id, extra = {}) => ({ _id: id, type: 'easypos', clientName: 'Klient privat', total: 150, timestamp: NOW + 3 * D,
    easypos: { invoiceNumber: '501/2026/dev01' }, items: [{ productId: 'p-sc', code: '1.000-001.0', name: 'TEST STEAM CLEANER 3', quantity: 1, price: 150, cost: 96 }], ...extra });

test('Garanci: the machine is found by its code, else by its exact name; nothing is guessed', () => {
    assert.equal(productForRow({ name: 'whatever', modelCode: '1.000-002.0' }, products)._id, 'p-wd');
    assert.equal(productForRow({ name: 'test foam nozzle' }, products)._id, 'p-noz');
    assert.equal(productForRow({ name: 'Test Steam' }, products), null, 'part of a name is not enough');
    assert.equal(productForRow({ name: 'A machine not in Stock yet' }, products), null);
});

test('Garanci: the price filled in is the shop price, in Lek for a product priced in Lek', () => {
    assert.deepEqual(shopPrice(products[0]), { price: 150, currency: 'EUR' });
    assert.deepEqual(shopPrice(products[1]), { price: 9900, currency: 'ALL' });
    assert.deepEqual(shopPrice(null), { price: 0, currency: 'EUR' });
});

test('Garanci: the sale behind a card - machines linked, prices, serials, stock, waiting for its receipt', () => {
    const { sale, stock } = saleFromCard({
        rows: [
            { name: 'Test Wet Dry 3', modelCode: '1.000-002.0', serial: 'WD-9', price: 9900, currency: 'ALL' },
            { name: 'Test Foam Nozzle', modelCode: '', serial: '', price: 25 },
            { name: 'A machine not in Stock yet', modelCode: 'X-1', serial: 'NEW-1', price: 300 }
        ], products, customerName: 'Test Arben Hoxha', customerId: 'cust-1', certNo: 'GAR-TEST-2', cardId: 'card-2', invoiceNumber: '777/2026/dev01', lekPerEur: 99
    });
    assert.equal(sale.type, 'store');
    assert.equal(sale.source, 'warranty');
    assert.equal(sale.items.length, 3);
    assert.deepEqual(sale.items.map(i => i.productId), ['p-wd', 'p-noz', null]);
    assert.equal(sale.items[0].price, 100, '9,900 L at 99 L/€');
    assert.equal(sale.items[0].priceLek, 9900);
    assert.equal(sale.items[0].serialNumber, 'WD-9');
    assert.equal(sale.items[0].netCost, 55);
    assert.equal(sale.items[2].name, 'A machine not in Stock yet');
    assert.equal(sale.items[2].code, 'X-1');
    assert.equal(sale.total, 425);
    assert.deepEqual(sale.lek, { total: 9900, rate: 99 });
    assert.equal(sale.customerId, 'cust-1');
    assert.deepEqual(sale.warrantySale, { status: 'waiting', certNo: 'GAR-TEST-2', cardId: 'card-2', recordedAt: sale.warrantySale.recordedAt, invoiceNumber: '777/2026' });
    assert.ok(isWaiting(sale));
    assert.deepEqual(stock, [{ productId: 'p-wd', qty: 1 }, { productId: 'p-noz', qty: 1 }], 'only machines in Stock leave it');
    assert.throws(() => saleFromCard({ rows: [{ name: 'x', price: 100, currency: 'ALL' }], products }), /exchange rate/);
});

test('Garanci: a typed receipt number Danfosal already has means that sale, not a new one', () => {
    const sales = [receipt('r1'), receipt('r2', { easypos: { invoiceNumber: '502/2026/dev01' } }), { _id: 'm1', invoiceNumber: '12/2026', items: [] }];
    assert.equal(saleForInvoice(sales, '501/2026')._id, 'r1');
    assert.equal(saleForInvoice(sales, ' 12/2026 ')._id, 'm1');
    assert.equal(saleForInvoice(sales, '999/2026'), null);
    assert.equal(saleForInvoice(sales, ''), null);
});

test('which receipt can be whose', () => {
    const w = wsale('w');
    assert.equal(matchKind(w, receipt('r'), opt), 'line', 'walk-in receipt, same machine');
    assert.equal(matchKind(w, receipt('r', { clientName: 'test arben hoxhá' }), opt), 'name');
    assert.equal(matchKind(w, receipt('r', { clientName: 'Someone Else Entirely' }), opt), 'other', 'someone else\'s name: only a question');
    assert.equal(matchKind(wsale('w', { warrantySale: { status: 'waiting', invoiceNumber: '501/2026' } }), receipt('r', { items: [] }), opt), 'number');
    assert.equal(matchKind(w, receipt('r', { timestamp: NOW + 46 * D }), opt), null, 'too late');
    assert.equal(matchKind(w, receipt('r', { timestamp: NOW - 2 * D }), opt), null, 'before the sale');
    assert.equal(matchKind(w, receipt('r', { items: [{ productId: 'p-noz', name: 'TEST FOAM NOZZLE', quantity: 1 }] }), opt), null, 'another product');
    assert.equal(matchKind(w, receipt('r', { onlineOrderId: 'o1' }), opt), null, 'an online order\'s receipt');
    assert.equal(matchKind(w, receipt('r'), { ...opt, hasCard: () => true }), null, 'sold with a card of its own');
    assert.equal(matchKind(w, receipt('r', { isReturn: true }), opt), null);
    assert.equal(matchKind({ ...w, warrantySale: { status: 'linked' } }, receipt('r'), opt), null, 'already joined');
    // the till didn't know the machine: the code or the name decides
    assert.equal(matchKind(w, receipt('r', { items: [{ productId: 'easypos-x', name: 'STEAM CLEANER', code: '1.000-001.0', quantity: 1 }] }), opt), 'line');
    assert.equal(matchKind(w, receipt('r', { items: [{ productId: 'easypos-x', name: 'Test Steam Cleaner 3 EU', quantity: 1 }] }), opt), 'line');
});

test('joined by itself only when nothing else could be meant', () => {
    const one = pairWarrantySales([wsale('w'), receipt('r')], { ...opt, now: NOW });
    assert.deepEqual(one.pairs.map(p => [p.w._id, p.r._id, p.how]), [['w', 'r', 'only']]);
    // two walk-in receipts for the same machine: a question, not a guess
    const two = pairWarrantySales([wsale('w'), receipt('r1'), receipt('r2', { timestamp: NOW + 4 * D })], { ...opt, now: NOW });
    assert.equal(two.pairs.length, 0);
    assert.equal(two.suggestions.length, 2);
    // ... unless one carries the customer's name
    const named = pairWarrantySales([wsale('w'), receipt('r1'), receipt('r2', { clientName: 'Test Arben Hoxha' })], { ...opt, now: NOW });
    assert.deepEqual(named.pairs.map(p => [p.r._id, p.how]), [['r2', 'name']]);
    assert.equal(named.suggestions.length, 0, 'the other receipt is someone else\'s sale');
    // someone else's name: asked, never joined by itself
    const other = pairWarrantySales([wsale('w'), receipt('r', { clientName: 'Someone Else Entirely' })], { ...opt, now: NOW });
    assert.equal(other.pairs.length, 0);
    assert.equal(other.suggestions.length, 1);
    // "not the same" is remembered
    const no = pairWarrantySales([wsale('w'), receipt('r')], { ...opt, now: NOW, notSame: new Set(['w|r']) });
    assert.equal(no.pairs.length + no.suggestions.length, 0);
    // a receipt with only one of the two machines: asked
    const w2 = wsale('w2', {}, [{ name: 'Test Steam Cleaner 3', modelCode: '1.000-001.0', price: 150 }, { name: 'Test Foam Nozzle', modelCode: '2.000-003.0', price: 25 }]);
    assert.equal(coversAll(w2, receipt('r'), knownIds), false);
    const part = pairWarrantySales([w2, receipt('r')], { ...opt, now: NOW });
    assert.equal(part.pairs.length, 0);
    assert.equal(part.suggestions.length, 1);
    // ... but the one receipt with both machines joins by itself, even with a receipt for one of them around
    const full = receipt('r-full', { total: 175, items: [...receipt('r').items, { productId: 'p-noz', name: 'TEST FOAM NOZZLE', quantity: 1, price: 25 }] });
    const both = pairWarrantySales([w2, receipt('r'), full], { ...opt, now: NOW });
    assert.deepEqual(both.pairs.map(p => [p.w._id, p.r._id, p.how]), [['w2', 'r-full', 'only']]);
    assert.equal(both.suggestions.length, 0);
    // a receipt with a cleaner and a vacuum is the two-machine sale's, not the one-vacuum sale's
    const pair = wsale('pair', {}, [{ name: 'Test Steam Cleaner 3', modelCode: '1.000-001.0', price: 150 }, { name: 'Test Wet Dry 3', modelCode: '1.000-002.0', price: 90 }]);
    const vac = wsale('vac', { clientName: 'Test Other Person' }, [{ name: 'Test Wet Dry 3', modelCode: '1.000-002.0', price: 90 }]);
    const r2m = receipt('r2m', { total: 240, items: [...receipt('r').items, { productId: 'p-wd', name: 'TEST WET DRY 3', quantity: 1, price: 90 }] });
    const ex = pairWarrantySales([pair, vac, r2m], { ...opt, now: NOW });
    assert.deepEqual(ex.pairs.map(p => [p.w._id, p.r._id]), [['pair', 'r2m']]);
    assert.equal(ex.suggestions.length, 0, 'the vacuum sale keeps waiting for its own receipt');
    // nothing waits: nothing to do, old receipts never looked at
    assert.deepEqual(pairWarrantySales([receipt('r')], { ...opt, now: NOW }), { pairs: [], suggestions: [] });
});

test('joining: the receipt becomes the sale, with the serials, the card, the day it was sold; stock taken twice comes back once', () => {
    const w = wsale('w', { customerId: 'cust-1' });
    const card = { _id: 'card-w', invoiceNumber: '', items: [{ name: 'Test Steam Cleaner 3', modelCode: '1.000-001.0', serialNumber: 'SN-1', sourceItemIndex: 0 }] };
    const r = receipt('r', { items: [{ productId: 'easypos-bag', name: 'PAPER BAG', quantity: 1, price: 1 }, ...receipt('r').items] });
    const u = mergeUpdates(w, r, { knownIds, card, now: NOW + 3 * D, how: 'only' });
    assert.equal(u.receipt.items[1].serialNumber, 'SN-1');
    assert.equal(u.receipt.items[0].serialNumber, undefined);
    assert.equal(u.receipt.timestamp, NOW, 'counted on the day it was sold');
    assert.equal(u.receipt.warrantySale.receiptAt, NOW + 3 * D);
    assert.equal(u.receipt.warrantySale.status, 'linked');
    assert.equal(u.receipt.warrantySale.recordedSaleId, 'w');
    assert.equal(u.receipt.clientName, 'Test Arben Hoxha', 'the walk-in receipt gets the card\'s customer');
    assert.equal(u.receipt.customerId, 'cust-1');
    assert.equal(u.warranty, null, 'the warranty sale is deleted');
    assert.deepEqual(u.card, { saleId: 'r', saleType: 'storeSale', invoiceNumber: '501/2026', items: [{ ...card.items[0], sourceItemIndex: 1 }] });
    assert.deepEqual(u.stockBack, [{ productId: 'p-sc', qty: 1 }]);
    // a receipt in a customer's own name keeps it
    assert.equal(mergeUpdates(w, receipt('r', { clientName: 'Test Company Sh.p.k' }), { knownIds }).receipt.clientName, undefined);
});

test('joining: a machine the till didn\'t know gets the product from the warranty sale (stock was taken once, by Garanci)', () => {
    const r = receipt('r', { items: [{ productId: 'easypos-steam-cleaner', code: '1.000-001.0', name: 'STEAM CLEANER', quantity: 1, price: 150, cost: 0 }] });
    const u = mergeUpdates(wsale('w'), r, { knownIds });
    assert.equal(u.receipt.items[0].costProductId, 'p-sc');
    assert.equal(u.receipt.items[0].netCost, 80);
    assert.deepEqual(u.stockBack, [], 'only one side took it');
});

test('joining: two machines of one model on one receipt line; a machine the receipt lacks keeps waiting', () => {
    const rows = [{ name: 'Test Steam Cleaner 3', modelCode: '1.000-001.0', serial: 'SN-1', price: 150 }, { name: 'Test Steam Cleaner 3', modelCode: '1.000-001.0', serial: 'SN-2', price: 150 },
        { name: 'Test Foam Nozzle', modelCode: '2.000-003.0', price: 25 }];
    const w = wsale('w', {}, rows);
    const card = { _id: 'card-w', invoiceNumber: '', items: rows.map((x, i) => ({ name: x.name, serialNumber: x.serial || '', sourceItemIndex: i })) };
    const r = receipt('r', { total: 300, items: [{ productId: 'p-sc', name: 'TEST STEAM CLEANER 3', quantity: 2, price: 150 }] });
    const u = mergeUpdates(w, r, { knownIds, card, now: NOW + D });
    assert.equal(u.receipt.items[0].serialNumber, 'SN-1, SN-2');
    assert.deepEqual(u.stockBack, [{ productId: 'p-sc', qty: 2 }]);
    assert.deepEqual(u.card.items.map(i => i.sourceItemIndex), [0, 0, null]);
    assert.equal(u.warranty.items.length, 1);
    assert.equal(u.warranty.items[0].productId, 'p-noz');
    assert.equal(u.warranty.total, 25);
    assert.equal(u.warranty.warrantySale.status, 'waiting');
    assert.equal(u.warranty.warrantySale.receipts[0].saleId, 'r');
    // the nozzle's own receipt later: the card stays with the first receipt
    const rest = { ...w, ...u.warranty };
    const u2 = mergeUpdates(rest, receipt('r2', { items: [{ productId: 'p-noz', name: 'TEST FOAM NOZZLE', quantity: 1, price: 25 }] }), { knownIds, card });
    assert.equal(u2.card, null);
    assert.equal(u2.warranty, null);
});

test('Danfos Garanci carries the same copy of warrantysale.js', () => {
    const a = readFileSync(new URL('../www/app/warrantysale.js', import.meta.url), 'utf8');
    const b = readFileSync(new URL('../../../WarrantyApp/www/js/warrantysale.js', import.meta.url), 'utf8');
    assert.equal(b, a, 'copy www/app/warrantysale.js to WarrantyApp/www/js/warrantysale.js');
});
