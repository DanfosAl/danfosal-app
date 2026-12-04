// Machine leases on screen - the same screens in Danfosal (Service › Leases, English) and Danfos
// Garanci (Qiraja, Albanian). Same file in WarrantyApp/www/js/lease/ (tests/lease.test.mjs checks).
//
//   mountLeases(root, { db, lang: 'en'|'sq', app: 'Danfosal'|'Garanci', openPrint(id) })
//
// It draws its own panels and dialogs (class names start with lz-) and takes its colours from the
// app it sits in (--panel/--ink/... in Danfosal, --dg-* in Garanci), so it looks at home in both.
import {
    DAY, GRACE, COMPANY, GRADES, METHODS, ID_TYPES, STATUSES, PAYMENT_KINDS, LATE_LIMIT_DAYS,
    round2, num, toMs, totalDays, dueAt, chargedDays, settlement, phase, daysLate, rentPaid, depositHeld, rentAgreed,
    suretyDeadline, problems, cleanCode, eurSq, dateSq, timeSq, customerName, personName, compressPhoto
} from './lease-core.js';
import { leaseStore, ts } from './lease-store.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const localInput = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fromLocalInput = v => { const t = new Date(v).getTime(); return Number.isFinite(t) ? t : 0; };
const roundedNow = () => { const d = new Date(); d.setSeconds(0, 0); d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5); return d.getTime(); };
const touch = () => !!(window.Capacitor?.isNativePlatform?.() || window.matchMedia?.('(pointer: coarse)').matches);
const VARS = ['--lz-panel', '--lz-panel2', '--lz-line', '--lz-ink', '--lz-muted', '--lz-accent', '--lz-accent-ink', '--lz-bg'];

const CSS = `
.lz{--lz-bg:var(--bg,var(--dg-bg,#0b0d18));--lz-panel:var(--panel,var(--dg-surface,#13162a));--lz-panel2:var(--panel-2,var(--dg-raised,#1a1d33));--lz-line:var(--line-strong,var(--dg-edge,#30355a));--lz-ink:var(--ink,var(--dg-text,#e9e9f5));--lz-muted:var(--muted,var(--dg-muted,#9092ad));--lz-accent:var(--violet,var(--dg-accent,#8b5cf6));--lz-accent-ink:#fff;color:var(--lz-ink);font-size:13.5px;line-height:1.45}
.lz *{box-sizing:border-box}.lz [hidden]{display:none!important}
.lz-muted{color:var(--lz-muted)}.lz-small{font-size:12px}.lz-bad{color:#fda4a4}.lz-ok{color:#86efac}.lz-warn{color:#fcd34d}
.lz-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:0 0 14px}
.lz-tile{background:var(--lz-panel);border:1px solid var(--lz-line);border-radius:12px;padding:12px 14px;min-width:0}
.lz-tile span{display:block;color:var(--lz-muted);font-size:12px}.lz-tile b{display:block;font-size:22px;font-weight:600;margin-top:2px}
.lz-tile.bad{border-color:#7f1d1d;background:linear-gradient(0deg,#3b0d0d55,#3b0d0d55),var(--lz-panel)}.lz-tile.warn{border-color:#78350f}
.lz-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}.lz-toolbar .lz-grow{flex:1 1 220px;min-width:180px}
.lz-seg{display:inline-flex;border:1px solid var(--lz-line);border-radius:9px;overflow:hidden;flex-wrap:wrap}
.lz-seg button{border:0;background:transparent;color:var(--lz-muted);padding:7px 12px;cursor:pointer;font:inherit}
.lz-seg button[aria-pressed=true]{background:var(--lz-panel2);color:var(--lz-ink);font-weight:600}
.lz-input,.lz select,.lz textarea,.lz input[type=text],.lz input[type=number],.lz input[type=search],.lz input[type=email],.lz input[type=tel],.lz input[type=date],.lz input[type=datetime-local]{width:100%;background:var(--lz-panel2);color:var(--lz-ink);border:1px solid var(--lz-line);border-radius:8px;padding:8px 10px;font:inherit;min-width:0}
.lz textarea{min-height:64px;resize:vertical}.lz input:focus,.lz select:focus,.lz textarea:focus{outline:2px solid var(--lz-accent);outline-offset:0}
.lz-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--lz-line);background:var(--lz-panel2);color:var(--lz-ink);border-radius:8px;padding:8px 13px;font:inherit;font-weight:500;cursor:pointer;white-space:nowrap;text-decoration:none}
.lz-btn:hover{filter:brightness(1.15)}.lz-btn:disabled{opacity:.45;cursor:default;filter:none}
.lz-btn.primary{background:var(--lz-accent);border-color:var(--lz-accent);color:var(--lz-accent-ink)}
.lz-btn.money{background:#f97316;border-color:#f97316;color:#1c0b00;font-weight:600}
.lz-btn.danger{border-color:#7f1d1d;color:#fca5a5;background:transparent}
.lz-btn.ghost{background:transparent;border-color:transparent;color:var(--lz-muted)}.lz-btn.small{padding:5px 9px;font-size:12.5px}
.lz-list{display:grid;gap:8px}
.lz-row{display:grid;grid-template-columns:118px minmax(0,1.3fr) minmax(0,1.3fr) minmax(0,1fr) auto;gap:12px;align-items:center;text-align:left;width:100%;background:var(--lz-panel);border:1px solid var(--lz-line);border-radius:11px;padding:11px 13px;color:inherit;font:inherit;cursor:pointer}
.lz-row:hover{border-color:var(--lz-accent)}.lz-row b{font-weight:600}.lz-row small{display:block;color:var(--lz-muted);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lz-row>span{min-width:0}.lz-mono{font-family:var(--mono,ui-monospace,Consolas,monospace);font-size:12.5px}
.lz-chip{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 9px;font-size:11.5px;background:var(--lz-panel2);color:var(--lz-ink);white-space:nowrap;border:1px solid var(--lz-line)}
.lz-chip.ok{background:#0f2a20;color:#8ee6bd;border-color:#14532d}.lz-chip.warn{background:#2f230a;color:#fcd98a;border-color:#78350f}.lz-chip.bad{background:#331616;color:#fdb4b4;border-color:#7f1d1d}.lz-chip.vio{background:#231d45;color:#cbbfff;border-color:#3b2f7a}
.lz-empty{background:var(--lz-panel);border:1px dashed var(--lz-line);border-radius:12px;padding:22px;text-align:center;color:var(--lz-muted)}
.lz-alert{border:1px solid #7f1d1d;background:#2a0f0f;color:#fecaca;border-radius:10px;padding:10px 12px;margin:0 0 10px}
.lz-note{border:1px solid #78350f;background:#2a1f0a;color:#fde68a;border-radius:10px;padding:9px 12px;margin:0 0 10px}
.lz-info{border:1px solid var(--lz-line);background:var(--lz-panel2);border-radius:10px;padding:9px 12px;margin:0 0 10px;color:var(--lz-muted)}
.lz-back{position:fixed;inset:0;background:rgba(3,4,10,.62);z-index:2000;display:flex;justify-content:flex-end}
.lz-sheet{width:min(820px,100vw);height:100%;background:var(--lz-bg);border-left:1px solid var(--lz-line);display:flex;flex-direction:column;box-shadow:-20px 0 60px #0008}
.lz-sheet-head{display:flex;gap:10px;align-items:flex-start;padding:16px 18px 12px;border-bottom:1px solid var(--lz-line)}
.lz-sheet-head h2{margin:0;font-size:18px;font-weight:600;line-height:1.3}.lz-sheet-head p{margin:3px 0 0;color:var(--lz-muted);font-size:12.5px}
.lz-sheet-body{flex:1;overflow:auto;padding:14px 18px 24px;-webkit-overflow-scrolling:touch}
.lz-sheet-foot{border-top:1px solid var(--lz-line);padding:11px 18px calc(11px + env(safe-area-inset-bottom));display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;align-items:center;background:var(--lz-panel)}
.lz-sec{background:var(--lz-panel);border:1px solid var(--lz-line);border-radius:12px;padding:13px 14px;margin:0 0 12px}
.lz-sec h3{margin:0 0 10px;font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:var(--lz-muted);font-weight:600;display:flex;justify-content:space-between;align-items:center;gap:8px}
.lz-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px;align-items:start}.lz-grid.three{grid-template-columns:repeat(3,minmax(0,1fr))}
.lz-fld{display:block;font-size:12px;color:var(--lz-muted);min-width:0}.lz-fld.full{grid-column:1/-1}.lz-fld em{font-style:normal;color:#fca5a5}
.lz-fld>input,.lz-fld>select,.lz-fld>textarea,.lz-fld>.lz-photos{display:block;margin-top:4px}.lz-fld>.lz-photo-btns{margin-top:4px}
.lz-fld .lz-hint{display:block;margin-top:3px;font-size:11.5px;color:var(--lz-muted);opacity:.85}
.lz-check{display:flex;gap:9px;align-items:flex-start;padding:7px 9px;border-radius:8px;background:var(--lz-panel2);cursor:pointer;color:var(--lz-ink);font-size:13px}
.lz-check input{margin-top:2px;accent-color:var(--lz-accent)}
.lz-checks{display:grid;gap:6px}
.lz-acc{display:grid;grid-template-columns:auto minmax(0,1fr) 70px 90px auto;gap:6px;align-items:center;margin:0 0 6px}
.lz-photos{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin:8px 0 0}
.lz-thumb{position:relative;border-radius:9px;overflow:hidden;border:1px solid var(--lz-line);background:#000;aspect-ratio:4/3}
.lz-thumb img{width:100%;height:100%;object-fit:cover;display:block;cursor:zoom-in}
.lz-thumb button{position:absolute;top:4px;right:4px;border:0;border-radius:6px;background:#000b;color:#fff;cursor:pointer;padding:2px 7px;font-size:14px}
.lz-thumb span{position:absolute;left:0;right:0;bottom:0;background:#000a;color:#fff;font-size:10.5px;padding:2px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lz-photo-btns{display:flex;gap:6px;flex-wrap:wrap}
.lz-kv{display:grid;grid-template-columns:minmax(120px,38%) 1fr;gap:5px 12px;font-size:13px}.lz-kv dt{color:var(--lz-muted)}.lz-kv dd{margin:0;overflow-wrap:anywhere}
.lz-calc{width:100%;border-collapse:collapse;font-size:13px}.lz-calc td{padding:5px 2px;border-bottom:1px solid var(--lz-line)}.lz-calc td:last-child{text-align:right;white-space:nowrap}
.lz-calc tr.total td{font-weight:700;font-size:14.5px;border-bottom:0;padding-top:9px}
.lz-actions{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 12px}
.lz-timeline{list-style:none;margin:0;padding:0;display:grid;gap:7px;font-size:12.5px}.lz-timeline li{display:grid;grid-template-columns:130px 1fr;gap:10px}.lz-timeline time{color:var(--lz-muted)}
.lz-errs{margin:0;padding:0 0 0 18px;color:#fca5a5;font-size:12.5px;flex-basis:100%}
.lz-modal-back{position:fixed;inset:0;background:rgba(3,4,10,.62);z-index:2100;display:grid;place-items:center;padding:16px}
.lz-modal{width:min(520px,100%);max-height:calc(100vh - 32px);overflow:auto;background:var(--lz-bg);border:1px solid var(--lz-line);border-radius:14px;box-shadow:0 30px 80px #000a}
.lz-modal-body{padding:16px 18px}.lz-modal-body h2{margin:0 0 10px;font-size:17px}.lz-modal-foot{display:flex;justify-content:flex-end;gap:8px;padding:10px 18px 14px;flex-wrap:wrap}
.lz-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2300;background:#111827;color:#fff;border:1px solid #374151;border-radius:10px;padding:10px 16px;box-shadow:0 10px 30px #0008;max-width:90vw}
.lz-toast.bad{background:#3b0d0d;border-color:#7f1d1d}
.lz-light{position:fixed;inset:0;z-index:2400;background:#000e;display:grid;place-items:center;cursor:zoom-out}.lz-light img{max-width:96vw;max-height:94vh;object-fit:contain}
.lz-fleet{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--lz-line)}
@media (max-width:760px){.lz-row{grid-template-columns:1fr auto;gap:4px 10px}.lz-row>span:nth-child(3),.lz-row>span:nth-child(4){grid-column:1}.lz-row>span:nth-child(5){grid-column:2;grid-row:1}
.lz-grid,.lz-grid.three{grid-template-columns:1fr}.lz-sheet{border-left:0}.lz-sheet-head,.lz-sheet-body{padding-left:12px;padding-right:12px}.lz-kv{grid-template-columns:1fr}.lz-kv dt{margin-top:4px}
.lz-acc{grid-template-columns:auto minmax(0,1fr) 56px}.lz-acc .lz-acc-val{grid-column:2/4}.lz-timeline li{grid-template-columns:1fr}.lz-fleet{grid-template-columns:1fr auto}}
`;

