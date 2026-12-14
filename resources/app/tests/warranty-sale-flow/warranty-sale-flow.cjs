// Screen test of warranty sales (Finding #98): a machine sold with a Garanci card before its EasyPOS
// receipt is printed. Against an in-memory stand-in for Firebase (../lease-flow/fixture.js, served for
// the gstatic URLs) - it never contacts Firebase or touches real data. Every name, number and price
// below is made up.
//   garanci:  Danfos Garanci › Lësho garanci with no receipt picked: prices filled from Stock, the sale
//             recorded with the card, stock taken; a typed receipt number Danfosal has links to it;
//             without the tick, no sale; a machine without a price is refused.
//   danfosal: Danfosal App › Sales: the only receipt with all the machines joins by itself (serials,
//             card, day it was sold, stock given back once); two possible receipts are asked about
//             (Not the same); a receipt in someone else's name is only asked about (Same sale).
//
//   cd resources\app
//   .\node_modules\.bin\electron tests\warranty-sale-flow\warranty-sale-flow.cjs            (both)
//   .\node_modules\.bin\electron tests\warranty-sale-flow\warranty-sale-flow.cjs garanci    (one: danfosal | garanci)
//
// Screenshots go to %TEMP%\danfosal-warranty-sale-flow. Not packaged (build.files has no tests/).
const { app, BrowserWindow, session } = require('electron');
const fs = require('fs'), os = require('os'), path = require('path');

const APP = path.join(__dirname, '..', '..');
const PAGES = {
    garanci: { file: path.join(APP, '..', '..', 'WarrantyApp', 'www', 'issue.html') },
    danfosal: { file: path.join(APP, 'www', 'sell.html'), hash: 'sales' }
};
const which = Object.keys(PAGES).filter(k => process.argv.includes(k));
const labels = which.length ? which : Object.keys(PAGES);
const outDir = path.join(os.tmpdir(), 'danfosal-warranty-sale-flow');
fs.mkdirSync(outDir, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, '..', 'lease-flow', 'fixture.js'), 'utf8');
const D = 86400000;
const sleep = t => new Promise(r => setTimeout(r, t));

