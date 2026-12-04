// Machine leases (qira): the rules both apps share - Danfosal (Service › Leases) and Danfos Garanci
// (Qiraja). Pure functions only, no Firebase and no page, so tests run them in Node.
//
// The same file sits in WarrantyApp/www/js/lease/ - copy it over after a change
// (tests/lease-core.test.mjs fails while the two copies differ).
//
// The owner's rules (3 Dec 2026):
//   - a day is 24 hours from the hour of handover; 1 hour of grace when it comes back;
//     every started day after the grace counts as a full day, at the same daily price
//   - back early: the full days not used are refunded
//   - prices in euro; a deposit (depozitë garancie) is taken and comes back on return,
//     less anything owed - it is not "kapar" (Civil Code art. 601) and not insurance
//   - a company lease is also signed by the person, who stands surety (dorëzanës, art. 585-600)
//   - photos of the ID card are deleted 6 months after the lease is settled (not while disputed)

export const HOUR = 3600000, DAY = 24 * HOUR, GRACE = HOUR;
export const ID_PHOTO_MONTHS = 6;       // ID photos kept this long after settling
export const LATE_LIMIT_DAYS = 3;       // late by more than this: the contract may be ended (art. 702)
export const SETTLE_DAYS = 5;           // days to pay what the deposit didn't cover
export const DEPOSIT_BACK_DAYS = 7;     // working days at most to give the deposit back
export const SURETY_MONTHS = 6;         // art. 600: the guarantor is free unless sued within 6 months

export const COMPANY = {
    name: 'DANFOS SH.P.K',
    nipt: 'M41828015A',
    address: 'Rr. "Konferenca e Pezës", Mistomame, Tiranë 1027, Shqipëri',
    depot: 'Rr. "Konferenca e Pezës", Mistomame, Tiranë',
    phone: '+355 69 203 6908',
    email: 'info@danfosal.com',
    web: 'danfosal.com'
};

// Condition grades for handover and return. The Albanian text is what prints.
export const GRADES = {
    new: { en: 'New', sq: 'E re' },
    very_good: { en: 'Very good', sq: 'Shumë e mirë' },
    good: { en: 'Good, normal signs of use', sq: 'E mirë, me shenja normale përdorimi' },
    fair: { en: 'Fair, visible wear (see notes)', sq: 'Mesatare, me konsumim të dukshëm (shih shënimet)' },
    damaged: { en: 'Damaged (see notes)', sq: 'E dëmtuar (shih shënimet)' }
};
export const METHODS = {
    cash: { en: 'Cash', sq: 'Në dorë (cash)' },
    bank: { en: 'Bank transfer', sq: 'Transfertë bankare' },
    card: { en: 'Card', sq: 'Me kartë' }
};
export const ID_TYPES = {
    id: { en: 'ID card', sq: 'Kartë identiteti' },
    passport: { en: 'Passport', sq: 'Pasaportë' }
};
export const STATUSES = {
    draft: { en: 'Draft', sq: 'Draft' },
    active: { en: 'Out', sq: 'Në qira' },
    returned: { en: 'Back, to settle', sq: 'Kthyer, pa u mbyllur' },
    closed: { en: 'Closed', sq: 'Mbyllur' },
    cancelled: { en: 'Cancelled', sq: 'Anuluar' }
};
// What a payment line is. Rent and deposit come in; refunds go out.
export const PAYMENT_KINDS = {
    rent: { en: 'Rent paid', sq: 'Qira e paguar', sign: 1 },
    deposit: { en: 'Deposit received', sq: 'Depozitë e marrë', sign: 1 },
    charge: { en: 'Charges paid', sq: 'Detyrime të paguara', sign: 1 },
    rentRefund: { en: 'Rent refunded', sq: 'Qira e rimbursuar', sign: -1 },
    depositRefund: { en: 'Deposit returned', sq: 'Depozitë e kthyer', sign: -1 }
};

// ------------------------------------------------------------------ small helpers

