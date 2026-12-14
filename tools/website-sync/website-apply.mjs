// What the website sync changes on danfosal.com by itself (owner, 30 Nov 2026), the day's
// official exchange rate, and waiting for the internet after the PC wakes (14 Dec 2026). Pure
// functions (the waiting gets its lookup and its clock passed in), so they are tested without the website
// (resources/app/tests/website-apply.test.mjs).
//
// - Stock status, both ways, for website products linked to a shop product: the shop has some ->
//   "In stock"; none but on a placed Kärcher order -> "Me porosi" (onbackorder, 2 Dec 2026); none ->
//   "Out of stock". Only the status: no quantity is ever shown on the website.
// - Lek prices: a product priced in Lek in Danfosal gets the euro price (whole euros, the day's
//   rate) the website checks out in, and "Çmimi: 25.000 Lekë" on its page.
// - The rate: the Bank of Albania's official rate page, read once a day.

export const BOA_URL = 'https://www.bankofalbania.org/Markets/Official_exchange_rate/';

// The Bank of Albania page -> { lekPerEur, date: 'YYYY-MM-DD' } or null. The page lists "Euro | EUR
// | 89.76 | change" and "Last update: 27.11.2026".
export function parseBoaRate(html) {
    const text = String(html || '');
    const m = text.match(/<td[^>]*>\s*EUR\s*<\/td>\s*<td[^>]*>\s*([\d.,]+)\s*<\/td>/i);
    if (!m) return null;
    const lekPerEur = Number(m[1].replace(/,/g, ''));
    if (!(lekPerEur > 50 && lekPerEur < 200)) return null;
    const d = text.match(/Last update:\s*<\/span>(?:\s|&nbsp;)*<span[^>]*>\s*<b>\s*(\d{2})\.(\d{2})\.(\d{4})/i);
    return { lekPerEur, date: d ? `${d[3]}-${d[2]}-${d[1]}` : null };
}

const isLek = p => p && p.priceCurrency === 'ALL' && Number(p.priceLek) > 0;
const r2 = n => Math.round(n * 100) / 100;
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const codeOf = p => String(p.code || '').trim() || `id:${p._id}`;

// Lek-priced products whose euro price no longer matches the day's rate -> [{ id, price }].
export function lekRecount(products, rate) {
    if (!(rate > 0)) return [];
    return products.filter(isLek).map(p => ({ id: p._id, name: p.name, price: r2(Number(p.priceLek) / rate), before: Number(p.price) || 0 }))
        .filter(x => Math.abs(x.price - x.before) >= 0.01);
}

// Units still waiting on PLACED Kärcher orders, per Danfosal product id (owner, 2 Dec 2026): order-list
// (`toOrder`) lines with a Kärcher order number (Purchases / Paper Autopilot) or placed from Stock ›
// Next order (sentAt). Not counted: lines only planned, and warranty replacements (they go to the
// customer, not on the shelf). Matched by productId, then the Kärcher code, then the name.
export function onOrderByProduct(toOrder, products) {
    const byId = new Map(products.map(p => [p._id, p]));
    const byCode = new Map(products.filter(p => String(p.code || '').trim()).map(p => [fold(p.code), p]));
    const byName = new Map(products.map(p => [fold(p.name), p]));
    const out = new Map();
    for (const l of toOrder || []) {
        const left = Math.max(0, (Number(l.quantity) || 0) - (Number(l.quantityReceived) || 0));
        if (!left) continue;
        if (!(l.orderNo || l.sentAt)) continue;
        if (l.orderSource === 'warranty' || /^warranty claim/i.test(String(l.reason || ''))) continue;
        const p = (l.productId && byId.get(l.productId)) || (l.code && byCode.get(fold(l.code))) || byName.get(fold(l.name));
        if (p) out.set(p._id, (out.get(p._id) || 0) + left);
    }
    return out;
}

