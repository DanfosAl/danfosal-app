// Warranty sales: a machine sold before its EasyPOS receipt is printed (owner, 14 Dec 2026: "sometimes
// I sell outside easyPOS and record them later, since I haven't entered the new items in the
// warehouse yet or easyPOS isn't working, but I issue a warranty for those sales. When I make a
// warranty card and nothing comes from easyPOS, still record it as a sale and identify the machine;
// later, when I print the invoice from easyPOS, link the invoice and the sale properly").
//
//   - Danfos Garanci, issuing a card without picking a receipt, records the sale with it
//     (saleFromCard): the machines linked to their Stock products, the price the owner confirms
//     (filled with the shop price), the serials, the customer; the machines leave stock; the sale
//     waits for its receipt (`warrantySale.status: 'waiting'`) and the card points to it.
//   - When the receipt is printed, the till bridge records it as usual (and takes stock again).
//     Danfosal App pairs the two here (pairWarrantySales) and joins them (mergeUpdates): the
//     receipt is the sale from then on, with the serials and the card; the warranty sale is
//     deleted (or keeps only lines the receipt didn't have, still waiting), and stock taken twice
//     is given back once.
//   - Joined by itself only when nothing else could be meant: the receipt carries the card's
//     customer name, or it is the only receipt for the only warranty sale with that machine. The
//     rest is a question in Sales (Same sale / Not the same), like online orders and their receipts.
//
// Pure: no imports. Danfosal App uses it; Danfos Garanci has a copy (WarrantyApp/www/js/warrantysale.js,
// tests/warrantysale.test.mjs checks the two are the same).

export const WAIT_DAYS = 45;              // a receipt printed up to this long after the sale can be its receipt
export const SUGGEST_DAYS = 120;          // older warranty sales are not suggested any more
const DAY = 86400000;
const VAT = 1.2;
const r2 = n => Math.round(n * 100) / 100;
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
// Placeholders the receipts use when nobody gave a name (the same as data.js WALKIN).
const WALKIN = /walk.?in|klient.*(pa|i )|klien(t)?\s+privat|^pa\s+klient|anonim|^-+$|^\?+$|^n\/?a$/i;
const named = s => { const n = String(s || '').trim(); return !!n && !WALKIN.test(n); };
const shortInvoice = n => String(n || '').split('/').slice(0, 2).join('/');
const invoiceOf = s => s.invoiceNumber || (s.easypos && s.easypos.invoiceNumber) || '';
const realSerial = v => { const s = String(v || '').trim(); return !s || /^x+$/i.test(s) || /^[-_.?*\s]+$/.test(s) ? '' : s; };

export const isWaiting = s => !!(s && s.warrantySale && s.warrantySale.status === 'waiting');
export const isJoined = s => !!(s && s.warrantySale && s.warrantySale.status === 'linked');

// ------------------------------------------------------------------ Garanci: the sale behind a card

// The Stock product a card row names: by its code first (the autocomplete fills it), then by the
// exact name. Nothing is guessed: an unknown machine stays a line of its own, not linked, no stock.
export function productForRow(row, products) {
    const code = fold(row.modelCode);
    if (code) { const p = products.find(x => fold(x.code) === code); if (p) return p; }
    const name = fold(row.name);
    if (!name) return null;
    const hits = products.filter(x => fold(x.name) === name);
    return hits.length === 1 ? hits[0] : null;
}

// The price Garanci fills in: Lek for a product priced in Lek, otherwise euros.
export function shopPrice(p) {
    if (p && p.priceCurrency === 'ALL' && Number(p.priceLek) > 0) return { price: Number(p.priceLek), currency: 'ALL' };
    return { price: p ? Number(p.price) || 0 : 0, currency: 'EUR' };
}

const netCostOf = p => Number(p.baseCost) > 0 ? Number(p.baseCost) : Number(p.cost) > 0 ? Number(p.cost) / VAT : 0;

