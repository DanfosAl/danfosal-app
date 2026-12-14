// The courier fee calculator (owner, 14 Dec 2026): Sell › Courier fee, the online order form, and
// Danfos HQ's Courier fee button (which shows Sell › Courier fee). Choose what goes in the parcel and
// where it goes; the fee comes from the courier's price list (settings/courierRates, courierfee.js).
// A product's packed weight typed here once is kept on the product (shipWeightKg), so the next parcel
// with it is weighed by itself.
import { db, doc, updateDoc } from './firebase.js';
import { esc, icon, int, money2, toast } from './ui.js';
import { rankProducts } from './data.js';
import { rateOf, eurFromLek, lekText } from './lek.js';
import { SIZES, zonesOf, placesOf, findPlace, guessPlace, parcelFee, palletFee, parcelWeight, feeSteps, customerText, kgText } from './courierfee.js';

const r1 = n => Math.round(n * 10) / 10;
let seq = 0;

// Where a product's weight came from, said briefly.
const weightFrom = p => p.shipWeightFrom === 'karcher' ? 'Kärcher’s packing list' : p.shipWeightFrom === 'owner' ? 'saved by you' : 'saved';

// box: the element to fill. lines: the order form's items (kept by the form) - without them the
// calculator keeps its own list and a product search. address: () => text to find the place in.
// onUse(eur, fee): the order form's "Use as shipping fee". -> { refresh(), guess() }
export function mountCourier(box, { model, soldUnits = {}, lines = null, address = null, onUse = null }) {
    const rates = model.courierRates;
    if (!rates || !zonesOf(rates).length) {
        box.innerHTML = '<p class="empty">The courier’s prices aren’t set up yet.</p>';
        return { refresh() {}, guess() {} };
    }
    const own = !lines;
    const id = `cc${++seq}`;
    const st = { lines: own ? [] : lines, place: '', placeTyped: false, zone: '', picked: false, size: '', sizeSet: false, extra: 0, typed: new Map() };
    const products = model.products || [];
    const productOf = l => (l.id && products.find(p => p._id === l.id)) || products.find(p => p.name === l.name) || null;
    const rate = rateOf(model.exchangeRate);
    const known = products.filter(p => Number(p.shipWeightKg) > 0).length;

    box.innerHTML = `<div class="cc" style="display:grid;gap:12px">
        ${own ? `<label class="field-search" style="max-width:none">${icon('search')}<input data-cc="q" type="search" placeholder="Add what goes in the parcel: a product’s name or code" aria-label="Search products"></label>
            <div class="results" data-cc="res" style="max-height:220px;overflow:auto;margin-top:0"></div>` : ''}
        <div data-cc="lines"></div>
        <div class="form-grid">
            <label class="fld">Delivered to<input data-cc="place" list="${id}-places" placeholder="Town or village" autocomplete="off"><span class="hint" data-cc="place-hint"></span></label>
            <datalist id="${id}-places">${placesOf(rates).map(p => `<option value="${esc(p.name)}">Zona ${p.zone}</option>`).join('')}</datalist>
            <label class="fld">Zone<select data-cc="zone"><option value="">Choose the zone…</option>${zonesOf(rates).map(z => `<option value="${z.zone}">Zona ${z.zone} · ${esc(z.name || '')}</option>`).join('')}</select></label>
            <label class="fld">Box size<select data-cc="size"><option value="">Normal: by weight</option>${SIZES.map(([k, label]) => `<option value="${k}">Big box ${k}: ${esc(label)}</option>`).join('')}</select>
                <span class="hint">Only when the courier marks it bulky.</span></label>
            ${own ? `<label class="fld">Anything else in the parcel (kg)<input data-cc="extra" type="number" min="0" step="0.1" placeholder="0"></label>` : ''}
        </div>
        <div data-cc="out" aria-live="polite"></div>
        <p class="chart-note">${esc(rates.courier || 'The courier')}’s prices as read on ${esc(rates.readAt || '–')}. Packed weights known for ${int(known)} of ${int(products.length)} products: type one once and it’s kept.</p>
    </div>`;
    const q = sel => box.querySelector(`[data-cc="${sel}"]`);

    function drawLines() {
        const L = q('lines');
        if (!st.lines.length) { L.innerHTML = own ? '<p class="empty">Nothing in the parcel yet.</p>' : ''; return; }
        L.innerHTML = st.lines.map((l, n) => {
            const p = productOf(l), w = p && Number(p.shipWeightKg) > 0 ? Number(p.shipWeightKg) : st.typed.get(l.name) || '';
            return `<div class="cart-line" style="grid-template-columns:minmax(0,1fr) auto auto">
                <div><b>${esc(l.name)}</b><span class="sub">${p && Number(p.shipWeightKg) > 0 ? `${kgText(p.shipWeightKg)} packed · ${esc(weightFrom(p))}` : p ? 'Weight unknown: type it once, it’s kept on the product' : 'Not in the catalogue: weight for this parcel only'}</span></div>
                ${own ? `<span class="qty"><button type="button" data-d="${n}" aria-label="One less">−</button><span>${int(l.quantity)}</span><button type="button" data-u="${n}" aria-label="One more">+</button></span>` : `<span class="muted" style="font-family:var(--mono)">× ${int(l.quantity || 1)}</span>`}
                <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted)"><input class="inp" type="number" min="0" step="0.1" data-kg="${n}" value="${w}" style="width:78px;text-align:right${w ? '' : ';border-color:var(--warn)'}" aria-label="Packed weight of ${esc(l.name)}, kg">kg each</label></div>`;
        }).join('');
    }

    function drawOut() {
        const out = q('out');
        const wt = parcelWeight(st.lines.map(l => ({ ...l, kg: st.typed.get(l.name) || 0 })), productOf);
        const kg = wt.kg + (Number(st.extra) || 0);
        if (!st.sizeSet) { st.size = wt.size || ''; q('size').value = st.size; }
        if (!st.zone) { out.innerHTML = `<div class="panel" style="background:var(--panel-2)">${icon('location_on')} Choose where it goes to see the fee.</div>`; return; }
        if (!st.lines.length && !kg) { out.innerHTML = `<div class="panel" style="background:var(--panel-2)">${icon('inventory_2')} Add what goes in the parcel.</div>`; return; }
        const fee = parcelFee(rates, st.zone, kg, st.size);
        const eur = rate ? eurFromLek(fee.lek, rate) : null;
        const place = st.place || '';
        const pallet = kg > 50 ? palletFee(rates, st.zone, 1) : null;
        const short = wt.missing.length;
        out.innerHTML = `<div class="panel" style="background:var(--panel-2);display:grid;gap:8px">
            <div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap">
                <b style="font-family:var(--mono);font-size:28px;font-weight:600">${short ? 'at least ' : ''}${lekText(fee.lek)}</b>
                ${eur !== null ? `<span class="muted" style="font-family:var(--mono)">≈ €${money2(eur)}</span>` : ''}
                <span class="chip vio">Zona ${fee.zone}${place ? ' · ' + esc(place) : ''}</span><span class="chip">${kgText(kg)} → ${fee.kg} kg</span></div>
            <span class="muted" style="font-size:12.5px">${esc(feeSteps(fee))}.</span>
            ${short ? `<span style="color:var(--warn);font-size:12.5px">${icon('warning')} Weight missing for ${esc(wt.missing.map(l => l.name).join(', '))}: the fee will be higher once it’s in.</span>` : ''}
            ${pallet ? `<span class="muted" style="font-size:12.5px">${icon('pallet')} Over 50 kg: on one euro pallet it would be ${lekText(pallet)} in this zone.</span>` : ''}
            <div style="display:flex;gap:8px;flex-wrap:wrap">
                ${short ? '' : `<button class="btn small" type="button" data-cc-copy>${icon('content_copy')}Copy for the customer</button>`}
                ${onUse && eur !== null && !short ? `<button class="btn small primary" type="button" data-cc-use>${icon('check')}Use as shipping fee: €${money2(eur)}</button>` : ''}
            </div></div>`;
        const copy = out.querySelector('[data-cc-copy]');
        if (copy) copy.addEventListener('click', async () => {
            const text = customerText(place, fee);
            try { await navigator.clipboard.writeText(text); toast(`Copied: ${text}`); }
            catch { toast(text); }
        });
        const use = out.querySelector('[data-cc-use]');
        if (use) use.addEventListener('click', () => onUse(eur, fee));
    }

    const refresh = () => { drawLines(); drawOut(); };

    function setPlace(text, { typed = false } = {}) {
        const hint = q('place-hint');
        const p = findPlace(rates, text);
        st.place = p ? p.name : String(text || '').trim();
        if (p && (typed || !st.picked)) { st.zone = String(p.zone); q('zone').value = st.zone; }
        hint.textContent = !String(text || '').trim() ? '' : p ? `Zona ${p.zone}${p.note ? ': ' + p.note : ''}` : 'Not on the courier’s list: choose the zone.';
        drawOut();
    }

    // The order form: find the place in the address as it's typed, unless the owner chose one.
    function guess() {
        if (!address || st.placeTyped) return;
        const p = guessPlace(rates, ...[].concat(address()));
        if (p) { q('place').value = p.name; setPlace(p.name); }
    }

    q('place').addEventListener('input', e => { st.placeTyped = !!e.target.value.trim(); setPlace(e.target.value, { typed: true }); });
    q('zone').addEventListener('change', e => { st.zone = e.target.value; st.picked = !!e.target.value; drawOut(); });
    q('size').addEventListener('change', e => { st.size = e.target.value; st.sizeSet = true; drawOut(); });
    if (own) q('extra').addEventListener('input', e => { st.extra = Number(e.target.value) || 0; drawOut(); });

    // A packed weight typed for a product is kept on the product; for anything else, on this parcel only.
    q('lines').addEventListener('change', async e => {
        const inp = e.target.closest('[data-kg]');
        if (!inp) return;
        const l = st.lines[Number(inp.dataset.kg)], v = r1(Number(inp.value) || 0), p = productOf(l);
        if (!p) { if (v > 0) st.typed.set(l.name, v); else st.typed.delete(l.name); refresh(); return; }
        if (!(v > 0) || v === Number(p.shipWeightKg)) { refresh(); return; }
        if (v > 2000) { toast('That’s over 2 tonnes: check the weight.', { bad: true }); refresh(); return; }
        try {
            await updateDoc(doc(db, 'products', p._id), { shipWeightKg: v, shipWeightFrom: 'owner', shipWeightAt: Date.now() });
            Object.assign(p, { shipWeightKg: v, shipWeightFrom: 'owner' });
            toast(`${p.name}: ${kgText(v)} packed, kept for next time`);
        } catch (x) { toast(`Couldn't save the weight: ${x.message}`, { bad: true }); }
        refresh();
    });

    if (own) {
        const search = q('q'), res = q('res');
        search.addEventListener('input', () => {
            const list = search.value.trim() ? rankProducts(products, search.value, soldUnits, 6) : [];
            res.innerHTML = list.map(p => `<div class="res" data-id="${esc(p._id)}" style="grid-template-columns:minmax(0,1fr) 110px"><div><b>${esc(p.name)}</b><span class="sub">${esc(p.code || '')}</span></div>
                <span class="stk">${Number(p.shipWeightKg) > 0 ? kgText(p.shipWeightKg) : 'weight ?'}</span></div>`).join('');
        });
        res.addEventListener('click', e => {
            const r = e.target.closest('[data-id]');
            if (!r) return;
            const p = products.find(x => x._id === r.dataset.id);
            const have = st.lines.find(l => l.id === p._id);
            if (have) have.quantity += 1; else st.lines.push({ id: p._id, name: p.name, quantity: 1 });
            search.value = ''; res.innerHTML = ''; search.focus();
            refresh();
            if (!(Number(p.shipWeightKg) > 0)) { const inp = box.querySelector(`[data-kg="${st.lines.findIndex(l => l.id === p._id)}"]`); if (inp) inp.focus(); }
        });
        q('lines').addEventListener('click', e => {
            const d = e.target.closest('[data-d]'), u = e.target.closest('[data-u]');
            if (u) st.lines[Number(u.dataset.u)].quantity += 1;
            if (d) { const i = Number(d.dataset.d); st.lines[i].quantity -= 1; if (st.lines[i].quantity <= 0) st.lines.splice(i, 1); }
            if (u || d) refresh();
        });
    }

    refresh();
    guess();
    return { refresh, guess };
}

// Sell › Courier fee: the calculator on its own, for a customer who asks before ordering.
export function renderCourier(ctx) {
    ctx.body.innerHTML = `<div class="panel" style="max-width:860px">
        <div class="viz-head" style="margin-bottom:10px"><h2 class="panel-title">${icon('local_shipping')} Courier fee</h2>
            <span class="muted" style="font-size:12.5px">What a customer pays to have it delivered</span></div>
        <div data-courier></div></div>`;
    mountCourier(ctx.body.querySelector('[data-courier]'), { model: ctx.model, soldUnits: (ctx.a && ctx.a.soldUnits) || {} });
}
