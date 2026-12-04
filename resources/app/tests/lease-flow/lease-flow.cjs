// Screen test of Service › Leases (Finding #92), in Danfosal App (www/service.html#leases) and in
// Danfos Garanci (WarrantyApp/www/qira.html), against an in-memory stand-in for Firebase
// (fixture.js, served for the gstatic URLs) - it never contacts Firebase or touches real data.
// Flow: the 6-month ID photo clean-up -> new lease with photos -> hand over -> one more day ->
// back 1 day 3 h late with an accessory missing -> settle -> fleet list.
//
//   cd resources\app
//   .\node_modules\.bin\electron tests\lease-flow\lease-flow.cjs            (both apps)
//   .\node_modules\.bin\electron tests\lease-flow\lease-flow.cjs garanci    (one: danfosal | garanci)
//
// Screenshots go to %TEMP%\danfosal-lease-flow. Not packaged (build.files has no tests/).
const { app, BrowserWindow, session } = require('electron');
const fs = require('fs'), os = require('os'), path = require('path');

const APP = path.join(__dirname, '..', '..');
const PAGES = {
    danfosal: { file: path.join(APP, 'www', 'service.html'), hash: 'leases' },
    garanci: { file: path.join(APP, '..', '..', 'WarrantyApp', 'www', 'qira.html') }
};
const which = Object.keys(PAGES).filter(k => process.argv.includes(k));
const labels = which.length ? which : Object.keys(PAGES);
const outDir = path.join(os.tmpdir(), 'danfosal-lease-flow');
fs.mkdirSync(outDir, { recursive: true });

const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
const D = 86400000;
const tinyJpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==';
// Made-up data only: two rental machines, one lease out and late, one settled > 6 months ago.
function seed(now) {
    const ms = d => ({ $ms: now + d * D });
    return {
        'leaseFleet/f1': { name: 'Kärcher Puzzi 10/1', code: '1.100-130.0', serialNumber: 'PZ-0001', dailyPrice: 25, deposit: 150, replacementValue: 520, status: 'available', hourMeter: false,
            accessories: [{ name: 'Grykë dore për tapiceri', qty: 1, value: 45 }, { name: 'Tub thithës 2,5 m', qty: 1, value: 60 }] },
        'leaseFleet/f2': { name: 'Kärcher BR 30/4 C Bp', code: '1.783-230.0', serialNumber: 'BR-77', dailyPrice: 40, deposit: 300, replacementValue: 1900, status: 'available', hourMeter: true,
            accessories: [{ name: 'Karikues', qty: 1, value: 120 }, { name: 'Bateri', qty: 1, value: 250 }] },
        'counters/leaseNo': { year: new Date(now).getFullYear(), seq: 2 },
        'leases/l1': { leaseNo: 'QRA-TEST-0001', status: 'active', customerType: 'company', company: { name: 'Hotel Test Sh.p.k', nipt: 'L00000000X' },
            person: { firstName: 'Test', lastName: 'Personi', personalNo: 'A00000000A', phone: '0690000000', idNumber: 'X1', address: 'Tiranë', role: 'Administrator' },
            machine: { fleetId: 'f2', name: 'Kärcher BR 30/4 C Bp', serialNumber: 'BR-77', replacementValue: 1900, hourMeter: true },
            accessories: [{ name: 'Karikues', qty: 1, value: 120 }], startAt: ms(-5), days: 3, dailyPrice: 40, deposit: 300,
            payments: [{ kind: 'rent', amount: 120, method: 'bank', at: ms(-5) }, { kind: 'deposit', amount: 300, method: 'bank', at: ms(-5) }], timeline: [{ at: ms(-5), text: 'Kontrata u krijua' }] },
        'leases/l2': { leaseNo: 'QRA-TEST-0002', status: 'closed', customerType: 'person', person: { firstName: 'Old', lastName: 'Customer', personalNo: 'B00000000B', phone: '0681111111', idNumber: 'Y2', address: 'Durrës' },
            machine: { fleetId: 'f1', name: 'Kärcher Puzzi 10/1', serialNumber: 'PZ-0001' }, startAt: ms(-200), days: 2, dailyPrice: 25, deposit: 150, settledAt: ms(-190), idPhotosDeleteAfter: ms(-1), payments: [], timeline: [] },
        'leases/l2/photos/p1': { kind: 'id', name: 'ID', dataUrl: tinyJpeg, createdAt: ms(-200) },
        'leases/l2/photos/p2': { kind: 'out', name: 'Out', dataUrl: tinyJpeg, createdAt: ms(-200) }
    };
}
const sleep = t => new Promise(r => setTimeout(r, t));