export const round2 = n => Math.round((Number(n) || 0) * 100) / 100;
export const num = v => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
export const toMs = v => {
    if (v == null || v === '') return 0;
    if (typeof v === 'number') return v;
    if (v instanceof Date) return v.getTime();
    if (typeof v.toMillis === 'function') return v.toMillis();
    if (typeof v.seconds === 'number') return v.seconds * 1000;
    const t = Date.parse(v); return Number.isFinite(t) ? t : 0;
};
export const addMonths = (ms, months) => { const d = new Date(ms); d.setMonth(d.getMonth() + months); return d.getTime(); };

// NIPT and the personal number (numri personal, on the ID card) have the same shape: a letter,
// eight digits, a letter - e.g. M41828015A, J95103456K.
export const CODE_RE = /^[A-Z]\d{8}[A-Z]$/;
export const cleanCode = s => String(s || '').toUpperCase().replace(/[\s.\-/]/g, '');
export const validNipt = s => CODE_RE.test(cleanCode(s));
export const validPersonalNo = s => CODE_RE.test(cleanCode(s));

// ------------------------------------------------------------------ days and money

export const totalDays = lease => Math.max(0, Math.round(num(lease.days))) + (lease.extensions || []).reduce((s, x) => s + Math.max(0, Math.round(num(x.days))), 0);
export const dueAt = lease => toMs(lease.startAt) + totalDays(lease) * DAY;

// Days to charge for a machine out from start to back: every started 24 hours after the hour of
// grace is a full day, at least one day. The same rule gives the extra days when late and the
// unused days when early, so the two can never disagree.
export function chargedDays(startMs, backMs) {
    const out = backMs - startMs - GRACE;
    return Math.max(1, Math.ceil(out / DAY));
}

export const paid = (lease, kind) => round2((lease.payments || []).filter(p => p.kind === kind).reduce((s, p) => s + num(p.amount), 0));
export const rentPaid = lease => round2(paid(lease, 'rent') - paid(lease, 'rentRefund'));
export const depositHeld = lease => round2(paid(lease, 'deposit') - paid(lease, 'depositRefund'));
export const rentAgreed = lease => round2(totalDays(lease) * num(lease.dailyPrice));

// The settlement on return. ret: { at, missing:[{name, qty, value}], damage, cleaning, other }.
// balance > 0: the customer owes it (taken from the deposit first); < 0: unused rent to refund.
export function settlement(lease, ret = {}) {
    const start = toMs(lease.startAt), back = toMs(ret.at) || Date.now(), agreed = totalDays(lease);
    const charged = chargedDays(start, back);
    const daily = round2(num(lease.dailyPrice));
    const missing = round2((ret.missing || []).reduce((s, m) => s + num(m.value) * Math.max(1, Math.round(num(m.qty) || 1)), 0));
    const damage = round2(num(ret.damage)), cleaning = round2(num(ret.cleaning)), other = round2(num(ret.other));
    const charges = round2(missing + damage + cleaning + other);
    const rentDue = round2(charged * daily);
    const rentIn = rentPaid(lease), chargesIn = paid(lease, 'charge'), deposit = depositHeld(lease);
    const balance = round2(rentDue + charges - rentIn - chargesIn);
    const fromDeposit = balance > 0 ? round2(Math.min(balance, deposit)) : 0;
    const stillOwed = balance > 0 ? round2(balance - fromDeposit) : 0;
    const rentRefund = balance < 0 ? round2(-balance) : 0;
    const depositRefund = round2(deposit - fromDeposit);
    return {
        agreedDays: agreed, chargedDays: charged,
        extraDays: Math.max(0, charged - agreed), unusedDays: Math.max(0, agreed - charged),
        daily, rentDue, rentPaid: rentIn, chargesPaid: chargesIn,
        extraRent: round2(Math.max(0, charged - agreed) * daily), unusedRent: round2(Math.max(0, agreed - charged) * daily),
        missing, damage, cleaning, other, charges, balance,
        depositHeld: deposit, fromDeposit, stillOwed, rentRefund, depositRefund,
        toCustomer: round2(depositRefund + rentRefund - stillOwed)
    };
}

