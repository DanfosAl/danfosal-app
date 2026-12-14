// Courier fee (owner, 14 Dec 2026): what the courier charges to deliver a parcel, by where it goes and
// what it weighs, so a customer asking "how much is delivery?" gets an answer at once.
//
// The courier's price list (zones, the places in each, the prices) is the owner's own, kept in
// Firestore settings/courierRates and not in this public code:
//   { courier, readAt, baseKg, zones: [{ zone, name, base, perKg, perKg50, per20Over100,
//     size: { M, L, XL, XXL }, pallets: [one pallet, two, ...], places: [...] }],
//     aliases: [{ name, zone, note }] }      - other spellings and places the list doesn't name
//
// How the courier counts, checked against the owner's last 100 parcels in its portal (14 Dec 2026;
// the recent ones all match to the lek): the zone's base price covers the first `baseKg` kilos; each
// further kilo, rounded up, adds `perKg` up to 50 kg and `perKg50` from 50 to 100 kg; every 20 kg
// over 100 kg adds `per20Over100`. A bulky box the courier marks by volume (M, L, XL, XXL) costs at
// least that size's price.
// Pure: no Firebase here.

export const SIZES = [['M', 'Medium, under 0.25 m³'], ['L', 'Large, 0.25 to 0.5 m³'], ['XL', 'X large, 0.5 to 0.75 m³'], ['XXL', 'XX large, 0.75 to 1 m³']];
const SIZE_ORDER = SIZES.map(s => s[0]);

// "Durrësi", "DURRES", "Ҫorovodë" -> "durresi", "durres", "corovode"
export const placeKey = s => String(s || '').toLowerCase().replace(/[ҫç]/g, 'c').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
// The consonants only: Shkodër and Shkodra, Vlorë and Vlora, Korçë and Korça come out the same.
const bones = k => k.replace(/[aeiouy]/g, '');
const words = s => String(s || '').toLowerCase().replace(/[ҫç]/g, 'c').normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z]+/).filter(Boolean);

export const zonesOf = rates => (rates && Array.isArray(rates.zones) ? rates.zones : []);
export const zoneOf = (rates, n) => zonesOf(rates).find(z => Number(z.zone) === Number(n)) || null;

// Every place the price list names, then the owner's extra names (aliases).
export function placesOf(rates) {
    const out = [];
    zonesOf(rates).forEach(z => (z.places || []).forEach(name => out.push({ name, zone: Number(z.zone), note: '' })));
    ((rates && rates.aliases) || []).forEach(a => a && a.name && out.push({ name: a.name, zone: Number(a.zone), note: a.note || '', alias: true }));
    return out;
}

// A place typed by hand -> { name, zone, note } or null. `partial` also accepts the start of a
// name ("Gjirok"), as long as it fits only one place or one zone.
export function findPlace(rates, text, { partial = true } = {}) {
    const k = placeKey(text);
    if (k.length < 2) return null;
    const places = placesOf(rates);
    const exact = places.find(p => placeKey(p.name) === k);
    if (exact) return exact;
    // A longer word that starts with a place's name: "Durrësi", "Elbasanit", "Fieri".
    const longer = places.filter(p => { const pk = placeKey(p.name); return pk.length >= 4 && k.startsWith(pk); })
        .sort((a, b) => placeKey(b.name).length - placeKey(a.name).length);
    if (longer.length) return longer[0];
    const b = bones(k);
    const same = b.length >= 3 ? places.filter(p => bones(placeKey(p.name)) === b) : [];
    if (same.length && new Set(same.map(p => p.zone)).size === 1) return same[0];
    if (partial && k.length >= 3) {
        const starts = places.filter(p => placeKey(p.name).startsWith(k));
        if (starts.length && new Set(starts.map(p => p.zone)).size === 1) return starts[0];
    }
    return null;
}

// The place in a delivery address: "Rruga e Kavajës, Tiranë" -> Tiranë; "Kashar, Tirane" -> Kashar
// (a named part of Tirana beats the city itself); "Lagjia 5, Durrësi" -> Durrës. The place named last
// wins, because addresses end with the town. -> { name, zone, note } or null.
export function guessPlace(rates, ...texts) {
    for (const text of texts) {
        const w = words(text);
        if (!w.length) continue;
        const hits = [];
        const places = placesOf(rates);
        // Names of more than one word: "Vau i Dejës", "Kodra e Diellit", "Fushë-Krujë".
        const joined = ' ' + w.join(' ') + ' ';
        places.forEach(p => {
            const pw = words(p.name);
            if (pw.length < 2) return;
            const at = joined.indexOf(' ' + pw.join(' ') + ' ');
            if (at >= 0) hits.push({ p, at: joined.slice(0, at).split(' ').length - 1 + pw.length - 1 });
        });
        w.forEach((x, i) => { if (x.length >= 3) { const p = findPlace(rates, x, { partial: false }); if (p) hits.push({ p, at: i }); } });
        if (!hits.length) continue;
        hits.sort((a, b) => b.at - a.at);
        const last = hits[0].p;
        // "Kashar, Tiranë": the city's own zone is less exact than a place in or around it.
        if (last.alias) {
            const inside = hits.find(h => !h.p.alias && zoneOf(rates, h.p.zone) && Number(h.p.zone) <= 2);
            if (inside && Number(last.zone) <= 2) return inside.p;
        }
        return last;
    }
    return null;
}

