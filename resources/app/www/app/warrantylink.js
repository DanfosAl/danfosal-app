// Writes the joins between warranty sales and their EasyPOS receipts (warrantysale.js). The pairs
// are found when the data loads; this puts them in the database: the receipt becomes the sale (the
// serials, the certificate, the day it was sold), the warranty sale goes (or keeps only what the
// receipt didn't have), the certificate points at the receipt, and stock both took comes back once.
// One transaction per pair, so two devices opening the app at once can't do it twice.
import { db, doc, runTransaction, increment, setDoc, arrayUnion } from './firebase.js';
import { mergeUpdates, isWaiting } from './warrantysale.js';

async function join(m, w, r, how) {
    const knownIds = new Set((m.products || []).map(p => p._id));
    return runTransaction(db, async tx => {
        const wRef = doc(db, 'storeSales', w._id), rRef = doc(db, 'storeSales', r._id);
        const wSnap = await tx.get(wRef), rSnap = await tx.get(rRef);
        if (!wSnap.exists() || !rSnap.exists()) return false;
        const fw = { _id: w._id, ...wSnap.data() }, fr = { _id: r._id, ...rSnap.data() };
        if (!isWaiting(fw) || fr.warrantySale) return false;                       // done already
        const cardId = fw.warrantySale.cardId;
        const cRef = cardId ? doc(db, 'warrantyCards', cardId) : null;
        const cSnap = cRef ? await tx.get(cRef) : null;
        const card = cSnap && cSnap.exists() && cSnap.data().saleId === w._id ? { _id: cardId, ...cSnap.data() } : null;
        const u = mergeUpdates(fw, fr, { knownIds, card, now: Date.now(), how });
        tx.update(rRef, u.receipt);
        if (u.warranty) tx.update(wRef, u.warranty); else tx.delete(wRef);
        if (u.card) tx.update(cRef, u.card);
        u.stockBack.forEach(b => tx.update(doc(db, 'products', b.productId), { stock: increment(b.qty) }));
        return u;
    }).then(u => {
        if (!u) return false;
        // The screen that loaded them shows the joined sale at once, counted once.
        Object.assign(r, u.receipt);
        if (u.warranty) Object.assign(w, u.warranty);
        else if (m.sales) { const i = m.sales.indexOf(w); if (i >= 0) m.sales.splice(i, 1); }
        const card = u.card && (m.warranties || []).find(c => c._id === w.warrantySale?.cardId);
        if (card) Object.assign(card, u.card);
        u.stockBack.forEach(b => { const p = (m.products || []).find(x => x._id === b.productId); if (p) p.stock = (Number(p.stock) || 0) + b.qty; });
        return true;
    });
}

// The pairs of this load that nothing else could mean. Returns how many were written.
export async function linkWarrantySales(m) {
    if (!m || !m.warrantyPairs) return 0;
    let n = 0;
    for (const p of m.warrantyPairs.pairs) {
        try { if (await join(m, p.w, p.r, p.how)) n++; } catch (e) { console.warn('Couldn’t join a warranty sale to its receipt', e); }
    }
    return n;
}

// The owner's own choices in Sales.
export const joinWarrantySale = (m, w, r) => join(m, w, r, 'owner');
export const notSameWarrantySale = (wId, rId) => setDoc(doc(db, 'settings', 'warrantySales'), { notSame: arrayUnion(`${wId}|${rId}`) }, { merge: true });