function seed(label, now) {
    const ms = d => ({ $ms: now + d * D });
    const products = {
        'products/p-sc': { name: 'Test Steam Cleaner 3', code: '1.000-001.0', price: 150, cost: 96, baseCost: 80, stock: 4 },
        'products/p-wd': { name: 'Test Wet Dry 3', code: '1.000-002.0', price: 90, priceCurrency: 'ALL', priceLek: 9900, baseCost: 55, stock: 2 },
        'products/p-noz': { name: 'Test Foam Nozzle', code: '2.000-003.0', price: 25, baseCost: 12, stock: 10 },
        'settings/exchangeRate': { lekPerEur: 99 }
    };
    if (label === 'garanci') return {
        ...products,
        'counters/warrantyCertNo': { year: new Date(now).getFullYear(), seq: 7 },
        'storeSales/r-old': { type: 'easypos', clientName: 'Klient privat', timestamp: ms(-2), total: 150, easypos: { invoiceNumber: '300/2026/dev01' },
            items: [{ productId: 'p-sc', code: '1.000-001.0', name: 'TEST STEAM CLEANER 3', quantity: 1, price: 150 }] }
    };
    const card = (id, saleId, name, items) => ({ certNo: id, saleId, saleType: 'storeSale', customerName: name, invoiceNumber: '', location: 'Danfos', createdAt: ms(-3), warrantyUntil: ms(360), items });
    const waiting = (certNo, cardId, name, t, items) => ({ type: 'store', source: 'warranty', clientName: name, paymentMethod: 'unknown', timestamp: ms(t), items,
        total: items.reduce((a, i) => a + i.price, 0), warrantySale: { status: 'waiting', certNo, cardId, recordedAt: now } });
    const receipt = (no, t, items) => ({ type: 'easypos', clientName: 'Klient privat', paymentMethod: 'unknown', timestamp: ms(t), total: items.reduce((a, i) => a + i.price * i.quantity, 0),
        easypos: { invoiceNumber: `${no}/2026/dev01`, source: 'print-capture' }, items });
    return {
        ...products,
        // Sold 3 days ago with GAR-TEST-0001 (two machines); its receipt 401 was printed yesterday.
        'storeSales/w1': waiting('GAR-TEST-0001', 'wc1', 'Test Arben Hoxha', -3, [
            { name: 'Test Steam Cleaner 3', quantity: 1, price: 150, cost: 96, netCost: 80, productId: 'p-sc', code: '1.000-001.0', serialNumber: 'SN-1' },
            { name: 'Test Wet Dry 3', quantity: 1, price: 100, priceLek: 9900, cost: 0, netCost: 55, productId: 'p-wd', code: '1.000-002.0', serialNumber: 'WD-9' }]),
        'warrantyCards/wc1': card('GAR-TEST-0001', 'w1', 'Test Arben Hoxha', [{ name: 'Test Steam Cleaner 3', modelCode: '1.000-001.0', serialNumber: 'SN-1', sourceItemIndex: 0 }, { name: 'Test Wet Dry 3', modelCode: '1.000-002.0', serialNumber: 'WD-9', sourceItemIndex: 1 }]),
        'storeSales/r1': receipt(401, -1, [{ productId: 'p-sc', code: '1.000-001.0', name: 'TEST STEAM CLEANER 3', quantity: 1, price: 150, cost: 96 }, { productId: 'p-wd', code: '1.000-002.0', name: 'TEST WET DRY 3', quantity: 1, price: 100, cost: 66 }]),
        // Sold 2 days ago with GAR-TEST-0002 (a nozzle); two walk-in receipts with a nozzle since.
        'storeSales/w2': waiting('GAR-TEST-0002', 'wc2', 'Test Other Person', -2, [{ name: 'Test Foam Nozzle', quantity: 1, price: 25, cost: 0, netCost: 12, productId: 'p-noz', code: '2.000-003.0', serialNumber: '' }]),
        'warrantyCards/wc2': card('GAR-TEST-0002', 'w2', 'Test Other Person', [{ name: 'Test Foam Nozzle', modelCode: '2.000-003.0', serialNumber: '', sourceItemIndex: 0 }]),
        'storeSales/r2': receipt(402, -1, [{ productId: 'p-noz', code: '2.000-003.0', name: 'TEST FOAM NOZZLE', quantity: 1, price: 25 }]),
        'storeSales/r3': receipt(403, -0.5, [{ productId: 'p-noz', code: '2.000-003.0', name: 'TEST FOAM NOZZLE', quantity: 1, price: 25 }]),
        // Sold 2 days ago with GAR-TEST-0003; the only receipt since is in someone else's name - asked, never joined by itself.
        'storeSales/w3': waiting('GAR-TEST-0003', 'wc3', 'Test Third Person', -2, [{ name: 'Test Wet Dry 3', quantity: 1, price: 100, cost: 0, netCost: 55, productId: 'p-wd', code: '1.000-002.0', serialNumber: 'WD-10' }]),
        'warrantyCards/wc3': card('GAR-TEST-0003', 'w3', 'Test Third Person', [{ name: 'Test Wet Dry 3', modelCode: '1.000-002.0', serialNumber: 'WD-10', sourceItemIndex: 0 }]),
        'storeSales/r5': { ...receipt(405, -1, [{ productId: 'p-wd', code: '1.000-002.0', name: 'TEST WET DRY 3', quantity: 1, price: 100 }]), clientName: 'Someone Else Entirely' },
        // A sale whose lines carry no catalogue number: one points at its product the way an online
        // order line does (id), the other only has the catalogue's exact name. Not a till receipt, so
        // no warranty sale ever pairs with it.
        'counters/warrantyCertNo': { year: new Date(now).getFullYear(), seq: 40 },
        'storeSales/r6': { type: 'store', clientName: 'Test Buyer Six', paymentMethod: 'cash', timestamp: ms(-0.1), total: 125,
            items: [{ id: 'p-noz', name: 'Foam nozzle (from a chat)', quantity: 1, price: 25 }, { name: 'Test Wet Dry 3', quantity: 1, price: 100 }] },
        // A walk-in till sale whose card is then written in the buyer's name (14 Dec 2026): the sale
        // takes the name and the buyer becomes a customer.
        'storeSales/r7': { type: 'store', paymentMethod: 'cash', timestamp: ms(-0.05), total: 150,
            items: [{ productId: 'p-sc', name: 'Test Steam Cleaner 3', quantity: 1, price: 150, cost: 96, netCost: 80 }] },
        // Online orders with no till receipt: margin on the goods, delivery fee left out; one cost unknown.
        'onlineOrders/o1': { clientName: 'Test Online Buyer', status: 'Ordered', source: 'Web', timestamp: ms(-0.2), total: 184, shippingFee: 4,
            items: [{ id: 'p-sc', name: 'Test Steam Cleaner 3', quantity: 1, price: 150 }, { name: 'Test Foam Nozzle', quantity: 1, price: 30 }] },
        'onlineOrders/o2': { clientName: 'Test Online Buyer Two', status: 'Processing', source: 'Web', timestamp: ms(-0.3), total: 20,
            items: [{ name: 'Something not in the catalogue', quantity: 1, price: 20 }] }
    };
}

