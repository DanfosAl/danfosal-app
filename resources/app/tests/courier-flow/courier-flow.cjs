// Screen test of the courier fee (14 Dec 2026). Against an in-memory stand-in for Firebase
// (../lease-flow/fixture.js, served for the gstatic URLs) - it never contacts Firebase or touches real
// data. Every name, price and weight below is made up.
//   calculator: Sell › Courier fee - products in the parcel, a place written the way people write it,
//               the fee by zone and weight; a weight typed once is kept on the product; a bulky box;
//               the text for the customer; ?bare (Danfos HQ's window) shows the calculator alone.
//   order:      Sell › Online orders › New order - the place found in the address, the fee for the
//               items, "Use as shipping fee".
//   stock:      Stock › a product - its packed weight and box size, saved.
//
//   cd resources\app
//   .\node_modules\.bin\electron tests\courier-flow\courier-flow.cjs
//
// Screenshots go to %TEMP%\danfosal-courier-flow. Not packaged (build.files has no tests/).
const { app, BrowserWindow, session } = require('electron');
const fs = require('fs'), os = require('os'), path = require('path');

const WWW = path.join(__dirname, '..', '..', 'www');
const outDir = path.join(os.tmpdir(), 'danfosal-courier-flow');
fs.mkdirSync(outDir, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, '..', 'lease-flow', 'fixture.js'), 'utf8');
const sleep = t => new Promise(r => setTimeout(r, t));

const RATES = {
    courier: 'Test Courier', readAt: '1 Jan 2026', baseKg: 2,
    zones: [
        { zone: 1, name: 'City centre', base: 100, perKg: 10, perKg50: 5, per20Over100: 200, size: { M: 150, L: 250, XL: 350, XXL: 450 }, pallets: [1000], places: ['Brënda Unazës', 'Selitë'] },
        { zone: 2, name: 'Outskirts', base: 150, perKg: 10, perKg50: 5, per20Over100: 200, size: { M: 200, L: 300, XL: 400, XXL: 500 }, pallets: [1500], places: ['Kashar', 'Vorë'] },
        { zone: 3, name: 'Towns', base: 150, perKg: 10, perKg50: 5, per20Over100: 200, size: { M: 200, L: 300, XL: 400, XXL: 500 }, pallets: [2500], places: ['Durrës', 'Elbasan', 'Shkodër'] }
    ],
    aliases: [{ name: 'Tiranë', zone: 1, note: 'inside the ring road' }]
};
function seed(now) {
    return {
        'products/p-sc': { name: 'Test Steam Cleaner 3', code: '1.000-001.0', price: 150, baseCost: 80, stock: 4, shipWeightKg: 4.5, shipWeightFrom: 'karcher' },
        'products/p-wd': { name: 'Test Wet Dry 3', producer: 'Karcher', code: '1.000-002.0', price: 90, baseCost: 55, stock: 2 },
        'products/p-big': { name: 'Test Big Box Machine', code: '1.000-003.0', price: 900, baseCost: 500, stock: 1, shipWeightKg: 14, shipSize: 'XL' },
        'settings/exchangeRate': { lekPerEur: 100 },
        'settings/courierRates': RATES,
        'storeSales/s1': { type: 'store', clientName: 'Test Buyer', paymentMethod: 'cash', timestamp: { $ms: now - 86400000 }, total: 150, items: [{ productId: 'p-sc', name: 'Test Steam Cleaner 3', quantity: 1, price: 150 }] }
    };
}