// rows: [{name, modelCode, serial, price, currency: 'EUR' | 'ALL'}], in the order of the card's
// items (card item k is sale line k). lekPerEur: the day's rate, for prices in Lek.
// -> {sale (without timestamp), stock: [{productId, qty}]}
export function saleFromCard({ rows, products, customerName = '', customerId = null, certNo = '', cardId = '', invoiceNumber = '', lekPerEur = 0, at = Date.now() }) {
    let lekTotal = 0;
    const items = rows.map(row => {
        const p = productForRow(row, products);
        const price = Number(row.price) || 0;
        const lek = row.currency === 'ALL';
        if (lek && !(lekPerEur > 0)) throw new Error('No exchange rate for a price in Lek');
        if (lek) lekTotal += price;
        const line = {
            name: p ? p.name : String(row.name || '').trim(), quantity: 1,
            price: lek ? r2(price / lekPerEur) : r2(price),
            cost: p ? Number(p.cost) || 0 : 0, netCost: p ? r2(netCostOf(p)) : 0,
            productId: p ? p._id : null, code: (p && p.code) || String(row.modelCode || '').trim(),
            serialNumber: String(row.serial || '').trim()
        };
        if (lek) line.priceLek = price;
        return line;
    });
    const sale = {
        items, total: r2(items.reduce((a, i) => a + i.price * i.quantity, 0)),
        paymentMethod: 'unknown', type: 'store', source: 'warranty',
        notes: `Danfos Garanci ${certNo}: sold without a till receipt; waiting for the EasyPOS receipt`,
        clientName: String(customerName || '').trim() || 'Walk-in Customer',
        warrantySale: { status: 'waiting', certNo, cardId, recordedAt: at }
    };
    // A receipt number typed on the card that Danfosal doesn't have yet: when it arrives, it is this sale's.
    if (shortInvoice(invoiceNumber).trim()) sale.warrantySale.invoiceNumber = shortInvoice(invoiceNumber).trim();
    if (customerId) sale.customerId = customerId;
    if (lekTotal) sale.lek = { total: lekTotal, rate: lekPerEur };
    const stock = new Map();
    items.forEach(i => { if (i.productId) stock.set(i.productId, (stock.get(i.productId) || 0) + i.quantity); });
    return { sale, stock: [...stock].map(([productId, qty]) => ({ productId, qty })) };
}

// The sale a typed invoice number means ("348/2026"), if Danfosal has it: then the card is linked to
// that receipt and no second sale is recorded.
export function saleForInvoice(sales, typed) {
    const want = shortInvoice(String(typed || '').trim());
    if (!/\d/.test(want)) return null;
    const hits = sales.filter(s => !s.isReturn && shortInvoice(invoiceOf(s)) === want);
    return hits.length === 1 ? hits[0] : null;
}

// ------------------------------------------------------------------ Danfosal: which receipt is whose

// took: the line took its product from stock when it was recorded (Garanci for a warranty sale, the
// till bridge for a receipt line it matched). A line linked by hand later (costProductId) may not have.
const linesOf = (s, knownIds) => (s.items || []).map((i, index) => ({
    index, id: [i.costProductId, i.productId].find(x => x && knownIds.has(x)) || '',
    took: !!(i.productId && knownIds.has(i.productId)),
    code: fold(i.code || i.productCode), name: fold(i.name || i.product || i.productName), qty: Number(i.quantity) || 1, item: i
})).filter(l => l.item && !l.item.isService && (l.id || l.code || l.name));
// The same machine: the same Stock product, else the same code, else one name inside the other.
const sameLine = (a, b) => a.id && b.id ? a.id === b.id
    : a.code && b.code ? a.code === b.code
        : a.name.length >= 4 && b.name.length >= 4 && (a.name.includes(b.name) || b.name.includes(a.name));

// Can receipt r be the receipt of warranty sale w? -> 'number' (the receipt number typed on the card),
// 'name' (the receipt carries the card's customer), 'line' (same machine, nothing says otherwise) or null.
export function matchKind(w, r, { knownIds, saleTime, hasCard = () => false }) {
    if (!isWaiting(w) || !r || r._id === w._id || r.type !== 'easypos' || r.isReturn || r.warrantySale) return null;
    if (r.onlineOrderId || r._onlineOrder || hasCard(r)) return null;           // an online order's, or sold with a card of its own
    const wt = saleTime(w), rt = saleTime(r);
    if (!wt || !rt || rt < wt - DAY || rt > wt + WAIT_DAYS * DAY) return null;
    const typed = w.warrantySale.invoiceNumber;
    if (typed && shortInvoice(invoiceOf(r)) === typed) return 'number';
    const wl = linesOf(w, knownIds), rl = linesOf(r, knownIds);
    if (!wl.some(a => rl.some(b => sameLine(a, b)))) return null;
    const who = r.clientName || r.customerName || '';
    if (named(who) && !named(w.clientName)) return 'line';
    if (named(who) && fold(who).length >= 5 && fold(who) === fold(w.clientName)) return 'name';
    return named(who) ? 'other' : 'line';                                       // 'other': in someone else's name - only ever a question
}