// What a parcel costs: the zone, its weight in kg and, for a bulky box, the courier's size class.
// -> { lek, byWeight, bySize, kg (rounded up), zone, zoneName, by: 'weight' | 'size', parts } or null.
export function parcelFee(rates, zoneNo, kg, size = '') {
    const z = zoneOf(rates, zoneNo);
    if (!z) return null;
    const baseKg = Number(rates.baseKg) || 0;
    const w = Math.max(0, Math.ceil((Number(kg) || 0) - 1e-9));
    const extra = Math.max(0, Math.min(w, 50) - baseKg), extra50 = Math.max(0, Math.min(w, 100) - 50), steps20 = w > 100 ? Math.ceil((w - 100) / 20) : 0;
    const byWeight = (Number(z.base) || 0) + extra * (Number(z.perKg) || 0) + extra50 * (Number(z.perKg50) || 0) + steps20 * (Number(z.per20Over100) || 0);
    const bySize = size && z.size ? Number(z.size[size]) || 0 : 0;
    return {
        lek: Math.max(byWeight, bySize), byWeight, bySize, kg: w, zone: Number(z.zone), zoneName: z.name || '', by: bySize > byWeight ? 'size' : 'weight',
        parts: { base: Number(z.base) || 0, baseKg, extra, perKg: Number(z.perKg) || 0, extra50, perKg50: Number(z.perKg50) || 0, steps20, per20: Number(z.per20Over100) || 0 }
    };
}

// What a number of euro pallets costs in a zone (null when the list has no price for that many).
export function palletFee(rates, zoneNo, pallets = 1) {
    const z = zoneOf(rates, zoneNo);
    const p = z && Array.isArray(z.pallets) ? Number(z.pallets[Math.max(1, Math.round(pallets)) - 1]) : 0;
    return p > 0 ? p : null;
}

const lek = n => `${Math.round(Number(n) || 0).toLocaleString('en-US')} L`;
export const kgText = n => `${Math.round((Number(n) || 0) * 10) / 10} kg`;

// How the fee was reached, in words: "150 L for the first 2 kg + 3 kg × 10 L".
export function feeSteps(fee) {
    if (!fee) return '';
    if (fee.by === 'size') return `the courier’s price for this box size (by weight it would be ${lek(fee.byWeight)})`;
    const p = fee.parts, out = [`${lek(p.base)} for the first ${p.baseKg} kg`];
    if (p.extra) out.push(`${p.extra} kg × ${lek(p.perKg)}`);
    if (p.extra50) out.push(`${p.extra50} kg × ${lek(p.perKg50)} (50 to 100 kg)`);
    if (p.steps20) out.push(`${p.steps20} × 20 kg × ${lek(p.per20)} (over 100 kg)`);
    return out.join(' + ');
}

// The parcel's weight from its lines: a line's own `kg` (typed for this parcel), else its product's
// packed weight (shipWeightKg). -> { kg, missing: [line], size: the biggest box size of its products }.
export function parcelWeight(lines, productOf = () => null) {
    let kg = 0, size = '';
    const missing = [];
    (lines || []).forEach(l => {
        const q = Math.max(1, Number(l.quantity) || 1);
        const p = productOf(l);
        const each = Number(l.kg) > 0 ? Number(l.kg) : p && Number(p.shipWeightKg) > 0 ? Number(p.shipWeightKg) : 0;
        if (each > 0) kg += each * q; else missing.push(l);
        if (p && SIZE_ORDER.indexOf(p.shipSize) > SIZE_ORDER.indexOf(size)) size = p.shipSize;
    });
    return { kg: Math.round(kg * 100) / 100, missing, size };
}

// What to tell the customer, in Albanian: "Transporti me korrier për në Durrës: 430 lekë."
export const customerText = (place, fee) => fee ? `Transporti me korrier për në ${place || `Zonën ${fee.zone}`}: ${Math.round(fee.lek).toLocaleString('de-DE')} lekë.` : '';
