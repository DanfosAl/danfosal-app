// Service › Find the sale (30 Nov 2026): who bought the machine that came back, from whatever the
// customer brings. Made-up records only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { machineDirectory, findSales, serialIndex, warrantyOf, queryWords, addMonths, isMachine } from '../www/app/findsale.js';

const D = 86400000, NOW = Date.parse('2026-11-30T12:00:00Z');
const products = [
    { _id: 'sc3', name: 'SC 3 EasyFix *EU', code: '1.513-650.0' },
    { _id: 'sc30', name: 'Test SC 30 Pro', code: '1.999-030.0' },
    { _id: 'k5', name: 'K 5 Power Control', code: '1.324-550.0' },
    { _id: 'rm', name: 'RM 760 Classic', code: '6.295-000.0' }
];
const model = {
    products,
    sales: [
        { _id: 's1', type: 'easypos', clientName: 'Pa klient', timestamp: Date.parse('2026-03-12T10:00:00Z'), easypos: { invoiceNumber: '351/2026/mv200vz195' },
            items: [{ name: 'Karcher SC 3', costProductId: 'sc3', quantity: 1, price: 190 }, { name: 'Montim', isService: true, price: 10 }] },
        { _id: 's2', type: 'easypos', clientName: 'Walk-in Customer', timestamp: Date.parse('2025-06-02T10:00:00Z'), easypos: { invoiceNumber: '120/2025/mv1' },
            items: [{ name: 'SC 30 Pro', productId: 'sc30', quantity: 1, price: 900 }] },
        { _id: 's3', type: 'easypos', clientName: 'Agim Test', timestamp: Date.parse('2026-10-20T10:00:00Z'), easypos: { invoiceNumber: '900/2026/mv1' },
            items: [{ name: 'K 5 Power Control', productId: 'k5', quantity: 1, price: 350 }] },
        { _id: 's4', type: 'easypos', clientName: 'Pa klient', timestamp: Date.parse('2026-08-01T10:00:00Z'), easypos: { invoiceNumber: '700/2026/mv1' },
            items: [{ name: 'K 5 Power Control', productId: 'k5', quantity: 1, price: 350 }] },
        { _id: 's5', type: 'easypos', clientName: 'Linked Order', timestamp: Date.parse('2026-11-01T10:00:00Z'), easypos: { invoiceNumber: '950/2026/mv1' },
            items: [{ name: 'RM 760 Classic', productId: 'rm', quantity: 2, price: 12 }] },
        { _id: 'r1', isReturn: true, clientName: 'Agim Test', timestamp: NOW, items: [{ name: 'K 5 Power Control' }] }
    ],
    orders: [
        { _id: 'o1', clientName: 'Blerina Test', telephone: '+355 69 123 4567', status: 'Paid', timestamp: Date.parse('2026-09-05T10:00:00Z'), items: [{ name: 'SC 3 EasyFix *EU', productId: 'sc3', quantity: 1, price: 199 }] },
        { _id: 'o2', clientName: 'Linked Order', telephone: '0681112233', status: 'Paid', receiptSaleId: 's5', timestamp: Date.parse('2026-11-01T09:00:00Z'), items: [{ name: 'RM 760 Classic' }] },
        { _id: 'o3', clientName: 'Gone Test', telephone: '0670000000', status: 'Cancelled', timestamp: NOW, items: [{ name: 'K 5 Power Control' }] }
    ],
    warranties: [
        { _id: 'w1', saleId: 's3', certNo: 'GAR-2026-0030', customerName: 'Agim Test', warrantyUntil: Date.parse('2027-12-31T00:00:00Z'), items: [{ name: 'K 5 Power Control', serialNumber: 'KX778899' }] },
        { _id: 'w2', saleType: 'manual', certNo: 'GAR-2026-0031', customerName: 'Hand Written', purchaseDate: Date.parse('2026-02-01T00:00:00Z'), items: [{ name: 'Old machine', serialNumber: 'xxxxxx' }] }
    ],
    tickets: [{ _id: 't1', linkedSaleId: 's3', linkedItemIndex: 0, status: 'completed', customerName: 'Agim Test', serialNumber: 'KX778899' }],
    customers: [{ name: 'Agim Test', phone: '069 999 8888' }],
    returns: [{ linkedSaleId: 's3' }]
};
const invoices = [{ date: '2026-07-20', invoiceNo: '7570000001', items: [{ code: '1.324-550.0', name: 'K 5 Power Control', serials: ['012345', '012346'] }] }];
const rows = machineDirectory(model);
const ids = res => res.rows.map(r => `${r.saleId || r.card.certNo}:${r.name}`);

