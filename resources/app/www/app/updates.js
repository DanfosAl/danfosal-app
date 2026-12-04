// Phone updates (Finding #78). Runs on every page, on its own (no imports), so it works on the
// sign-in form and offline too. Updates anything only in the Android app; the desktop app updates
// itself through electron-updater (main.js) and the web version is whatever Hosting serves.
//
// The Android app keeps its screens (this www folder) in the APK. A release (tools/release) puts
// the same folder on GitHub as a zip and the release's manifest on Hosting (app-version.json):
//   - On every start this tells the live-update plugin (@capgo/capacitor-updater, its online
//     service switched off in capacitor.config.ts) that the screens started, or it goes back to
//     the ones inside the APK.
//   - At most once an hour it reads the manifest. Newer screens that this APK can run (its native
//     version is at least the manifest's minNative) are downloaded in the background and used
//     from the next start. A release that needs a newer APK shows a bar whose Install opens the
//     APK's download in the browser; Android then asks to install it.
//
// Finding #95: what each phone and PC last found is written to Firestore appDevices/<this device>
// (platform, phone model or PC name, the version it runs, the newest release, the status and any
// error), so a device that stops updating shows up without anyone holding it. Firebase is loaded
// only for that, after the page's own sign-in.
const MANIFEST = 'https://danfosal-app.web.app/app-version.json';
const OWN = new URL('../app-version.json', import.meta.url).href;
const LAST_CHECK = 'danfosal-update-check', SNOOZE = 'danfosal-update-later';
const DEVICE = 'danfosal-device-id', LAST_REPORT = 'danfosal-update-report';
const HOUR = 3600 * 1000;

const cap = () => window.Capacitor;
const native = () => { const c = cap(); return !!(c && c.isNativePlatform && c.isNativePlatform() && c.getPlatform && c.getPlatform() === 'android'); };
const desktop = () => !!(window.electronAPI && window.electronAPI.updateState);
// The plugin's methods. The pages have no bundler, so they don't load @capacitor/core and
// window.Capacitor.registerPlugin isn't there on the phone - only the Android runtime's own bridge
// (window.Capacitor.nativePromise). 1.4.2 and 1.4.3 asked for registerPlugin alone, so on the
// owner's phone they never checked and Settings said "latest" (18 Nov 2026).
let plugin = null;
function call(method, options = {}) {
    const c = cap();
    if (c.registerPlugin) return (plugin || (plugin = c.registerPlugin('CapacitorUpdater')))[method](options);
    if (c.nativePromise) return c.nativePromise('CapacitorUpdater', method, options);
    return Promise.reject(new Error('the update plugin is not reachable on this phone'));
}
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private */ } } };
const message = e => String((e && e.message) || e || 'unknown error').split(/\r?\n/)[0].slice(0, 300);

// "1.4.10" > "1.4.9".
export function newer(a, b) {
    const x = String(a || '0').split('.').map(Number), y = String(b || '0').split('.').map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
    return false;
}

// The version of the screens running now (their own app-version.json).
export async function runningVersion() {
    try { return (await (await fetch(OWN, { cache: 'no-store' })).json()).version || ''; } catch { return ''; }
}

// --- The device report (appDevices) ---
function deviceId() {
    let id = store.get(DEVICE);
    if (!id) {
        id = globalThis.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
        store.set(DEVICE, id);
    }
    return id;
}
// "SM-A536B" from the WebView's "Linux; Android 14; SM-A536B Build/UP1A...; wv".
function phoneModel() {
    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    const m = /Android [\d.]+; ([^;)]+?)(?: Build\/[^;)]*)?[;)]/.exec(ua);
    return m ? m[1].trim() : '';
}
let send = async (id, data) => {
    const { ready, db, doc, setDoc } = await import('./firebase.js');
    await ready;
    await setDoc(doc(db, 'appDevices', id), data, { merge: true });
};
// Tests swap the Firestore write for their own.
export function setReporter(fn) { send = fn; }
// Never throws: true once written. Empty fields are sent as '' so an old error doesn't linger.
export async function report(fields) {
    const data = { device: deviceId(), at: new Date().toISOString() };
    for (const [k, v] of Object.entries(fields)) data[k] = v == null ? '' : v;
    try { await send(data.device, data); return true; } catch { return false; }
}