export function mountLeases(root, opts = {}) {
    const { db, lang = 'en', app = 'Danfosal', openPrint } = opts;
    const L = (en, sq) => lang === 'sq' ? sq : en;
    const T = obj => obj ? (obj[lang] || obj.en) : '';
    const store = leaseStore(db, app);
    const state = { leases: [], fleet: [], settings: {}, filter: 'open', q: '', loading: true, error: '' };

    if (!document.getElementById('lz-css')) document.head.insertAdjacentHTML('beforeend', `<style id="lz-css">${CSS}</style>`);
    root.classList.add('lz');
    const theme = () => { const cs = getComputedStyle(root); return VARS.map(v => `${v}:${cs.getPropertyValue(v).trim()}`).filter(x => !x.endsWith(':')).join(';'); };

    // ------------------------------------------------------------ formatting
    const money = n => {
        const v = round2(n);
        if (lang === 'sq') return eurSq(v, { cents: !Number.isInteger(v) });
        return (v < 0 ? '−' : '') + '€' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 });
    };
    const WEEK_SQ = ['E diel', 'E hënë', 'E martë', 'E mërkurë', 'E enjte', 'E premte', 'E shtunë'];
    const when = ms => !ms ? '–' : lang === 'sq' ? `${dateSq(ms)}, ${timeSq(ms)}` : new Date(ms).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const whenDay = ms => !ms ? '–' : lang === 'sq' ? `${WEEK_SQ[new Date(ms).getDay()]} ${dateSq(ms)}, ${timeSq(ms)}` : new Date(ms).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const day = ms => !ms ? '–' : lang === 'sq' ? dateSq(ms) : new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const days = n => lang === 'sq' ? `${n} ditë` : `${n} ${n === 1 ? 'day' : 'days'}`;
    const methodOptions = sel => Object.entries(METHODS).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${esc(T(v))}</option>`).join('');
    const gradeOptions = sel => Object.entries(GRADES).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${esc(T(v))}</option>`).join('');

    function toast(message, bad = false) {
        document.querySelectorAll('.lz-toast').forEach(t => t.remove());
        const el = Object.assign(document.createElement('div'), { className: 'lz-toast' + (bad ? ' bad' : ''), textContent: message });
        el.setAttribute('role', 'status');
        document.body.appendChild(el);
        setTimeout(() => el.remove(), bad ? 7000 : 3500);
    }
    const failed = (what, e) => { console.error(e); toast(`${what}: ${e?.message || e}`, true); };

    function statusChip(l) {
        const ph = phase(l);
        if (ph === 'late') return `<span class="lz-chip bad">${L('Late', 'Me vonesë')} · ${days(daysLate(l))}</span>`;
        if (ph === 'dueToday') return `<span class="lz-chip warn">${L('Due back', 'Kthehet')} ${timeSq(dueAt(l))}</span>`;
        if (ph === 'out') return `<span class="lz-chip vio">${T(STATUSES.active)}</span>`;
        if (ph === 'returned') return `<span class="lz-chip warn">${T(STATUSES.returned)}</span>`;
        if (ph === 'closed') return `<span class="lz-chip ok">${T(STATUSES.closed)}</span>${l.disputed ? ` <span class="lz-chip bad">${L('Disputed', 'Në mosmarrëveshje')}</span>` : ''}`;
        if (ph === 'cancelled') return `<span class="lz-chip">${T(STATUSES.cancelled)}</span>`;
        return `<span class="lz-chip">${T(STATUSES.draft)}</span>`;
    }

    // ------------------------------------------------------------ panels and dialogs
    function sheet({ title, sub = '', body = '', foot = '', guard = false }) {
        const back = document.createElement('div');
        back.className = 'lz lz-back'; back.style.cssText = theme();
        back.innerHTML = `<section class="lz-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
            <div class="lz-sheet-head"><div style="flex:1;min-width:0"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>
            <button class="lz-btn ghost small" type="button" data-x aria-label="${L('Close', 'Mbyll')}">✕</button></div>
            <div class="lz-sheet-body">${body}</div>${foot ? `<div class="lz-sheet-foot">${foot}</div>` : ''}</section>`;
        const opener = document.activeElement;
        const close = async (force = false) => {
            if (!force && guard && back.dataset.dirty && !(await confirmBox(L('Close without saving?', 'Të mbyllet pa u ruajtur?'), L('What you typed here will be lost.', 'Çfarë keni shkruar këtu do të humbasë.'), L('Close', 'Mbyll')))) return;
            back.remove(); document.removeEventListener('keydown', onKey); opener?.focus?.();
        };
        const onKey = e => { if (e.key === 'Escape' && !document.querySelector('.lz-modal-back,.lz-light') && back.isConnected && back === [...document.querySelectorAll('.lz-back')].pop()) close(); };
        back.querySelector('[data-x]').addEventListener('click', () => close());
        back.addEventListener('mousedown', e => { if (e.target === back && !guard) close(); });
        if (guard) back.addEventListener('input', () => { back.dataset.dirty = '1'; });
        document.addEventListener('keydown', onKey);
        document.body.appendChild(back);
        back.querySelector('.lz-sheet-body input, .lz-sheet-body select, .lz-sheet-body button, [data-x]')?.focus?.({ preventScroll: true });
        return { el: back, body: back.querySelector('.lz-sheet-body'), foot: back.querySelector('.lz-sheet-foot'), close };
    }

    function modal({ title, body = '', ok = L('Save', 'Ruaj'), okClass = 'primary', cancel = L('Cancel', 'Anulo'), validate, onOpen }) {
        return new Promise(resolve => {
            const back = document.createElement('div');
            back.className = 'lz lz-modal-back'; back.style.cssText = theme();
            back.innerHTML = `<div class="lz-modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="lz-modal-body"><h2>${esc(title)}</h2>${body}
                <p class="lz-bad lz-small" data-err hidden></p></div><div class="lz-modal-foot"><button class="lz-btn" type="button" data-no>${esc(cancel)}</button><button class="lz-btn ${okClass}" type="button" data-ok>${esc(ok)}</button></div></div>`;
            const done = v => { back.remove(); document.removeEventListener('keydown', onKey, true); resolve(v); };
            const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); done(null); } };
            back.querySelector('[data-no]').addEventListener('click', () => done(null));
            back.querySelector('[data-ok]').addEventListener('click', () => {
                const err = validate ? validate(back) : '';
                if (err) { const p = back.querySelector('[data-err]'); p.hidden = false; p.textContent = err; return; }
                done(back);
            });
            document.addEventListener('keydown', onKey, true);
            document.body.appendChild(back);
            onOpen?.(back);
            (back.querySelector('.lz-modal-body input, .lz-modal-body select') || back.querySelector('[data-ok]')).focus();
        });
    }
    const confirmBox = async (title, text, ok = L('OK', 'Në rregull'), okClass = 'primary') => !!(await modal({ title, body: `<p style="margin:0">${text}</p>`, ok, okClass }));

    function lightbox(src) {
        const el = Object.assign(document.createElement('div'), { className: 'lz-light' });
        el.innerHTML = `<img src="${src}" alt="">`;
        const close = () => { el.remove(); document.removeEventListener('keydown', onKey, true); };
        const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
        el.addEventListener('click', close); document.addEventListener('keydown', onKey, true);
        document.body.appendChild(el);
    }

    // Photo buttons: the phone gets "Camera" (opens the camera straight away) and "Gallery".
    const photoButtons = (kind, multiple = true) => `<div class="lz-photo-btns">
        ${touch() ? `<label class="lz-btn small">📷 ${L('Camera', 'Kamera')}<input type="file" accept="image/*" capture="environment" data-photo="${kind}" hidden></label>` : ''}
        <label class="lz-btn small">＋ ${touch() ? L('Gallery', 'Galeria') : L('Add photo…', 'Shto foto…')}<input type="file" accept="image/*"${multiple ? ' multiple' : ''} data-photo="${kind}" hidden></label></div>`;
    async function readPhotos(input) {
        const out = [];
        for (const file of [...input.files]) {
            try { out.push({ name: file.name || 'foto.jpg', dataUrl: await compressPhoto(file) }); }
            catch (e) { failed(L('Couldn’t read the photo', 'Fotoja nuk u lexua'), e); }
        }
        input.value = '';
        return out;
    }
    const PHOTO_KINDS = {
        id: L('ID document', 'Dokumenti i identifikimit'), out: L('Machine at handover', 'Makineria në dorëzim'),
        return: L('Machine at return', 'Makineria në kthim'), signed: L('Signed agreement', 'Kontrata e nënshkruar')
    };

    // ------------------------------------------------------------ data
    async function load({ quiet = false } = {}) {
        if (!quiet) { state.loading = true; render(); }
        try {
            const [leases, fleet, settings] = await Promise.all([store.leases(), store.fleet(), store.settings()]);
            Object.assign(state, { leases, fleet, settings, loading: false, error: '' });
        } catch (e) { console.error(e); Object.assign(state, { loading: false, error: e.message || String(e) }); }
        render();
    }
    // ID photos past their 6 months go quietly, once the list is in.
    async function purge() {
        try { const n = await store.purgeIdPhotos(state.leases); if (n) await load({ quiet: true }); }
        catch (e) { console.warn('ID photo clean-up', e); }
    }
    const byId = id => state.leases.find(l => l.id === id);
    const fleetLease = fleetId => state.leases.find(l => l.status === 'active' && l.machine?.fleetId === fleetId);
    const print = id => openPrint ? openPrint(id) : window.open(`lease-agreement.html?id=${encodeURIComponent(id)}`, '_blank');

    // ------------------------------------------------------------ the list
    function render() {
        if (state.loading) { root.innerHTML = `<p class="lz-muted">${L('Loading leases…', 'Duke ngarkuar qiratë…')}</p>`; return; }
        if (state.error) { root.innerHTML = `<div class="lz-alert">${L('Couldn’t load the leases', 'Qiratë nuk u ngarkuan')}: ${esc(state.error)}</div><button class="lz-btn" data-retry>${L('Try again', 'Provo përsëri')}</button>`; root.querySelector('[data-retry]').onclick = () => load(); return; }
        const now = Date.now(), all = state.leases;
        const active = all.filter(l => l.status === 'active');
        const late = active.filter(l => phase(l, now) === 'late'), dueToday = active.filter(l => phase(l, now) === 'dueToday');
        const toSettle = all.filter(l => l.status === 'returned');
        const held = all.filter(l => ['active', 'returned'].includes(l.status)).reduce((s, l) => s + depositHeld(l), 0);
        const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
        const rentMonth = all.flatMap(l => l.payments || []).filter(p => toMs(p.at) >= m0.getTime())
            .reduce((s, p) => s + (p.kind === 'rent' ? num(p.amount) : p.kind === 'rentRefund' ? -num(p.amount) : 0), 0);
        root.innerHTML = `
            <div class="lz-tiles">
                <div class="lz-tile"><span>${L('Out now', 'Në qira tani')}</span><b>${active.length}</b></div>
                <div class="lz-tile${dueToday.length ? ' warn' : ''}"><span>${L('Due back today', 'Kthehen sot')}</span><b>${dueToday.length}</b></div>
                <div class="lz-tile${late.length ? ' bad' : ''}"><span>${L('Late', 'Me vonesë')}</span><b>${late.length}</b></div>
                <div class="lz-tile"><span>${L('Deposits held', 'Depozita në dorë')}</span><b>${money(held)}</b></div>
                <div class="lz-tile"><span>${L('Rent this month', 'Qira këtë muaj')}</span><b>${money(rentMonth)}</b></div>
            </div>
            ${late.map(l => `<div class="lz-alert">⚠ <b>${esc(l.leaseNo)}</b> · ${esc(customerName(l))} · ${esc(l.machine?.name || '')} — ${L('was due', 'duhej kthyer')} ${whenDay(dueAt(l))}, ${days(daysLate(l))} ${L('late', 'vonesë')}${daysLate(l) > LATE_LIMIT_DAYS ? ` · ${L(`more than ${LATE_LIMIT_DAYS} days: you may end the contract (art. 10.2) and ask for the machine back`, `mbi ${LATE_LIMIT_DAYS} ditë: mund ta zgjidhni kontratën (neni 10.2) dhe të kërkoni makinerinë`)}` : ''}${l.person?.phone ? ` · ☎ ${esc(l.person.phone)}` : ''}</div>`).join('')}
            ${toSettle.length ? `<div class="lz-note">${L(`${toSettle.length} returned ${toSettle.length === 1 ? 'lease is' : 'leases are'} not settled yet (deposit or charges).`, `${toSettle.length} qira të kthyera nuk janë mbyllur ende (depozita ose detyrime).`)}</div>` : ''}
            <div class="lz-toolbar">
                <div class="lz-seg" role="group" aria-label="${L('Show', 'Shfaq')}">
                    ${[['open', L('Open', 'Të hapura')], ['late', L('Due / late', 'Për kthim')], ['closed', L('Closed', 'Të mbyllura')], ['all', L('All', 'Të gjitha')]]
                        .map(([k, v]) => `<button type="button" data-f="${k}" aria-pressed="${state.filter === k}">${v}</button>`).join('')}
                </div>
                <input class="lz-grow" type="search" id="lz-q" placeholder="${L('Search name, phone, NIPT, machine, serial, QRA no.', 'Kërko emër, telefon, NIPT, makineri, serial, nr. QRA')}" value="${esc(state.q)}">
                <button class="lz-btn" type="button" data-fleet>🛠 ${L('Rental machines', 'Makineritë me qira')} (${state.fleet.filter(f => f.status !== 'retired').length})</button>
                <button class="lz-btn primary" type="button" data-new>＋ ${L('New lease', 'Qira e re')}</button>
            </div>
            <div class="lz-list" id="lz-list"></div>`;
        root.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { state.filter = b.dataset.f; render(); }));
        root.querySelector('#lz-q').addEventListener('input', e => { state.q = e.target.value; renderRows(); });
        root.querySelector('[data-new]').addEventListener('click', () => openForm());
        root.querySelector('[data-fleet]').addEventListener('click', openFleet);
        renderRows();
    }

    function renderRows() {
        const box = root.querySelector('#lz-list'); if (!box) return;
        const now = Date.now(), words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
        const hay = l => [l.leaseNo, customerName(l), personName(l), l.person?.phone, l.person?.personalNo, l.company?.nipt, l.company?.phone, l.machine?.name, l.machine?.serialNumber, l.machine?.code].join(' ').toLowerCase();
        let list = state.leases.filter(l => {
            const ph = phase(l, now);
            if (state.filter === 'open' && !['draft', 'out', 'dueToday', 'late', 'returned'].includes(ph)) return false;
            if (state.filter === 'late' && !['dueToday', 'late'].includes(ph)) return false;
            if (state.filter === 'closed' && !['closed', 'cancelled'].includes(ph)) return false;
            return !words.length || words.every(w => hay(l).includes(w));
        });
        const rank = l => ({ late: 0, dueToday: 1, returned: 2, out: 3, draft: 4 }[phase(l, now)] ?? 5);
        list.sort((a, b) => state.filter === 'open' || state.filter === 'late'
            ? rank(a) - rank(b) || dueAt(a) - dueAt(b)
            : toMs(b.startAt || b.createdAt) - toMs(a.startAt || a.createdAt));
        box.innerHTML = list.map(l => `<button class="lz-row" type="button" data-id="${esc(l.id)}">
            <span><b class="lz-mono">${esc(l.leaseNo || '—')}</b><small>${esc(day(toMs(l.startAt)))}</small></span>
            <span><b>${esc(customerName(l) || L('No name', 'Pa emër'))}</b><small>${l.customerType === 'company' ? `${esc(l.company?.nipt || '')} · ${esc(personName(l))}` : esc(l.person?.phone || '')}</small></span>
            <span>${esc(l.machine?.name || '—')}<small>S/N ${esc(l.machine?.serialNumber || '—')}</small></span>
            <span><small>${L('Back by', 'Kthim')}</small>${l.status === 'active' || l.status === 'draft' ? esc(whenDay(dueAt(l))) : l.return?.at ? `${L('back', 'u kthye')} ${esc(day(toMs(l.return.at)))}` : '–'}</span>
            <span style="text-align:right">${statusChip(l)}</span></button>`).join('')
            || `<div class="lz-empty">${state.leases.length ? L('No lease matches.', 'Asnjë qira nuk përputhet.') : state.fleet.length
                ? L('No leases yet. Press “New lease” to write the first agreement.', 'Ende pa qira. Shtypni “Qira e re” për kontratën e parë.')
                : L('First add the machines you rent out (Rental machines), then write a lease.', 'Shtoni më parë makineritë që jepni me qira (Makineritë me qira), pastaj krijoni qiranë.')}</div>`;
        box.querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', () => openLease(b.dataset.id)));
    }

    // ------------------------------------------------------------ rental machines
    function openFleet() {
        const s = sheet({
            title: L('Rental machines', 'Makineritë me qira'),
            sub: L('The machines you rent out, with their daily price, deposit and the value charged if one is lost.', 'Makineritë që jepni me qira, me çmimin ditor, depozitën dhe vlerën që paguhet nëse humbet.'),
            body: `<div class="lz-sec"><h3>${L('Who signs for Danfos', 'Kush nënshkruan për Danfos')}</h3>
                <div class="lz-toolbar" style="margin:0"><input class="lz-grow" type="text" id="lz-rep" value="${esc(state.settings.representative || '')}" placeholder="${L('Name and surname of the administrator (printed on the agreement)', 'Emri dhe mbiemri i administratorit (shtypet në kontratë)')}">
                <button class="lz-btn" type="button" id="lz-rep-save">${L('Save', 'Ruaj')}</button></div></div>
                <div class="lz-sec"><h3>${L('Machines', 'Makineritë')}<button class="lz-btn primary small" type="button" data-add>＋ ${L('Add machine', 'Shto makineri')}</button></h3><div id="lz-fleet-list"></div></div>`
        });
        const draw = () => {
            const list = [...state.fleet].sort((a, b) => (a.status === 'retired') - (b.status === 'retired') || String(a.name).localeCompare(b.name));
            s.body.querySelector('#lz-fleet-list').innerHTML = list.map(f => {
                const out = fleetLease(f.id);
                const chip = out ? `<span class="lz-chip vio">${L('Out', 'Në qira')} · ${esc(out.leaseNo)} · ${L('back', 'kthim')} ${esc(day(dueAt(out)))}</span>`
                    : f.status === 'service' ? `<span class="lz-chip warn">${L('In service', 'Në servis')}</span>` : f.status === 'retired' ? `<span class="lz-chip">${L('Retired', 'Jashtë përdorimit')}</span>` : `<span class="lz-chip ok">${L('Available', 'E lirë')}</span>`;
                return `<div class="lz-fleet"><span><b>${esc(f.name)}</b><br><small class="lz-muted">${esc(f.code || '')}${f.code ? ' · ' : ''}S/N ${esc(f.serialNumber || '—')}</small></span>
                    <span class="lz-small">${money(f.dailyPrice)} / ${L('day', 'ditë')}<br><span class="lz-muted">${L('Deposit', 'Depozitë')} ${money(f.deposit)}</span></span>${chip}
                    <button class="lz-btn small" type="button" data-edit="${esc(f.id)}">${L('Edit', 'Ndrysho')}</button></div>`;
            }).join('') || `<p class="lz-muted">${L('No machines yet.', 'Ende pa makineri.')}</p>`;
            s.body.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => fleetForm(state.fleet.find(f => f.id === b.dataset.edit), draw)));
        };
        s.body.querySelector('[data-add]').addEventListener('click', () => fleetForm(null, draw));
        s.body.querySelector('#lz-rep-save').addEventListener('click', async () => {
            try { const representative = s.body.querySelector('#lz-rep').value.trim(); await store.saveSettings({ representative }); state.settings.representative = representative; toast(L('Saved', 'U ruajt')); }
            catch (e) { failed(L('Couldn’t save', 'Nuk u ruajt'), e); }
        });
        draw();
    }

    async function fleetForm(f, redraw) {
        const acc = (f?.accessories || []).map(a => ({ ...a }));
        const s = sheet({
            title: f ? esc(f.name) : L('Add a rental machine', 'Shto makineri për qira'), guard: true,
            body: `<div class="lz-sec"><div class="lz-grid">
                <label class="lz-fld full">${L('Machine', 'Makineria')} <em>*</em><input type="text" name="name" list="lz-products" value="${esc(f?.name || '')}" placeholder="Kärcher Puzzi 10/1"><span class="lz-hint">${L('Start typing to pick it from the catalogue.', 'Filloni të shkruani për ta zgjedhur nga katalogu.')}</span></label>
                <datalist id="lz-products"></datalist>
                <label class="lz-fld">${L('Product code', 'Kodi i produktit')}<input type="text" name="code" value="${esc(f?.code || '')}" placeholder="1.100-130.0"></label>
                <label class="lz-fld">${L('Serial number', 'Numri serial')} <em>*</em><input type="text" name="serialNumber" value="${esc(f?.serialNumber || '')}"></label>
                <label class="lz-fld">${L('Daily price (€, with VAT)', 'Çmimi ditor (€, me TVSH)')} <em>*</em><input type="number" min="0" step="0.5" name="dailyPrice" value="${esc(f?.dailyPrice ?? '')}"></label>
                <label class="lz-fld">${L('Deposit (€)', 'Depozita (€)')} <em>*</em><input type="number" min="0" step="1" name="deposit" value="${esc(f?.deposit ?? '')}"></label>
                <label class="lz-fld">${L('Value if lost or destroyed (€)', 'Vlera nëse humbet ose shkatërrohet (€)')} <em>*</em><input type="number" min="0" step="1" name="replacementValue" value="${esc(f?.replacementValue ?? '')}"><span class="lz-hint">${L('Printed on the agreement: what the customer pays if the machine is lost or stolen.', 'Shtypet në kontratë: sa paguan klienti nëse makineria humbet ose vidhet.')}</span></label>
                <label class="lz-fld">${L('Status', 'Gjendja')}<select name="status">${[['available', L('Available', 'E lirë')], ['service', L('In service', 'Në servis')], ['retired', L('Retired', 'Jashtë përdorimit')]].map(([k, v]) => `<option value="${k}"${(f?.status || 'available') === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
                <label class="lz-check full" style="grid-column:1/-1"><input type="checkbox" name="hourMeter"${f?.hourMeter ? ' checked' : ''}><span>${L('It has an hour meter (write the hours at handover and return)', 'Ka numërues orësh (shënohen orët në dorëzim dhe kthim)')}</span></label>
                <label class="lz-fld full">${L('Notes', 'Shënime')}<textarea name="notes">${esc(f?.notes || '')}</textarea></label></div></div>
                <div class="lz-sec"><h3>${L('Accessories that go with it', 'Aksesorët që shoqërojnë makinerinë')}<button class="lz-btn small" type="button" data-acc-add>＋ ${L('Add', 'Shto')}</button></h3>
                <p class="lz-muted lz-small" style="margin:0 0 8px">${L('E.g. charger, battery, hose, nozzle, tank. The value is what a missing one is charged at.', 'P.sh. karikues, bateri, tub, grykë, rezervuar. Vlera është sa paguhet nëse mungon.')}</p><div id="lz-acc"></div></div>`,
            foot: `${f && !state.leases.some(l => l.machine?.fleetId === f.id) ? `<button class="lz-btn danger" type="button" data-del>${L('Delete', 'Fshi')}</button>` : ''}<span style="flex:1"></span>
                <button class="lz-btn" type="button" data-cancel>${L('Cancel', 'Anulo')}</button><button class="lz-btn primary" type="button" data-save>${L('Save machine', 'Ruaj makinerinë')}</button>`
        });
        const drawAcc = () => {
            s.body.querySelector('#lz-acc').innerHTML = acc.map((a, i) => `<div class="lz-acc"><span class="lz-muted">${i + 1}.</span>
                <input type="text" data-a="name" data-i="${i}" value="${esc(a.name || '')}" placeholder="${L('Charger', 'Karikues')}">
                <input type="number" min="1" step="1" data-a="qty" data-i="${i}" value="${esc(a.qty || 1)}" title="${L('Quantity', 'Sasia')}">
                <input class="lz-acc-val" type="number" min="0" step="0.5" data-a="value" data-i="${i}" value="${esc(a.value ?? '')}" placeholder="${L('Value €', 'Vlera €')}">
                <button class="lz-btn ghost small" type="button" data-acc-del="${i}" aria-label="${L('Remove', 'Hiq')}">✕</button></div>`).join('') || `<p class="lz-muted lz-small" style="margin:0">${L('None.', 'Asnjë.')}</p>`;
            s.body.querySelectorAll('[data-a]').forEach(inp => inp.addEventListener('input', () => { acc[inp.dataset.i][inp.dataset.a] = inp.value; }));
            s.body.querySelectorAll('[data-acc-del]').forEach(b => b.addEventListener('click', () => { acc.splice(Number(b.dataset.accDel), 1); drawAcc(); }));
        };
        drawAcc();
        s.body.querySelector('[data-acc-add]').addEventListener('click', () => { acc.push({ name: '', qty: 1, value: '' }); drawAcc(); s.body.querySelector(`[data-a="name"][data-i="${acc.length - 1}"]`)?.focus(); });
        let products = [];
        store.products().then(list => {
            products = list;
            s.body.querySelector('#lz-products').innerHTML = list.map(p => `<option value="${esc(p.name)}">${esc(p.code)}${p.price ? ' · ' + money(p.price) : ''}</option>`).join('');
        }).catch(() => {});
        s.body.querySelector('[name="name"]').addEventListener('change', e => {
            const p = products.find(x => x.name === e.target.value); if (!p) return;
            const code = s.body.querySelector('[name="code"]'), val = s.body.querySelector('[name="replacementValue"]');
            if (!code.value) code.value = p.code;
            if (!val.value && p.price) val.value = Math.round(p.price);
        });
        s.foot.querySelector('[data-cancel]').addEventListener('click', () => s.close());
        s.foot.querySelector('[data-del]')?.addEventListener('click', async () => {
            if (!(await confirmBox(L('Delete this machine?', 'Të fshihet makineria?'), esc(f.name), L('Delete', 'Fshi'), 'danger'))) return;
            try { await store.deleteFleet(f.id); state.fleet = state.fleet.filter(x => x.id !== f.id); s.close(true); redraw(); render(); }
            catch (e) { failed(L('Couldn’t delete', 'Nuk u fshi'), e); }
        });
        s.foot.querySelector('[data-save]').addEventListener('click', async () => {
            const v = n => s.body.querySelector(`[name="${n}"]`);
            const data = {
                name: v('name').value.trim(), code: v('code').value.trim(), serialNumber: v('serialNumber').value.trim(),
                dailyPrice: round2(num(v('dailyPrice').value)), deposit: round2(num(v('deposit').value)), replacementValue: round2(num(v('replacementValue').value)),
                status: v('status').value, hourMeter: v('hourMeter').checked, notes: v('notes').value.trim(),
                accessories: acc.filter(a => String(a.name || '').trim()).map(a => ({ name: String(a.name).trim(), qty: Math.max(1, Math.round(num(a.qty) || 1)), value: round2(num(a.value)) }))
            };
            const p = products.find(x => x.name === data.name); if (p) data.productId = p.id;
            const err = !data.name ? L('Write the machine’s name.', 'Shkruani emrin e makinerisë.') : !data.serialNumber ? L('Write the serial number.', 'Shkruani numrin serial.')
                : !(data.dailyPrice > 0) ? L('Write the daily price.', 'Shkruani çmimin ditor.') : !(data.replacementValue > 0) ? L('Write the value if lost.', 'Shkruani vlerën nëse humbet.') : '';
            if (err) { toast(err, true); return; }
            try {
                const id = await store.saveFleet(f?.id, data);
                state.fleet = f ? state.fleet.map(x => x.id === id ? { ...x, ...data } : x) : [...state.fleet, { id, ...data }];
                toast(L('Machine saved', 'Makineria u ruajt')); s.close(true); redraw(); render();
            } catch (e) { failed(L('Couldn’t save', 'Nuk u ruajt'), e); }
        });
    }

    // ------------------------------------------------------------ new lease / edit
    function openForm(existing = null) {
        if (!existing && !state.fleet.some(f => f.status !== 'retired')) { toast(L('First add a rental machine.', 'Shtoni më parë një makineri për qira.'), true); openFleet(); return; }
        const e = existing || {}, editing = !!existing, isDraft = !editing || e.status === 'draft';
        const p = e.person || {}, c = e.company || {}, co = e.conditionOut || {};
        const plan = e.plan || {};
        let acc = (e.accessories || []).map(a => ({ ...a, on: true }));
        const pending = { idFront: null, idBack: null, out: [] };
        const fleetOpts = () => [...state.fleet].filter(f => f.status !== 'retired' || f.id === e.machine?.fleetId).sort((a, b) => String(a.name).localeCompare(b.name)).map(f => {
            const out = fleetLease(f.id), busy = out && out.id !== e.id;
            return `<option value="${esc(f.id)}"${f.id === e.machine?.fleetId ? ' selected' : ''}${busy || f.status === 'service' ? ' disabled' : ''}>${esc(f.name)} · S/N ${esc(f.serialNumber || '—')}${busy ? ` — ${L('out until', 'në qira deri')} ${esc(day(dueAt(out)))}` : f.status === 'service' ? ` — ${L('in service', 'në servis')}` : ''}</option>`;
        }).join('');
        const start = toMs(e.startAt) || roundedNow();
        const s = sheet({
            title: editing ? `${esc(e.leaseNo)} · ${L('edit', 'ndrysho')}` : L('New lease', 'Qira e re'),
            sub: editing && !isDraft ? L('The machine is already out: print the agreement again after changes, and have it signed again.', 'Makineria është në qira: pas ndryshimeve shtypeni dhe nënshkruajeni sërish kontratën.') : L('Fill it in with the customer’s ID card in hand. Fields marked * go on the agreement.', 'Plotësojeni me kartën e identitetit të klientit në dorë. Fushat me * shkojnë në kontratë.'),
            guard: true,
            body: `
            <div class="lz-sec"><h3>${L('Customer', 'Klienti')}</h3>
                <div class="lz-seg" role="group" style="margin:0 0 10px"><button type="button" data-ct="person" aria-pressed="${e.customerType !== 'company'}">👤 ${L('Private person', 'Person fizik')}</button><button type="button" data-ct="company" aria-pressed="${e.customerType === 'company'}">🏢 ${L('Company', 'Shoqëri / biznes')}</button></div>
                <div id="lz-company" class="lz-grid"${e.customerType === 'company' ? '' : ' hidden'}>
                    <label class="lz-fld">${L('Company name', 'Emri i shoqërisë')} <em>*</em><input type="text" name="company.name" value="${esc(c.name || '')}"></label>
                    <label class="lz-fld">NIPT <em>*</em><input type="text" name="company.nipt" value="${esc(c.nipt || '')}" placeholder="L12345678A" autocapitalize="characters"></label>
                    <label class="lz-fld full">${L('Registered address', 'Adresa e selisë')}<input type="text" name="company.address" value="${esc(c.address || '')}"></label>
                    <label class="lz-fld">${L('Company phone', 'Telefoni i shoqërisë')}<input type="tel" name="company.phone" value="${esc(c.phone || '')}"></label>
                    <label class="lz-fld">${L('Company email', 'Email i shoqërisë')}<input type="email" name="company.email" value="${esc(c.email || '')}"></label>
                    <p class="lz-info full" style="grid-column:1/-1;margin:2px 0 0">${L('The person below signs for the company and also personally guarantees its debts under the agreement (surety, Civil Code art. 585–600).', 'Personi më poshtë nënshkruan për shoqërinë dhe garanton personalisht detyrimet e saj sipas kontratës (dorëzani, neni 585–600 i Kodit Civil).')}</p>
                </div>
                <h3 style="margin-top:12px" id="lz-person-h">${e.customerType === 'company' ? L('Person who signs and takes the machine', 'Personi që nënshkruan dhe merr makinerinë') : L('Person', 'Personi')}</h3>
                <div class="lz-grid">
                    <label class="lz-fld">${L('First name', 'Emri')} <em>*</em><input type="text" name="person.firstName" value="${esc(p.firstName || '')}" autocapitalize="words"></label>
                    <label class="lz-fld">${L('Last name', 'Mbiemri')} <em>*</em><input type="text" name="person.lastName" value="${esc(p.lastName || '')}" autocapitalize="words"></label>
                    <label class="lz-fld">${L('Personal number (NID)', 'Numri personal')} <em>*</em><input type="text" name="person.personalNo" value="${esc(p.personalNo || '')}" placeholder="J95103456K" autocapitalize="characters"><span class="lz-hint">${L('On the ID card: a letter, 8 digits, a letter.', 'Te karta e identitetit: shkronjë, 8 shifra, shkronjë.')}</span></label>
                    <label class="lz-fld">${L('Father’s name', 'Atësia')}<input type="text" name="person.fatherName" value="${esc(p.fatherName || '')}"></label>
                    <label class="lz-fld">${L('Document', 'Dokumenti')}<select name="person.idType">${Object.entries(ID_TYPES).map(([k, v]) => `<option value="${k}"${(p.idType || 'id') === k ? ' selected' : ''}>${esc(T(v))}</option>`).join('')}</select></label>
                    <label class="lz-fld">${L('Document number', 'Numri i dokumentit')} <em>*</em><input type="text" name="person.idNumber" value="${esc(p.idNumber || '')}" autocapitalize="characters"></label>
                    <label class="lz-fld">${L('Valid until', 'E vlefshme deri')}<input type="date" name="person.idExpiry" value="${esc(p.idExpiry || '')}"></label>
                    <label class="lz-fld">${L('Date of birth', 'Datëlindja')}<input type="date" name="person.birthDate" value="${esc(p.birthDate || '')}"></label>
                    <label class="lz-fld full">${L('Home address', 'Adresa e banimit')} <em>*</em><input type="text" name="person.address" value="${esc(p.address || '')}"></label>
                    <label class="lz-fld">${L('City', 'Qyteti')}<input type="text" name="person.city" value="${esc(p.city || '')}"></label>
                    <label class="lz-fld">${L('Phone (WhatsApp)', 'Telefoni (WhatsApp)')} <em>*</em><input type="tel" name="person.phone" value="${esc(p.phone || '')}"></label>
                    <label class="lz-fld">${L('Email', 'Email')}<input type="email" name="person.email" value="${esc(p.email || '')}"></label>
                    <label class="lz-fld" id="lz-role"${e.customerType === 'company' ? '' : ' hidden'}>${L('Role in the company', 'Detyra në shoqëri')}<input type="text" name="person.role" value="${esc(p.role || '')}" placeholder="${L('Administrator / authorised employee', 'Administrator / punonjës i autorizuar')}"></label>
                </div>
                <p class="lz-muted lz-small" id="lz-known" hidden></p>
            </div>
            <div class="lz-sec"><h3>${L('Machine', 'Makineria')}</h3>
                <div class="lz-grid">
                    <label class="lz-fld full">${L('Rental machine', 'Makineria me qira')} <em>*</em><select name="fleetId"><option value="">${L('Pick…', 'Zgjidhni…')}</option>${fleetOpts()}</select></label>
                    <label class="lz-fld">${L('Serial number', 'Numri serial')} <em>*</em><input type="text" name="serialNumber" value="${esc(e.machine?.serialNumber || '')}"></label>
                    <label class="lz-fld">${L('Value if lost (€)', 'Vlera nëse humbet (€)')}<input type="number" min="0" name="replacementValue" value="${esc(e.machine?.replacementValue ?? '')}"></label>
                    <label class="lz-fld">${L('Condition at handover', 'Gjendja në dorëzim')}<select name="co.grade">${gradeOptions(co.grade || 'good')}</select></label>
                    <label class="lz-fld" id="lz-hours">${L('Hour meter', 'Numëruesi i orëve')}<input type="number" min="0" step="0.1" name="co.hourMeter" value="${esc(co.hourMeter ?? '')}"></label>
                    <label class="lz-fld full">${L('Visible marks, scratches, anything to note', 'Gërvishtje, shenja ose çdo vërejtje')}<textarea name="co.notes">${esc(co.notes || '')}</textarea></label>
                </div>
                <div class="lz-checks" style="margin-top:8px">
                    <label class="lz-check"><input type="checkbox" name="co.tested"${co.tested !== false ? ' checked' : ''}><span>${L('Tested in front of the customer, it works', 'U provua para klientit, punon')}</span></label>
                    <label class="lz-check"><input type="checkbox" name="co.instructed"${co.instructed !== false ? ' checked' : ''}><span>${L('Shown how to use it safely', 'Iu tregua përdorimi i sigurt')}</span></label>
                    <label class="lz-check"><input type="checkbox" name="co.manual"${co.manual ? ' checked' : ''}><span>${L('Manual given', 'Iu dha manuali i përdorimit')}</span></label>
                </div>
                <h3 style="margin-top:12px">${L('Accessories handed over', 'Aksesorët e dorëzuar')}<button class="lz-btn small" type="button" data-acc-add>＋ ${L('Other', 'Tjetër')}</button></h3>
                <div id="lz-acc"></div>
            </div>
            <div class="lz-sec"><h3>${L('Period and place', 'Afati dhe vendi')}</h3>
                <div class="lz-grid">
                    <label class="lz-fld">${L('Handover (date and time)', 'Dorëzimi (data dhe ora)')} <em>*</em><input type="datetime-local" name="startAt" value="${localInput(start)}"></label>
                    <label class="lz-fld">${L('Days', 'Ditët')} <em>*</em><input type="number" min="1" step="1" name="days" value="${esc(e.days || 1)}"></label>
                    <p class="lz-info full" style="grid-column:1/-1;margin:0" id="lz-due"></p>
                    <label class="lz-fld full">${L('Where it will be used (address)', 'Ku do të përdoret (adresa)')}<input type="text" name="placeOfUse" value="${esc(e.placeOfUse || '')}"></label>
                    <label class="lz-fld full">${L('What for', 'Për çfarë')}<input type="text" name="purpose" value="${esc(e.purpose || '')}" placeholder="${L('e.g. carpet and sofa cleaning at home', 'p.sh. pastrim tapetesh dhe divanesh në shtëpi')}"></label>
                </div></div>
            <div class="lz-sec"><h3>${L('Money (euro)', 'Pagesa (euro)')}</h3>
                <div class="lz-grid">
                    <label class="lz-fld">${L('Daily price (€, with VAT)', 'Çmimi ditor (€, me TVSH)')} <em>*</em><input type="number" min="0" step="0.5" name="dailyPrice" value="${esc(e.dailyPrice ?? '')}"></label>
                    <label class="lz-fld">${L('Rent for the period', 'Qiraja për periudhën')}<input type="text" id="lz-rent" readonly tabindex="-1"></label>
                    ${isDraft ? `
                    <label class="lz-fld">${L('Rent paid now (€)', 'Qira e paguar tani (€)')}<input type="number" min="0" step="0.5" name="prepaid" value="${esc(plan.prepaid ?? '')}"><span class="lz-hint">${L('Empty = the whole rent.', 'Bosh = e gjithë qiraja.')}</span></label>
                    <label class="lz-fld">${L('Paid by', 'Mënyra')}<select name="prepaidMethod">${methodOptions(plan.prepaidMethod || 'cash')}</select></label>
                    <label class="lz-fld">${L('Deposit (€), comes back on return', 'Depozita (€), kthehet në kthim')} <em>*</em><input type="number" min="0" step="1" name="deposit" value="${esc(e.deposit ?? '')}"></label>
                    <label class="lz-fld">${L('Deposit paid by', 'Depozita me')}<select name="depositMethod">${methodOptions(plan.depositMethod || 'cash')}</select></label>
                    <label class="lz-fld full">${L('Fiscal invoice no. (optional)', 'Nr. i faturës tatimore (opsionale)')}<input type="text" name="receipt" value="${esc(plan.receipt || '')}"></label>` : `
                    <p class="lz-muted lz-small full" style="grid-column:1/-1;margin:0">${L('Deposit and payments of a lease that is out are recorded with “Payment”.', 'Depozita dhe pagesat e një qiraje në zbatim regjistrohen me “Pagesë”.')}</p>`}
                </div></div>
            ${editing ? '' : `<div class="lz-sec"><h3>${L('Photos', 'Fotot')}</h3>
                <p class="lz-muted lz-small" style="margin:0 0 8px">${L('ID photos are kept only until 6 months after the lease is settled, then deleted by themselves.', 'Fotot e dokumentit ruhen deri 6 muaj pas mbylljes së qirasë, pastaj fshihen vetë.')}</p>
                <div class="lz-grid">
                    <div class="lz-fld">${L('ID document – front', 'Dokumenti – para')}${photoButtons('idFront', false)}<div class="lz-photos" id="lz-p-idFront"></div></div>
                    <div class="lz-fld">${L('ID document – back', 'Dokumenti – prapa')}${photoButtons('idBack', false)}<div class="lz-photos" id="lz-p-idBack"></div></div>
                    <div class="lz-fld full">${L('Machine before handing it over (all sides, serial plate, accessories)', 'Makineria para dorëzimit (nga të gjitha anët, targa me serialin, aksesorët)')}${photoButtons('out')}<div class="lz-photos" id="lz-p-out"></div></div>
                </div></div>`}
            <div class="lz-sec"><h3>${L('Other', 'Të tjera')}</h3><div class="lz-grid">
                <label class="lz-fld full">${L('Special conditions (printed on the agreement)', 'Kushte të veçanta (shtypen në kontratë)')}<textarea name="specialTerms">${esc(e.specialTerms || '')}</textarea></label>
                <label class="lz-fld full">${L('Internal note (not printed)', 'Shënim i brendshëm (nuk shtypet)')}<textarea name="internalNote">${esc(e.internalNote || '')}</textarea></label></div></div>`,
            foot: `<ul class="lz-errs" id="lz-errs" hidden></ul><span style="flex:1"></span>
                <button class="lz-btn" type="button" data-cancel>${L('Cancel', 'Anulo')}</button>
                ${editing ? `<button class="lz-btn primary" type="button" data-save="edit">${L('Save changes', 'Ruaj ndryshimet')}</button>`
                : `<button class="lz-btn" type="button" data-save="draft">${L('Save as draft', 'Ruaj si draft')}</button><button class="lz-btn money" type="button" data-save="handover">${L('Save and hand over', 'Ruaj dhe dorëzo')}</button>`}`
        });
        const B = s.body, q = n => B.querySelector(`[name="${n}"]`);
        let customerType = e.customerType === 'company' ? 'company' : 'person';

        B.querySelectorAll('[data-ct]').forEach(btn => btn.addEventListener('click', () => {
            customerType = btn.dataset.ct;
            B.querySelectorAll('[data-ct]').forEach(x => x.setAttribute('aria-pressed', String(x === btn)));
            B.querySelector('#lz-company').hidden = customerType !== 'company';
            B.querySelector('#lz-role').hidden = customerType !== 'company';
            B.querySelector('#lz-person-h').textContent = customerType === 'company' ? L('Person who signs and takes the machine', 'Personi që nënshkruan dhe merr makinerinë') : L('Person', 'Personi');
        }));

        // A returning customer: the last lease with the same personal number / NIPT fills the blanks.
        const known = (field, code) => {
            const v = cleanCode(code); if (!v) return;
            const prev = [...state.leases].filter(l => l.id !== e.id && cleanCode(field === 'nipt' ? l.company?.nipt : l.person?.personalNo) === v)
                .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt))[0];
            if (!prev) return;
            const fill = (name, value) => { const el = q(name); if (el && !el.value && value) el.value = value; };
            if (field === 'nipt') Object.entries(prev.company || {}).forEach(([k, v2]) => fill(`company.${k}`, v2));
            if (field === 'nipt' || cleanCode(prev.person?.personalNo) === cleanCode(q('person.personalNo').value) || !q('person.personalNo').value)
                Object.entries(prev.person || {}).forEach(([k, v2]) => fill(`person.${k}`, v2));
            const note = B.querySelector('#lz-known'); note.hidden = false;
            note.textContent = L(`Known customer: details filled from ${prev.leaseNo} (${day(toMs(prev.startAt))}). Check the ID is still the same.`, `Klient i njohur: të dhënat u plotësuan nga ${prev.leaseNo} (${day(toMs(prev.startAt))}). Kontrolloni që dokumenti është i njëjti.`);
        };
        q('person.personalNo').addEventListener('change', ev => { ev.target.value = cleanCode(ev.target.value); known('nid', ev.target.value); });
        q('company.nipt').addEventListener('change', ev => { ev.target.value = cleanCode(ev.target.value); known('nipt', ev.target.value); });

        const drawAcc = () => {
            B.querySelector('#lz-acc').innerHTML = acc.map((a, i) => a.custom
                ? `<div class="lz-acc"><input type="checkbox" data-on="${i}"${a.on ? ' checked' : ''}><input type="text" data-a="name" data-i="${i}" value="${esc(a.name || '')}" placeholder="${L('Accessory', 'Aksesori')}"><input type="number" min="1" data-a="qty" data-i="${i}" value="${esc(a.qty || 1)}"><input class="lz-acc-val" type="number" min="0" step="0.5" data-a="value" data-i="${i}" value="${esc(a.value ?? '')}" placeholder="${L('Value €', 'Vlera €')}"><button class="lz-btn ghost small" type="button" data-acc-del="${i}">✕</button></div>`
                : `<label class="lz-check" style="margin:0 0 6px"><input type="checkbox" data-on="${i}"${a.on ? ' checked' : ''}><span>${esc(a.name)} × ${esc(a.qty || 1)}${num(a.value) ? ` <span class="lz-muted">(${money(a.value)})</span>` : ''}</span></label>`).join('')
                || `<p class="lz-muted lz-small" style="margin:0">${L('No accessories listed for this machine.', 'Kjo makineri nuk ka aksesorë të listuar.')}</p>`;
            B.querySelectorAll('[data-on]').forEach(x => x.addEventListener('change', () => { acc[x.dataset.on].on = x.checked; }));
            B.querySelectorAll('[data-a]').forEach(x => x.addEventListener('input', () => { acc[x.dataset.i][x.dataset.a] = x.value; }));
            B.querySelectorAll('[data-acc-del]').forEach(x => x.addEventListener('click', () => { acc.splice(Number(x.dataset.accDel), 1); drawAcc(); }));
        };
        drawAcc();
        B.querySelector('[data-acc-add]').addEventListener('click', () => { acc.push({ name: '', qty: 1, value: '', on: true, custom: true }); drawAcc(); });

        const fleetSel = q('fleetId');
        const applyFleet = (fresh) => {
            const f = state.fleet.find(x => x.id === fleetSel.value);
            B.querySelector('#lz-hours').hidden = !!f && !f.hourMeter && !co.hourMeter;
            if (!f || !fresh) return;
            q('serialNumber').value = f.serialNumber || '';
            q('replacementValue').value = f.replacementValue ?? '';
            q('dailyPrice').value = f.dailyPrice ?? '';
            if (q('deposit')) q('deposit').value = f.deposit ?? '';
            acc = [...(f.accessories || []).map(a => ({ ...a, on: true })), ...acc.filter(a => a.custom)];
            drawAcc(); calc();
        };
        fleetSel.addEventListener('change', () => applyFleet(true));
        applyFleet(false);

        const calc = () => {
            const st = fromLocalInput(q('startAt').value), d = Math.max(0, Math.round(num(q('days').value))), price = num(q('dailyPrice').value);
            B.querySelector('#lz-rent').value = d && price ? `${money(d * price)}  (${days(d)} × ${money(price)})` : '';
            B.querySelector('#lz-due').innerHTML = st && d ? `${L('Back by', 'Kthehet deri')} <b>${esc(whenDay(st + d * DAY))}</b> · ${L('1 hour of grace; after that every started day counts as a full day.', '1 orë tolerancë; pas saj çdo ditë e filluar llogaritet ditë e plotë.')}` : '';
        };
        ['startAt', 'days', 'dailyPrice'].forEach(n => q(n).addEventListener('input', calc));
        calc();

        // Photos waiting to be saved with the lease.
        const drawPending = () => {
            for (const k of ['idFront', 'idBack', 'out']) {
                const list = k === 'out' ? pending.out : pending[k] ? [pending[k]] : [];
                const box = B.querySelector(`#lz-p-${k}`); if (!box) continue;
                box.innerHTML = list.map((ph, i) => `<div class="lz-thumb"><img src="${ph.dataUrl}" alt=""><button type="button" data-rm="${k}:${i}" aria-label="${L('Remove', 'Hiq')}">✕</button></div>`).join('');
            }
            B.querySelectorAll('[data-rm]').forEach(x => x.addEventListener('click', () => { const [k, i] = x.dataset.rm.split(':'); if (k === 'out') pending.out.splice(Number(i), 1); else pending[k] = null; drawPending(); }));
            B.querySelectorAll('.lz-thumb img').forEach(img => img.addEventListener('click', () => lightbox(img.src)));
        };
        B.querySelectorAll('[data-photo]').forEach(inp => inp.addEventListener('change', async () => {
            const got = await readPhotos(inp), k = inp.dataset.photo;
            if (!got.length) return;
            if (k === 'out') pending.out.push(...got); else pending[k] = got[0];
            s.el.dataset.dirty = '1'; drawPending();
        }));

        const collect = () => {
            const val = n => (q(n)?.value ?? '').trim(), chk = n => !!q(n)?.checked;
            const startMs = fromLocalInput(val('startAt')), f = state.fleet.find(x => x.id === fleetSel.value);
            const person = {}; ['firstName', 'lastName', 'personalNo', 'fatherName', 'idType', 'idNumber', 'idExpiry', 'birthDate', 'address', 'city', 'phone', 'email', 'role'].forEach(k => { person[k] = val(`person.${k}`); });
            person.personalNo = cleanCode(person.personalNo);
            if (customerType !== 'company') person.role = '';
            const company = customerType === 'company' ? { name: val('company.name'), nipt: cleanCode(val('company.nipt')), address: val('company.address'), phone: val('company.phone'), email: val('company.email') } : null;
            const d = Math.max(0, Math.round(num(val('days'))));
            const data = {
                customerType, company, person,
                machine: f ? { fleetId: f.id, name: f.name, code: f.code || '', serialNumber: val('serialNumber'), replacementValue: round2(num(val('replacementValue'))), hourMeter: !!f.hourMeter } : (e.machine || null),
                accessories: acc.filter(a => a.on && String(a.name || '').trim()).map(a => ({ name: String(a.name).trim(), qty: Math.max(1, Math.round(num(a.qty) || 1)), value: round2(num(a.value)) })),
                conditionOut: { grade: val('co.grade'), hourMeter: val('co.hourMeter'), notes: val('co.notes'), tested: chk('co.tested'), instructed: chk('co.instructed'), manual: chk('co.manual') },
                placeOfUse: val('placeOfUse'), purpose: val('purpose'), specialTerms: val('specialTerms'), internalNote: val('internalNote'),
                startAt: startMs, days: d, dailyPrice: round2(num(val('dailyPrice')))
            };
            if (data.machine && f) data.machine.serialNumber = val('serialNumber');
            if (isDraft) {
                data.deposit = round2(num(val('deposit')));
                data.plan = { prepaid: val('prepaid') === '' ? null : round2(num(val('prepaid'))), prepaidMethod: val('prepaidMethod'), depositMethod: val('depositMethod'), receipt: val('receipt') };
            }
            return data;
        };
        const showErrs = list => { const ul = s.foot.querySelector('#lz-errs'); ul.hidden = !list.length; ul.innerHTML = list.map(x => `<li>${esc(T(x))}</li>`).join(''); };

        s.foot.querySelector('[data-cancel]').addEventListener('click', () => s.close());
        s.foot.querySelectorAll('[data-save]').forEach(btn => btn.addEventListener('click', async () => {
            const mode = btn.dataset.save, data = collect();
            const errs = problems(data, { handover: mode === 'handover' || (mode === 'edit' && e.status !== 'draft') });
            if (mode === 'handover' && !(data.deposit >= 0)) errs.push({ en: 'Write the deposit (0 if none).', sq: 'Shkruani depozitën (0 nëse s’ka).' });
            showErrs(errs); if (errs.length) return;
            if (mode === 'handover' && !pending.idFront && !(await confirmBox(L('No ID photo', 'Pa foto të dokumentit'), L('Hand over without a photo of the ID card? You can add it later from the lease.', 'Të dorëzohet pa foto të kartës së identitetit? Mund ta shtoni më vonë te qiraja.'), L('Hand over', 'Dorëzo')))) return;
            s.foot.querySelectorAll('button').forEach(b => { b.disabled = true; });
            try {
                const body = { ...data, startAt: ts(data.startAt), endAt: ts(data.startAt + totalDays({ ...e, days: data.days }) * DAY) };
                let id = e.id;
                if (editing) {
                    await store.update(e.id, body, `Të dhënat e kontratës u ndryshuan`);
                } else {
                    const rent = data.plan.prepaid == null ? round2(data.days * data.dailyPrice) : data.plan.prepaid;
                    const handover = mode === 'handover';
                    const payments = handover ? [
                        { kind: 'rent', amount: rent, method: data.plan.prepaidMethod, receipt: data.plan.receipt, at: ts(data.startAt), app },
                        { kind: 'deposit', amount: data.deposit, method: data.plan.depositMethod, at: ts(data.startAt), app }].filter(x => x.amount > 0) : [];
                    const made = await store.create({ ...body, status: handover ? 'active' : 'draft', payments, extensions: [], disputed: false },
                        handover ? `Kontrata u krijua dhe makineria u dorëzua (${dateSq(data.startAt)} ${timeSq(data.startAt)})` : 'Kontrata u krijua si draft');
                    id = made.id;
                    const photos = [...(pending.idFront ? [{ kind: 'id', name: L('ID front', 'Dokumenti para'), dataUrl: pending.idFront.dataUrl }] : []),
                        ...(pending.idBack ? [{ kind: 'id', name: L('ID back', 'Dokumenti prapa'), dataUrl: pending.idBack.dataUrl }] : []),
                        ...pending.out.map((ph, i) => ({ kind: 'out', name: `${L('Handover', 'Dorëzim')} ${i + 1}`, dataUrl: ph.dataUrl }))];
                    for (let i = 0; i < photos.length; i++) {
                        btn.textContent = L(`Saving photo ${i + 1} of ${photos.length}…`, `Duke ruajtur foton ${i + 1} nga ${photos.length}…`);
                        await store.addPhoto(id, photos[i]);
                    }
                    toast(L(`${made.leaseNo} saved`, `${made.leaseNo} u ruajt`));
                }
                s.close(true);
                await load({ quiet: true });
                openLease(id, { offerPrint: !editing && mode === 'handover' });
            } catch (err) {
                failed(L('Couldn’t save the lease', 'Qiraja nuk u ruajt'), err);
                s.foot.querySelectorAll('button').forEach(b => { b.disabled = false; });
            }
        }));
    }

    // ------------------------------------------------------------ one lease
    async function openLease(id, { offerPrint = false } = {}) {
        const l = byId(id); if (!l) return;
        const now = Date.now(), ph = phase(l, now), due = dueAt(l), held = depositHeld(l);
        const ret = l.return || null;
        const sure = suretyDeadline(l);
        const idExpired = toMs(l.person?.idExpiry) && toMs(l.person.idExpiry) < now;
        const s = sheet({
            title: `${esc(l.leaseNo)} · ${esc(customerName(l) || '—')}`,
            sub: `${statusChip(l)} &nbsp;${esc(l.machine?.name || '')} · S/N ${esc(l.machine?.serialNumber || '—')}`,
            body: `
            <div class="lz-actions">
                <button class="lz-btn primary" type="button" data-act="print">⎙ ${L('Print agreement', 'Printo kontratën')}</button>
                ${l.status === 'draft' ? `<button class="lz-btn money" type="button" data-act="handover">${L('Hand over now', 'Dorëzo tani')}</button><button class="lz-btn" type="button" data-act="edit">${L('Edit', 'Ndrysho')}</button>` : ''}
                ${l.status === 'active' ? `<button class="lz-btn money" type="button" data-act="return">↩ ${L('Machine returned', 'Makineria u kthye')}</button><button class="lz-btn" type="button" data-act="extend">＋ ${L('More days', 'Zgjat afatin')}</button><button class="lz-btn" type="button" data-act="edit">${L('Edit', 'Ndrysho')}</button>` : ''}
                ${l.status === 'returned' ? `<button class="lz-btn money" type="button" data-act="settle">${L('Settle and close', 'Llogarit dhe mbyll')}</button>` : ''}
                ${['active', 'returned', 'closed'].includes(l.status) ? `<button class="lz-btn" type="button" data-act="pay">€ ${L('Payment', 'Pagesë')}</button>` : ''}
                ${['returned', 'closed'].includes(l.status) ? `<button class="lz-btn" type="button" data-act="dispute">${l.disputed ? L('End dispute', 'Mbyll mosmarrëveshjen') : L('Mark disputed', 'Shëno mosmarrëveshje')}</button>` : ''}
                ${l.status === 'draft' ? `<button class="lz-btn danger" type="button" data-act="delete">${L('Delete draft', 'Fshi draftin')}</button>` : ''}
                ${l.status === 'active' ? `<button class="lz-btn danger" type="button" data-act="cancel">${L('Cancel lease', 'Anulo qiranë')}</button>` : ''}
            </div>
            ${ph === 'late' ? `<div class="lz-alert">⚠ ${L(`Late: was due ${whenDay(due)} — ${days(daysLate(l))} to charge so far at ${money(l.dailyPrice)} a day.`, `Me vonesë: duhej kthyer ${whenDay(due)} — deri tani ${days(daysLate(l))} për t’u paguar me ${money(l.dailyPrice)} në ditë.`)}${daysLate(l) > LATE_LIMIT_DAYS ? ' ' + L('More than 3 days late: you may end the contract in writing (art. 10.2) and ask for the machine back, with the police if needed.', 'Mbi 3 ditë vonesë: mund ta zgjidhni kontratën me shkrim (neni 10.2) dhe të kërkoni makinerinë, edhe me ndihmën e policisë.') : ''}</div>` : ''}
            ${idExpired && ['draft', 'active'].includes(l.status) ? `<div class="lz-note">${L('The ID document has expired.', 'Dokumenti i identifikimit ka skaduar.')}</div>` : ''}
            ${ret && num(ret.stillOwed) > 0 ? `<div class="lz-alert">${L(`Customer still owes ${money(ret.stillOwed)}.`, `Klienti detyrohet ende ${money(ret.stillOwed)}.`)}${sure ? ' ' + L(`The guarantor (${personName(l)}) is bound only if sued before ${day(sure)} (Civil Code art. 600).`, `Dorëzanësi (${personName(l)}) mbetet i detyruar vetëm nëse paditet para ${day(sure)} (neni 600 i Kodit Civil).`) : ''}</div>` : ''}
            ${offerPrint ? `<div class="lz-info">${L('Saved. Print 2 copies, both sign every page (initials) and the last pages, then take a photo of the signed pages here (Photos › Signed agreement).', 'U ruajt. Printoni 2 kopje, të dy palët siglojnë çdo faqe dhe nënshkruajnë në fund, pastaj fotografoni faqet e nënshkruara këtu (Fotot › Kontrata e nënshkruar).')}</div>` : ''}
            <div class="lz-sec"><h3>${L('Customer', 'Klienti')}</h3><dl class="lz-kv">
                ${l.customerType === 'company' ? `<dt>${L('Company', 'Shoqëria')}</dt><dd><b>${esc(l.company?.name)}</b> · NIPT ${esc(l.company?.nipt)}${l.company?.address ? `<br>${esc(l.company.address)}` : ''}${l.company?.phone ? ` · ☎ ${esc(l.company.phone)}` : ''}${l.company?.email ? ` · ${esc(l.company.email)}` : ''}</dd>` : ''}
                <dt>${l.customerType === 'company' ? L('Signs and guarantees', 'Nënshkruan dhe garanton') : L('Person', 'Personi')}</dt><dd><b>${esc(personName(l))}</b>${l.person?.role ? ` · ${esc(l.person.role)}` : ''}</dd>
                <dt>${L('Personal number', 'Numri personal')}</dt><dd class="lz-mono">${esc(l.person?.personalNo || '—')}</dd>
                <dt>${esc(T(ID_TYPES[l.person?.idType] || ID_TYPES.id))}</dt><dd>${esc(l.person?.idNumber || '—')}${l.person?.idExpiry ? ` · ${L('valid until', 'e vlefshme deri')} ${esc(day(toMs(l.person.idExpiry)))}` : ''}</dd>
                <dt>${L('Address', 'Adresa')}</dt><dd>${esc([l.person?.address, l.person?.city].filter(Boolean).join(', ') || '—')}</dd>
                <dt>${L('Phone', 'Telefoni')}</dt><dd>${esc(l.person?.phone || '—')}${l.person?.email ? ` · ${esc(l.person.email)}` : ''}</dd>
            </dl></div>
            <div class="lz-sec"><h3>${L('Machine and period', 'Makineria dhe afati')}</h3><dl class="lz-kv">
                <dt>${L('Machine', 'Makineria')}</dt><dd><b>${esc(l.machine?.name || '—')}</b>${l.machine?.code ? ` · ${esc(l.machine.code)}` : ''} · S/N ${esc(l.machine?.serialNumber || '—')}</dd>
                <dt>${L('At handover', 'Në dorëzim')}</dt><dd>${esc(T(GRADES[l.conditionOut?.grade]) || '—')}${l.conditionOut?.hourMeter ? ` · ${esc(l.conditionOut.hourMeter)} h` : ''}${l.conditionOut?.notes ? `<br><span class="lz-muted">${esc(l.conditionOut.notes)}</span>` : ''}</dd>
                <dt>${L('Accessories', 'Aksesorët')}</dt><dd>${esc((l.accessories || []).map(a => `${a.name} × ${a.qty || 1}`).join(', ') || '—')}</dd>
                <dt>${L('Handed over', 'Dorëzuar')}</dt><dd>${esc(when(toMs(l.startAt)))}</dd>
                <dt>${L('Days', 'Ditët')}</dt><dd>${days(num(l.days))}${(l.extensions || []).length ? ` + ${(l.extensions || []).map(x => days(num(x.days))).join(' + ')} ${L('extended', 'zgjatur')} = <b>${days(totalDays(l))}</b>` : ''}</dd>
                <dt>${L('Back by', 'Kthim deri')}</dt><dd><b>${esc(whenDay(due))}</b></dd>
                ${l.placeOfUse ? `<dt>${L('Used at', 'Përdoret në')}</dt><dd>${esc(l.placeOfUse)}</dd>` : ''}
                ${l.purpose ? `<dt>${L('For', 'Për')}</dt><dd>${esc(l.purpose)}</dd>` : ''}
                ${l.specialTerms ? `<dt>${L('Special conditions', 'Kushte të veçanta')}</dt><dd>${esc(l.specialTerms)}</dd>` : ''}
                ${l.internalNote ? `<dt>${L('Internal note', 'Shënim i brendshëm')}</dt><dd>${esc(l.internalNote)}</dd>` : ''}
            </dl></div>
            <div class="lz-sec"><h3>${L('Money', 'Pagesat')}</h3><dl class="lz-kv">
                <dt>${L('Daily price', 'Çmimi ditor')}</dt><dd>${money(l.dailyPrice)}</dd>
                <dt>${L('Rent for the agreed days', 'Qiraja për ditët e rëna dakord')}</dt><dd>${money(rentAgreed(l))}</dd>
                <dt>${L('Rent paid', 'Qira e paguar')}</dt><dd>${money(rentPaid(l))}</dd>
                ${l.status === 'closed' && ret ? `<dt>${L('Deposit', 'Depozita')}</dt><dd>${money(l.deposit)} · ${L('kept', 'mbajtur')} ${money(ret.fromDeposit)} · ${L('given back', 'kthyer')} ${money(ret.depositRefund)}</dd>`
                    : `<dt>${L('Deposit agreed / held', 'Depozita e rënë dakord / në dorë')}</dt><dd>${money(l.deposit)} / <b>${money(held)}</b></dd>`}
            </dl>
            ${(l.payments || []).length ? `<table class="lz-calc" style="margin-top:10px">${[...l.payments].sort((a, b) => toMs(a.at) - toMs(b.at)).map(pm => `<tr><td>${esc(day(toMs(pm.at)))} · ${esc(T(PAYMENT_KINDS[pm.kind]))}${pm.method ? ` · ${esc(T(METHODS[pm.method]))}` : ''}${pm.receipt ? ` · ${L('inv.', 'fat.')} ${esc(pm.receipt)}` : ''}${pm.note ? ` · ${esc(pm.note)}` : ''}</td><td>${(PAYMENT_KINDS[pm.kind]?.sign || 1) < 0 ? '−' : ''}${money(pm.amount)}</td></tr>`).join('')}</table>` : ''}
            ${l.status === 'draft' && l.plan ? `<p class="lz-muted lz-small" style="margin:8px 0 0">${L('Taken at handover', 'Merret në dorëzim')}: ${L('rent', 'qira')} ${money(l.plan.prepaid ?? rentAgreed(l))}, ${L('deposit', 'depozitë')} ${money(l.deposit)}</p>` : ''}</div>
            ${ret ? `<div class="lz-sec"><h3>${L('Return', 'Kthimi')}</h3>${settlementTable(l, ret)}
                ${ret.notes ? `<p class="lz-small" style="margin:8px 0 0">${esc(ret.notes)}</p>` : ''}</div>` : ''}
            <div class="lz-sec"><h3>${L('Photos', 'Fotot')}<span class="lz-photo-btns"><select id="lz-pkind" style="width:auto">${Object.entries(PHOTO_KINDS).map(([k, v]) => `<option value="${k}"${k === (l.status === 'returned' ? 'return' : ['active', 'closed'].includes(l.status) ? 'signed' : 'out') ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>${photoButtons('any')}</span></h3>
                <div id="lz-photos"><p class="lz-muted lz-small">${L('Loading photos…', 'Duke ngarkuar fotot…')}</p></div>
                ${l.idPhotosDeletedAt ? `<p class="lz-muted lz-small">${L('ID photos deleted on', 'Fotot e dokumentit u fshinë më')} ${esc(day(toMs(l.idPhotosDeletedAt)))}.</p>` : toMs(l.idPhotosDeleteAfter) ? `<p class="lz-muted lz-small">${l.disputed ? L('ID photos kept while the dispute lasts.', 'Fotot e dokumentit ruhen sa zgjat mosmarrëveshja.') : `${L('ID photos will be deleted on', 'Fotot e dokumentit fshihen më')} ${esc(day(toMs(l.idPhotosDeleteAfter)))}.`}</p>` : ''}</div>
            <div class="lz-sec"><h3>${L('History', 'Historia')}</h3><ol class="lz-timeline">${[...(l.timeline || [])].sort((a, b) => toMs(b.at) - toMs(a.at)).map(t => `<li><time>${esc(when(toMs(t.at)))}</time><span>${esc(t.text)}${t.app && t.app !== app ? ` <span class="lz-muted">(${esc(t.app)})</span>` : ''}</span></li>`).join('')}</ol></div>`
        });
        const refresh = async () => { s.close(true); await load({ quiet: true }); openLease(id); };
        const photosBox = s.body.querySelector('#lz-photos');
        const drawPhotos = async () => {
            try {
                const list = await store.photos(id);
                const groups = Object.keys(PHOTO_KINDS).map(k => [k, list.filter(x => x.kind === k)]).filter(([, xs]) => xs.length);
                photosBox.innerHTML = groups.map(([k, xs]) => `<p class="lz-small lz-muted" style="margin:6px 0 0">${esc(PHOTO_KINDS[k])} (${xs.length})${k === 'id' && ['closed', 'cancelled'].includes(l.status) ? ` · <button class="lz-btn ghost small" type="button" data-idnow>${L('Delete ID photos now', 'Fshi tani fotot e dokumentit')}</button>` : ''}</p>
                    <div class="lz-photos">${xs.map(x => `<div class="lz-thumb"><img src="${x.dataUrl}" alt="${esc(x.name)}"><span>${esc(x.name || '')}</span><button type="button" data-pdel="${esc(x.id)}" aria-label="${L('Delete photo', 'Fshi foton')}">✕</button></div>`).join('')}</div>`).join('')
                    || `<p class="lz-muted lz-small" style="margin:0">${L('No photos yet.', 'Ende pa foto.')}</p>`;
                photosBox.querySelectorAll('.lz-thumb img').forEach(img => img.addEventListener('click', () => lightbox(img.src)));
                photosBox.querySelectorAll('[data-pdel]').forEach(b => b.addEventListener('click', async () => {
                    if (!(await confirmBox(L('Delete this photo?', 'Të fshihet fotoja?'), L('It can’t be brought back.', 'Nuk mund të rikthehet.'), L('Delete', 'Fshi'), 'danger'))) return;
                    try { await store.deletePhoto(id, b.dataset.pdel); drawPhotos(); } catch (e) { failed(L('Couldn’t delete', 'Nuk u fshi'), e); }
                }));
                photosBox.querySelector('[data-idnow]')?.addEventListener('click', async () => {
                    if (!(await confirmBox(L('Delete the ID photos now?', 'Të fshihen tani fotot e dokumentit?'), L('The agreement keeps the written details; only the pictures of the document go.', 'Kontrata ruan të dhënat e shkruara; fshihen vetëm fotot e dokumentit.'), L('Delete', 'Fshi'), 'danger'))) return;
                    try { await store.deleteIdPhotosNow(id); await refresh(); } catch (e) { failed(L('Couldn’t delete', 'Nuk u fshinë'), e); }
                });
            } catch (e) { photosBox.innerHTML = `<p class="lz-bad lz-small">${esc(e.message)}</p>`; }
        };
        drawPhotos();
        s.body.querySelectorAll('[data-photo]').forEach(inp => inp.addEventListener('change', async () => {
            const kind = s.body.querySelector('#lz-pkind').value, got = await readPhotos(inp);
            if (!got.length) return;
            try {
                const have = (await store.photos(id, { withData: false })).filter(x => x.kind === kind).length;
                for (let i = 0; i < got.length; i++) await store.addPhoto(id, { kind, name: `${PHOTO_KINDS[kind]} ${have + i + 1}`, dataUrl: got[i].dataUrl });
                toast(L('Photo saved', 'Fotoja u ruajt')); drawPhotos();
            } catch (e) { failed(L('Couldn’t save the photo', 'Fotoja nuk u ruajt'), e); }
        }));

        const act = (name, fn) => s.body.querySelector(`[data-act="${name}"]`)?.addEventListener('click', fn);
        act('print', () => print(id));
        act('edit', () => { s.close(true); openForm(l); });
        act('handover', () => handoverDialog(l).then(ok => ok && refresh()));
        act('extend', () => extendDialog(l).then(ok => ok && refresh()));
        act('pay', () => paymentDialog(l).then(ok => ok && refresh()));
        act('return', () => { s.close(true); openReturn(l); });
        act('settle', () => { s.close(true); openReturn(l); });
        act('dispute', async () => {
            const ok = await modal({
                title: l.disputed ? L('End the dispute?', 'Të mbyllet mosmarrëveshja?') : L('Mark as disputed', 'Shëno mosmarrëveshje'),
                body: l.disputed ? `<p style="margin:0">${L('The ID photos then go on their normal date.', 'Fotot e dokumentit fshihen pastaj në datën e zakonshme.')}</p>`
                    : `<p style="margin:0 0 8px">${L('While disputed, the ID photos and everything else are kept.', 'Sa zgjat mosmarrëveshja, fotot e dokumentit dhe gjithçka tjetër ruhen.')}</p><label class="lz-fld">${L('What about', 'Për çfarë')}<textarea id="lz-why"></textarea></label>`,
                ok: l.disputed ? L('End dispute', 'Mbyll') : L('Mark disputed', 'Shëno')
            });
            if (!ok) return;
            try {
                const why = ok.querySelector('#lz-why')?.value.trim() || '';
                await store.update(id, { disputed: !l.disputed, disputeNote: why }, l.disputed ? 'Mosmarrëveshja u mbyll' : `U shënua mosmarrëveshje${why ? ': ' + why : ''}`);
                await refresh();
            } catch (e) { failed(L('Couldn’t save', 'Nuk u ruajt'), e); }
        });
        act('delete', async () => {
            if (!(await confirmBox(L(`Delete draft ${l.leaseNo}?`, `Të fshihet drafti ${l.leaseNo}?`), L('The draft and its photos are deleted. Its number is not used again.', 'Drafti dhe fotot e tij fshihen. Numri i tij nuk përdoret më.'), L('Delete', 'Fshi'), 'danger'))) return;
            try { await store.deleteDraft(id); s.close(true); await load({ quiet: true }); toast(L('Draft deleted', 'Drafti u fshi')); } catch (e) { failed(L('Couldn’t delete', 'Nuk u fshi'), e); }
        });
        act('cancel', async () => {
            const paidIn = rentPaid(l) + held;
            const ok = await modal({
                title: L(`Cancel ${l.leaseNo}?`, `Të anulohet ${l.leaseNo}?`), okClass: 'danger', ok: L('Cancel lease', 'Anulo qiranë'), cancel: L('Back', 'Kthehu'),
                body: `<p style="margin:0 0 8px">${L('Only for a lease that should never have started (the machine came straight back or was never taken). A real return is “Machine returned”.', 'Vetëm për një qira që nuk duhej të fillonte (makineria u kthye menjëherë ose nuk u mor). Kthimi i zakonshëm është “Makineria u kthye”.')}</p>
                    ${paidIn > 0 ? `<p class="lz-note" style="margin:0 0 8px">${L(`${money(paidIn)} was taken (rent and deposit). Record the refund with “Payment” first.`, `Janë marrë ${money(paidIn)} (qira dhe depozitë). Regjistroni më parë kthimin me “Pagesë”.`)}</p>` : ''}
                    <label class="lz-fld">${L('Reason', 'Arsyeja')}<textarea id="lz-why"></textarea></label><p class="lz-muted lz-small">${L('The ID photos are deleted now.', 'Fotot e dokumentit fshihen tani.')}</p>`
            });
            if (!ok) return;
            try {
                const why = ok.querySelector('#lz-why').value.trim();
                await store.update(id, { status: 'cancelled', cancelledAt: ts(Date.now()), cancelReason: why }, `Kontrata u anulua${why ? ': ' + why : ''}`);
                await store.deleteIdPhotosNow(id);
                await refresh();
            } catch (e) { failed(L('Couldn’t cancel', 'Nuk u anulua'), e); }
        });
    }

    function settlementTable(l, r) {
        const row = (a, b, cls = '') => `<tr class="${cls}"><td>${a}</td><td>${b}</td></tr>`;
        return `<table class="lz-calc">
            ${row(L('Returned', 'Kthyer'), esc(when(toMs(r.at))))}
            ${row(L('Days charged', 'Ditë të llogaritura'), `${days(r.chargedDays)} <span class="lz-muted">(${L('agreed', 'rënë dakord')} ${days(r.agreedDays)}${r.extraDays ? `, +${days(r.extraDays)} ${L('late', 'vonesë')}` : ''}${r.unusedDays ? `, −${days(r.unusedDays)} ${L('unused', 'të papërdorura')}` : ''})</span>`)}
            ${row(L('Rent due', 'Qiraja për t’u paguar'), money(r.rentDue))}
            ${r.missing ? row(L('Missing accessories', 'Aksesorë që mungojnë'), money(r.missing)) : ''}
            ${r.damage ? row(`${L('Damage', 'Dëmtime')}${r.damageNote ? ` — ${esc(r.damageNote)}` : ''}`, money(r.damage)) : ''}
            ${r.cleaning ? row(L('Cleaning', 'Pastrim'), money(r.cleaning)) : ''}
            ${r.other ? row(`${L('Other', 'Të tjera')}${r.otherNote ? ` — ${esc(r.otherNote)}` : ''}`, money(r.other)) : ''}
            ${row(L('Rent already paid', 'Qira e paguar më parë'), '−' + money(r.rentPaid))}
            ${r.chargesPaid ? row(L('Charges already paid', 'Detyrime të paguara'), '−' + money(r.chargesPaid)) : ''}
            ${row(L('Deposit held', 'Depozita në dorë'), money(r.depositHeld))}
            ${r.fromDeposit ? row(L('Kept from the deposit', 'Mbahet nga depozita'), money(r.fromDeposit)) : ''}
            ${r.rentRefund ? row(L('Unused rent back', 'Qira e papërdorur që kthehet'), money(r.rentRefund)) : ''}
            ${row(L('Deposit back', 'Depozita që kthehet'), money(r.depositRefund))}
            ${r.stillOwed ? row(L('Customer still owes', 'Klienti detyrohet ende'), `<span class="lz-bad">${money(r.stillOwed)}</span>`) : ''}
            ${row(r.toCustomer >= 0 ? L('Give the customer', 'I jepet klientit') : L('Customer pays', 'Klienti paguan'), money(Math.abs(r.toCustomer)), 'total')}
        </table>`;
    }

    // ------------------------------------------------------------ dialogs
    async function handoverDialog(l) {
        const errs = problems({ ...l, startAt: Date.now() }, { handover: true });
        if (errs.length) { toast(errs.map(x => T(x)).join(' '), true); openForm(l); return false; }
        const plan = l.plan || {};
        const ok = await modal({
            title: L(`Hand over ${l.machine?.name || ''}`, `Dorëzo ${l.machine?.name || ''}`), ok: L('Hand over', 'Dorëzo'), okClass: 'money',
            body: `<div class="lz-grid">
                <label class="lz-fld full">${L('Handover (date and time)', 'Dorëzimi (data dhe ora)')}<input type="datetime-local" id="h-at" value="${localInput(roundedNow())}"></label>
                <label class="lz-fld">${L('Rent paid now (€)', 'Qira e paguar tani (€)')}<input type="number" min="0" step="0.5" id="h-rent" value="${esc(plan.prepaid ?? rentAgreed(l))}"></label>
                <label class="lz-fld">${L('Paid by', 'Mënyra')}<select id="h-rm">${methodOptions(plan.prepaidMethod || 'cash')}</select></label>
                <label class="lz-fld">${L('Deposit received (€)', 'Depozita e marrë (€)')}<input type="number" min="0" step="1" id="h-dep" value="${esc(l.deposit ?? 0)}"></label>
                <label class="lz-fld">${L('Deposit by', 'Depozita me')}<select id="h-dm">${methodOptions(plan.depositMethod || 'cash')}</select></label>
                <label class="lz-fld full">${L('Fiscal invoice no. (optional)', 'Nr. i faturës tatimore (opsionale)')}<input type="text" id="h-rc" value="${esc(plan.receipt || '')}"></label></div>
                <p class="lz-muted lz-small">${L('The days count from this time. Print the agreement after this, so it shows it.', 'Ditët llogariten nga kjo orë. Printojeni kontratën pas kësaj, që ta tregojë.')}</p>`,
            validate: m => fromLocalInput(m.querySelector('#h-at').value) ? '' : L('Pick the date and time.', 'Zgjidhni datën dhe orën.')
        });
        if (!ok) return false;
        const at = fromLocalInput(ok.querySelector('#h-at').value), v = s => ok.querySelector(s).value;
        try {
            await store.addPayments(l.id, [
                { kind: 'rent', amount: round2(num(v('#h-rent'))), method: v('#h-rm'), receipt: v('#h-rc').trim(), at: ts(at) },
                { kind: 'deposit', amount: round2(num(v('#h-dep'))), method: v('#h-dm'), at: ts(at) }],
                `Makineria u dorëzua (${dateSq(at)} ${timeSq(at)})`,
                { status: 'active', startAt: ts(at), endAt: ts(at + totalDays(l) * DAY), deposit: round2(num(v('#h-dep'))) });
            toast(L('Handed over', 'U dorëzua'));
            return true;
        } catch (e) { failed(L('Couldn’t save', 'Nuk u ruajt'), e); return false; }
    }

    async function extendDialog(l) {
        const daily = num(l.dailyPrice);
        const ok = await modal({
            title: L('More days', 'Zgjat afatin'), ok: L('Extend', 'Zgjat'),
            body: `<div class="lz-grid">
                <label class="lz-fld">${L('Extra days', 'Ditë shtesë')}<input type="number" min="1" step="1" id="x-days" value="1"></label>
                <label class="lz-fld">${L('Paid now (€)', 'Paguar tani (€)')}<input type="number" min="0" step="0.5" id="x-paid" value="${daily}"></label>
                <label class="lz-fld">${L('Paid by', 'Mënyra')}<select id="x-m">${methodOptions('cash')}</select></label>
                <label class="lz-fld">${L('Fiscal invoice no.', 'Nr. i faturës')}<input type="text" id="x-rc"></label>
                <label class="lz-fld full">${L('How it was agreed', 'Si u ra dakord')}<input type="text" id="x-why" placeholder="${L('e.g. WhatsApp message 5 Dec', 'p.sh. mesazh WhatsApp më 5 dhjetor')}"></label></div>
                <p class="lz-info" id="x-due" style="margin:8px 0 0"></p>`,
            onOpen: m => {
                const upd = () => {
                    const d = Math.max(0, Math.round(num(m.querySelector('#x-days').value)));
                    m.querySelector('#x-due').innerHTML = `${L('New return', 'Kthimi i ri')}: <b>${esc(whenDay(dueAt(l) + d * DAY))}</b>`;
                };
                m.querySelector('#x-days').addEventListener('input', e => { m.querySelector('#x-paid').value = round2(Math.max(0, Math.round(num(e.target.value))) * daily); upd(); });
                upd();
            },
            validate: m => Math.round(num(m.querySelector('#x-days').value)) >= 1 ? '' : L('At least 1 day.', 'Të paktën 1 ditë.')
        });
        if (!ok) return false;
        const d = Math.round(num(ok.querySelector('#x-days').value)), newEnd = dueAt(l) + d * DAY;
        try {
            await store.extend(l.id, { days: d, why: ok.querySelector('#x-why').value.trim() },
                { kind: 'rent', amount: round2(num(ok.querySelector('#x-paid').value)), method: ok.querySelector('#x-m').value, receipt: ok.querySelector('#x-rc').value.trim() },
                newEnd, `Afati u zgjat me ${d} ditë; kthimi deri më ${dateSq(newEnd)} ${timeSq(newEnd)}`);
            toast(L('Extended', 'U zgjat'));
            return true;
        } catch (e) { failed(L('Couldn’t save', 'Nuk u ruajt'), e); return false; }
    }

    async function paymentDialog(l) {
        const ok = await modal({
            title: L('Record a payment', 'Regjistro pagesë'),
            body: `<div class="lz-grid">
                <label class="lz-fld full">${L('What', 'Çfarë')}<select id="p-kind">${Object.entries(PAYMENT_KINDS).map(([k, v]) => `<option value="${k}">${esc(T(v))}</option>`).join('')}</select></label>
                <label class="lz-fld">${L('Amount (€)', 'Shuma (€)')}<input type="number" min="0" step="0.5" id="p-amt"></label>
                <label class="lz-fld">${L('By', 'Mënyra')}<select id="p-m">${methodOptions('cash')}</select></label>
                <label class="lz-fld">${L('Fiscal invoice no.', 'Nr. i faturës')}<input type="text" id="p-rc"></label>
                <label class="lz-fld">${L('Note', 'Shënim')}<input type="text" id="p-note"></label></div>`,
            validate: m => num(m.querySelector('#p-amt').value) > 0 ? '' : L('Write the amount.', 'Shkruani shumën.')
        });
        if (!ok) return false;
        const kind = ok.querySelector('#p-kind').value, amount = round2(num(ok.querySelector('#p-amt').value));
        try {
            await store.addPayments(l.id, [{ kind, amount, method: ok.querySelector('#p-m').value, receipt: ok.querySelector('#p-rc').value.trim(), note: ok.querySelector('#p-note').value.trim() }],
                `${PAYMENT_KINDS[kind].sq}: ${eurSq(amount)}`);
            toast(L('Payment saved', 'Pagesa u ruajt'));
            return true;
        } catch (e) { failed(L('Couldn’t save', 'Nuk u ruajt'), e); return false; }
    }

    // ------------------------------------------------------------ return and settle
    function openReturn(l) {
        const r = l.return || {}, settleOnly = l.status === 'returned';
        const missingItems = r.missingItems || [];
        const missingNames = new Set(missingItems.map(m => m.name));
        const acc = (l.accessories || []).map(a => ({ ...a, back: !missingNames.has(a.name), charge: missingItems.find(m => m.name === a.name)?.value ?? a.value ?? '' }));
        const pending = [];
        const s = sheet({
            title: `${esc(l.leaseNo)} · ${settleOnly ? L('settle', 'llogaritja') : L('machine returned', 'kthimi i makinerisë')}`,
            sub: `${esc(customerName(l))} · ${esc(l.machine?.name || '')} · ${L('was due', 'afati')} ${esc(whenDay(dueAt(l)))}`,
            guard: true,
            body: `
            <div class="lz-sec"><h3>${L('Return', 'Kthimi')}</h3><div class="lz-grid">
                <label class="lz-fld">${L('Returned (date and time)', 'Kthyer (data dhe ora)')}<input type="datetime-local" name="at" value="${localInput(toMs(r.at) || roundedNow())}"></label>
                ${l.machine?.hourMeter || l.conditionOut?.hourMeter ? `<label class="lz-fld">${L('Hour meter', 'Numëruesi i orëve')}${l.conditionOut?.hourMeter ? ` <span class="lz-muted">(${L('was', 'ishte')} ${esc(l.conditionOut.hourMeter)})</span>` : ''}<input type="number" min="0" step="0.1" name="hourMeter" value="${esc(r.hourMeter ?? '')}"></label>` : ''}
                <label class="lz-fld">${L('Condition now', 'Gjendja tani')}<select name="grade">${gradeOptions(r.grade || l.conditionOut?.grade || 'good')}</select></label>
                <label class="lz-fld full">${L('What you found (checked in front of the customer)', 'Çfarë u konstatua (në prani të klientit)')}<textarea name="notes">${esc(r.notes || '')}</textarea></label>
            </div></div>
            <div class="lz-sec"><h3>${L('Accessories back', 'Aksesorët e kthyer')}</h3>
                ${acc.map((a, i) => `<div class="lz-acc" style="grid-template-columns:auto minmax(0,1fr) 110px"><input type="checkbox" data-back="${i}"${a.back ? ' checked' : ''}><span>${esc(a.name)} × ${esc(a.qty || 1)}</span>
                    <input type="number" min="0" step="0.5" data-charge="${i}" value="${esc(a.charge)}" placeholder="${L('Charge €', 'Vlera €')}" title="${L('Charged if missing (each)', 'Paguhet nëse mungon (për copë)')}"${a.back ? ' hidden' : ''}></div>`).join('') || `<p class="lz-muted lz-small" style="margin:0">${L('No accessories went with it.', 'Nuk u dorëzuan aksesorë.')}</p>`}
                <p class="lz-muted lz-small" style="margin:6px 0 0">${L('Untick what didn’t come back; its value is charged.', 'Hiqni shenjën te ato që nuk u kthyen; vlera e tyre llogaritet.')}</p></div>
            <div class="lz-sec"><h3>${L('Charges', 'Detyrime shtesë')}</h3><div class="lz-grid">
                <label class="lz-fld">${L('Damage, repair cost (€)', 'Dëmtime, kosto riparimi (€)')}<input type="number" min="0" step="0.5" name="damage" value="${esc(r.damage || '')}"></label>
                <label class="lz-fld">${L('What damage', 'Çfarë dëmtimi')}<input type="text" name="damageNote" value="${esc(r.damageNote || '')}"></label>
                <label class="lz-fld">${L('Cleaning (€)', 'Pastrim (€)')}<input type="number" min="0" step="0.5" name="cleaning" value="${esc(r.cleaning || '')}"></label>
                <label class="lz-fld">${L('Other (€)', 'Të tjera (€)')}<input type="number" min="0" step="0.5" name="other" value="${esc(r.other || '')}"></label>
                <label class="lz-fld full">${L('Other, what', 'Të tjera, çfarë')}<input type="text" name="otherNote" value="${esc(r.otherNote || '')}"></label>
            </div></div>
            ${settleOnly ? '' : `<div class="lz-sec"><h3>${L('Photos at return', 'Fotot në kthim')}</h3>${photoButtons('return')}<div class="lz-photos" id="lz-rp"></div></div>`}
            <div class="lz-sec"><h3>${L('Settlement', 'Llogaritja')}</h3><div id="lz-calc"></div>
                <div class="lz-grid" style="margin-top:10px">
                    <label class="lz-fld">${L('Money back to the customer by', 'Kthimi i parave me')}<select name="refundMethod">${methodOptions(r.refundMethod || 'cash')}</select></label>
                    <label class="lz-check" id="lz-paidrest" hidden style="align-self:end"><input type="checkbox" name="paidRest"><span>${L('Customer paid the rest now', 'Klienti e pagoi pjesën tjetër tani')}</span></label>
                </div></div>`,
            foot: `<span style="flex:1"></span><button class="lz-btn" type="button" data-cancel>${L('Cancel', 'Anulo')}</button>
                ${settleOnly ? '' : `<button class="lz-btn" type="button" data-save="later">${L('Save, settle later', 'Ruaj, llogarit më vonë')}</button>`}
                <button class="lz-btn money" type="button" data-save="settle">${L('Settle and close', 'Llogarit dhe mbyll')}</button>`
        });
        const B = s.body, q = n => B.querySelector(`[name="${n}"]`);
        const ret = () => ({
            at: fromLocalInput(q('at').value) || Date.now(), hourMeter: q('hourMeter')?.value.trim() || '', grade: q('grade').value, notes: q('notes').value.trim(),
            missing: acc.filter(a => !a.back).map(a => ({ name: a.name, qty: Math.max(1, Math.round(num(a.qty) || 1)), value: round2(num(a.charge)) })),
            damage: round2(num(q('damage').value)), damageNote: q('damageNote').value.trim(), cleaning: round2(num(q('cleaning').value)),
            other: round2(num(q('other').value)), otherNote: q('otherNote').value.trim(), refundMethod: q('refundMethod').value
        });
        const calc = () => {
            const x = ret(), st = { ...x, ...settlement(l, x) };
            B.querySelector('#lz-calc').innerHTML = settlementTable(l, st);
            B.querySelector('#lz-paidrest').hidden = !(st.stillOwed > 0);
            return st;
        };
        B.addEventListener('input', calc);
        B.querySelectorAll('[data-back]').forEach(x => x.addEventListener('change', () => { acc[x.dataset.back].back = x.checked; B.querySelector(`[data-charge="${x.dataset.back}"]`).hidden = x.checked; calc(); }));
        B.querySelectorAll('[data-charge]').forEach(x => x.addEventListener('input', () => { acc[x.dataset.charge].charge = x.value; }));
        calc();
        const drawPending = () => {
            const box = B.querySelector('#lz-rp'); if (!box) return;
            box.innerHTML = pending.map((ph, i) => `<div class="lz-thumb"><img src="${ph.dataUrl}" alt=""><button type="button" data-rm="${i}">✕</button></div>`).join('');
            box.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => { pending.splice(Number(b.dataset.rm), 1); drawPending(); }));
        };
        B.querySelectorAll('[data-photo]').forEach(inp => inp.addEventListener('change', async () => { pending.push(...await readPhotos(inp)); s.el.dataset.dirty = '1'; drawPending(); }));

        s.foot.querySelector('[data-cancel]').addEventListener('click', () => s.close());
        s.foot.querySelectorAll('[data-save]').forEach(btn => btn.addEventListener('click', async () => {
            const st = calc(), settle = btn.dataset.save === 'settle', paidRest = settle && st.stillOwed > 0 && q('paidRest').checked;
            if (settle) {
                const lines = [st.depositRefund > 0 && L(`deposit back ${money(st.depositRefund)}`, `kthehet depozita ${money(st.depositRefund)}`),
                    st.rentRefund > 0 && L(`unused rent back ${money(st.rentRefund)}`, `kthehet qiraja e papërdorur ${money(st.rentRefund)}`),
                    st.stillOwed > 0 && (paidRest ? L(`customer pays ${money(st.stillOwed)} now`, `klienti paguan tani ${money(st.stillOwed)}`) : L(`customer still owes ${money(st.stillOwed)} — the lease stays open until paid`, `klienti detyrohet ende ${money(st.stillOwed)} — qiraja mbetet e hapur deri në pagesë`))].filter(Boolean);
                if (!(await confirmBox(L('Settle this lease?', 'Të llogaritet qiraja?'), `${lines.length ? lines.map(esc).join('<br>') : L('Nothing to pay either way.', 'Asnjë pagesë nga asnjë palë.')}`, L('Settle', 'Llogarit'), 'money'))) return;
            }
            s.foot.querySelectorAll('button').forEach(b => { b.disabled = true; });
            try {
                const x = ret(), nowMs = Date.now();
                const closes = settle && (st.stillOwed <= 0 || paidRest);
                // missingItems: what didn't come back; missing: what they come to.
                const snapshot = { ...x, missingItems: x.missing, ...settlement(l, x), at: ts(x.at), stillOwed: paidRest ? 0 : st.stillOwed };
                const patch = { status: closes ? 'closed' : 'returned', return: snapshot };
                if (closes) Object.assign(patch, { settledAt: ts(nowMs), idPhotosDeleteAfter: store.idDeleteAfter(nowMs) });
                const payments = settle ? [
                    { kind: 'depositRefund', amount: st.depositRefund, method: x.refundMethod },
                    { kind: 'rentRefund', amount: st.rentRefund, method: x.refundMethod },
                    ...(paidRest ? [{ kind: 'charge', amount: st.stillOwed, method: x.refundMethod }] : [])] : [];
                const what = [settleOnly ? '' : `Makineria u kthye (${dateSq(x.at)} ${timeSq(x.at)}), ${st.chargedDays} ditë të llogaritura`,
                    settle ? `Llogaritja: depozita e kthyer ${eurSq(st.depositRefund)}${st.rentRefund ? `, qira e kthyer ${eurSq(st.rentRefund)}` : ''}${st.fromDeposit ? `, mbajtur nga depozita ${eurSq(st.fromDeposit)}` : ''}${st.stillOwed ? (paidRest ? `, paguar tani ${eurSq(st.stillOwed)}` : `, detyrim i mbetur ${eurSq(st.stillOwed)}`) : ''}` : ''].filter(Boolean).join('. ');
                await store.addPayments(l.id, payments, what, patch);
                for (let i = 0; i < pending.length; i++) await store.addPhoto(l.id, { kind: 'return', name: `${PHOTO_KINDS.return} ${i + 1}`, dataUrl: pending[i].dataUrl });
                toast(closes ? L('Lease closed', 'Qiraja u mbyll') : L('Return saved', 'Kthimi u ruajt'));
                s.close(true);
                await load({ quiet: true });
                openLease(l.id);
            } catch (e) { failed(L('Couldn’t save', 'Nuk u ruajt'), e); s.foot.querySelectorAll('button').forEach(b => { b.disabled = false; }); }
        }));
    }

    load().then(purge);
    return { reload: () => load(), newLease: () => openForm(), open: id => openLease(id) };
}

// For a host that wants to say where leases stand in its own menu.
export const leaseCounts = (leases, now = Date.now()) => ({
    out: leases.filter(l => l.status === 'active').length,
    late: leases.filter(l => phase(l, now) === 'late').length,
    dueToday: leases.filter(l => phase(l, now) === 'dueToday').length
});
export { GRACE, chargedDays, COMPANY };