test('the words of a search: models and phones are one word, years stay apart', () => {
    assert.deepEqual(queryWords('SC 3 mars 2026'), ['sc3', 'mars', '2026']);
    assert.deepEqual(queryWords('hd 5/15'), ['hd5/15']);
    assert.deepEqual(queryWords('Ana 2025'), ['ana', '2025']);
    assert.deepEqual(queryWords('+355 69 123 4567'), ['355691234567']);
    assert.deepEqual(queryWords('12.03.2026'), ['12.03.2026']);
});

test('every machine sold, without services, returns or cancelled orders; a receipt counts once with its order', () => {
    assert.ok(!rows.some(r => r.name === 'Montim'), 'a service line is not a machine');
    assert.ok(!rows.some(r => r.saleId === 'r1' || r.saleId === 'o3'), 'refund records and cancelled orders are not sales');
    assert.ok(!rows.some(r => r.saleId === 'o2'), 'the order rung through easyPOS is its receipt');
    const s5 = rows.find(r => r.saleId === 's5');
    assert.equal(s5.phone, '0681112233', 'the receipt takes the phone from its online order');
    assert.equal(rows.find(r => r.saleId === 's1').buyer, '', 'Pa klient names nobody');
    assert.equal(rows.find(r => r.saleId === 's3').phone, '069 999 8888', 'the phone from the customer profile');
    assert.ok(rows.find(r => r.saleId === 's3').refunded);
});

test('the receipt number as people say it', () => {
    assert.deepEqual(ids(findSales(rows, '351/2026', { now: NOW })), ['s1:Karcher SC 3']);
});

test('the model finds its machines, not a longer number or another series', () => {
    assert.deepEqual(ids(findSales(rows, 'sc3', { now: NOW })), ['o1:SC 3 EasyFix *EU', 's1:Karcher SC 3']);
    assert.deepEqual(ids(findSales(rows, 'SC 3', { now: NOW })), ['o1:SC 3 EasyFix *EU', 's1:Karcher SC 3']);
    assert.deepEqual(ids(findSales(rows, 'sc 30', { now: NOW })), ['s2:SC 30 Pro']);
});

test('a walk-in sale by model and month', () => {
    assert.deepEqual(ids(findSales(rows, 'sc 3 03/2026', { now: NOW })), ['s1:Karcher SC 3']);
    assert.deepEqual(ids(findSales(rows, 'k5 12.03.2026', { now: NOW })), []);
});

test('the phone, typed any way', () => {
    assert.deepEqual(ids(findSales(rows, '069 123 4567', { now: NOW })), ['o1:SC 3 EasyFix *EU']);
    assert.deepEqual(ids(findSales(rows, '0691234567', { now: NOW })), ['o1:SC 3 EasyFix *EU']);
});

test('a serial on the card or the repair; a serial on a Kärcher invoice narrows to sales after that delivery', () => {
    assert.deepEqual(ids(findSales(rows, 'KX778899', { now: NOW })), ['s3:K 5 Power Control']);
    const res = findSales(rows, '012345', { serials: serialIndex(invoices), now: NOW });
    assert.deepEqual(ids(res), ['s3:K 5 Power Control', 's4:K 5 Power Control'], 'the K 5 sales from 20 Jul 2026 on');
    assert.equal(res.deliveries[0].invoiceNo, '7570000001');
    assert.deepEqual(ids(findSales(rows, '012345 agim', { serials: serialIndex(invoices), now: NOW })), ['s3:K 5 Power Control']);
});