// The website catalogue (sync.php website_catalogue: id, name, code of the confirmed link,
// regular_price, stock_status, manage_stock, lek) against the shop's products ->
// { stock: [{ id, name, status, from }], prices: [{ id, name, regular_price, lek, from }], skipped: [{ name, why }] }
// With onOrder (onOrderByProduct, AI Commerce 4.12.1+): none in the shop but on a placed Kärcher order
// -> "onbackorder" (the website shows "Me porosi"); nothing on order -> "outofstock". Without it the
// 4.12.0 rule stays: a hand-set "onbackorder" is left alone while the shop has none.
export function websiteChanges(catalogue, products, rate, onOrder = null) {
    const byCode = new Map(products.map(p => [fold(codeOf(p)), p]));
    const out = { stock: [], prices: [], skipped: [] };
    // Two website products linked to one shop product is a wrong link (AI Commerce › Produktet):
    // neither is changed until it is fixed.
    const uses = new Map();
    catalogue.forEach(w => { if (w.code) uses.set(fold(w.code), (uses.get(fold(w.code)) || 0) + 1); });
    for (const w of catalogue) {
        if (!w.code) continue;                                    // not linked: the website keeps its own
        const p = byCode.get(fold(w.code));
        if (!p) continue;
        if (uses.get(fold(w.code)) > 1) { out.skipped.push({ name: w.name, why: 'linked to the same shop product as another website product - fix the link in AI Commerce' }); continue; }
        const inShop = (Number(p.stock) || 0) > 0;
        const ordered = onOrder ? (Number(onOrder.get(p._id)) || 0) : 0;
        const want = inShop ? 'instock' : (ordered > 0 ? 'onbackorder' : 'outofstock');
        const now = w.stock_status || 'instock';
        // Without the order list (onOrder null): a hand-set "onbackorder" stays while the shop has none.
        const keepHandSet = !onOrder && want === 'outofstock' && now === 'onbackorder';
        if (now !== want && !keepHandSet) {
            if (w.manage_stock) out.skipped.push({ name: w.name, why: 'the website counts its stock itself (Manage stock is on)' });
            else out.stock.push({ id: w.id, name: w.name, status: want, from: now });
        }
        if (isLek(p)) {
            if (!(rate > 0)) { out.skipped.push({ name: w.name, why: 'priced in Lek, but the day’s rate is unknown' }); continue; }
            const regular = Math.round(Number(p.priceLek) / rate);
            const lek = Math.round(Number(p.priceLek));
            if (Number(w.regular_price) !== regular || Number(w.lek) !== lek) out.prices.push({ id: w.id, name: w.name, regular_price: regular, lek, from: w.regular_price ?? null });
        } else if (w.lek) {
            // Back to a euro price in Danfosal: the Lek line comes off the website; the euro price
            // stays as the website has it (AI Commerce › Produktet changes it, as before).
            out.prices.push({ id: w.id, name: w.name, regular_price: null, lek: null, from: w.regular_price ?? null });
        }
    }
    return out;
}

// Codes of the Lek-priced products: the sync sets their website price itself, so a website price
// that differs is not a question for the owner (no price proposal).
export const lekCodes = products => new Set(products.filter(isLek).map(p => fold(codeOf(p))));
export { fold };

// ------------------------------------------------------------------ the internet after a wake-up
// (14 Dec 2026) The shop PC sleeps at night and over the weekend. On 11 Dec the sync started six
// minutes after the PC woke, the internet was not back yet ("Name resolution failed for target
// dns:firestore.googleapis.com"), and nothing tried again that day. The scheduled run now waits for
// the internet first and, if the internet drops during the run, tries again a little later.

// Is this failure the internet's (no name lookup, no connection), not the sync's own?
export const isNetworkError = message =>
    /UNAVAILABLE|ENOTFOUND|EAI_AGAIN|ECONNRESET|ECONNREFUSED|ETIMEDOUT|ENETUNREACH|EHOSTUNREACH|DEADLINE_EXCEEDED|Name resolution failed|fetch failed|socket hang up/i.test(String(message || ''));

// Waits until every host's name can be looked up, checking every `stepMs`, at most `maxMs`.
// `lookup(host)` rejects while offline; `sleep(ms)` waits (and keeps the run's lock fresh).
// -> { ok, waitedMs, tries, error }: ok false after maxMs, with the last error (the run then tries
// anyway and its failure is logged as before).
export async function waitForInternet(hosts, { lookup, sleep, now = Date.now, maxMs = 20 * 60000, stepMs = 30000, onWait = () => { } }) {
    const start = now();
    for (let tries = 1; ; tries++) {
        try {
            await Promise.all(hosts.map(h => lookup(h)));
            return { ok: true, waitedMs: now() - start, tries };
        } catch (error) {
            if (tries === 1) onWait(error);
            if (now() - start + stepMs > maxMs) return { ok: false, waitedMs: now() - start, tries, error: String(error.message || error) };
            await sleep(stepMs);
        }
    }
}