async function run() {
    const preload = path.join(outDir, 'seed.js');
    fs.writeFileSync(preload, `window.__seed = ${JSON.stringify(seed(Date.now()))}; window.__copied = [];
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.__copied.push(String(t)); } } });`);
    const win = new BrowserWindow({ show: false, width: 1280, height: 900, webPreferences: { contextIsolation: false, preload, offscreen: true } });
    const errors = [], log = [];
    win.webContents.on('console-message', e => { if (e.level === 'error') errors.push(e.message + ' @' + e.sourceId + ':' + e.lineNumber); });
    win.webContents.on('render-process-gone', (e, d) => errors.push('crash ' + d.reason));
    const js = code => win.webContents.executeJavaScript(`(async () => { const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }; ${code} })()`);
    const until = async (cond, what, t = 8000) => { for (let i = 0; i < t / 100; i++) { if (await js(`return !!(${cond})`)) return; await sleep(100); } throw new Error('Timed out: ' + what); };
    const shot = async name => { await sleep(500); fs.writeFileSync(path.join(outDir, `${name}.png`), (await win.webContents.capturePage()).toPNG()); };
    const check = (ok, text) => log.push((ok ? 'ok   ' : 'FAIL ') + text);
    const out = () => js(`return document.querySelector('[data-cc="out"]').innerText.replace(/\\s+/g, ' ')`);
    const R = code => js(`const R = window.__mock.records; ${code}`);
    try {
        // ---- the calculator
        await win.loadFile(path.join(WWW, 'sell.html'), { hash: 'courier' });
        await until(`document.querySelector('[data-cc="q"]')`, 'calculator');
        check(await js(`return document.querySelector('#ws-tabs').innerText.includes('Courier fee') && getComputedStyle(document.querySelector('.page-head')).display !== 'none'`), 'Sell has a Courier fee tab');
        await js(`set(document.querySelector('[data-cc="q"]'), 'Test Ste'); await new Promise(r => setTimeout(r, 50)); document.querySelector('[data-cc="res"] [data-id="p-sc"]').click();`);
        await js(`set(document.querySelector('[data-cc="place"]'), 'Durrësi')`);
        const first = await js(`return { hint: document.querySelector('[data-cc="place-hint"]').innerText, zone: document.querySelector('[data-cc="zone"]').value, line: document.querySelector('[data-cc="lines"]').innerText }`);
        check(first.zone === '3' && first.hint.startsWith('Zona 3'), `"Durrësi" is Durrës, Zona 3 (${first.hint})`);
        check(first.line.includes('4.5 kg packed') && first.line.includes('Kärcher’s packing list'), 'the product’s packed weight and where it came from');
        let o = await out();
        check(o.includes('180 L') && o.includes('€1.80') && o.includes('4.5 kg → 5 kg') && o.includes('150 L for the first 2 kg + 3 kg × 10 L'), `4.5 kg to Zona 3: 180 L (${o.slice(0, 120)})`);
        await shot('1-one-product');
        // A product without a weight: the fee is "at least"; the weight typed once is kept on the product.
        await js(`set(document.querySelector('[data-cc="q"]'), 'Test Wet'); await new Promise(r => setTimeout(r, 50)); document.querySelector('[data-cc="res"] [data-id="p-wd"]').click();`);
        o = await out();
        check(o.includes('at least 180 L') && o.includes('Weight missing for Test Wet Dry 3') && !o.includes('Copy for the customer'), 'weight missing: "at least", and no text for the customer yet');
        check(await js(`return document.activeElement && document.activeElement.dataset.kg === '1'`), 'the cursor waits in its weight box');
        await shot('2-weight-missing');
        await js(`set(document.querySelector('[data-kg="1"]'), '6.7')`);
        await until(`window.__mock.records['products/p-wd'].shipWeightKg === 6.7`, 'weight saved');
        const saved = await R(`const p = R['products/p-wd']; return [p.shipWeightKg, p.shipWeightFrom, typeof p.shipWeightAt]`);
        check(saved.join() === '6.7,owner,number', `the weight is kept on the product (${saved})`);
        o = await out();
        check(o.includes('250 L') && !o.includes('at least') && o.includes('11.2 kg → 12 kg'), `two products, 11.2 kg: 250 L (${o.slice(0, 80)})`);
        await js(`[...document.querySelectorAll('[data-cc="lines"] [data-u]')][1].click()`);
        check((await out()).includes('310 L'), 'one more Wet Dry: 17.9 kg, 310 L');
        await js(`document.querySelector('[data-cc-copy]').click()`);
        await until(`window.__copied.length`, 'copied');
        const copied = await js(`return window.__copied[0]`);
        check(copied === 'Transporti me korrier për në Durrës: 310 lekë.', `text for the customer: ${copied}`);
        // A bulky box: at least that size's price.
        await js(`set(document.querySelector('[data-cc="size"]'), 'XL')`);
        o = await out();
        check(o.includes('400 L') && o.includes('box size'), 'a big XL box costs at least its size’s price (400 L)');
        // A place the list doesn't have: choose the zone.
        await js(`set(document.querySelector('[data-cc="place"]'), 'Somewhere Else')`);
        check((await js(`return document.querySelector('[data-cc="place-hint"]').innerText`)).includes('Not on the courier’s list'), 'unknown place: asks for the zone');
        await js(`set(document.querySelector('[data-cc="zone"]'), '1')`);
        check((await out()).includes('Zona 1'), 'the zone chosen by hand is used');
        await shot('3-calculator');

        // ---- ?bare, as Danfos HQ shows it
        await win.loadFile(path.join(WWW, 'sell.html'), { search: 'bare=1', hash: 'courier' });
        await until(`document.querySelector('[data-cc="q"]')`, 'bare calculator');
        check(await js(`return ['.page-head', '#ws-tabs', '.topbar'].every(s => getComputedStyle(document.querySelector(s)).display === 'none')`), '?bare: no title, no tabs, no search bar');
        await shot('4-bare');

        // ---- a new online order
        await win.loadFile(path.join(WWW, 'sell.html'), { hash: 'online' });
        await until(`document.querySelector('#new-order')`, 'online orders');
        check(await js(`return !!document.querySelector('a[href="#courier"]')`), 'Online orders links to the Courier fee');
        await js(`document.querySelector('#new-order').click()`);
        await until(`document.querySelector('#no-courier [data-cc="place"]')`, 'order form');
        await js(`set(document.querySelector('#no-q'), 'Test Big'); await new Promise(r => setTimeout(r, 50)); document.querySelector('#no-res [data-id="p-big"]').click();
            set(document.querySelector('#no-addr'), 'Rruga e Kavajës 4, Kashar');`);
        const ord = await js(`return { place: document.querySelector('#no-courier [data-cc="place"]').value, zone: document.querySelector('#no-courier [data-cc="zone"]').value, size: document.querySelector('#no-courier [data-cc="size"]').value, out: document.querySelector('#no-courier [data-cc="out"]').innerText.replace(/\\s+/g, ' ') }`);
        check(ord.place === 'Kashar' && ord.zone === '2', `the place found in the address: ${ord.place}, Zona ${ord.zone}`);
        check(ord.size === 'XL' && ord.out.includes('400 L'), `the product’s box size used: XL, 400 L (${ord.out.slice(0, 60)})`);
        await js(`document.querySelector('#no-courier [data-cc-use]').click()`);
        check(await js(`return document.querySelector('#no-ship').value === '4'`), 'Use as shipping fee: €4.00');
        await js(`document.querySelector('#no-res').closest('.drawer-body').querySelector('#no-items [data-u="0"]').click()`);
        check((await js(`return document.querySelector('#no-courier [data-cc="out"]').innerText`)).includes('28 kg'), 'a second machine: the fee follows the items (28 kg)');
        await shot('5-order');

        // ---- Stock: a product's packed weight and box size
        await win.loadFile(path.join(WWW, 'stock.html'), { hash: 'catalogue' });
        await until(`document.querySelector('tr[data-id="p-sc"]')`, 'catalogue');
        await js(`document.querySelector('tr[data-id="p-sc"]').click()`);
        await until(`document.querySelector('#pf-kg')`, 'product drawer');
        check(await js(`return document.querySelector('#pf-kg').value === '4.5' && document.querySelector('#pf-kg').parentElement.innerText.includes('From Kärcher’s packing list')`), 'a product shows its packed weight and where it came from');
        await js(`document.querySelector('.drawer [data-close], .drawer-head button')?.click()`);
        await sleep(300);
        await js(`document.querySelector('tr[data-id="p-wd"]').click()`);
        await until(`document.querySelector('#pf-kg') && document.querySelector('.drawer-head h2').innerText.includes('Wet Dry')`, 'product drawer 2');
        check(await js(`return document.querySelector('#pf-kg').value === ''`), 'no weight yet: the box is empty');
        await js(`set(document.querySelector('#pf-kg'), '7.25'); set(document.querySelector('#pf-size'), 'M'); document.querySelector('#pf-save').click()`);
        await until(`window.__mock.records['products/p-wd'].shipSize === 'M'`, 'product saved');
        const prod = await R(`const p = R['products/p-wd']; return [p.shipWeightKg, p.shipWeightFrom, p.shipSize, p.stock]`);
        check(prod.join() === '7.3,owner,M,2', `weight and box size saved, the rest unchanged (${prod})`);
        await shot('6-stock');
    } catch (e) { log.push('FAIL ' + e.message); try { await shot('error'); } catch { } }
    const bad = errors.filter(e => !/Security Warning|favicon|fonts\.googleapis|ERR_FAILED|status of 404/.test(e));
    if (bad.length) log.push('FAIL console errors: ' + JSON.stringify(bad).slice(0, 800));
    win.destroy();
    return log;
}

app.on('window-all-closed', () => { });
app.whenReady().then(async () => {
    session.defaultSession.protocol.handle('https', req => req.url.startsWith('https://www.gstatic.com/firebasejs/')
        ? new Response(fixture, { headers: { 'content-type': 'text/javascript', 'access-control-allow-origin': '*' } })
        : new Response('', { status: 404 }));
    const log = await run();
    console.log(log.join('\n'));
    console.log(`\nScreenshots: ${outDir}`);
    const failed = log.some(l => l.startsWith('FAIL'));
    console.log(failed ? 'RESULT: FAILED' : 'RESULT: ALL OK');
    app.exit(failed ? 1 : 0);
});
