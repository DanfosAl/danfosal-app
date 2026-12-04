// Machine leases in Firestore - shared by Danfosal and Danfos Garanci (same file in
// WarrantyApp/www/js/lease/; tests/lease.test.mjs checks the copies match).
//
//   leaseFleet/{id}        the machines kept for renting: name, code, serialNumber, dailyPrice, deposit,
//                          replacementValue, accessories[{name, qty, value}], hourMeter, status, notes
//   leases/{id}            one agreement: leaseNo QRA-YYYY-NNNN, status draft|active|returned|closed|cancelled,
//                          customer (person / company + the person who signs), machine snapshot, period,
//                          payments[], extensions[], return{}, timeline[]
//   leases/{id}/photos     {kind: id|out|return|signed, name, dataUrl, createdAt} - one photo per record
//                          (under 1 MB each); ID photos are deleted 6 months after settling
//   leaseSettings/main     {representative}: who signs for Danfos
//   counters/leaseNo       {year, seq}: the next number, safe with both apps open
import {
    collection, doc, getDocs, getDoc, addDoc, setDoc, updateDoc, deleteDoc, runTransaction, writeBatch,
    Timestamp, arrayUnion, query, where
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js';
import { toMs, addMonths, ID_PHOTO_MONTHS, idPhotosDue } from './lease-core.js';

const withId = d => ({ id: d.id, ...d.data() });
export const ts = ms => Timestamp.fromMillis(Math.round(ms));
export const now = () => Timestamp.now();

export function leaseStore(db, appName = 'Danfosal') {
    const leaseRef = id => doc(db, 'leases', id);
    const note = (text, extra = {}) => ({ at: Timestamp.now(), text, app: appName, ...extra });

    async function nextLeaseNo() {
        const ref = doc(db, 'counters', 'leaseNo'), year = new Date().getFullYear();
        let out = '';
        await runTransaction(db, async tx => {
            const snap = await tx.get(ref), data = snap.exists() ? snap.data() : {};
            const seq = (data.year === year ? (data.seq || 0) : 0) + 1;
            tx.set(ref, { year, seq });
            out = `QRA-${year}-${String(seq).padStart(4, '0')}`;
        });
        return out;
    }

    return {
        nextLeaseNo,
        async fleet() { return (await getDocs(collection(db, 'leaseFleet'))).docs.map(withId); },
        async saveFleet(id, data) {
            const body = { ...data, updatedAt: now() };
            if (id) { await updateDoc(doc(db, 'leaseFleet', id), body); return id; }
            return (await addDoc(collection(db, 'leaseFleet'), { ...body, createdAt: now() })).id;
        },
        async deleteFleet(id) { await deleteDoc(doc(db, 'leaseFleet', id)); },

        async leases() { return (await getDocs(collection(db, 'leases'))).docs.map(withId); },
        async lease(id) { const s = await getDoc(leaseRef(id)); return s.exists() ? withId(s) : null; },

        // A new lease gets its number straight away, so a draft prints with it too.
        async create(data, timelineText) {
            const leaseNo = await nextLeaseNo();
            const ref = await addDoc(collection(db, 'leases'), {
                ...data, leaseNo, createdIn: appName, createdAt: now(), updatedAt: now(),
                timeline: [note(timelineText || `Kontrata ${leaseNo} u krijua`)]
            });
            return { id: ref.id, leaseNo };
        },
        async update(id, patch, timelineText) {
            const body = { ...patch, updatedAt: now() };
            if (timelineText) body.timeline = arrayUnion(note(timelineText));
            await updateDoc(leaseRef(id), body);
        },
        // Payments are appended, never rewritten, so both apps can add at once.
        async addPayments(id, payments, timelineText, patch = {}) {
            const list = payments.filter(p => Number(p.amount) > 0).map(p => ({ ...p, at: p.at || Timestamp.now(), app: appName }));
            const body = { ...patch, updatedAt: now() };
            if (list.length) body.payments = arrayUnion(...list);
            if (timelineText) body.timeline = arrayUnion(note(timelineText));
            await updateDoc(leaseRef(id), body);
        },

        // More days: appended to extensions[], with the payment for them if taken now.
        async extend(id, { days, why = '' }, payment, endMs, timelineText) {
            const body = { extensions: arrayUnion({ at: Timestamp.now(), days, note: why, app: appName }), endAt: ts(endMs), updatedAt: now() };
            if (payment && Number(payment.amount) > 0) body.payments = arrayUnion({ ...payment, at: Timestamp.now(), app: appName });
            if (timelineText) body.timeline = arrayUnion(note(timelineText));
            await updateDoc(leaseRef(id), body);
        },
        // Only a draft is ever deleted (a lease that was handed over is cancelled instead).
        async deleteDraft(id) {
            const snap = await getDocs(collection(db, 'leases', id, 'photos'));
            const batch = writeBatch(db);
            snap.docs.forEach(d => batch.delete(d.ref));
            batch.delete(leaseRef(id));
            await batch.commit();
        },
        // The shop's catalogue, to name a rental machine like the product it is.
        async products() {
            return (await getDocs(collection(db, 'products'))).docs.map(d => { const x = d.data(); return { id: d.id, name: x.name || '', code: x.code || '', price: Number(x.price) || 0 }; })
                .filter(p => p.name).sort((a, b) => a.name.localeCompare(b.name));
        },

        async photos(id, { withData = true } = {}) {
            const list = (await getDocs(collection(db, 'leases', id, 'photos'))).docs.map(withId);
            list.sort((a, b) => toMs(a.createdAt) - toMs(b.createdAt));
            return withData ? list : list.map(({ dataUrl, ...rest }) => rest);
        },
        async addPhoto(id, { kind, name = '', dataUrl }) {
            return (await addDoc(collection(db, 'leases', id, 'photos'), { kind, name, dataUrl, createdAt: now(), app: appName })).id;
        },
        async deletePhoto(id, photoId) { await deleteDoc(doc(db, 'leases', id, 'photos', photoId)); },

        // Settled leases: the ID photos may go 6 months later (not while disputed).
        idDeleteAfter: settledMs => ts(addMonths(settledMs, ID_PHOTO_MONTHS)),

        // Deletes the ID photos of every lease whose time has come. Returns how many leases.
        async purgeIdPhotos(leases, nowMs = Date.now()) {
            let n = 0;
            for (const l of leases.filter(x => idPhotosDue(x, nowMs))) {
                const snap = await getDocs(query(collection(db, 'leases', l.id, 'photos'), where('kind', '==', 'id')));
                const batch = writeBatch(db);
                snap.docs.forEach(d => batch.delete(d.ref));
                batch.update(leaseRef(l.id), { idPhotosDeletedAt: now(), timeline: arrayUnion(note(`Fotot e dokumentit të identifikimit u fshinë (${snap.size}), sipas afatit të ruajtjes`)) });
                await batch.commit();
                n++;
            }
            return n;
        },
        async deleteIdPhotosNow(id) {
            const snap = await getDocs(query(collection(db, 'leases', id, 'photos'), where('kind', '==', 'id')));
            const batch = writeBatch(db);
            snap.docs.forEach(d => batch.delete(d.ref));
            batch.update(leaseRef(id), { idPhotosDeletedAt: now(), timeline: arrayUnion(note(`Fotot e dokumentit të identifikimit u fshinë (${snap.size})`)) });
            await batch.commit();
            return snap.size;
        },

        async settings() { const s = await getDoc(doc(db, 'leaseSettings', 'main')); return s.exists() ? s.data() : {}; },
        async saveSettings(data) { await setDoc(doc(db, 'leaseSettings', 'main'), { ...data, updatedAt: now() }, { merge: true }); }
    };
}
