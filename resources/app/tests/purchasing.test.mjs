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