// Where a lease stands now. Out leases are 'out', 'dueToday' or 'late'.
export function phase(lease, now = Date.now()) {
    if (lease.status !== 'active') return lease.status || 'draft';
    const due = dueAt(lease);
    if (now > due + GRACE) return 'late';
    if (sameDay(now, due) || due - now < 12 * HOUR) return 'dueToday';
    return 'out';
}
const sameDay = (a, b) => { const x = new Date(a), y = new Date(b); return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate(); };
// Started days late right now (0 within the grace).
export const daysLate = (lease, now = Date.now()) => lease.status === 'active' ? Math.max(0, chargedDays(toMs(lease.startAt), now) - totalDays(lease)) : 0;

// ID photos may go once this date has passed (6 months after settling), unless disputed.
export const idPhotosDue = (lease, now = Date.now()) =>
    !lease.disputed && !lease.idPhotosDeletedAt && toMs(lease.idPhotosDeleteAfter) > 0 && toMs(lease.idPhotosDeleteAfter) <= now;

// A company lease with money still owed: the guarantor stays bound only if sued within 6 months of
// the day payment was due (settling + 5 days).
export function suretyDeadline(lease) {
    if (lease.customerType !== 'company' || !lease.return || !(num(lease.return.stillOwed) > 0)) return 0;
    const settled = toMs(lease.settledAt) || toMs(lease.return.at);
    return settled ? addMonths(settled + SETTLE_DAYS * DAY, SURETY_MONTHS) : 0;
}

// What a form must have before the lease can be handed over. Returns a list of problems (English
// and Albanian), empty when it can go.
export function problems(lease, { handover = false } = {}) {
    const out = [], p = lease.person || {}, c = lease.company || {};
    const add = (en, sq) => out.push({ en, sq });
    if (lease.customerType === 'company') {
        if (!String(c.name || '').trim()) add('Company name is missing.', 'Mungon emri i shoqërisë.');
        if (!validNipt(c.nipt)) add('NIPT must be a letter, 8 digits and a letter (e.g. L12345678A).', 'NIPT duhet të jetë shkronjë, 8 shifra dhe shkronjë (p.sh. L12345678A).');
    }
    if (!String(p.firstName || '').trim() || !String(p.lastName || '').trim()) add('First and last name of the person are missing.', 'Mungon emri dhe mbiemri i personit.');
    if (!validPersonalNo(p.personalNo)) add('Personal number must be a letter, 8 digits and a letter (on the ID card).', 'Numri personal duhet të jetë shkronjë, 8 shifra dhe shkronjë (te karta e identitetit).');
    if (!String(p.phone || '').trim()) add('Phone number is missing.', 'Mungon numri i telefonit.');
    if (!lease.machine || !String(lease.machine.name || '').trim()) add('Pick the machine.', 'Zgjidhni makinerinë.');
    if (!(Math.round(num(lease.days)) >= 1)) add('Days must be 1 or more.', 'Ditët duhet të jenë 1 ose më shumë.');
    if (!(num(lease.dailyPrice) > 0)) add('Daily price is missing.', 'Mungon çmimi ditor.');
    if (!toMs(lease.startAt)) add('Start date and time are missing.', 'Mungon data dhe ora e fillimit.');
    if (handover) {
        if (!String(p.idNumber || '').trim()) add('ID card or passport number is missing.', 'Mungon numri i kartës së identitetit ose pasaportës.');
        if (!String(lease.machine?.serialNumber || '').trim()) add('Serial number of the machine is missing.', 'Mungon numri serial i makinerisë.');
        if (!String(p.address || '').trim()) add('Address of the person is missing.', 'Mungon adresa e personit.');
    }
    const exp = toMs(p.idExpiry);
    if (exp && exp < toMs(lease.startAt || Date.now())) add('The ID document has expired.', 'Dokumenti i identifikimit ka skaduar.');
    return out;
}

// ------------------------------------------------------------------ text for the paper (Albanian)

