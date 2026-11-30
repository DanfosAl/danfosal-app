// Prices in Lek (owner, 30 Nov 2026). Some products are priced in Lek. The app counts in euros
// everywhere, so such a product keeps two fields: `priceLek` (what the owner set, VAT included) and
// `price` (euros at the day's official rate). The shop PC's website sync reads the Bank of
// Albania's official rate every day into settings/exchangeRate and recounts `price` from
// `priceLek`, the way a Lek receipt is counted at its day's rate. The website shows the Lek price
// next to the euro price it checks out in.
//
// Any screen that sets a euro price on a product (Stock › Prices, a delivery, a website price)
// goes through priceFields, so a Lek-priced product stays priced in Lek.
// Pure: no Firestore, no DOM (tests/lek.test.mjs).

export const LEK = 'ALL';
const r2 = n => Math.round(n * 100) / 100;

export const isLek = p => !!p && p.priceCurrency === LEK && Number(p.priceLek) > 0;

// Lek prices are whole hundreds when the app works one out (from a euro suggestion); a price the
// owner types is kept as typed.
export const roundLek = n => Math.round((Number(n) || 0) / 100) * 100;

// settings/exchangeRate -> lek per euro, or null when unknown or absurd.
export function rateOf(setting) {
    const r = Number(setting && setting.lekPerEur);
    return r > 50 && r < 200 ? r : null;
}

export const eurFromLek = (lek, rate) => r2((Number(lek) || 0) / rate);

// "25,000 L" in the app (its numbers use commas, like int()).
export const lekText = n => `${Math.round(Number(n) || 0).toLocaleString('en-US')} L`;

// The fields to write when a euro price is set on a product. A Lek-priced product keeps its price
// in Lek: the euro amount becomes the nearest hundred Lek.
export function priceFields(product, eur, rate) {
    const price = r2(Number(eur) || 0);
    if (isLek(product) && rate) return { price, priceLek: roundLek(price * rate) };
    return { price };
}

// The fields for a price typed in Lek.
export function lekFields(lek, rate) {
    const priceLek = Math.round(Number(lek) || 0);
    return { priceCurrency: LEK, priceLek, price: eurFromLek(priceLek, rate) };
}
