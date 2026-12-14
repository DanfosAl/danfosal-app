// Stock › Purchases: payments against an order that Kärcher invoices in parts (Nov 2026).
// Run: node --test tests/purchasing.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPurchasing } from '../www/app/purchasing.js';

const inv = (invoiceNo, orderNo, net, date = '2026-11-27') => ({ kind: 'invoice', supplier: 'Karcher', invoiceNo, date, net, orderNos: [orderNo],
    items: [{ code: '1.000-000.0', name: 'x', qty: 1, total: net, unitCost: net, preference: 'none' }] });
const pay = (amount, refs, partial, date = '2026-11-17') => ({ kind: 'payment', direction: 'out', beneficiary: 'KARCHER D.O.O.', date, amount, currency: 'EUR',
    details: partial.length ? `Pagesë pjesëshme faturës nr. ${refs.join(', ')}` : `inv. ${refs.join(', ')}`, refs, partial, bankRef: 'R' + amount });
const status = (P, no) => P.invoices.find(i => i.invoiceNo === no).pay;

test('a part payment against an order is used up by its invoices once, oldest (then lowest number) first', () => {
    const P = buildPurchasing([inv('7573000020', '7571000020', 4000), inv('7573000030', '7571000020', 3000), pay(5000, ['7571000020'], ['7571000020'])], { today: '2026-12-04' });
    assert.equal(status(P, '7573000020').status, 'paid');
    const second = status(P, '7573000030');
    assert.equal(second.status, 'part');
    assert.equal(second.amount, 2000);
    const order = P.orders.find(o => o.orderNo === '7571000020');
    assert.equal(order.open, 2000);
    assert.equal(P.account.open, 2000);
});

test('nothing left for a later invoice: it is open in full', () => {
    const P = buildPurchasing([inv('7573000001', '7571000001', 3000, '2026-11-01'), inv('7573000002', '7571000001', 1000, '2026-11-20'), pay(2500, ['7571000001'], ['7571000001'])], { today: '2026-12-04' });
    assert.equal(status(P, '7573000001').status, 'part');
    assert.equal(status(P, '7573000001').amount, 500);
    assert.equal(status(P, '7573000002').status, 'open');
    assert.equal(P.account.open, 1500);
});

test('one invoice, part paid against its order: unchanged', () => {
    const P = buildPurchasing([inv('7573000003', '7571000003', 1000), pay(400, ['7571000003'], ['7571000003'])], { today: '2026-12-04' });
    assert.deepEqual([status(P, '7573000003').status, status(P, '7573000003').amount], ['part', 600]);
});

test('a full (not partial) prepayment still pays every invoice of the order', () => {
    const P = buildPurchasing([inv('7573000004', '7571000004', 600, '2026-11-20'), inv('7573000005', '7571000004', 400, '2026-11-21'), pay(1000, ['7571000004'], [], '2026-11-10')], { today: '2026-12-04' });
    assert.equal(status(P, '7573000004').status, 'paid');
    assert.equal(status(P, '7573000005').status, 'paid');
});

// Customs duty by customs code (Dec 2026): the declaration says which code paid duty; only those lines carry it.
const invT = (invoiceNo, lines, date = '2026-11-27') => ({ kind: 'invoice', supplier: 'Karcher', invoiceNo, date, orderNos: ['7571000090'],
    net: lines.reduce((s, l) => s + l[3], 0), items: lines.map(([code, tariff, qty, total]) => ({ code, name: code, qty, total, unitCost: total / qty, tariff, preference: 'none' })) });
const decl = (items, extra = {}) => ({ kind: 'customs', number: '26AL110000000001R1', date: '2026-12-07', exporter: 'KARCHER D.O.O.', invoiceCurrency: 'EUR',
    invoiceTotal: 1000, rate: 100, dutyAll: items.reduce((s, i) => s + i.dutyAll, 0), extraAll: items.reduce((s, i) => s + i.dutyAll, 0) + 1000, vatAll: 20000,
    items: items.map((i, k) => ({ no: k + 1, ...i })), ...extra });
const line = (P, no, code) => P.invoices.find(i => i.invoiceNo === no).lines.find(l => l.code === code);

test('duty falls on the lines whose customs code paid it, by value; fees on everything by value', () => {
    const P = buildPurchasing([
        invT('7573000091', [['A', '85081100', 2, 200], ['B', '84243090', 4, 400]]),
        invT('7573000092', [['C', '85081100', 1, 100], ['D', '34025090', 3, 300]]),
        decl([{ tariff: '85081100', value: 300, dutyAll: 3000 }, { tariff: '84243090', value: 400, dutyAll: 0 }, { tariff: '34025090', value: 300, dutyAll: 1800 }])
    ], { today: '2026-12-10' });
    // 30 EUR of duty on code 85081100: 20 on A, 10 on C; 18 on D; nothing on B. Fees 10 EUR, 1% of value.
    assert.deepEqual([line(P, '7573000091', 'A').duty, line(P, '7573000091', 'B').duty, line(P, '7573000092', 'C').duty, line(P, '7573000092', 'D').duty], [20, 0, 10, 18]);
    assert.deepEqual([line(P, '7573000091', 'A').fees, line(P, '7573000091', 'B').fees], [2, 4]);
    assert.equal(line(P, '7573000091', 'A').landedUnit, 111);
    assert.equal(line(P, '7573000091', 'B').landedUnit, 101);
    assert.equal(P.invoices.find(i => i.invoiceNo === '7573000091').customs.duty, 20);
    assert.equal(P.invoices.find(i => i.invoiceNo === '7573000092').customs.duty, 28);
});

test('a dutiable code no invoice line carries: the whole duty is shared the old way, by value', () => {
    const P = buildPurchasing([
        invT('7573000093', [['A', '85081100', 2, 200], ['B', '', 8, 800]]),
        decl([{ tariff: '85081100', value: 200, dutyAll: 1000 }, { tariff: '85099000', value: 800, dutyAll: 4000 }])
    ], { today: '2026-12-10' });
    assert.deepEqual([line(P, '7573000093', 'A').duty, line(P, '7573000093', 'B').duty], [10, 40]);
});