// Checks the release manifest and acts on it. Returns what it found, for Settings (asked: the
// owner pressed Check, so an install bar shows even if Later was tapped today). A failure comes
// back as status 'error' (Settings shows it) and is reported like any other result.
export async function checkNow({ asked = false } = {}) {
    if (!native()) return { status: 'not-android' };
    const seen = {};
    let result;
    try { result = await check(asked, seen); } catch (e) { result = { status: 'error', mine: seen.mine, latest: seen.latest, error: message(e) }; }
    const current = seen.current || {};
    await report({ platform: 'android', model: phoneModel(), version: seen.mine, apk: current.native, bundle: current.bundle && current.bundle.version,
        latest: seen.latest, status: result.status, error: result.error, checkedAt: new Date().toISOString() });
    return result;
}

async function check(asked, seen) {
    const [mine, latest, current] = await Promise.all([
        runningVersion(),
        fetch(MANIFEST, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null),
        call('current').catch(() => null)
    ]);
    Object.assign(seen, { mine, current, latest: latest && latest.version });
    store.set(LAST_CHECK, String(Date.now()));
    if (!latest || !latest.version) return { status: 'offline', mine };
    const apk = current && current.native;
    if (latest.minNative && apk && newer(latest.minNative, apk)) { showInstallBar(latest, !asked); return { status: 'needs-apk', mine, latest: latest.version }; }
    if (!newer(latest.version, mine)) return { status: 'latest', mine };
    // Already downloaded on an earlier check: just make it the next one.
    const have = ((await call('list').catch(() => null)) || {}).bundles || [];
    let bundle = have.find(b => b.version === latest.version && b.status === 'success');
    if (!bundle) bundle = await call('download', { url: latest.bundle, version: latest.version, ...(latest.bundleSha256 ? { checksum: latest.bundleSha256 } : {}) });
    await call('next', { id: bundle.id });
    return { status: 'next-start', mine, latest: latest.version };
}

// The desktop app's own updater state (main.js), reported at most once an hour while it runs.
export async function reportDesktop() {
    if (!desktop() || Date.now() - Number(store.get(LAST_REPORT) || 0) < HOUR - 5 * 60 * 1000) return false;
    const s = await window.electronAPI.updateState();
    if (!s || !s.packaged) return false;                     // running from the source folder
    const ok = await report({ platform: 'windows', model: s.host, version: s.current, apk: '', bundle: '',
        latest: s.version || (s.status === 'latest' ? s.current : ''), status: s.status, error: s.error, checkedAt: s.at });
    if (ok) store.set(LAST_REPORT, String(Date.now()));
    return ok;
}

// A bar at the bottom: a new APK to install. Later hides it for a day (unless asked from Settings).
function showInstallBar(latest, quiet) {
    if (document.getElementById('danfosal-update-bar')) return;
    if (quiet && Date.now() - Number(store.get(SNOOZE) || 0) < 24 * HOUR) return;
    const bar = document.createElement('div');
    bar.id = 'danfosal-update-bar';
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:12px 14px;border-radius:12px;'
        + 'background:var(--panel,#fff);color:var(--text,#111);border:1px solid var(--line,#ddd);box-shadow:0 6px 24px rgba(0,0,0,.18);font:14px/1.4 system-ui,sans-serif';
    bar.innerHTML = `<span style="flex:1;min-width:200px"><b>Danfosal App ${String(latest.version).replace(/[<>&"]/g, '')}</b> needs a new install. Tap Install, then open the download.</span>`
        + '<button type="button" data-u="later" style="padding:8px 12px;border-radius:8px;border:1px solid var(--line,#ccc);background:transparent;color:inherit">Later</button>'
        + '<button type="button" data-u="go" style="padding:8px 14px;border-radius:8px;border:0;background:var(--brand,#2563eb);color:#fff;font-weight:600">Install</button>';
    bar.addEventListener('click', e => {
        const b = e.target.closest('[data-u]'); if (!b) return;
        if (b.dataset.u === 'later') { store.set(SNOOZE, String(Date.now())); bar.remove(); return; }
        window.location.href = latest.apk;            // not this app's address: Capacitor hands it to the browser
    });
    document.body.appendChild(bar);
}

if (native()) {
    // If this fails the plugin puts the APK's own screens back: say so in the report.
    call('notifyAppReady').catch(e => report({ platform: 'android', model: phoneModel(), status: 'error', error: 'notifyAppReady: ' + message(e) }));
    if (Date.now() - Number(store.get(LAST_CHECK) || 0) > HOUR) setTimeout(() => checkNow().catch(() => {}), 4000);
} else if (desktop()) {
    // main.js checks 10 s after start; a minute gives the download time to begin.
    setTimeout(() => reportDesktop().catch(() => {}), 60 * 1000);
    setInterval(() => reportDesktop().catch(() => {}), HOUR);
}