const pad = n => String(n).padStart(2, '0');
export const dateSq = ms => { if (!ms) return ''; const d = new Date(ms); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
export const timeSq = ms => { if (!ms) return ''; const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const dateTimeSq = ms => ms ? `${dateSq(ms)}, ora ${timeSq(ms)}` : '';

// 1250.5 -> "1.250,50 €"
export function eurSq(n, { cents = true } = {}) {
    const v = round2(n), neg = v < 0, abs = Math.abs(v);
    const whole = Math.floor(abs + 1e-9), c = Math.round((abs - whole) * 100);
    const w = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${neg ? '−' : ''}${w}${cents || c ? ',' + pad(c) : ''} €`;
}

const ONES = ['zero', 'një', 'dy', 'tre', 'katër', 'pesë', 'gjashtë', 'shtatë', 'tetë', 'nëntë', 'dhjetë', 'njëmbëdhjetë', 'dymbëdhjetë',
    'trembëdhjetë', 'katërmbëdhjetë', 'pesëmbëdhjetë', 'gjashtëmbëdhjetë', 'shtatëmbëdhjetë', 'tetëmbëdhjetë', 'nëntëmbëdhjetë'];
const TENS = ['', '', 'njëzet', 'tridhjetë', 'dyzet', 'pesëdhjetë', 'gjashtëdhjetë', 'shtatëdhjetë', 'tetëdhjetë', 'nëntëdhjetë'];
function under1000(n) {
    const h = Math.floor(n / 100), r = n % 100, parts = [];
    if (h) parts.push(h === 1 ? 'njëqind' : ONES[h] + 'qind');
    if (r) parts.push(r < 20 ? ONES[r] : TENS[Math.floor(r / 10)] + (r % 10 ? ' e ' + ONES[r % 10] : ''));
    return parts.join(' e ');
}
// Whole numbers in Albanian words: 2350 -> "dy mijë e treqind e pesëdhjetë".
export function wordsSq(n) {
    n = Math.floor(Math.abs(Number(n) || 0));
    if (n === 0) return 'zero';
    const parts = [], mil = Math.floor(n / 1e6), th = Math.floor((n % 1e6) / 1000), rest = n % 1000;
    if (mil) parts.push(mil === 1 ? 'një milion' : under1000(mil) + ' milionë');
    if (th) parts.push(th === 1 ? 'një mijë' : under1000(th) + ' mijë');
    if (rest) parts.push(under1000(rest));
    return parts.join(' e ');
}
// 150.5 -> "njëqind e pesëdhjetë euro e pesëdhjetë cent"
export function eurWordsSq(x) {
    const v = Math.abs(round2(x)), whole = Math.floor(v + 1e-9), c = Math.round((v - whole) * 100);
    return `${wordsSq(whole)} euro${c ? ` e ${wordsSq(c)} cent` : ''}`;
}

// The customer's name as it prints: the company, or the person.
export const personName = lease => [lease.person?.firstName, lease.person?.lastName].map(s => String(s || '').trim()).filter(Boolean).join(' ');
export const customerName = lease => lease.customerType === 'company' && String(lease.company?.name || '').trim() ? String(lease.company.name).trim() : personName(lease);

// ------------------------------------------------------------------ photos (browser only)

// A photo from the camera or a file, made small enough for one Firestore record (under 1 MB):
// JPEG, longest side 1600 px, quality stepped down until it fits. ID cards stay readable at this size.
export async function compressPhoto(file, { maxSide = 1600, maxChars = 650000 } = {}) {
    const url = await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(r.error); r.readAsDataURL(file); });
    const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = () => reject(new Error('This file is not a picture.')); i.src = url; });
    let side = maxSide, quality = 0.82, out = '';
    for (let tries = 0; tries < 10; tries++) {
        const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const g = canvas.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height);
        g.drawImage(img, 0, 0, canvas.width, canvas.height);
        out = canvas.toDataURL('image/jpeg', quality);
        if (out.length <= maxChars) return out;
        if (quality > 0.62) quality = round2(quality - 0.1); else side = Math.round(side * 0.8);
    }
    if (out.length > 900000) throw new Error('The photo is too large.');
    return out;
}