// -> {pairs: [{w, r, how: 'number' | 'name' | 'only'}], suggestions: [{w, r}]}
export function pairWarrantySales(sales = [], { knownIds = new Set(), notSame = new Set(), saleTime, hasCard, now = Date.now() } = {}) {
    const waiting = sales.filter(isWaiting);
    if (!waiting.length) return { pairs: [], suggestions: [] };
    const t0 = Math.min(...waiting.map(saleTime).filter(Boolean)) - DAY;
    const receipts = sales.filter(r => r.type === 'easypos' && !r.isReturn && !r.warrantySale && saleTime(r) >= t0);
    const cands = [];
    for (const w of waiting) for (const r of receipts) {
        if (notSame.has(`${w._id}|${r._id}`)) continue;
        const kind = matchKind(w, r, { knownIds, saleTime, hasCard });
        if (kind) cands.push({ w, r, kind, gap: Math.abs(saleTime(r) - saleTime(w)) });
    }
    // By itself only when the receipt has every machine of the sale (or carries the number typed on the card).
    cands.forEach(c => { c.whole = c.kind === 'number' || coversAll(c.w, c.r, knownIds); c.exact = c.whole && sameMachines(c.w, c.r, knownIds); });
    const perW = new Map(), perR = new Map(), exactR = new Map();
    const add = (map, id) => map.set(id, (map.get(id) || 0) + 1);
    cands.filter(c => c.whole && c.kind !== 'other').forEach(c => { add(perW, c.w._id); add(perR, c.r._id); if (c.exact) add(exactR, c.r._id); });
    const pairs = [], usedW = new Set(), usedR = new Set(), suggestions = [];
    cands.sort((a, b) => a.gap - b.gap);
    for (const kind of ['number', 'name']) for (const c of cands.filter(x => x.kind === kind && x.whole)) {
        if (usedW.has(c.w._id) || usedR.has(c.r._id)) continue;
        pairs.push({ w: c.w, r: c.r, how: kind }); usedW.add(c.w._id); usedR.add(c.r._id);
    }
    // The only receipt with all of the sale's machines, nobody else's name on it, for the only warranty
    // sale it can be - or the only one whose machines it has exactly (a receipt with a cleaner and a
    // vacuum is the two-machine sale's, not the one-vacuum sale's).
    for (const c of cands.filter(x => x.kind === 'line' && x.whole)) {
        if (usedW.has(c.w._id) || usedR.has(c.r._id)) continue;
        if (perW.get(c.w._id) === 1 && (perR.get(c.r._id) === 1 || (c.exact && exactR.get(c.r._id) === 1))) { pairs.push({ w: c.w, r: c.r, how: 'only' }); usedW.add(c.w._id); usedR.add(c.r._id); }
    }
    for (const c of cands) if (!usedW.has(c.w._id) && !usedR.has(c.r._id)) suggestions.push({ w: c.w, r: c.r });
    return { pairs, suggestions: suggestions.filter(x => !usedW.has(x.w._id) && !usedR.has(x.r._id) && saleTime(x.w) >= now - SUGGEST_DAYS * DAY) };
}

// Which receipt line each warranty-sale line is: w line index -> r line index. Two machines of the
// same model can be one receipt line of quantity 2. Lines the receipt doesn't have are left out.
function lineMap(w, r, knownIds) {
    const wl = linesOf(w, knownIds), rl = linesOf(r, knownIds).map(b => ({ ...b, left: b.qty }));
    const map = new Map();
    for (const a of wl) {
        const b = rl.find(x => x.left >= a.qty && sameLine(a, x));
        if (b) { b.left -= a.qty; map.set(a.index, b.index); }
    }
    return { map, wl, rl };
}
// Every machine of the warranty sale is on the receipt.
export const coversAll = (w, r, knownIds) => { const { map, wl } = lineMap(w, r, knownIds); return wl.length > 0 && map.size === wl.length; };
// ... and nothing else is.
const units = lines => lines.reduce((a, l) => a + l.qty, 0);
export const sameMachines = (w, r, knownIds) => { const { map, wl, rl } = lineMap(w, r, knownIds); return wl.length > 0 && map.size === wl.length && units(rl) === units(wl); };

