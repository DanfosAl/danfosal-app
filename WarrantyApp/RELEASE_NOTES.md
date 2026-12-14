# Danfos Garanci 1.3.0 — 14 December 2026

**Lësho garanci** without a receipt from the list now records the sale too (the machine was sold
before its EasyPOS receipt was printed: new items not in EasyPOS yet, or EasyPOS down):

- each machine gets a price box, filled in with the shop price when the machine is picked (Lek for
  products priced in Lek, at the day's rate); the review shows the sale, its total and what leaves stock;
- the sale is saved in Danfosal with the card, the machines leave stock, and it waits for its receipt;
  when the receipt is printed, Danfosal App makes them one sale (or asks, when it can't be sure);
- a receipt number typed on the card that Danfosal already has: the card goes with that sale instead;
- untick "Regjistro shitjen në Danfosal" for the card alone, as before.

`www/js/warrantysale.js` is a copy of `resources/app/www/app/warrantysale.js` (the main app's
`tests/warrantysale.test.mjs` fails while the copies differ).

# Danfos Garanci 1.2.0 — 3 December 2026

New page **Qiraja** (machines rented out by the day), the same screens as Danfosal's Service ›
Leases (`www/js/lease/` is a copy of `resources/app/www/app/lease/`; the main app's
`tests/lease.test.mjs` fails while the copies differ):

- rental machines with daily price, deposit, value if lost, accessories and hour meter;
- new lease for a private person or a company (NIPT + the person who signs and guarantees),
  personal number, ID document, address, phone; a returning customer fills in from the last lease;
- photos of the ID card and of the machine before handover (camera on a phone, files on a PC);
- handover, more days, payments, return (late days, unused days, missing accessories, damage,
  cleaning), settlement from the deposit, disputes; ID photos delete themselves 6 months after
  settling (never while disputed);
- "Printo kontratën" opens the A4 agreement in Albanian on danfosal-app.web.app in the browser.

# Danfos Garanci 1.1.0 — 13 September 2026

Implemented the approved dark concept in the installed Electron app: workspace
sidebar, floating warranty card, depth effects on service/machine/summary cards,
appearance controls, and automatic reduced-motion support. Local bundled fonts
and the new gold shield/warranty-card logo are included in the executable,
installer, application chrome and Windows shortcuts.

Added live service priorities, repair board, machine passports, appointment and
parts scheduling, intake notes/photos, repair costs and supplier reimbursement
tracking. Customer updates remain editable copyable drafts. The original
multi-machine issuing flow and shared Danfosal Firebase connection are retained.
All database edits receive a review/confirmation step. Concurrent field edits
are protected, and manual machines without serials retain their exact certificate
item through claims, completion and history.

Validation completed:

- Pure rules and per-item identity regression tests.
- Browser tests for all seven main views and compact layout.
- Issue/claim corrections, cancellation, duplicate prevention and conflicts.
- Service edits, repeated completion, compressed intake photos and photo count.
- Appearance persistence, pointer tilt, motion pause and reduced-motion support.
- Read-only live Electron check of all main views.
- Installed version 1.1.0 opens successfully and loads real records.
- All 36 packaged web assets plus main.js match the tested source byte for byte.
- QA fixtures, screenshots and backups are excluded from the application package.

Reinstalled successfully at:
`C:\Users\User\AppData\Local\Programs\Danfos Garanci\Danfos Garanci.exe`

Installer: `dist/Danfos Garanci Setup 1.1.0.exe`

SHA-256: `4ED0808105E45EA1864DC03CFA1CA6B66CB6175B1C46861DBEDBC4CE029CFDAA`

Source backup: `backups/before-modern-ui-20260910-133459`.
Pre-install local profile backup: `backups/profile-before-1.1.0-20260913`.
The previous 1.0.0 installer remains in dist. No production business records
were created or edited during verification.
