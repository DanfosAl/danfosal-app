// Machine leases (3 Dec 2026): the day count, refunds, the deposit settlement and the Albanian text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
    HOUR, DAY, chargedDays, totalDays, dueAt, settlement, phase, daysLate, idPhotosDue, suretyDeadline, problems,
    validNipt, validPersonalNo, cleanCode, wordsSq, eurWordsSq, eurSq, dateSq, dateTimeSq, customerName, round2
} from '../www/app/lease/lease-core.js';

const T0 = new Date(2026, 11, 3, 10, 0).getTime();   // 3 Dec 2026, 10:00
const lease = (extra = {}) => ({ status: 'active', startAt: T0, days: 3, dailyPrice: 25, payments: [
    { kind: 'rent', amount: 75 }, { kind: 'deposit', amount: 200 }], ...extra });

test('a day is 24 hours from handover, with one hour of grace', () => {
    assert.equal(chargedDays(T0, T0 + 2 * HOUR), 1, 'at least one day');
    assert.equal(chargedDays(T0, T0 + DAY + HOUR), 1, 'inside the grace');
    assert.equal(chargedDays(T0, T0 + DAY + HOUR + 60000), 2, 'one minute past the grace');
    assert.equal(chargedDays(T0, T0 + 3 * DAY), 3);
    assert.equal(chargedDays(T0, T0 + 3 * DAY + 61 * 60000), 4);
});

test('extensions add days to the due time', () => {
    const l = lease({ extensions: [{ days: 2 }, { days: '1' }] });
    assert.equal(totalDays(l), 6);
    assert.equal(dueAt(l), T0 + 6 * DAY);
});

test('back on time: deposit back in full, nothing more', () => {
    const s = settlement(lease(), { at: T0 + 3 * DAY + 30 * 60000 });
    assert.equal(s.chargedDays, 3); assert.equal(s.extraDays, 0); assert.equal(s.unusedDays, 0);
    assert.equal(s.balance, 0); assert.equal(s.depositRefund, 200); assert.equal(s.toCustomer, 200);
});

test('late: every started day at the daily price, taken from the deposit', () => {
    const s = settlement(lease(), { at: T0 + 4 * DAY + 2 * HOUR });   // 4 days 2 hours -> 5 days
    assert.equal(s.chargedDays, 5); assert.equal(s.extraDays, 2); assert.equal(s.extraRent, 50);
    assert.equal(s.balance, 50); assert.equal(s.fromDeposit, 50); assert.equal(s.depositRefund, 150); assert.equal(s.stillOwed, 0);
});

test('early: the full unused days are refunded', () => {
    const s = settlement(lease(), { at: T0 + 1 * DAY + 5 * HOUR });   // 1 day 5 h -> 2 days
    assert.equal(s.chargedDays, 2); assert.equal(s.unusedDays, 1); assert.equal(s.unusedRent, 25);
    assert.equal(s.rentRefund, 25); assert.equal(s.depositRefund, 200); assert.equal(s.toCustomer, 225);
});

test('damage bigger than the deposit leaves the rest owed', () => {
    const s = settlement(lease(), { at: T0 + 3 * DAY, damage: 180, cleaning: 15, missing: [{ name: 'Charger', qty: 1, value: 40.5 }] });
    assert.equal(s.charges, 235.5); assert.equal(s.fromDeposit, 200); assert.equal(s.stillOwed, 35.5); assert.equal(s.depositRefund, 0);
    assert.equal(s.toCustomer, -35.5);
});

test('early return with charges nets the refund first', () => {
    const s = settlement(lease(), { at: T0 + 1 * DAY, cleaning: 20 });   // 2 unused days = 50 back, less 20 cleaning
    assert.equal(s.balance, -30); assert.equal(s.rentRefund, 30); assert.equal(s.depositRefund, 200);
});

test('refunds already paid out count', () => {
    const l = lease({ payments: [{ kind: 'rent', amount: 75 }, { kind: 'deposit', amount: 200 }, { kind: 'depositRefund', amount: 200 }] });
    assert.equal(settlement(l, { at: T0 + 3 * DAY }).depositHeld, 0);
});

test('phase: out, due today, late', () => {
    const l = lease({ days: 1 });
    assert.equal(phase(l, T0 + HOUR), 'out', 'due tomorrow morning');
    assert.equal(phase(l, T0 + DAY - 2 * HOUR), 'dueToday');
    assert.equal(phase(lease({ days: 5 }), T0 + HOUR), 'out');
    assert.equal(phase(l, T0 + DAY + 30 * 60000), 'dueToday', 'inside the grace');
    assert.equal(phase(l, T0 + DAY + 2 * HOUR), 'late');
    assert.equal(daysLate(l, T0 + DAY + 2 * HOUR), 1);
    assert.equal(phase({ status: 'closed' }), 'closed');
});