// What joining writes.
//   receipt: the patch for the receipt (serials from the warranty sale, the card, the customer when
//            the receipt says walk-in, and the day it was sold);
//   warranty: null = delete the warranty sale; otherwise the patch that leaves on it only the lines
//            the receipt didn't have (they left stock with it and still wait for a receipt);
//   card:    the patch that points the certificate at the receipt (null if there is no card, or the
//            card already went to an earlier receipt of this sale);
//   stockBack: [{productId, qty}] - stock both sides took (Garanci for the warranty sale, the till
//            bridge for the receipt's linked lines), given back once.
export function mergeUpdates(w, r, { knownIds, card = null, now = Date.now(), how = 'owner' }) {
    const { map, wl, rl } = lineMap(w, r, knownIds);
    const byIndex = new Map(rl.map(b => [b.index, b]));
    const leftovers = [], stockBack = new Map(), serials = new Map(), product = new Map();
    for (const a of wl) {
        if (!map.has(a.index)) { leftovers.push(a.item); continue; }
        const b = byIndex.get(map.get(a.index));
        // Both took it from stock: give it back once.
        if (a.took && b.took && a.id === b.id) stockBack.set(a.id, (stockBack.get(a.id) || 0) + a.qty);
        // The till didn't know the product, the warranty sale did (and took it): the receipt line
        // gets the product, so it isn't asked about in Stock > Link receipt items and taken twice.
        if (a.took && !b.id) product.set(b.index, a.item);
        const serial = realSerial(a.item.serialNumber);
        if (serial) serials.set(b.index, [...(serials.get(b.index) || []), serial]);
    }
    const items = (r.items || []).map((it, j) => {
        let next = it;
        if (serials.has(j) && !realSerial(it.serialNumber)) next = { ...next, serialNumber: serials.get(j).join(', ') };
        const from = product.get(j);
        if (from) {
            next = { ...next, costProductId: from.productId, costSource: 'warranty-sale' };
            if (!(Number(it.cost) > 0) && Number(from.netCost) > 0) { next.cost = Number(from.cost) || r2(from.netCost * VAT); next.netCost = Number(from.netCost); }
        }
        return next;
    });
    const ws = w.warrantySale || {};
    const partOfEarlier = (ws.receipts || []).length > 0;
    // The sale stays on the day it was sold (the machine left then, the warranty runs from then);
    // the receipt's own time is kept in receiptAt.
    const receipt = {
        items,
        warrantySale: { status: 'linked', certNo: ws.certNo || '', cardId: ws.cardId || (card && card._id) || '', recordedSaleId: w._id,
            receiptAt: r.timestamp || null, recordedTotal: Number(w.total) || 0, linkedAt: now, linkedBy: how }
    };
    if (w.timestamp) receipt.timestamp = w.timestamp;
    if (!named(r.clientName || r.customerName) && named(w.clientName)) receipt.clientName = w.clientName;
    if (w.customerId && !r.customerId) receipt.customerId = w.customerId;
    const warranty = leftovers.length ? {
        items: leftovers, total: r2(leftovers.reduce((a, i) => a + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0)),
        warrantySale: { ...ws, status: 'waiting', receipts: [...(ws.receipts || []), { saleId: r._id, invoiceNumber: invoiceOf(r), linkedAt: now }] }
    } : null;
    let cardPatch = null;
    if (card && !partOfEarlier) {
        cardPatch = {
            saleId: r._id, saleType: 'storeSale',
            items: (card.items || []).map(it => {
                const k = Number.isInteger(it.sourceItemIndex) ? it.sourceItemIndex : null;
                return { ...it, sourceItemIndex: k !== null && map.has(k) ? map.get(k) : null };
            })
        };
        if (!String(card.invoiceNumber || '').trim()) cardPatch.invoiceNumber = shortInvoice(invoiceOf(r));
    }
    return { receipt, warranty, card: cardPatch, stockBack: [...stockBack].map(([productId, qty]) => ({ productId, qty })) };
}
