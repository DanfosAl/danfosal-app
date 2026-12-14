// In-memory stand-in for the Firebase app, auth and Firestore modules (one file answers all three
// gstatic URLs). Never contacts Firebase. Based on WarrantyApp/tests/firebase-fixture.js, plus what
// the lease screens use: arrayUnion, writeBatch, deleteDoc, setDoc merge, the auth calls of signin.js;
// and what the warranty-sale screens use: increment, range queries on a nested field, tx.delete.
const state = window.__mock ||= { records: window.__seed || {}, writes: [], listeners: [], seq: 0 };
export class Timestamp {
    constructor(ms) { this.seconds = Math.floor(ms / 1000); this.nanoseconds = (ms % 1000) * 1e6; }
    toMillis() { return this.seconds * 1000 + this.nanoseconds / 1e6; } toDate() { return new Date(this.toMillis()); }
    static now() { return new Timestamp(Date.now()); } static fromDate(d) { return new Timestamp(d.getTime()); } static fromMillis(ms) { return new Timestamp(ms); }
}
const UNION = Symbol('union'), DELETE = Symbol('delete'), INC = Symbol('inc');
export const arrayUnion = (...items) => ({ [UNION]: items });
export const arrayRemove = (...items) => ({ [UNION]: [], remove: items });
export const deleteField = () => ({ [DELETE]: true });
export const increment = n => ({ [INC]: n });
function copy(v) {
    if (v == null) return v;
    if (v.$ms != null) return new Timestamp(v.$ms);
    if (v instanceof Timestamp || v.toMillis) return new Timestamp(v.toMillis());
    if (Array.isArray(v)) return v.map(copy);
    if (typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)]));
    return v;
}
function merge(old, data) {
    const out = { ...(old || {}) };
    for (const [k, v] of Object.entries(data)) {
        if (v && v[UNION]) out[k] = [...(out[k] || []), ...v[UNION].map(copy)];
        else if (v && v[DELETE]) delete out[k];
        else if (v && v[INC] !== undefined) out[k] = (Number(out[k]) || 0) + v[INC];
        else out[k] = copy(v);
    }
    return out;
}
function snapshot(ref) { const data = state.records[ref.path]; return { id: ref.id, ref, exists: () => data !== undefined, data: () => copy(data) }; }
export const initializeApp = () => ({}); export const getApps = () => []; export const getFirestore = () => ({});
const user = { uid: 'fixture', isAnonymous: false, email: 'fixture@test' };
export const getAuth = () => ({ currentUser: user });
export const onAuthStateChanged = (auth, cb) => { queueMicrotask(() => cb(user)); return () => {}; };
export const signInAnonymously = async () => ({ user }); export const signInWithEmailAndPassword = async () => ({ user });
export const sendPasswordResetEmail = async () => {}; export const signOut = async () => {}; export const setPersistence = async () => {};
export const browserLocalPersistence = {}; export const getAnalytics = () => ({}); export const logEvent = () => {};
export function collection(base, ...segments) { const path = [base.path, ...segments].filter(Boolean).join('/'); return { path, id: path.split('/').at(-1) }; }
export function doc(base, ...segments) { if (!segments.length) segments = [`new-${++state.seq}`]; return collection(base, ...segments); }
export const where = (field, op, value) => ({ field, op, value }); export const orderBy = (...a) => ({ order: a }); export const limit = n => ({ limit: n });
export const query = (ref, ...filters) => ({ ...ref, filters });
export const getDoc = async ref => snapshot(ref);
export async function getDocs(ref) {
    let docs = Object.keys(state.records).filter(p => p.startsWith(ref.path + '/') && p.slice(ref.path.length + 1).indexOf('/') < 0).map(p => snapshot({ path: p, id: p.split('/').at(-1) }));
    const field = (d, path) => path.split('.').reduce((o, k) => o == null ? undefined : o[k], d.data());
    const ops = { 'in': (a, b) => b.includes(a), '==': (a, b) => a === b, '>=': (a, b) => a !== undefined && a >= b, '<=': (a, b) => a !== undefined && a <= b, '>': (a, b) => a !== undefined && a > b, '<': (a, b) => a !== undefined && a < b };
    for (const f of ref.filters || []) { if (f.field) docs = docs.filter(d => ops[f.op] ? ops[f.op](field(d, f.field), f.value) : true); if (f.limit) docs = docs.slice(0, f.limit); }
    return { docs, size: docs.length, empty: !docs.length, forEach: fn => docs.forEach(fn), metadata: { fromCache: false } };
}
function notify() { for (const [ref, fn] of state.listeners) getDocs(ref).then(fn); }
function apply(kind, ref, data, opts) {
    if (kind === 'update' && !state.records[ref.path]) throw new Error('Missing document ' + ref.path);
    if (kind === 'delete') { delete state.records[ref.path]; state.writes.push({ kind, path: ref.path }); return; }
    state.records[ref.path] = kind === 'update' || opts?.merge ? merge(state.records[ref.path], data) : merge({}, data);
    state.writes.push({ kind, path: ref.path });
}
export const addDoc = async (ref, data) => { const t = doc(ref); apply('set', t, data); notify(); return t; };
export const updateDoc = async (ref, data) => { apply('update', ref, data); notify(); };
export const setDoc = async (ref, data, opts) => { apply('set', ref, data, opts); notify(); };
export const deleteDoc = async ref => { apply('delete', ref); notify(); };
export function writeBatch() { const ops = []; return { set: (r, d, o) => ops.push(['set', r, d, o]), update: (r, d) => ops.push(['update', r, d]), delete: r => ops.push(['delete', r]), commit: async () => { ops.forEach(a => apply(...a)); notify(); } }; }
export async function runTransaction(db, cb) { const pending = []; const tx = { get: async r => snapshot(r), set: (r, d) => pending.push(['set', r, d]), update: (r, d) => pending.push(['update', r, d]), delete: r => pending.push(['delete', r]) }; const out = await cb(tx); pending.forEach(a => apply(...a)); notify(); return out; }
export function onSnapshot(ref, next) { const pair = [ref, next]; state.listeners.push(pair); getDocs(ref).then(next); return () => { state.listeners = state.listeners.filter(x => x !== pair); }; }