async function runPage(label) {
    const page = PAGES[label];
    const preload = path.join(outDir, `seed-${label}.js`);
    fs.writeFileSync(preload, `window.__seed = ${JSON.stringify(seed(label, Date.now()))}; window.__orig = JSON.parse(JSON.stringify(window.__seed)); window.__alerts = []; window.alert = m => window.__alerts.push(String(m));`
        + (label === 'danfosal' ? ` window.__opened = []; window.open = u => { window.__opened.push(String(u)); return null; };` : ''));
    const win = new BrowserWindow({ show: false, width: 1280, height: 900, webPreferences: { contextIsolation: false, preload, offscreen: true } });   // offscreen: real screenshots of a hidden window
    const errors = [], log = [];
    win.webContents.on('console-message', e => { if (e.level === 'error') errors.push(e.message + ' @' + e.sourceId + ':' + e.lineNumber); });
    win.webContents.on('render-process-gone', (e, d) => errors.push('crash ' + d.reason));
    const js = code => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
    const until = async (cond, what, t = 6000) => { for (let i = 0; i < t / 100; i++) { if (await js(`return !!(${cond})`)) return; await sleep(100); } throw new Error('Timed out: ' + what); };
    const shot = async name => { await sleep(600); fs.writeFileSync(path.join(outDir, `${label}-${name}.png`), (await win.webContents.capturePage()).toPNG()); };
    const check = (ok, text) => { log.push((ok ? 'ok   ' : 'FAIL ') + text); };
    const load = async () => { await win.loadFile(page.file, page.hash ? { hash: page.hash } : undefined); };
    try {
        if (label === 'garanci') await garanci({ js, until, shot, check, load });
        else await danfosal({ js, until, shot, check, load });
    } catch (e) { log.push('FAIL ' + e.message); try { await shot('error'); } catch { } }
    const bad = errors.filter(e => !/Security Warning|favicon|fonts\.googleapis|ERR_FAILED|status of 404/.test(e));
    if (bad.length) log.push('FAIL console errors: ' + JSON.stringify(bad).slice(0, 800));
    win.destroy();
    return log;
}

// Helpers run in the page: type into an input (and fire its events), pick from the machine autocomplete.
const PAGE_HELPERS = `
    const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    const slot = (i, f) => document.querySelector('[data-slot-idx="' + i + '"][data-slot-field="' + f + '"]');
    const pick = async (i, text) => { set(slot(i, 'name'), text); await new Promise(r => setTimeout(r, 50)); document.querySelector('#slot-autocomplete-' + i + ' [data-pidx="0"]').dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); };
    const field = (k, v) => set(document.querySelector('[data-key="' + k + '"]'), v);
    const today = () => { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(); };
`;

