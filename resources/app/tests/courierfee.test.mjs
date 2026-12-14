// Courier fee (14 Dec 2026): the courier's way of counting, on a made-up price list (the real one is
// the owner's, kept in Firestore).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findPlace, guessPlace, parcelFee, palletFee, parcelWeight, feeSteps, customerText, placeKey } from '../www/app/courierfee.js';

const RATES = {
    courier: 'Test Courier', readAt: '2026-01-01', baseKg: 2,
    zones: [
        { zone: 1, name: 'City centre', base: 100, perKg: 10, perKg50: 5, per20Over100: 200, size: { M: 150, L: 250, XL: 350, XXL: 450 }, pallets: [1000, 1800], places: ['Brënda Unazës', 'Kodra e Diellit', 'Selitë'] },
        { zone: 2, name: 'Outskirts', base: 150, perKg: 10, perKg50: 5, per20Over100: 200, size: { M: 200, L: 300, XL: 400, XXL: 500 }, pallets: [1500], places: ['Kashar', 'Kamëz-Institut', 'Vorë'] },
        { zone: 3, name: 'Towns', base: 150, perKg: 10, perKg50: 5, per20Over100: 200, size: { M: 200, L: 300, XL: 400, XXL: 500 }, places: ['Durrës', 'Elbasan', 'Shkodër', 'Vlorë', 'Korcë', 'F.Krujë', 'Fier', 'Kavajë'] },
        { zone: 4, name: 'Far towns', base: 150, perKg: 20, perKg50: 10, per20Over100: 300, size: { XL: 700 }, places: ['Gjirokastër', 'Këlcyrë', 'Shëngjin'] },
        { zone: 5, name: 'Hard to reach', base: 150, perKg: 30, perKg50: 15, per20Over100: 400, places: ['Vau i Dejës', 'Ҫorovodë', 'Tropojë'] }
    ],
    aliases: [{ name: 'Tiranë', zone: 1, note: 'inside the ring road' }, { name: 'Kamëz', zone: 2 }, { name: 'Bajram Curri', zone: 5 }]
};

test('the base price covers the first kilos; each further kilo, rounded up, adds the zone’s price', () => {
    assert.equal(parcelFee(RATES, 1, 0.1).lek, 100);
    assert.equal(parcelFee(RATES, 1, 2).lek, 100);
    assert.equal(parcelFee(RATES, 1, 2.3).lek, 110, '2.3 kg counts as 3 kg');
    assert.equal(parcelFee(RATES, 1, 5).lek, 130);
    assert.equal(parcelFee(RATES, 4, 5).lek, 210, 'a far zone costs more per kilo');
    const f = parcelFee(RATES, 3, 11);
    assert.deepEqual([f.lek, f.kg, f.zone, f.by], [240, 11, 3, 'weight']);
    assert.equal(feeSteps(f), '150 L for the first 2 kg + 9 kg × 10 L');
});

test('over 50 kg the kilos are cheaper, and over 100 kg every 20 kg is one step', () => {
    assert.equal(parcelFee(RATES, 1, 60).lek, 100 + 48 * 10 + 10 * 5);
    assert.equal(parcelFee(RATES, 1, 100).lek, 100 + 48 * 10 + 50 * 5);
    assert.equal(parcelFee(RATES, 1, 101).lek, 100 + 48 * 10 + 50 * 5 + 200);
    assert.equal(parcelFee(RATES, 1, 140).lek, 100 + 48 * 10 + 50 * 5 + 2 * 200);
    assert.equal(palletFee(RATES, 1, 2), 1800);
    assert.equal(palletFee(RATES, 3, 1), null, 'no pallet price in that zone');
});

test('a bulky box costs at least its size’s price', () => {
    const light = parcelFee(RATES, 4, 7, 'XL');
    assert.deepEqual([light.lek, light.by, light.byWeight], [700, 'size', 250]);
    const heavy = parcelFee(RATES, 3, 28, 'L');
    assert.deepEqual([heavy.lek, heavy.by], [410, 'weight'], 'a heavy box still costs its weight');
    assert.equal(parcelFee(RATES, 9, 1), null, 'no such zone');
});

test('places typed the way people write them', () => {
    const z = t => (findPlace(RATES, t) || {}).zone;
    assert.equal(z('Durrës'), 3);
    assert.equal(z('DURRES'), 3);
    assert.equal(z('Durrësi'), 3, 'the definite form');
    assert.equal(z('Shkodra'), 3);
    assert.equal(z('Vlora'), 3);
    assert.equal(z('Korça'), 3);
    assert.equal(z('Gjirokastra'), 4);
    assert.equal(z('Fushë Kruja'), undefined, 'not the same consonants as F.Krujë');
    assert.equal(z('Tirana'), 1);
    assert.equal(z('Kamza'), 2);
    assert.equal(z('Corovode'), 5, 'the list writes it with a Cyrillic letter');
    assert.equal(z('Gjirok'), 4, 'the start of a name');
    assert.equal(z('Xyz'), undefined);
    assert.equal(findPlace(RATES, 'Tiranë').note, 'inside the ring road');
    assert.equal(placeKey('Ҫorovodë'), 'corovode');
});

test('the place in a delivery address', () => {
    const g = (...t) => { const p = guessPlace(RATES, ...t); return p && p.name; };
    assert.equal(g('Rruga e Kavajës, Tiranë'), 'Tiranë', 'a street named after a town is not that town');
    assert.equal(g('Kashar, Tirane'), 'Kashar', 'a place around Tirana beats the city');
    assert.equal(g('Lagjia 5, Durrësi'), 'Durrës');
    assert.equal(g('Kodra\nShkoder'), 'Shkodër');
    assert.equal(g('Pallati 3, Kodra e Diellit, Tiranë'), 'Kodra e Diellit');
    assert.equal(g('Lagjia Partizani, Vau i Dejës'), 'Vau i Dejës');
    assert.equal(g('', 'Rruga e Elbasanit 12'), 'Elbasan');
    assert.equal(g('Lushnjë', 'Fier'), 'Fier', 'the city field first, then the address');
    assert.equal(g('Rruga pa emer 4'), null);
});

test('the parcel’s weight: typed for this parcel, else the product’s packed weight', () => {
    const products = { a: { shipWeightKg: 4.5 }, b: { shipWeightKg: 11, shipSize: 'L' }, c: {} };
    const of = l => products[l.id] || null;
    const w = parcelWeight([{ id: 'a', quantity: 2 }, { id: 'b' }, { id: 'c', name: 'No weight' }, { name: 'Loose', kg: 1.2 }], of);
    assert.equal(w.kg, 21.2);
    assert.deepEqual(w.missing.map(l => l.name), ['No weight']);
    assert.equal(w.size, 'L', 'the biggest box decides the size');
});

test('what to tell the customer', () => {
    assert.equal(customerText('Durrës', parcelFee(RATES, 3, 30)), 'Transporti me korrier për në Durrës: 430 lekë.');
    assert.equal(customerText('', { lek: 1340, zone: 3 }), 'Transporti me korrier për në Zonën 3: 1.340 lekë.');
});
