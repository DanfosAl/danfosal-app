// Prices in Lek (30 Nov 2026): kept in Lek, counted in euros at the day's rate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isLek, roundLek, rateOf, eurFromLek, lekText, priceFields, lekFields } from '../www/app/lek.js';

test('a Lek price is counted in euros at the day’s rate', () => {
    assert.deepEqual(lekFields(25000, 89.76), { priceCurrency: 'ALL', priceLek: 25000, price: 278.52 });
    assert.equal(eurFromLek(25000, 100), 250);
    assert.equal(lekText(25000), '25,000 L');
    assert.ok(isLek({ priceCurrency: 'ALL', priceLek: 25000 }));
    assert.ok(!isLek({ priceCurrency: 'ALL', priceLek: 0 }) && !isLek({ price: 250 }));
});

test('the rate must be a real one', () => {
    assert.equal(rateOf({ lekPerEur: 89.76 }), 89.76);
    assert.equal(rateOf({ lekPerEur: 0.0111 }), null, 'euros per lek, the wrong way round');
    assert.equal(rateOf(null), null);
});

test('a euro price set on a Lek product keeps it in Lek, to the nearest hundred', () => {
    const lekProduct = { priceCurrency: 'ALL', priceLek: 25000, price: 278.52 };
    assert.deepEqual(priceFields(lekProduct, 300, 89.76), { price: 300, priceLek: 26900 });
    assert.deepEqual(priceFields({ price: 250 }, 300, 89.76), { price: 300 }, 'a euro product stays in euros');
    assert.deepEqual(priceFields(lekProduct, 300, null), { price: 300 }, 'no rate: only the euro price');
    assert.equal(roundLek(26928), 26900);
    assert.equal(roundLek(26950), 27000);
});