async function garanci({ js, until, shot, check, load }) {
    const ready = () => until(`!document.getElementById('issue-btn').disabled && document.querySelector('#invoice-list button, #invoice-list p:not(:first-child)') && document.getElementById('sale-box')`, 'issue screen');
    const confirmDialog = async () => { await until(`document.querySelector('dialog.dg-confirm')`, 'review dialog'); return js(`return document.querySelector('dialog.dg-confirm').innerText`); };
    const confirmIt = () => js(`[...document.querySelectorAll('dialog.dg-confirm button')].find(b => b.textContent.includes('Konfirmo')).click()`);
    const sales = () => js(`return Object.keys(window.__mock.records).filter(k => k.startsWith('storeSales/'))`);

    // ---- 1. no receipt: the sale is recorded with the card
    await load(); await ready();
    check(await js(`return getComputedStyle(document.getElementById('sale-box')).display !== 'none' && document.getElementById('record-sale').checked`), 'no receipt picked: "Regjistro shitjen në Danfosal" shows, ticked');
    check(!(await js(`return [...document.querySelectorAll('#invoice-list b')].some(b => b.textContent.includes('GAR'))`)), 'recent receipts list unchanged');
    await js(`${PAGE_HELPERS}
        document.getElementById('add-machine-btn').click(); await pick(0, 'Test Ste'); set(slot(0, 'serial'), 'SN-1');
        document.getElementById('add-machine-btn').click(); await pick(1, 'Test Wet'); set(slot(1, 'serial'), 'WD-9');
        field('klienti', 'Test Arben Hoxha'); field('data', today());`);
    const filled = await js(`${PAGE_HELPERS} return { p0: slot(0, 'price').value, c0: slot(0, 'currency').value, p1: slot(1, 'price').value, c1: slot(1, 'currency').value, total: document.getElementById('sale-total').textContent }`);
    check(filled.p0 === '150' && filled.c0 === 'EUR' && filled.p1 === '9900' && filled.c1 === 'ALL', `shop prices filled in, Lek for the Lek product (${JSON.stringify(filled)})`);
    check(filled.total === '€150 + 9,900 L', `total shown: ${filled.total}`);
    check(await js(`return [...document.querySelectorAll('#machine-rows input')].every(i => i.getBoundingClientRect().right <= innerWidth)`), 'machine rows fit the window');
    await shot('1-filled');
    await js(`document.getElementById('issue-btn').click()`);
    const review = await confirmDialog();
    check(review.includes('Shitja në Danfosal, pa faturë ende') && review.includes('Totali: €250') && review.includes('9,900 L me kursin 99'), 'review shows the sale and its total (9,900 L = €100 at 99)');
    check(review.includes('Dalin nga magazina: Test Steam Cleaner 3 −1, Test Wet Dry 3 −1'), 'review shows what leaves stock');
    await shot('2-review');
    await confirmIt();
    await until(`document.getElementById('issued-panel').style.display === 'block'`, 'issued panel');
    const made = await js(`const R = window.__mock.records; const sk = Object.keys(R).find(k => k.startsWith('storeSales/') && k !== 'storeSales/r-old'); const ck = Object.keys(R).find(k => k.startsWith('warrantyCards/'));
        const s = R[sk], c = R[ck]; return { saleId: sk.split('/')[1], type: s.type, source: s.source, total: s.total, status: s.warrantySale.status, certNo: s.warrantySale.certNo, cardId: s.warrantySale.cardId, cardKey: ck.split('/')[1],
            items: s.items.map(i => [i.productId, i.price, i.serialNumber, i.priceLek || 0]), who: s.clientName, day: new Date(s.timestamp.toMillis()).toDateString(),
            card: { saleId: c.saleId, saleType: c.saleType, idx: c.items.map(i => i.sourceItemIndex), certNo: c.certNo }, stock: [R['products/p-sc'].stock, R['products/p-wd'].stock], panel: document.getElementById('issued-panel').innerText }`);
    check(made.type === 'store' && made.source === 'warranty' && made.status === 'waiting' && made.total === 250, `sale recorded, waiting for its receipt (${made.type}/${made.source}/${made.status}, €${made.total})`);
    check(JSON.stringify(made.items) === JSON.stringify([['p-sc', 150, 'SN-1', 0], ['p-wd', 100, 'WD-9', 9900]]), `machines linked to Stock with prices and serials ${JSON.stringify(made.items)}`);
    check(made.who === 'Test Arben Hoxha' && made.day === new Date().toDateString(), 'customer and day of the sale');
    check(made.certNo === `GAR-${new Date().getFullYear()}-0008` && made.card.certNo === made.certNo && made.cardId === made.cardKey, `sale and card point at each other (${made.certNo})`);
    check(made.card.saleId === made.saleId && made.card.saleType === 'storeSale' && made.card.idx.join() === '0,1', `card linked to the sale, machine k = line k (${JSON.stringify(made.card)})`);
    check(made.stock.join() === '3,1', `stock taken: ${made.stock}`);
    check(made.panel.includes('Shitja u regjistrua në Danfosal (€250)'), 'issued panel says the sale was recorded');
    await shot('3-issued');

    // ---- 2. a typed receipt number Danfosal already has: the card goes with it, no new sale
    await load(); await ready();
    await js(`${PAGE_HELPERS} document.getElementById('add-machine-btn').click(); await pick(0, 'Test Ste'); field('klienti', 'Test Arben Hoxha'); field('fatura', '300/2026'); field('data', today());`);
    await js(`document.getElementById('issue-btn').click()`);
    check((await confirmDialog()).includes('Fatura 300/2026 është në Danfosal'), 'review says the typed receipt is in Danfosal');
    await confirmIt();
    await until(`document.getElementById('issued-panel').style.display === 'block'`, 'issued panel 2');
    const linked = await js(`const R = window.__mock.records; const c = Object.entries(R).find(([k]) => k.startsWith('warrantyCards/'))[1]; return { saleId: c.saleId, saleType: c.saleType, sales: Object.keys(R).filter(k => k.startsWith('storeSales/')).length, stock: R['products/p-sc'].stock }`);
    check(linked.saleId === 'r-old' && linked.saleType === 'storeSale' && linked.sales === 1 && linked.stock === 4, `linked to receipt 300/2026, no second sale, stock untouched (${JSON.stringify(linked)})`);

    // ---- 3. a machine without a price is refused; without the tick no sale is recorded
    await load(); await ready();
    await js(`${PAGE_HELPERS} document.getElementById('add-machine-btn').click(); set(slot(0, 'name'), 'A machine not in Stock yet'); field('klienti', 'Test Arben Hoxha'); field('data', today());`);
    await js(`document.getElementById('issue-btn').click()`);
    await sleep(300);
    const refused = await js(`return { alerts: window.__alerts, dialog: !!document.querySelector('dialog.dg-confirm'), writes: window.__mock.writes.length }`);
    check(refused.alerts.some(a => a.includes('Shkruani çmimin')) && !refused.dialog && refused.writes === 0, 'no price: asked for it, nothing written');
    await js(`const box = document.getElementById('record-sale'); box.checked = false; box.dispatchEvent(new Event('change', { bubbles: true }));`);
    check(await js(`return !document.querySelector('[data-slot-field="price"]')`), 'untick: the price boxes go');
    await js(`document.getElementById('issue-btn').click()`);
    check((await confirmDialog()).includes('Nuk regjistrohet shitje'), 'review says no sale is recorded');
    await confirmIt();
    await until(`document.getElementById('issued-panel').style.display === 'block'`, 'issued panel 3');
    const plain = await js(`const R = window.__mock.records; const c = Object.entries(R).find(([k]) => k.startsWith('warrantyCards/'))[1]; return { saleId: c.saleId, saleType: c.saleType, sales: Object.keys(R).filter(k => k.startsWith('storeSales/')).length }`);
    check(plain.saleId === null && plain.saleType === 'manual' && plain.sales === 1, `card only, as before (${JSON.stringify(plain)})`);
    void sales;
}