async function runPage(label) {
    const page = PAGES[label];
    const preload = path.join(outDir, `seed-${label}.js`);
    fs.writeFileSync(preload, `window.__seed = ${JSON.stringify(seed(Date.now()))};`);
    const win = new BrowserWindow({ show: false, width: 1280, height: 900, webPreferences: { contextIsolation: false, preload } });
    const errors = [], log = [];
    win.webContents.on('console-message', e => { if (e.level === 'error') errors.push(e.message + ' @' + e.sourceId + ':' + e.lineNumber); });
    win.webContents.on('render-process-gone', (e, d) => errors.push('crash ' + d.reason));
    const js = code => win.webContents.executeJavaScript(`(async () => { ${code} })()`);
    const until = async (cond, what, t = 5000) => { for (let i = 0; i < t / 100; i++) { if (await js(`return !!(${cond})`)) return; await sleep(100); } throw new Error('Timed out: ' + what); };
    const shot = async name => fs.writeFileSync(path.join(outDir, `${label}-${name}.png`), (await win.webContents.capturePage()).toPNG());
    const check = (ok, text) => { log.push((ok ? 'ok   ' : 'FAIL ') + text); };
    try {
        await win.loadFile(page.file, page.hash ? { hash: page.hash } : undefined);
        await until(`document.querySelector('.lz-tiles')`, 'lease list');
        await sleep(600);   // the ID photo clean-up runs after the list
        const purged = await js(`return { id: !!window.__mock.records['leases/l2/photos/p1'], out: !!window.__mock.records['leases/l2/photos/p2'], at: !!window.__mock.records['leases/l2'].idPhotosDeletedAt }`);
        check(!purged.id && purged.out && purged.at, `ID photo of a lease settled > 6 months ago deleted, machine photo kept (${JSON.stringify(purged)})`);
        check(await js(`return document.querySelector('.lz-alert')?.textContent.includes('QRA-TEST-0001')`), 'late lease shows an alert');
        await shot('1-list');

        // ---- new lease, private person, with photos
        await js(`document.querySelector('[data-new]').click()`);
        await until(`document.querySelector('.lz-sheet [name="person.firstName"]')`, 'form');
        await js(`const S = document.querySelector('.lz-back:last-of-type .lz-sheet');
            const set = (n, v) => { const el = S.querySelector('[name="' + n + '"]'); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
            set('person.firstName', 'Arben'); set('person.lastName', 'Hoxha'); set('person.personalNo', 'j95 103 456k'); set('person.idNumber', 'AB1234567');
            set('person.idExpiry', '2031-05-01'); set('person.address', 'Rr. Myslym Shyri 10'); set('person.city', 'Tiranë'); set('person.phone', '0691234567');
            set('fleetId', 'f1'); set('days', '3'); set('placeOfUse', 'Rr. Myslym Shyri 10, Tiranë'); set('purpose', 'Pastrim tapetesh');`);
        const form = await js(`const S = document.querySelector('.lz-sheet');
            return { serial: S.querySelector('[name="serialNumber"]').value, price: S.querySelector('[name="dailyPrice"]').value, dep: S.querySelector('[name="deposit"]').value,
                acc: S.querySelectorAll('[data-on]').length, busy: S.querySelector('[name="fleetId"] option[value="f2"]').disabled, nid: S.querySelector('[name="person.personalNo"]').value }`);
        check(form.serial === 'PZ-0001' && form.price === '25' && form.dep === '150' && form.acc === 2, `machine pick fills serial, price, deposit, accessories (${JSON.stringify(form)})`);
        check(form.busy, 'a machine that is out cannot be picked');
        check(form.nid === 'J95103456K', 'personal number cleaned to J95103456K');
        // photos: an ID front and two machine photos drawn in the page (2400 x 1600, to be shrunk)
        await js(`const mk = async (text) => { const c = document.createElement('canvas'); c.width = 2400; c.height = 1600; const g = c.getContext('2d'); g.fillStyle = '#3b82f6'; g.fillRect(0, 0, 2400, 1600); g.fillStyle = '#fff'; g.font = '200px Arial'; g.fillText(text, 200, 800);
                return new File([await new Promise(r => c.toBlob(r, 'image/png'))], text + '.png', { type: 'image/png' }); };
            const put = async (kind, files) => { const inp = [...document.querySelectorAll('.lz-sheet [data-photo="' + kind + '"]')].pop(); const dt = new DataTransfer(); for (const f of files) dt.items.add(await mk(f)); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); };
            await put('idFront', ['ID front']); await put('out', ['Machine 1', 'Machine 2']);`);
        await until(`document.querySelectorAll('.lz-sheet .lz-thumb').length === 3`, 'photo thumbnails');
        const sizes = await js(`return [...document.querySelectorAll('.lz-sheet .lz-thumb img')].map(i => i.src.length)`);
        check(sizes.every(n => n < 650000 && n > 1000), `photos compressed for Firestore (${sizes.join(', ')} chars)`);
        await shot('2-form');
        await js(`document.querySelector('.lz-sheet [data-save="handover"]').click()`);
        await until(`document.querySelectorAll('.lz-back').length === 1 && document.querySelector('.lz-sheet h2')?.textContent.includes('Arben')`, 'lease opened after save', 8000);
        const made = await js(`const e = Object.entries(window.__mock.records).find(([k, v]) => k.startsWith('leases/') && k.split('/').length === 2 && v.person?.firstName === 'Arben');
            const photos = Object.keys(window.__mock.records).filter(k => k.startsWith(e[0] + '/photos/'));
            return { id: e[0], no: e[1].leaseNo, status: e[1].status, pays: e[1].payments.map(p => p.kind + ':' + p.amount), photos: photos.length, kinds: photos.map(k => window.__mock.records[k].kind).sort().join(','), end: e[1].endAt.toMillis() - e[1].startAt.toMillis() }`);
        check(made.no === `QRA-${new Date().getFullYear()}-0003` && made.status === 'active', `numbered ${made.no}, status ${made.status}`);
        check(made.pays.join() === 'rent:75,deposit:150', `payments at handover ${made.pays}`);
        check(made.photos === 3 && made.kinds === 'id,out,out', `photos saved with the lease (${made.kinds})`);
        check(made.end === 3 * D, 'due 3 days after handover');
        await shot('3-lease');

        // ---- one more day
        await js(`document.querySelector('[data-act="extend"]').click()`);
        await until(`document.querySelector('.lz-modal #x-days')`, 'extend dialog');
        await js(`document.querySelector('.lz-modal [data-ok]').click()`);
        await until(`document.querySelector('.lz-sheet [data-act="return"]') && !document.querySelector('.lz-modal')`, 'lease reopened after extend', 6000);
        const ext = await js(`const l = window.__mock.records['${made.id}']; return { ext: l.extensions.length, pays: l.payments.length, end: l.endAt.toMillis() - l.startAt.toMillis() }`);
        check(ext.ext === 1 && ext.pays === 3 && ext.end === 4 * D, `extended by 1 day, paid 25 (${JSON.stringify(ext)})`);

        // ---- back 1 day 3 hours late, one accessory missing, cleaning 10
        await js(`document.querySelector('[data-act="return"]').click()`);
        await until(`document.querySelector('.lz-sheet [name="at"]')`, 'return form');
        await js(`const l = window.__mock.records['${made.id}']; const back = l.startAt.toMillis() + 5 * ${D} + 3 * 3600000; const d = new Date(back);
            const p = n => String(n).padStart(2, '0'); const S = document.querySelector('.lz-sheet');
            const at = S.querySelector('[name="at"]'); at.value = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); at.dispatchEvent(new Event('input', { bubbles: true }));
            const box = S.querySelector('[data-back="1"]'); box.checked = false; box.dispatchEvent(new Event('change', { bubbles: true }));
            const cl = S.querySelector('[name="cleaning"]'); cl.value = '10'; cl.dispatchEvent(new Event('input', { bubbles: true }));`);
        const calc = await js(`return document.querySelector('#lz-calc').innerText`);
        check(/(Ditë të llogaritura|Days charged)\s+6 (ditë|days)/.test(calc), 'charged 6 days (4 agreed + 1 day 3 h late -> 2 started days)');
        await shot('4-return');
        await js(`document.querySelector('.lz-sheet [data-save="settle"]').click()`);
        await until(`document.querySelector('.lz-modal [data-ok]')`, 'settle confirm');
        await js(`document.querySelector('.lz-modal [data-ok]').click()`);
        await until(`document.querySelectorAll('.lz-back').length === 1 && document.querySelector('.lz-sheet h2') && !document.querySelector('.lz-sheet [name="at"]')`, 'lease reopened after settle', 8000);
        const done = await js(`const l = window.__mock.records['${made.id}']; return { status: l.status, r: { charged: l.return.chargedDays, extra: l.return.extraDays, rentDue: l.return.rentDue, charges: l.return.charges, fromDep: l.return.fromDeposit, depBack: l.return.depositRefund, missing: l.return.missingItems.map(m => m.name) },
            pays: l.payments.map(p => p.kind + ':' + p.amount), del: l.idPhotosDeleteAfter && Math.round((l.idPhotosDeleteAfter.toMillis() - Date.now()) / ${D}) }`);
        // 6 days x 25 = 150 rent; paid 100; charges 60 (tube) + 10 = 70; balance 120 from the 150 deposit -> 30 back
        check(done.status === 'closed' && done.r.rentDue === 150 && done.r.charges === 70 && done.r.fromDep === 120 && done.r.depBack === 30, `settled: ${JSON.stringify(done.r)}`);
        check(done.pays.at(-1) === 'depositRefund:30', `deposit refund recorded (${done.pays})`);
        check(done.del >= 180 && done.del <= 185, `ID photos due for deletion in ~6 months (${done.del} days)`);
        await shot('5-closed');

        // ---- fleet manager
        await js(`document.querySelectorAll('.lz-back').forEach(b => b.remove()); document.querySelector('[data-fleet]').click()`);
        await until(`document.querySelector('#lz-fleet-list .lz-fleet')`, 'fleet list');
        const fleet = await js(`return document.querySelector('#lz-fleet-list').innerText`);
        check(fleet.includes('QRA-TEST-0001'), 'fleet shows which lease has the BR 30/4 out');
        await shot('6-fleet');
    } catch (e) { log.push('FAIL ' + e.message); try { await shot('error'); } catch {} }
    const bad = errors.filter(e => !/Security Warning|favicon|fonts\.googleapis|ERR_FAILED|status of 404/.test(e));
    if (bad.length) log.push('FAIL console errors: ' + JSON.stringify(bad).slice(0, 800));
    win.destroy();
    return log;
}

app.on('window-all-closed', () => {});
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