test("warranty: the card's date, else 12 months from the sale", () => {
    const s3 = findSales(rows, 'agim', { now: NOW }).rows[0];
    assert.equal(s3.card.certNo, 'GAR-2026-0030');
    assert.ok(s3.warranty.fromCard && s3.warranty.active);
    assert.equal(s3.repairs.length, 1);
    const s1 = findSales(rows, '351/2026', { now: NOW }).rows[0];
    assert.equal(s1.warranty.until, addMonths(Date.parse('2026-03-12T10:00:00Z'), 12));
    assert.ok(s1.warranty.active);
    assert.ok(!findSales(rows, 'sc 30', { now: NOW }).rows[0].warranty.active, 'sold June 2025: ended');
    assert.equal(new Date(addMonths(Date.parse('2026-01-31T12:00:00Z'), 1)).getUTCDate(), 28, '31 Jan + 1 month is the end of February');
});

test('a card written by hand, with no sale, is found too', () => {
    const res = findSales(rows, 'GAR-2026-0031', { now: NOW });
    assert.equal(res.rows.length, 1);
    assert.equal(res.rows[0].kind, 'card');
    assert.equal(res.rows[0].buyer, 'Hand Written');
    assert.deepEqual(res.rows[0].serials, [], 'xxxxxx is no serial');
});

test('nothing typed, nothing listed', () => {
    assert.deepEqual(findSales(rows, '   ', { now: NOW }), { rows: [], deliveries: [], total: 0, machines: 0, everything: 0 });
});

test('a card goes to the machine it names, not to the bags sold with it', () => {
    const m = { products, sales: [{ _id: 'x1', type: 'easypos', clientName: 'Pa klient', timestamp: Date.parse('2026-09-14T10:00:00Z'), easypos: { invoiceNumber: '135/2026/mv1' },
        items: [{ name: 'Qese per T11/1', price: 8 }, { name: 'SC 2 EasyFix *EU', price: 160 }] }],
        warranties: [{ _id: 'wx', saleId: 'x1', certNo: 'GAR-2026-0040', items: [{ name: 'SC 2 EasyFix', serialNumber: 'SN4455' }] }] };
    const r = machineDirectory(m);
    assert.deepEqual(r.map(x => [x.name, x.card ? x.card.certNo : null, x.serials]), [['Qese per T11/1', null, []], ['SC 2 EasyFix *EU', 'GAR-2026-0040', ['SN4455']]]);
    assert.deepEqual(findSales(r, 'SN4455', { now: NOW }).rows.map(x => x.name), ['SC 2 EasyFix *EU']);
    assert.deepEqual(findSales(r, '35/2026', { now: NOW }).rows, [], '35/2026 is not 135/2026');
    assert.equal(findSales(r, '135/2026', { now: NOW }).total, 2);
});

test('machines only: bags and filters left out, counted apart', () => {
    assert.ok(isMachine({ code: '1.513-650.0', price: 5 }), 'a Kärcher machine number');
    assert.ok(!isMachine({ code: '6.959-130.0', price: 90 }), 'a Kärcher accessory number');
    assert.ok(isMachine({ code: '', price: 600 }) && !isMachine({ code: '', price: 8 }), 'other makes by price');
    const m = { products, sales: [{ _id: 'y1', type: 'easypos', clientName: 'Pa klient', timestamp: NOW - D, easypos: { invoiceNumber: '1/2026' },
        items: [{ name: 'Qese per WD3', price: 9 }, { name: 'WD 3 *EU', price: 85 }] }] };
    const r = machineDirectory(m);
    const res = findSales(r, 'wd3', { now: NOW, machinesOnly: true });
    assert.deepEqual([res.rows.map(x => x.name), res.machines, res.everything], [['WD 3 *EU'], 1, 2]);
});