test('ID photos go 6 months after settling, never while disputed', () => {
    const due = { idPhotosDeleteAfter: T0 };
    assert.ok(idPhotosDue(due, T0 + 1));
    assert.ok(!idPhotosDue({ ...due, disputed: true }, T0 + 1));
    assert.ok(!idPhotosDue({ ...due, idPhotosDeletedAt: T0 }, T0 + 1));
    assert.ok(!idPhotosDue({ idPhotosDeleteAfter: T0 + DAY }, T0));
    assert.ok(!idPhotosDue({}, T0));
});

test('guarantor deadline only when a company still owes', () => {
    const owed = { customerType: 'company', settledAt: T0, return: { stillOwed: 35 } };
    const d = new Date(suretyDeadline(owed));
    assert.equal(d.getMonth(), 5); assert.equal(d.getDate(), 8);   // 3 Dec + 5 days -> 8 Jun
    assert.equal(suretyDeadline({ ...owed, customerType: 'person' }), 0);
    assert.equal(suretyDeadline({ ...owed, return: { stillOwed: 0 } }), 0);
});

test('NIPT and personal number: letter, 8 digits, letter', () => {
    assert.ok(validNipt('M41828015A')); assert.ok(validNipt(' m41828015a ')); assert.ok(validNipt('M41-828-015A'));
    assert.ok(!validNipt('41828015A')); assert.ok(!validNipt('M4182801A')); assert.ok(!validNipt(''));
    assert.ok(validPersonalNo('J95103456K')); assert.equal(cleanCode('j95 103 456k'), 'J95103456K');
});

test('what the form needs', () => {
    const ok = { customerType: 'person', person: { firstName: 'Arben', lastName: 'Hoxha', personalNo: 'J95103456K', phone: '069', idNumber: 'AB123', address: 'Tiranë' },
        machine: { name: 'Kärcher Puzzi 10/1', serialNumber: '12345' }, days: 2, dailyPrice: 20, startAt: T0 };
    assert.deepEqual(problems(ok, { handover: true }), []);
    assert.equal(problems({ ...ok, customerType: 'company', company: { name: 'X', nipt: 'bad' } }).length, 1);
    assert.equal(problems({ ...ok, person: { ...ok.person, personalNo: '' } }).length, 1);
    assert.equal(problems({ ...ok, machine: { name: 'Puzzi' } }, { handover: true }).length, 1, 'serial needed to hand over');
    assert.equal(problems({ ...ok, person: { ...ok.person, idExpiry: '2026-01-01' } }).length, 1, 'expired ID');
});

test('amounts in Albanian words', () => {
    assert.equal(wordsSq(0), 'zero');
    assert.equal(wordsSq(21), 'njëzet e një');
    assert.equal(wordsSq(100), 'njëqind');
    assert.equal(wordsSq(150), 'njëqind e pesëdhjetë');
    assert.equal(wordsSq(1000), 'një mijë');
    assert.equal(wordsSq(2350), 'dy mijë e treqind e pesëdhjetë');
    assert.equal(wordsSq(15015), 'pesëmbëdhjetë mijë e pesëmbëdhjetë');
    assert.equal(wordsSq(1200000), 'një milion e dyqind mijë');
    assert.equal(eurWordsSq(150.5), 'njëqind e pesëdhjetë euro e pesëdhjetë cent');
    assert.equal(eurWordsSq(75), 'shtatëdhjetë e pesë euro');
});

test('money and dates as they print', () => {
    assert.equal(eurSq(1250.5), '1.250,50 €');
    assert.equal(eurSq(0), '0,00 €');
    assert.equal(eurSq(-35.5), '−35,50 €');
    assert.equal(dateSq(T0), '03.12.2026');
    assert.equal(dateTimeSq(T0), '03.12.2026, ora 10:00');
    assert.equal(round2(0.1 + 0.2), 0.3);
});

test('the customer prints as the company, else the person', () => {
    assert.equal(customerName({ customerType: 'company', company: { name: 'Hotel Tirana' }, person: { firstName: 'A', lastName: 'B' } }), 'Hotel Tirana');
    assert.equal(customerName({ customerType: 'person', person: { firstName: 'Arben', lastName: 'Hoxha' } }), 'Arben Hoxha');
});

test('Danfos Garanci has the same lease files', () => {
    for (const f of ['lease-core.js', 'lease-store.js', 'lease-ui.js']) {
        const a = readFileSync(new URL(`../www/app/lease/${f}`, import.meta.url), 'utf8');
        const b = readFileSync(new URL(`../../../WarrantyApp/www/js/lease/${f}`, import.meta.url), 'utf8');
        assert.equal(b, a, `${f} differs - copy www/app/lease/${f} to WarrantyApp/www/js/lease/`);
    }
});
