// Run with: node --test sales-import.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { platformRate, tillRate } from './sales-import.js';

const at = s => new Date(s).getTime();
const till = (day, rate) => ({ timestamp: at(day + 'T10:00:00'), easypos: { lekPerEur: rate } });
const noon = day => new Date(day + 'T12:00:00');
const bank = { lekPerEur: 89.17, date: '2026-12-29' };

test('a platform e-invoice in lek uses the Bank of Albania rate of that week', () => {
    const r = platformRate(bank, [till('2026-12-29', 100)], noon('2026-12-30'));
    assert.deepEqual([r.rate, r.of, r.old], [89.17, 'the Bank of Albania', false]);
});

test('read a few days after the invoice, the bank rate still counts', () => {
    assert.equal(platformRate({ lekPerEur: 89.5, date: '2027-01-04' }, [], noon('2026-12-30')).old, false);
});

test('with the bank rate too far away, the till of that week', () => {
    const r = platformRate(bank, [till('2026-11-21', 90), till('2026-11-26', 91)], noon('2026-11-24'));
    assert.deepEqual([r.rate, r.of, r.old], [90, 'the till', false]);
});

test('both far away: the nearer one, for the owner to check', () => {
    const r = platformRate(bank, [till('2026-10-01', 95)], noon('2026-12-10'));
    assert.deepEqual([r.rate, r.old], [89.17, true]);
});

test('no rate at all, or a wrong one: none', () => {
    assert.equal(platformRate(null, [], noon('2026-12-30')), null);
    assert.equal(platformRate({ lekPerEur: 0, date: '2026-12-29' }, [{ timestamp: at('2026-12-29T10:00:00') }], noon('2026-12-30')), null);
});

test('the till rate is the newest up to the end of the day', () => {
    assert.equal(tillRate([till('2026-12-01', 90), till('2026-12-05', 91), till('2026-12-07', 92)], noon('2026-12-05')).rate, 91);
});
