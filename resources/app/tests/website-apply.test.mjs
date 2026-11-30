// The website sync's own changes on danfosal.com (30 Nov 2026): stock status both ways, Lek prices,
// the Bank of Albania rate. Made-up records.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseBoaRate, websiteChanges, lekRecount, lekCodes } from '../../../tools/website-sync/website-apply.mjs';

const PAGE = `<div><span class="font-weight-normal">Last update:</span>&nbsp;<span class="text-primary font-size-table"><b>27.11.2026</b>&nbsp;&nbsp;<em>
    <TABLE><TR> <TD nowrap>US Dollar</TD> <TD nowrap>USD</TD> <td align="right" nowrap>81.89</td> <td align="right" nowrap>+0.10</td></TR>
    <TR> <TD nowrap>Euro</TD> <TD nowrap>EUR</TD> <td align="right" nowrap>89.76</td> <td align="right" nowrap>0.00</td></TR></TABLE>`;

test('the official rate from the Bank of Albania page', () => {
    assert.deepEqual(parseBoaRate(PAGE), { lekPerEur: 89.76, date: '2026-11-27' });
    assert.equal(parseBoaRate('<html>maintenance</html>'), null);
    assert.equal(parseBoaRate(PAGE.replace('89.76', '0.0111')), null, 'an absurd rate is refused');
});

const products = [
    { _id: 'a', code: '1.513-650.0', name: 'SC 3', stock: 2, price: 199 },
    { _id: 'b', code: '1.324-550.0', name: 'K 5', stock: 0, price: 350 },
    { _id: 'c', code: '1.100-131.0', name: 'Puzzi', stock: 1, price: 278.52, priceCurrency: 'ALL', priceLek: 25000 },
    { _id: 'd', code: '1.628-101.0', name: 'WD 3', stock: 0, price: 95 },
    { _id: 'e', code: '1.783-442.0', name: 'BD 35/15C', stock: 0, price: 2500 }
];

test('stock status both ways, only for linked products, never a quantity', () => {
    const catalogue = [
        { id: 1, name: 'SC 3 web', code: '1.513-650.0', stock_status: 'outofstock', regular_price: 199 },   // came back -> in stock
        { id: 2, name: 'K 5 web', code: '1.324-550.0', stock_status: 'instock', regular_price: 350 },       // sold out -> out of stock
        { id: 3, name: 'Not linked', code: null, stock_status: 'outofstock', regular_price: 10 },
        { id: 4, name: 'WD 3 web', code: '1.628-101.0', stock_status: 'instock', manage_stock: true, regular_price: 95 },
        { id: 5, name: 'BD web', code: '1.783-442.0', stock_status: 'onbackorder', regular_price: 2500 }      // ordered in: stays
    ];
    const c = websiteChanges(catalogue, products, 89.76);
    assert.deepEqual(c.stock, [{ id: 1, name: 'SC 3 web', status: 'instock', from: 'outofstock' }, { id: 2, name: 'K 5 web', status: 'outofstock', from: 'instock' }]);
    assert.deepEqual(c.skipped.map(s => s.name), ['WD 3 web']);
    assert.deepEqual(c.prices, []);
});

test('a Lek price: whole euros at the day’s rate, and the Lek line; back to euros takes the line off', () => {
    const cat = rate => [{ id: 7, name: 'Puzzi web', code: '1.100-131.0', stock_status: 'instock', regular_price: 260, lek: null }];
    assert.deepEqual(websiteChanges(cat(), products, 89.76).prices, [{ id: 7, name: 'Puzzi web', regular_price: 279, lek: 25000, from: 260 }]);
    assert.deepEqual(websiteChanges([{ id: 7, name: 'Puzzi web', code: '1.100-131.0', stock_status: 'instock', regular_price: 279, lek: 25000 }], products, 89.76).prices, [], 'already right: nothing sent');
    assert.deepEqual(websiteChanges(cat(), products, null).skipped.map(s => s.why), ['priced in Lek, but the day’s rate is unknown']);
    const euroAgain = websiteChanges([{ id: 8, name: 'SC 3 web', code: '1.513-650.0', stock_status: 'instock', regular_price: 199, lek: 18000 }], products, 89.76);
    assert.deepEqual(euroAgain.prices, [{ id: 8, name: 'SC 3 web', regular_price: null, lek: null, from: 199 }]);
});

test('two website products linked to one shop product: neither is touched', () => {
    const c = websiteChanges([
        { id: 20, name: 'NT 22/1 web', code: '1.513-650.0', stock_status: 'outofstock' },
        { id: 21, name: 'NT 30/1 web', code: '1.513-650.0', stock_status: 'outofstock' }
    ], products, 89.76);
    assert.deepEqual(c.stock, []);
    assert.equal(c.skipped.length, 2);
});

test('the euro price of Lek products follows the rate; their codes skip price questions', () => {
    assert.deepEqual(lekRecount(products, 89.76), []);
    assert.deepEqual(lekRecount(products, 90).map(x => [x.id, x.price]), [['c', 277.78]]);
    assert.deepEqual([...lekCodes(products)], ['1 100 131 0']);
});
