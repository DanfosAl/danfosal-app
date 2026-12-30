// One-time price rise, 1 January 2027: every MACHINE's selling price x 1.081 (owner, 30 Dec 2026: "only for
// machines not accessories or detergents"). Everything else keeps its price.
//
//   node price-rise.mjs            dry run: reads, says what would change, writes nothing
//   node price-rise.mjs --apply    does it (30 Dec 2026 to 15 Jan 2027, Tirana time, once)
//   node price-rise.mjs --undo     puts the old prices back; a price changed since is left alone
//
// - Priced in Lek: priceLek x 1.081 to the nearest 100 L (below 1,000 L: nearest 10 L), and the euro
//   price again at the stored day's rate. Priced in euros: price x 1.081, to the cent.
// - All or nothing: one Firestore transaction reads the products and writes every new price together
//   with the backup, dataFixes/price-rise-2027-01. While that document exists the rise can't run
//   again, and each raised product also carries priceRise {id}, which a run skips.
// - Danfosal goes BEFORE the website: the website sync copies Danfosal's Lek prices to danfosal.com, so
//   with the website raised first it would put the old ones back. Danfosal: 30 Dec (the shop PC is off
//   after that); the sync holds prices until 1 January 00:05, when the website raises its own.
// - EasyPOS is not touched. The new prices go on Stock > Prices' EasyPOS list, like any price change.
import { createRequire } from 'node:module';
import { existsSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const RISE = { id: '2027-01', factor: 1.081, why: 'New year prices 2027: +8.1%', from: '2026-12-30T00:00:00+01:00', until: '2027-01-15T23:59:59+01:00' };
const BACKUP = `price-rise-${RISE.id}`;
const SYNC_LOCK = 'C:\\Danfosal\\Reports\\website-sync\\running.lock';

const num = x => Number(x) || 0;
const r2 = x => Math.round(x * 100) / 100;
const isLek = p => p.priceCurrency === 'ALL' && num(p.priceLek) > 0;

// Whole-number sums, so the website's plugin (danfos-cmimet-2027) lands on the same price every time.
// Machines: every Kärcher part number starting with 1. (2-9 are accessories, spare parts, detergents), and
// these others by code, or by name when they have none. Trolleys, pads, brushes, tools: not machines.
const OTHER_MACHINES = new Set(['STREET SWEEPER', 'B85', 'RD ON 70-01', '1001', 'SC5100B', 'SC4500B', '1000', 'B40', 'SC5100E', '1015', 'ST 200 KT', 'ST 170 KT', 'STAR 10L', '31003', '1610', 'STAR HEAT', 'STRGMB', 'STR 8.714 KM', '1671-1670', '1550', 'ORN-550', 'STAR3435', 'STR 3420', 'SS-B', 'SM1', 'BORA']);
const MACHINES_WITHOUT_CODE = new Set(['SG 4/2 EU', 'WV6']);
export const isMachine = p => { const code = String(p.code || '').trim(); return code ? /^1\.\d{3}-/.test(code) || OTHER_MACHINES.has(code) : MACHINES_WITHOUT_CODE.has(String(p.name || '').trim()); };

export const raiseLek = lek => { const step = lek < 1000 ? 10 : 100; return Math.floor((Math.round(lek) * 1081 + 500 * step) / (1000 * step)) * step; };
export const raiseEuro = eur => Math.floor((Math.round(eur * 100) * 1081 + 500) / 1000) / 100;
export const inWindow = now => now >= Date.parse(RISE.from) && now <= Date.parse(RISE.until);

// products -> { changes: [{ id, name, was, price, wasLek, priceLek }], skipped: [{ name, why }] }
export function planRise(all, rate) {
    const products = all.filter(isMachine);
    if (products.some(isLek) && !(rate > 50 && rate < 200)) throw new Error('The day\'s rate (settings/exchangeRate) is missing: Lek prices can\'t be worked out.');
    const changes = [], skipped = [];
    for (const p of products) {
        if (p.priceRise && p.priceRise.id === RISE.id) { skipped.push({ name: p.name, why: 'already raised' }); continue; }
        if (isLek(p)) {
            const priceLek = raiseLek(num(p.priceLek));
            changes.push({ id: p._id, name: p.name, was: num(p.price), price: r2(priceLek / rate), wasLek: num(p.priceLek), priceLek });
        } else if (num(p.price) > 0) changes.push({ id: p._id, name: p.name, was: num(p.price), price: raiseEuro(num(p.price)), wasLek: null, priceLek: null });
        else skipped.push({ name: p.name, why: 'no price' });
    }
    return { changes, skipped };
}

// The backup's changes + today's products -> what to put back. The Lek price decides for a Lek product
// (its euro price moves with the rate every morning).
export function planUndo(changes, products, rate) {
    const byId = new Map(products.map(p => [p._id, p]));
    const back = [], left = [];
    for (const c of changes) {
        const p = byId.get(c.id);
        if (!p) { left.push({ name: c.name, why: 'no longer in Danfosal' }); continue; }
        const same = c.priceLek ? isLek(p) && num(p.priceLek) === c.priceLek : !isLek(p) && Math.abs(num(p.price) - c.price) < 0.005;
        if (!same) { left.push({ name: c.name, why: 'price changed since' }); continue; }
        back.push({ id: c.id, name: c.name, now: num(p.price), price: c.wasLek ? r2(c.wasLek / rate) : c.was, priceLek: c.wasLek });
    }
    return { back, left };
}

const rows = snap => snap.docs.map(d => ({ _id: d.id, ...d.data() }));
const history = (p, price, was, at, why) => [...(Array.isArray(p.priceHistory) ? p.priceHistory : []), { price, was, at, why }];

export async function applyRise(db, { now = Date.now() } = {}) {
    if (!inWindow(now)) throw new Error('Not now: the rise only runs from 30 Dec 2026 to 15 Jan 2027.');
    return db.runTransaction(async tx => {
        const backupRef = db.collection('dataFixes').doc(BACKUP);
        const backup = await tx.get(backupRef);
        if (backup.exists) throw new Error('Already done once (dataFixes/' + BACKUP + '). Nothing changed.');
        const rate = num(((await tx.get(db.collection('settings').doc('exchangeRate'))).data() || {}).lekPerEur);
        const products = rows(await tx.get(db.collection('products')));
        const plan = planRise(products, rate);
        const byId = new Map(products.map(p => [p._id, p]));
        for (const c of plan.changes) tx.update(db.collection('products').doc(c.id), {
            price: c.price, ...(c.priceLek ? { priceLek: c.priceLek } : {}),
            priceHistory: history(byId.get(c.id), c.price, c.was, now, RISE.why), priceRise: { id: RISE.id, at: now }
        });
        tx.create(backupRef, { what: RISE.why, factor: RISE.factor, rate, at: new Date(now), changes: plan.changes, skipped: plan.skipped });
        return { ...plan, rate };
    });
}

export async function undoRise(db, { now = Date.now(), deleteField } = {}) {
    return db.runTransaction(async tx => {
        const backupRef = db.collection('dataFixes').doc(BACKUP);
        const backup = await tx.get(backupRef);
        if (!backup.exists) throw new Error('Nothing to undo: the rise has not been done.');
        if (backup.data().undoneAt) throw new Error('Already undone. Nothing changed.');
        const rate = num(((await tx.get(db.collection('settings').doc('exchangeRate'))).data() || {}).lekPerEur);
        const products = rows(await tx.get(db.collection('products')));
        const plan = planUndo(backup.data().changes, products, rate);
        const byId = new Map(products.map(p => [p._id, p]));
        for (const c of plan.back) tx.update(db.collection('products').doc(c.id), {
            price: c.price, ...(c.priceLek ? { priceLek: c.priceLek } : {}),
            priceHistory: history(byId.get(c.id), c.price, c.now, now, 'New year prices 2027 undone'), priceRise: deleteField()
        });
        tx.update(backupRef, { undoneAt: new Date(now), leftAlone: plan.left });
        return plan;
    });
}

async function main() {
    const args = process.argv.slice(2);
    const unknown = args.filter(a => !['--apply', '--undo'].includes(a));
    if (unknown.length || args.length > 1) throw new Error('Use no option (dry run), --apply or --undo.');
    const firebase = createRequire(import.meta.url)('../../resources/app/firebase-admin-config.js');
    const db = firebase.initializeFirebase();
    const deleteField = () => firebase.getAdmin().firestore.FieldValue.delete();
    try {
        if (args.length && existsSync(SYNC_LOCK) && Date.now() - statSync(SYNC_LOCK).mtimeMs < 15 * 60000) throw new Error('The website sync is running. Try again in a few minutes.');
        if (args[0] === '--undo') {
            const { back, left } = await undoRise(db, { deleteField });
            console.log(`Undone: ${back.length} old prices put back, ${left.length} left alone.`);
            left.forEach(l => console.log(`  left: ${l.name} (${l.why})`));
            return;
        }
        const plan = args[0] === '--apply' ? await applyRise(db)
            : planRise(rows(await db.collection('products').get()), num(((await db.collection('settings').doc('exchangeRate').get()).data() || {}).lekPerEur));
        const lek = plan.changes.filter(c => c.priceLek).length;
        console.log(`${args[0] ? 'DONE' : 'Dry run, nothing written'}: ${plan.changes.length} prices (${lek} in Lek, ${plan.changes.length - lek} in euros), ${plan.skipped.length} skipped. Only machines.`);
        plan.skipped.forEach(s => console.log(`  skipped: ${s.name} (${s.why})`));
        if (!args[0]) plan.changes.forEach(c => console.log(`  ${c.name}: ${c.priceLek ? `${c.wasLek} L -> ${c.priceLek} L` : `${c.was} € -> ${c.price} €`}`));
    } finally { await db.terminate().catch(() => { }); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(e => { console.error(`NOT DONE: ${e.message}`); process.exitCode = 1; });