async function danfosal({ js, until, shot, check, load }) {
    const R = code => js(`const R = window.__mock.records; ${code}`);
    await load();
    await until(`document.querySelector('#s-body tr[data-id]')`, 'sales list', 10000);
    await sleep(400);
    // ---- the only receipt with both machines joined by itself
    const joined = await R(`const r = R['storeSales/r1'], c = R['warrantyCards/wc1'], w = R['storeSales/w1'];
        return { gone: !w, status: r.warrantySale?.status, how: r.warrantySale?.linkedBy, serials: r.items.map(i => i.serialNumber), who: r.clientName, sameDay: r.timestamp.toMillis() === window.__orig['storeSales/w1'].timestamp.$ms,
            printed: r.warrantySale?.receiptAt?.toMillis?.() === window.__orig['storeSales/r1'].timestamp.$ms, card: [c.saleId, c.items.map(i => i.sourceItemIndex).join(), c.invoiceNumber], stock: [R['products/p-sc'].stock, R['products/p-wd'].stock] }`);
    check(joined.gone && joined.status === 'linked' && joined.how === 'only', `w1 joined to receipt 401 by itself (${joined.status}/${joined.how}), the Garanci sale gone`);
    check(joined.serials.join() === 'SN-1,WD-9' && joined.who === 'Test Arben Hoxha', `receipt carries the serials and the customer (${joined.serials})`);
    check(joined.sameDay && joined.printed, 'counted on the day it was sold; printed time kept');
    check(joined.card.join('|') === 'r1|0,1|401/2026', `card points at the receipt (${joined.card.join(' | ')})`);
    check(joined.stock.join() === '5,3', `stock both took given back once (${joined.stock})`);
    const rows = await js(`return [...document.querySelectorAll('#s-body tr[data-kind="sale"]')].map(tr => tr.dataset.id + ':' + tr.cells[1].innerText.replace(/\\s+/g, ' ').trim())`);
    check(rows.some(x => x.startsWith('r1:') && x.includes('GAR-TEST-0001')) && rows.some(x => x.startsWith('w2:') && x.includes('Sold with GAR-TEST-0002') && x.includes('waiting for receipt')), `list: ${rows.join(' ; ')}`);
    await shot('1-list');
    // ---- w2: two receipts could be it - asked; "Not the same" for one leaves the other, which then joins by itself
    await js(`document.querySelector('#s-body tr[data-id="w2"]').click()`);
    await until(`document.querySelectorAll('[data-ws-join]').length === 2`, 'two possible receipts');
    await shot('2-asked');
    await js(`document.querySelector('[data-ws-not="r3"]').click()`);
    await until(`(window.__mock.records['settings/warrantySales']?.notSame || []).includes('w2|r3')`, 'not the same saved');
    await until(`!window.__mock.records['storeSales/w2']`, 'w2 joined after 403 was ruled out', 8000);
    const second = await R(`return { r2: R['storeSales/r2'].warrantySale?.status, r3: !!R['storeSales/r3'].warrantySale, card: R['warrantyCards/wc2'].saleId, who: R['storeSales/r2'].clientName, noz: R['products/p-noz'].stock }`);
    check(second.r2 === 'linked' && !second.r3 && second.card === 'r2' && second.who === 'Test Other Person' && second.noz === 11,
        `"Not the same" for 403 saved; w2 then joined 402 by itself, 403 untouched, nozzle stock 10 -> 11 (${JSON.stringify(second)})`);
    // ---- w3: the only receipt is in someone else's name - asked; "Same sale"
    await until(`document.querySelector('#s-body tr[data-id="w3"]')`, 'list again', 8000);
    await js(`document.querySelector('#s-body tr[data-id="w3"]').click()`);
    await until(`document.querySelector('[data-ws-join="r5"]')`, 'r5 asked');
    check(await js(`return document.querySelectorAll('[data-ws-join]').length === 1`), 'one receipt asked about');
    await js(`document.querySelector('[data-ws-join="r5"]').click()`);
    await until(`document.querySelector('.modal [data-ok]')`, 'join confirm');
    await shot('3-same-sale');
    await js(`document.querySelector('.modal [data-ok]').click()`);
    await until(`!window.__mock.records['storeSales/w3']`, 'w3 joined', 8000);
    const third = await R(`const r = R['storeSales/r5']; return { status: r.warrantySale?.status, how: r.warrantySale?.linkedBy, who: r.clientName, serial: r.items[0].serialNumber, card: R['warrantyCards/wc3'].saleId, wd: R['products/p-wd'].stock }`);
    check(third.status === 'linked' && third.how === 'owner' && third.who === 'Someone Else Entirely' && third.serial === 'WD-10' && third.card === 'r5' && third.wd === 4,
        `"Same sale": w3 joined to 405, which keeps its own customer name, gets the serial, stock 3 -> 4 (${JSON.stringify(third)})`);
    await shot('3-joined');
    // ---- a warranty card from Sales prints the catalogue numbers (the card of 14 Dec 2026 printed none)
    await until(`document.querySelector('#s-body tr[data-id="r6"]')`, 'r6 in the list', 8000);
    await js(`document.querySelector('#s-body tr[data-id="r6"]').click()`);
    await until(`document.querySelector('#sd-warranty')`, 'warranty button');
    await js(`document.querySelector('#sd-warranty').click()`);
    await until(`document.querySelector('.modal #w-serial')`, 'warranty dialog');
    const shown = await js(`return document.querySelector('.modal').innerText`);
    check(shown.includes('2.000-003.0') && shown.includes('1.000-002.0'), 'the dialog shows each machine\'s catalogue number');
    await js(`const i = document.querySelector('.modal #w-serial'); i.value = 'NZ-1, WD-11'; i.dispatchEvent(new Event('input', { bubbles: true }));`);
    await shot('4-warranty-dialog');
    await js(`document.querySelector('.modal [data-ok]').click()`);
    await until(`Object.values(window.__mock.records).some(r => r && r.certNo === 'GAR-' + new Date().getFullYear() + '-0041')`, 'card saved', 8000);
    const made = await js(`const [k, c] = Object.entries(window.__mock.records).find(([k, r]) => r && r.certNo === 'GAR-' + new Date().getFullYear() + '-0041');
        return { id: k.split('/')[1], items: c.items.map(i => [i.name, i.modelCode, i.serialNumber, i.sourceItemIndex]), opened: window.__opened[0] || '' }`);
    check(JSON.stringify(made.items) === JSON.stringify([['Foam nozzle (from a chat)', '2.000-003.0', 'NZ-1', 0], ['Test Wet Dry 3', '1.000-002.0', 'WD-11', 1]]),
        `card saves the catalogue numbers and which line each machine is (${JSON.stringify(made.items)})`);
    const url = new URL(made.opened, 'file:///x/');
    check(url.pathname.endsWith('warranty-card.html') && url.searchParams.get('catalog') === '2.000-003.0, 1.000-002.0' && url.searchParams.get('id') === made.id,
        `print page gets the catalogue numbers and the card (${url.search.replace(/buyer=[^&]*/, 'buyer=…')})`);
    const profiles = name => js(`return Object.entries(window.__mock.records).filter(([k, r]) => k.startsWith('customers/') && r && r.name === ${JSON.stringify(name)}).map(([, r]) => r.source || '')`);
    const six = await profiles('Test Buyer Six');
    check(six.length === 1 && six[0] === 'warranty' && (await R(`return R['storeSales/r6'].clientName`)) === 'Test Buyer Six', `the card's buyer, named on the sale too, becomes a customer (${JSON.stringify(six)})`);
    // ---- a walk-in till sale: the card's name goes on the sale, and the buyer becomes a customer
    await until(`document.querySelector('#s-body tr[data-id="r7"]')`, 'r7 in the list', 8000);
    check(await js(`return document.querySelector('#s-body tr[data-id="r7"]').cells[2].innerText.trim() === 'walk-in'`), 'r7 starts as walk-in');
    await js(`document.querySelector('#s-body tr[data-id="r7"]').click()`);
    await until(`document.querySelector('#sd-warranty')`, 'warranty button (r7)');
    await js(`document.querySelector('#sd-warranty').click()`);
    await until(`document.querySelector('.modal #w-serial')`, 'warranty dialog (r7)');
    check(await js(`return document.querySelector('.modal #w-customer').value === ''`), 'the dialog asks for the walk-in buyer\'s name');
    await js(`const set = (s, v) => { const i = document.querySelector('.modal ' + s); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }; set('#w-customer', 'Test Besnik Kola'); set('#w-serial', 'SC-7');`);
    await js(`document.querySelector('.modal [data-ok]').click()`);
    await until(`window.__mock.records['storeSales/r7'].clientName === 'Test Besnik Kola'`, 'r7 named', 8000);
    await until(`document.querySelector('#s-body tr[data-id="r7"]') && document.querySelector('#s-body tr[data-id="r7"]').cells[2].innerText.includes('Test Besnik Kola')`, 'list shows the name', 8000);
    const r7 = await R(`return { serial: R['storeSales/r7'].items[0].serialNumber, total: R['storeSales/r7'].total }`);
    const walk = await profiles('Test Besnik Kola');
    check(walk.length === 1 && walk[0] === 'warranty' && r7.serial === 'SC-7' && r7.total === 150, `walk-in sale now in the card's name, serial kept, one new customer (${JSON.stringify({ ...r7, walk })})`);
    await shot('5-walkin-named');
    // ...but a buyer who already has a profile (any spelling) gets no second one
    await js(`document.querySelector('#s-body tr[data-id="r7"]').click()`);
    await until(`document.querySelector('#sd-warranty')`, 'warranty button (r7 again)');
    await js(`document.querySelector('#sd-warranty').click()`);
    await until(`document.querySelector('.modal #w-serial')`, 'warranty dialog (r7 again)');
    check(await js(`return document.querySelector('.modal #w-customer').value === 'Test Besnik Kola'`), 'a second card starts from the sale\'s new name');
    await js(`document.querySelector('.modal [data-ok]').click()`);
    await until(`Object.values(window.__mock.records).some(r => r && r.certNo === 'GAR-' + new Date().getFullYear() + '-0043')`, 'third card saved', 8000);
    await sleep(500);
    check((await profiles('Test Besnik Kola')).length === 1, 'no second profile for the same buyer');
    // ---- online orders: margin on the goods, without the delivery fee
    await until(`document.querySelector('#s-body tr[data-kind="order"][data-id="o1"]')`, 'orders in the list', 8000);
    const om = await js(`const c = id => document.querySelector('#s-body tr[data-kind="order"][data-id="' + id + '"]').cells[6].innerText.trim(); return [c('o1'), c('o2')]`);
    check(om[0] === '39%' && om[1] === '–', `online order margin: 150 net goods, 92 cost -> 39%; unknown cost -> – (${om})`);
    const sum = await js(`return document.querySelector('#s-sum').innerText.replace(/\\s+/g, ' ')`);
    check(/of sales with a known cost/.test(sum), `summary: ${sum}`);
    await js(`document.querySelector('#s-body tr[data-kind="order"][data-id="o1"]').click()`);
    await until(`document.querySelector('.drawer .kv')`, 'order drawer');
    const kv = await js(`return document.querySelector('.drawer .kv').innerText.replace(/\\s+/g, ' ')`);
    check(kv.includes('Margin €58.00 · 39%'), `order drawer: ${kv}`);
    await shot('6-order-margin');
}

app.on('window-all-closed', () => { });
app.whenReady().then(async () => {
    session.defaultSession.protocol.handle('https', req => req.url.startsWith('https://www.gstatic.com/firebasejs/')
        ? new Response(fixture, { headers: { 'content-type': 'text/javascript', 'access-control-allow-origin': '*' } })
        : new Response('', { status: 404 }));
    let failed = false;
    for (const label of labels) {
        const log = await runPage(label);
        console.log(`\n[${label}]\n` + log.join('\n'));
        if (log.some(l => l.startsWith('FAIL'))) failed = true;
    }
    console.log(`\nScreenshots: ${outDir}`);
    console.log(failed ? 'RESULT: FAILED' : 'RESULT: ALL OK');
    app.exit(failed ? 1 : 0);
});
