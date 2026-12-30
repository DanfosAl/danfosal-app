# 🏆 GOLDEN MANIFEST (REVISED)
## The Ultimate Source of Truth for Danfosal App

**Audit Date:** February 9, 2026  
**Auditor:** Senior Principal Software Architect & Lead Security Auditor  
**Application Version:** 1.4.14 (from 18 Nov 2026 every release bumps it: devices update themselves, Finding #78; phones from the 1.4.4 APK on, Finding #80)  
**Danfos Garanci Version:** 1.1.0 (separate Windows app; first installed September 13, 2026, last reinstalled October 7, 2026)  
**Verdict:** ✅ **PRODUCTION-READY & SECURED**  
**Last Updated:** October 9, 2026 — full audit of code, data, deployments and the shop PC, then the owner-only sign-in (Finding #64), the Danfos HQ audit (Finding #65) and HQ's briefing (Finding #66); see **CURRENT STATE** below, which wins wherever an older section disagrees  
**Overall Grade:** A- (Security: A- | Performance: A | Organization: A | Documentation: A+ | held back from A by Finding #4 — backups not actually scheduled)

> **Confirmed scope (Aug 24, 2026):** This app is used only by the owner (Kushtrim), on his own PC and his own phone (sideloaded APK) — it is **not distributed** to staff, customers, or the public, and it is **not connected to Albania's e-Fiscalization/tax system**. A separate app (linked to EasyPOS) is the official system of record for taxes. This app exists purely to track sales/data for the owner's own business decisions, because it's more data-rich than the official fiscal app. This supersedes the fiscal-compliance framing in `docs/archive/GOLDEN_MANIFEST_v1.md` — float-money precision, NIPT/IIC OCR validation, and confidence-gating are **not** legal-risk items for this app and should not be re-flagged as such.

---

## 🧭 CURRENT STATE (audited October 9, 2026; updated the same day after the sign-in release)

Checked on the day, not copied from earlier sections: the code in `main` (clean, pushed), the
live database (all 23 collections read), what is installed and published, and what runs on the shop
PC. Where an older section of this manifest says otherwise, this section is right; the stale
statements are listed at the end of it.

### What exists

| Part | State |
|---|---|
| **Danfosal App** (`resources/app`) | 1.4.1. Electron 37.10.3 (`^37.2.5`), electron-builder 24.13.3, Capacitor 6 (core 6.2.1, android 6.1.2), firebase-admin 12.7 (Node tools only), tesseract.js 5.1.1, pdf.js 3.11.174 (CDN). One codebase in `www/` for desktop, web and Android. |
| **Screens** (`www/*.html` + `www/app/*.js`) | Today (`index.html`) · Sell: All sales, New sale (till), Online orders, Instagram, Import invoice · Stock: Catalogue, Prices (Finding #75), Reorder, Link receipt items, Order list, Purchases, Receive delivery, Yearly plan, Website · Customers: Customers, Win back, Review names · Service: Repairs, Warranty cards · Money: Owed to you, You owe, Expenses, Next 30 days · Insights: Overview, Money, Stock, Customers, Instagram, Purchasing, Your apps (Finding #74) · Settings: General, Data health, Tools · print page `warranty-card.html`. The pre-September pages (business-intelligence.js, ai-agent.js, advanced-analytics.js, smart-inventory.js, invoice-ocr.js, ai-chatbot.js, the fiscal/store scanners, compiled Tailwind) are **gone**: the September redesign (Findings #25-#30) replaced them and Finding #30 retired them to quarantine (the repository cleanup is Finding #22). |
| **Modules** (`www/app`) | data.js (one meaning for every number), firebase.js, workspace.js/shell.js (frame, nav, Ctrl K), ui.js; today, sell (+ online, leads, importpdf, invoice-text, prepayment), stock (+ prices, pricing, orderlist, receive, purchases, purchasing, karcher-invoice, plan, planmodel), customers, service (+ warranty, warrantyreturn), money (+ payables), insights (+ dashboard, dashboard-data, charts), settings, autopilot-run, website. Plus `www/manual-pdf-processor.js` (invoice reader, shared with the tools) and `smart-inventory-scanner.js`. |
| **Desktop main process** | `main.js`: one window; IPC `check-for-updates`, `download-update`, `fetch-url`, `save-page-pdf`, `paper-autopilot-run` (→ `autopilot-runner.js`); preload exposes `electronAPI` and the bridge events in `api`. |
| **Danfos Garanci** (`WarrantyApp`) | 1.1.0, Electron 37.10.3. Issue certificates, register claims, repair board, machine passports, schedule. Same Firestore records (`warrantyCards`, `serviceTickets`, `counters`). Opens print pages on the website in the browser. |
| **Paper Autopilot** (`tools/paper-autopilot`) | Files Downloads into `E:\Danfos Papers`, reads purchase papers into `purchaseDocs`, adds new e-invoices (and prepayments) to Sales. Runs from the repo (no release needed). Findings #52-#56, #59, #61. |
| **EasyPOS pipeline** | Windows service `DanfosEasyPOSCapture` (automatic, running) captures till prints into `C:\Danfosal\Inbox\EasyPOS`; `easypos-ocr-bridge.js` (node, running since 5 Oct) turns them into `storeSales`/`returns`. 2,244 receipts processed; 0 bridge errors 2-9 Oct. |
| **Instagram orders** (since 19 Nov 2026) | Customer DMs → Meta app **Danfosal Orders** (its Instagram webhook) → the Python bot **instagram-chatbot** on Render (Free plan, private repo `DanfosAl/instagram-chatbot`) → `onlineOrders` + `instagramBotChats`, read by Sell › Online orders and Sell › Instagram. The two Meta webhooks that were changed (Danfosal Orders and DM AI), where they are and how to change them: **OPERATIONAL GUIDE › Instagram messages: the two Meta webhooks**. |
| **Access** | **Owner only** (Finding #64): one Firebase Auth account (email/password); `firestore.rules` allow that uid alone; Anonymous sign-in disabled. Signed in once on each: Danfosal App on the PC, Danfos Garanci, the phone, the browser (print pages), Danfos HQ - each remembers it until Sign out (Settings › General). A request without the sign-in is refused (403). Server keys (chatbot, webhook, EasyPOS bridge, Paper Autopilot) are not affected. |
| **Danfos HQ** | Separate desktop companion at **`E:\Danfos HQ\app`** (Findings #51, #65; never OneDrive): local server `127.0.0.1:17846` + Electron shell. Signs in with the owner's account; shows the newest orders and sales with Danfosal App's own status, open-order and warranty-card rules, and the current Danfosal App and Garanci inside its monitors (copies refreshed by `sync-apps.py` after each release). |
| **AI Commerce Manager** | Separate PHP panel on the website's hosting (danfosal.com) that edits the WooCommerce store with AI - products, prices, stock, orders, articles to WordPress, a monthly newsletter for Mailchimp - always plan → preview → confirm. 4.11.0 (Finding #73) links it to this app: a signed daily sync from the shop PC (`tools/website-sync`) compares the website with the shop, website price changes come here as proposals (Stock › Website), website orders become Online orders. Live: 4.11.0 since about 12 Oct 2026; the sync runs every morning on the shop PC. Source and package: `E:\AI Commerce` (not in this repository). |
| **Firebase project `danfosal-app`** | **Blaze plan since 6 Oct 2026** (Spark's 50k reads/day ran out on 5 Oct). Firestore, open only to the owner's account (Finding #64); Auth (email/password, owner only); Hosting `danfosal-app.web.app` keeping 10 versions; a Cloud Function for the Instagram chatbot. One app load reads ~2,600 documents; cost is cents a day. |

### Where it is installed (9 Oct 2026)

| Target | Version | Checked |
|---|---|---|
| Desktop, shop PC | build with the sign-in (3ac135d), installed 9 Oct 15:14 | installed `app.asar` = built `app.asar` (byte size); no anonymous sign-in left in it |
| Danfos Garanci, shop PC | build with the sign-in and the invoice-number fix (Finding #65), installed 9 Oct 16:03 | installed `app.asar` = built (byte size); contains both |
| Danfos HQ, shop PC | `E:\Danfos HQ\app`, app copies refreshed 9 Oct; Desktop shortcut and server moved there | its server answers from E: (`/api/health`); the open window moves on its next start |
| Website | = repo, published 9 Oct with the sign-in | 46 html/js/css files identical to the live site in the morning audit; the four sign-in files re-checked after publishing |
| Database rules | owner's uid only, deployed 9 Oct 15:21 | 403 without sign-in, for reading and writing |
| Android | debug-signed APK of 9 Oct 15:13 with the sign-in, sideloaded on the owner's phone | `android/app/build/outputs/apk/debug/app-debug.apk` |
| GitHub `DanfosAl/danfosal-app` (public) | `main`, pushed after every change | no customer data or security details in October commits (checked each push) |

**Updates are local.** `electron-updater` is wired to GitHub Releases, but no release has ever been
published, so "Check for updates" finds nothing; every desktop update is a local `npm run dist` +
silent install (procedure in the memory note on shipping, and Findings #54-#63). The Android OTA
manifest `update-manifest.json` (still says 1.2.0) is a leftover of the old Firebase Storage
updater and is not used. Version numbers agree everywhere else (package.json, build.gradle
versionName 1.4.1 / versionCode 14, app-version.json).

### What runs on the shop PC

| Item | Schedule / state |
|---|---|
| Task **Danfosal EasyPOS Watchdog** | every 30 min; restarts the bridge if it stopped (last run 9 Oct, OK) |
| Task **Danfosal Paper Autopilot** | Mondays 09:00 + at logon (once a week); last run 5 Oct OK, next 12 Oct. "Check Downloads now" runs it any day. |
| Service **DanfosEasyPOSCapture** | automatic, running |
| Startup **DanfosalStartup.lnk** | starts the pipeline at logon |
| Danfosal App | open on the PC, signed in; answers "Check Downloads now" requests from the phone |
| Danfos HQ | its local server (from `E:\Danfos HQ\app`) runs when started from the Desktop shortcut; signed in |

### The data (live, 9 Oct 2026)

`storeSales` 1,513 (EasyPOS 271, till 42, PDF invoices 9, 2025 import 1,191) · `products` 341 (268
in stock, 12,577 units; 0 negative) · `onlineOrders` 311 (Paid 307, Returned 3, Cancelled 1; last
28 Sep) · `customers` 154 (4 merged) · `returns` 19 · `warrantyCards` 13 (GAR-2026-0006 to -0019,
-0011 deleted as a duplicate (recorded), 1 cancelled, 11 active, all 12 months) · `serviceTickets`
2 (1 completed, 1 parts received) · `toOrder` 31 (nothing waiting) · `purchaseDocs` 168 ·
`purchaseReceipts` 1 · `salesImports` 4 · `autopilotRuns` 1 · `debtors` 6 (+8 invoices) ·
`creditors` 0 · `expenses` 5 · `recurringCosts` 1 · `predictions` 4 · `analytics_events` 6,866
(chatbot, active today) · `analytics` 3 · `counters` 2 (warrantyCertNo 2026/19, claimNo 2026/1) ·
`settings` 2 · `dataFixes` 4 · `stockCorrections` 1.

### Open items

1. **No automatic database backup** (Finding #4, still open). `scripts/maintenance/backup-firestore.ps1`
   exists but is not scheduled; `C:\Danfosal\Backups` holds only fix backups. Settings › Tools ›
   "Save everything" (JSON) is the only copy, and it is manual. Blaze now allows
   `firestore:export`.
2. **One security item is open** (an external endpoint); the credential in a script was removed on
   20 Nov 2026 (Finding #88). Access to the data itself is closed since 9 Oct (Finding #64: owner-only
   sign-in and rules). This repository is
   public, so their details are kept off it, in `SECURITY-OPEN.local.md` on the shop PC
   (`*.local.md` is git-ignored).
3. **Costs:** 28 products have no cost price and 4 no code; 43 sales have a line of unknown cost
   (11 in 2026), so their margin isn't counted.
4. **EasyPOS Failed folder:** the 3 debit notes the bridge treated as
   refunds and added stock for - left for the owner to check (Finding #58's note); don't reprocess.
5. **Open business items:** two prepayments (B 50 W, arrived 6 Oct, final invoice not issued yet)
   and a Blancus 230 (not in the catalogue); a third prepayment deliberately not in Sales (Finding #61).
   The K7 repair is open with parts received; its card GAR-2026-0019 ran to 06/09/2026, the Kärcher
   claim was filed within it.
6. **Housekeeping:** three leftover git worktrees in `.claude/worktrees` (92 MB; one holds an unmerged
   security fix); quarantine folders on E: (`DanfosalApp_QUARANTINE_2026-09-14` is 3.2 GB, plus 09-21 and
   09-22) can go once the owner is sure; `update-manifest.json` is stale.

### Older statements this replaces

- **Users:** the owner alone, on his PC and phone (the Executive Summary's "staff" is wrong).
- **Architecture diagram and Frontend table:** the files and the compiled Tailwind/FontAwesome/AI
  chatbot they name no longer exist (see "What exists").
- **Update mechanism:** no GitHub Releases are published and the Android Storage OTA is unused (see
  "Where it is installed").
- **Operational guide › How to Deploy Updates / Build & Deployment › Android:** the real procedure is
  local `npm run dist` + silent install from PowerShell, `firebase deploy --only hosting` (login
  expires daily), `npx cap sync android` + `gradlew assembleDebug` for the sideloaded APK.
- **Operational guide › Daily Backups:** written as if done; it isn't (open item 1).
- **Future Roadmap's "Firebase Blaze plan: ~$50-100/month":** real use costs cents a day.

---

## 📋 EXECUTIVE SUMMARY

### What This Application Does
Danfosal App is an **internal business intelligence and operations dashboard** for Danfos Sh.P.K., an Albanian retail/wholesale business. This is a **private workflow automation tool** - NOT a fiscal device, NOT connected to tax authorities, and NOT used for official tax filings.

**Core Functions:**
- **Internal Order Management:** Track online orders (Instagram/WhatsApp), in-store sales, supplier invoices
- **Inventory Tracking:** Real-time stock monitoring with reorder alerts
- **Business Intelligence:** AI-powered demand forecasting, sales analytics, anomaly detection
- **OCR Automation:** Quick data entry via invoice scanning (estimation/speed tool)
- **Multi-Platform Access:** Windows Desktop (Electron), Android mobile (Capacitor), Web PWA
- **Warranty & Service Workspace:** Separate Danfos Garanci Windows app for certificates, claims, machine histories, scheduling, parts, intake photos and repair costs; uses the same Firebase records (Finding #19).

### The Problem It Solves
Small retail operations struggle with:
1. **Manual data entry** - Hours spent typing product/invoice information
2. **Scattered information** - WhatsApp messages, paper notes, spreadsheets in different places
3. **No visibility** - Can't quickly see inventory levels or sales trends
4. **Instagram order chaos** - External Instagram ordering app needs to sync with internal systems

**Target Users:** Danfos Sh.P.K. staff (warehouse workers, sales team, management) - **internal use only**.

**Legal Context:** This app does NOT interface with Albania's e-Fiscalization system. All fiscal compliance happens through separate, government-approved devices/software. This is purely for internal estimation and workflow optimization.

### Critical Assessment
**Architectural Achievement:** Successfully maintains a unified codebase (`www/`) across three platforms with working OCR integration and Instagram sync.

**Security Posture:** ✅ **SECURED** (January 8, 2026) - Firebase Firestore now requires authentication (`if request.auth != null`). Anonymous auth implemented across all 26 files. External access blocked while maintaining full internal functionality.

**Precision Philosophy:** Mathematical precision is **acceptable at "good enough" levels**. Small rounding errors (€0.01 discrepancies) are tolerable since this is for internal estimates, not official accounting.

**Workflow Priority:** Speed > Precision. OCR/AI auto-save features are intentional - manual review would slow down operations.

**Code Quality:** Functional monolithic architecture. Works reliably for single-organization use. Recent optimizations eliminated 300+ redundant Firestore queries.

**Recent Fixes:**
- **Jan 8, 2026:** Authentication race conditions resolved, invalid date handling fixed, Smart Dashboard performance optimized, API key discrepancies corrected across 10+ files.
- **Feb 8, 2026:** Customer Loyalty Dashboard field name fix (customerName → clientName), EasyPOS OCR Bridge system fully documented, complete build processes documented, startup automation configured.
- **Feb 9, 2026:** 
  - **Morning:** Online order matching bug fixed in easypos-ocr-bridge.js (line 768: customerName → clientName), added 'Ordered' status to matching criteria, prevents duplicate walk-in sales for online orders. See: ONLINE_ORDER_MATCHING_FIX.md
  - **Afternoon:** Complete return/cancellation detection system implemented:
- **Apr 16, 2026:**
  - **receipt-listener.js created:** Missing IPC listener file was referenced in index.html but never existed, causing `ERR_FILE_NOT_FOUND` on every launch. Created with listeners for all preload bridge events (new-sale, new-sale-offline, order-fulfilled, sync-completed, parse-failed, sale-detected-graphics), re-dispatched as DOM CustomEvents.
  - **PDF.js added to index.html:** AI Chatbot PDF processing failed with "PDF library not loaded" because pdf.js (3.11.174) was never loaded in index.html. Added script tag + worker config matching other pages (store-sales.html, albanian-invoice-scanner.html).
  - **DevTools auto-open removed from main.js:** `mainWindow.webContents.openDevTools()` was left in production code, causing DevTools to open on every app launch. Removed.
    - Albanian credit note detection (NOTE KREDITI, KORRIGJUESE keywords)
    - Negative value extraction (-€X, -1 cope) with regex fixes
    - 3-strategy transaction matching (invoice → direct → customer+amount fallback)
    - Online order AND in-store sale return handling
    - Automatic stock return with Math.abs() conversion
    - "Veprim Arke" daily start marker filtering
    - Test case: a real customer's credit note (a one-item return) successfully processed

**New in v3.0 (Feb 8-9, 2026):** 
- Complete EasyPOS OCR Bridge integration system documented including Windows Service print capture, Node.js OCR processing, Firebase data storage, startup automation, and build processes for both Android APK and Windows installer.
- Advanced return/cancellation detection system with Albanian credit note support, negative value extraction, multi-strategy transaction matching, automatic stock returns, and both online order + in-store sale handling.

---

## 🏗️ ARCHITECTURAL BLUEPRINT

```mermaid
graph TB
    subgraph "User Interfaces"
        A1[Windows Desktop<br/>Electron 37.2.5]
        A2[Android Mobile<br/>Capacitor 6.1.2]
        A3[Web Browser<br/>PWA]
    end

    subgraph "Shared Application Layer"
        B[www/ Directory<br/>Vanilla JavaScript]
        B --> B1[business-intelligence.js<br/>1678 LOC - Analytics]
        B --> B2[🔒 invoice-ocr.js<br/>BLACK BOX - NO MODIFICATIONS]
        B --> B3[ai-agent.js<br/>1130 LOC - Conversational AI]
        B --> B4[advanced-analytics.js<br/>Reporting Engine]
        B --> B5[smart-inventory.js<br/>Stock Management]
    end

    subgraph "External Integrations - BLACK BOX"
        F[🔒 Instagram Order App<br/>IMMUTABLE CONNECTION]
    end

    subgraph "Data Layer - Firebase"
        C1[(Cloud Firestore<br/>✅ AUTH REQUIRED<br/>Anonymous Sign-In)]
        C2[Firebase Storage<br/>Update Manifests]
        C3[Firebase Hosting<br/>Web Deployment]
        C4[Firebase Auth<br/>Anonymous Provider]
    end

    subgraph "Update Mechanism"
        D1[electron-updater<br/>GitHub Releases]
        D2[Custom Android OTA<br/>Firebase Storage]
        D3[Service Worker<br/>Cache-Busting]
    end

    A1 --> B
    A2 --> B
    A3 --> B
    
    F -.Orders Feed.-> C1
    
    B --> C1
    B --> C2
    
    A1 -.Updates.-> D1
    A2 -.Updates.-> D2
    A3 -.Updates.-> D3
    
    style C1 fill:#44cc44,stroke:#006600,stroke-width:3px
    style B2 fill:#4444ff,stroke:#0000cc,stroke-width:3px
    style F fill:#4444ff,stroke:#0000cc,stroke-width:3px
```

### Architecture Constraints

#### **🔒 BLACK BOX COMPONENTS (IMMUTABLE ZONES)**

These components are **off-limits for analysis, refactoring, or modification**:

1. **OCR Scanning System**
   - **Files:** `invoice-ocr.js`, `fiscal-invoice-scanner.js`, `store-invoice-scanner.js`
   - **Status:** Working as designed
   - **Rationale:** Speed-optimized workflow tool. Auto-save behavior is intentional.
   - **Rule:** Do NOT add validation layers, confidence thresholds, or review UIs.

2. **Instagram Integration**
   - **External System:** Instagram Order App (separate codebase)
   - **Connection Point:** Unknown (proprietary integration)
   - **Status:** Functional data feed
   - **Rule:** Do NOT analyze, modify, or "improve" this integration.

**Why These Are Immutable:**
- They work reliably in production
- Changing them would disrupt established workflows
- Staff are trained on current behavior
- Speed is more valuable than theoretical "correctness"

---

## 🔧 THE TECH STACK

### Frontend Layer
| Technology | Version | Usage | Notes |
|------------|---------|-------|-------|
| **Vanilla JavaScript** | ES6+ | Core application logic | No framework dependency |
| **Tailwind CSS** | 3.4.19, compiled locally | UI styling | ✅ Compiled build (Aug 24, 2026) — no longer the CDN. 7 separate builds in `www/css/tailwind-*.css`, one per distinct page config (6 pages have their own custom color/font theme; 22 plain pages share `tailwind-default.css`). Run `npm run build:css` after adding new Tailwind classes anywhere — the compiled CSS only contains classes that existed at build time, unlike the old CDN's live JIT. See Finding #10. |
| **Firebase SDK** | 11.6.1 (CDN) | Backend services | Mixed versions (10.7.1 - 11.6.1) — still true, not addressed |
| **Tesseract.js** | Latest | OCR (Black Box) | ⚠️ No modifications permitted |
| **SortableJS** | Latest | Drag-and-drop UI | Loaded via CDN |
| **Material Symbols Outlined** | Variable font (CDN) | Icons | Standardized as of Aug 24, 2026 across pages that previously mixed 3 different Material icon font families. Font `<link>` added to 17 pages that had icon spans but no icon font loaded at all — see Finding #10. |
| **FontAwesome** | 6.x | Icons | Loaded via CDN — used specifically by the AI Chatbot widget (`ai-chatbot.js`) for its robot/close/send icons. Do not remove without checking chatbot usage first. |

### Desktop Platform (Windows)
| Technology | Version | Purpose |
|------------|---------|---------|
| **Electron** | 37.2.5 | Native Windows wrapper |
| **electron-updater** | 6.6.2 | Auto-update via GitHub Releases |
| **electron-builder** | 24.13.3 | NSIS installer creation |

### Mobile Platform (Android)
| Technology | Version | Purpose |
|------------|---------|---------|
| **Capacitor** | 6.1.2 | Native Android bridge |
| **Gradle** | 8.x | Build system |
| **Minimum SDK** | 22 (Android 5.1) | Minimum version |
| **Target SDK** | 34 (Android 14) | Target version |

### Backend Services
| Service | Usage | Security Status |
|---------|-------|-----------------|
| **Cloud Firestore** | Primary database | ✅ Owner's account only (`request.auth.uid` = the owner's), email/password sign-in once per device (Finding #64) |
| **Firebase Storage** | Update manifests | Public bucket |
| **Firebase Hosting** | Web hosting | `danfosal-app.web.app` |
| **Firebase Auth** | Email/Password | One account, the owner's (Finding #64); anonymous sign-in retired |

---

## 📊 DATA DICTIONARY

**Read from the database on 24 Sep 2026; storeSales, warrantyCards, serviceTickets, purchaseDocs and salesImports recounted 9 Oct 2026** (`scratchpad/schema.cjs` lists every collection and the
fields its documents actually carry, with how often). The previous version of this section
described four collections with field names - `costPrice`, `salePrice`, `receiptNumber` - that the
app had stopped using; what follows is what is really there. Where a field is optional the share of
documents carrying it is given, because that is usually the story: `receiptNames` on 6 of 340
products is the linking work still to do, not an unused feature.

**The meaning of these numbers lives in one file**, `www/app/data.js`: VAT convention, what counts
as revenue, what a customer is, what a refund does. Screens read those definitions rather than
computing their own, which is what ended the era of one app showing three different customer counts.

### What the app reads

| Collection | Docs | What it is |
|---|---|---|
| `storeSales` | 1,513 | Every sale over the counter: EasyPOS receipts, PDF invoices, till sales, and the 2025 import. A prepayment invoice carries `prepayment {status open/settled, productName, settledBy}` and lines `isPrepayment`; a final invoice `prepaid [...]` and a deduction line `isPrepaymentDeduction` with a negative `netCost` - Finding #61 |
| `onlineOrders` | 310 | Instagram and WhatsApp orders |
| `products` | 340 | The catalogue |
| `customers` | 144 | Customer profiles (a buyer without one still counts as a customer - see `customerDirectory`) |
| `returns` | 19 | Refunds and cancellations read off credit notes |
| `warrantyCards` | 13 | Certificates, shared with Danfos Garanci: `certNo` (counters/warrantyCertNo), `purchaseDate`, `warrantyUntil` = purchase + 12 months (`partsMonths`/`labourMonths` 12), `repairs [{date, description "U ndërrua: …", ticketId}]` - Findings #60, #62, #63 |
| `serviceTickets` | 2 | Repairs, shared with Danfos Garanci. Status `parts_received` ("Pjesët mbërritën") between waiting for parts and completed; `parts [{name, quantity, status, expectedOn}]`, `supplierClaimNos` (Kärcher claims) - Finding #60 |
| `debtors` + `debtors/{id}/invoices` | 6 | What customers owe |
| `creditors` + subcollections | 0 | What the shop owes suppliers - empty today, the screen still works |
| `expenses` | 5 | One-off costs, by date |
| `recurringCosts` | 1 | What the shop costs every month, entered once (Finding #47) |
| `predictions` | 4 | Yearly purchase plans; v2 documents are the ones the new plan reads |
| `toOrder` | 24 | The order list |
| `purchaseDocs` | 168 | What each purchasing paper says (Kärcher orders, invoices, credit notes, statement; customs; supplier payments), written by the Paper Autopilot - Finding #53 |
| `autopilotRuns` | 1 | "Check Downloads now" requests from the phone, answered by the desktop app on the shop PC - Finding #54 |
| `salesImports` | 4 | What became of each new e-invoice in the archive: added to Sales, waiting for a look in Sell › Import invoice, already a sale, or dismissed - Finding #56 |
| `purchaseReceipts` | 1 | Deliveries received but not put in stock: warranty replacements handed to the customer, keyed by Kärcher invoice number - Finding #59 |
| `stockCorrections` | 1 | The 14 Sep stock reconciliation |
| `dataFixes` | 3 | Reversible data corrections, each with its backup file |
| `settings` | 2 | `receiptNames.services`, `customerReview.notSame` - the owner's own decisions |
| `analytics_events` | 6,777 | The Instagram chatbot's log - the source of Sell › Instagram |
| `analytics` | 3 | Aggregates written by the chatbot side, **not by this app** (see Finding #41) |
| `counters` | 2 | Certificate and claim numbering for Garanci |

### The fields that carry meaning

#### `storeSales`
```
items[] {name, quantity, price, cost, netCost?, productId?, code?, serialNumber?, isService?}
total            what the customer paid, VAT included
subtotal?        the printed net figure when there is one (2 of 400 sampled)
timestamp        Timestamp, or a number on imported rows; `date` on the 2025 import
clientName       the buyer; `customerName` on imported rows
type             'easypos' | 'store' | absent; `source` says 'imported' or 'Manual PDF ...'
easypos {invoiceNumber, invoiceDate, currency, customerNIPT, captureJobId, source}
isReturn         98 old imported rows that are NOT the `returns` collection (Finding #37)
status           'Returned' once a credit note is matched to it
customerPhone?   asked for at the till when the customer has no number (Finding #40)
itemsRepairedAt? the 24 Sep repair of lines the parser had dropped (Finding #43)
```
`cost` is VAT-inclusive, `netCost` is net - `lineNetCost()` is the only place that decides.

#### `products`
```
name, code, producer
price            selling price, VAT included
cost             purchase price, VAT included;  baseCost = the same net
stock            336 of 340 carry it
receiptNames[]   till spellings the owner has linked to this product (6 of 340)
costSource, costCheckedAt   set by the 22 Sep correction from the Karcher invoices (81 products)
batches[], lastRestockDate  deliveries booked in through Receive
stockNote?, priceNote?      why a figure was corrected by hand (Finding #43, #44)
```

#### `returns` (a refund, read off a credit note)
```
type 'return'|'cancellation', reason, invoiceNumber, invoiceDate, customerName
invoiceNumber    the corrective invoice's own number, not the sale's (read as "te" until 5 Oct, corrected 6 Oct; Finding #58)
total            the positive amount refunded, VAT included
items[] {itemName, quantity (negative), pricePerUnit, lineTotal, unit?, printedLineTotal?}
timestamp
linkedSaleId?    the sale it reverses, when the match is unambiguous (Finding #47b)
warrantyHandledAt?, warrantyCardId?   once the certificate has been settled (Finding #49)
itemsRepairedAt? lines recovered on 23 Sep
```

#### `warrantyCards`
```
certNo, customerName, items[] {name, serialNumber, modelCode?}
saleId, saleType, invoiceNumber, location
createdAt        **the issue date - never changed, including when a machine is taken off**
purchaseDate?, warrantyUntil?, partsMonths?, labourMonths?   (Garanci sets these)
removedItems[]?  {name, serialNumber, reason, removedAt} - what a cancelled invoice took off
cancelledAt?, cancelReason?   nothing left to cover
```

#### `onlineOrders`
```
clientName/customerName, telephone/phoneNumber, address/deliveryAddress
items[] {name, quantity, price, id?}
price/total, shippingFee?, status, source, timestamp/orderDate
stockDeducted?   only orders that took stock give it back when cancelled (7 of 310)
activityLog[]?   status history
```

#### `recurringCosts`
```
description, amount, category, fromMonth 'YYYY-MM', toMonth 'YYYY-MM'|null, createdAt
```

#### `purchaseDocs` (id = first 20 hex of the file's SHA-256; written only by tools/paper-autopilot)
```
kind             'order' | 'invoice' | 'creditNote' | 'payment' | 'customs' | 'statement'
file, sha256, syncedAt       where the paper is under E:\Danfos Papers
order            orderNo, source 'proforma'|'confirmation'|'warranty', date, total, cashDiscountPct/Total, items[]
                 (warranty: claimType, machine {code, name, serial}, damage, claimValue = labour credited)
invoice          invoiceNo, date, net, orderNos[], deliveryNotes[], paymentTerms,
                 items[] {code, name, qty, unitCost, total, origin, tariff, preference 'EU'|'none', serials[]}
creditNote       number, date, orderNo, amount, refInvoices[], reason
payment          date, amount, currency, beneficiary, details, refs[] (order/invoice numbers named), partial[], bankRef
customs          number, date, exporter, invoiceTotal, rate, taxes {DOG, TVS, ...} in ALL, vatAll, dutyAll, extraAll
statement        date, openTotal, lines[] {type RV|DZ|GV|AB, docNo, orderNo, date, amount, clearingDate}
```
`toOrder` lines made from an order also carry `orderNo, code, orderSource, productId`; a purchase
record booked from Purchases (`products.batches[]`) also carries `invoiceCost, extraCost, orderNo,
customs` beside its landed `cost`.
A cost that stops gets `toMonth` rather than being deleted, so past months keep counting it.

#### `leaseFleet` (machines kept for renting; Finding #92)
```
name, code, productId?, serialNumber
dailyPrice, deposit, replacementValue     euro; replacementValue = what is paid if the machine is lost
accessories[]    {name, qty, value}       value = what a missing one is charged at
hourMeter        bool;  status 'available' | 'service' | 'retired';  notes
```
#### `leases` (one agreement; `leases/{id}/photos` {kind 'id'|'out'|'return'|'signed', name, dataUrl, createdAt})
```
leaseNo          QRA-YYYY-NNNN (counters/leaseNo, shared by both apps)
status           'draft' | 'active' | 'returned' (back, not settled) | 'closed' | 'cancelled';  disputed
customerType     'person' | 'company';  company {name, nipt, address, phone, email}
person           {firstName, lastName, fatherName, personalNo, idType 'id'|'passport', idNumber, idExpiry,
                  birthDate, address, city, phone, email, role}  - for a company: the signer and guarantor
machine          {fleetId, name, code, serialNumber, replacementValue, hourMeter};  accessories[] {name, qty, value}
conditionOut     {grade, hourMeter, notes, tested, instructed, manual}
startAt, days, extensions[] {at, days, note}, endAt, dailyPrice, deposit, plan {prepaid, methods, receipt} (drafts)
payments[]       {kind 'rent'|'deposit'|'charge'|'rentRefund'|'depositRefund', amount, method, receipt, note, at, app}
return           {at, hourMeter, grade, notes, missingItems[], damage, cleaning, other, ...the settlement:
                  chargedDays, extraDays, unusedDays, rentDue, charges, fromDeposit, depositRefund, rentRefund, stillOwed}
settledAt, idPhotosDeleteAfter (settled + 6 months), idPhotosDeletedAt, timeline[] {at, text, app}, createdIn
```

**Data philosophy** (unchanged, and still right for this app): denormalisation is deliberate, there
are no foreign keys, and small rounding differences are acceptable - this is the shop's own record,
not the fiscal one, which lives in EasyPOS.

---

## 🚨 CRITICAL FINDINGS REPORT

### 🔴 **CRITICAL SEVERITY**

#### **1. SECURITY VULNERABILITY: PUBLIC DATABASE ACCESS** — ✅ **RESOLVED (Jan 8, 2026)**
**File:** `firestore.rules` (Line 6) — historical finding, kept for audit trail. Current rule is `allow read, write: if request.auth != null;`, confirmed still in place as of Aug 24, 2026.  
**Issue:**
```javascript
allow read, write: if true;  // Anyone can read/write EVERYTHING
```

**Impact:**
While this is internal business data (not customer PII or financial secrets), the database is vulnerable to:
- **Malicious deletion** - Any internet user can wipe the entire database
- **Data corruption** - Competitors could insert fake orders/inventory data
- **Service disruption** - Quota exhaustion attacks

**Why This Matters:**
Even though this is "just internal data," losing months of order history, inventory tracking, and supplier invoices would cripple operations. Recovery from backups (if they exist) takes hours/days.

**Remediation:**
```javascript
// firestore.rules - MINIMUM FIX
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Require ANY authentication (even anonymous)
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

**Why This Works for Internal Use:**
- App already uses `signInAnonymously()` (Line 1039 in index.html)
- Only authenticated app instances can access data
- External attackers blocked (they don't have auth tokens)
- No impact on workflow speed or user experience

**Estimated Fix Time:** 5 minutes  
**Business Risk:** Total data loss, operational shutdown

---

### 🟠 **HIGH SEVERITY**

#### **2. REPOSITORY BLOAT: 2GB+ OF UNUSED BUILD ARTIFACTS** — ✅ **RESOLVED** (confirmed `resources/app/java/` no longer exists, Aug 24, 2026)
**Files:**
- `java/jdk-11.0.2/` (~800MB)
- `java/jdk-17/` (~800MB)
- `java/jdk-17.0.8+7/` (~800MB)
- `*.zip` files (openjdk, android-sdk)

**Analysis:**
These are **accidental commits** from Android development. Capacitor/Gradle use the system's JDK, not these embedded files.

**Impact:**
- **Installer bloat:** Windows .exe is 2GB+ larger than necessary
- **Update bandwidth:** Users download unnecessary files
- **Git clone time:** New developers wait 10+ minutes
- **Storage costs:** GitHub LFS or repository size limits

**Remediation:**
See "Maintenance Commands" section below.

**Estimated Fix Time:** 10 minutes  
**Business Impact:** Faster updates, reduced hosting costs

---

### 🟡 **MEDIUM SEVERITY**

#### **3. MIXED FIREBASE SDK VERSIONS**
**Issue:** Different HTML files load different Firebase versions (10.7.1, 10.8.0, 11.6.1).

**Impact:**
- Potential API incompatibilities
- Larger cache footprint
- Harder debugging

**Recommendation:**
Standardize on version 11.6.1 across all files. Not urgent since everything works, but good housekeeping.

**Estimated Fix Time:** 1 hour  

---

#### **4. NO AUTOMATED BACKUPS** — ⚠️ **STILL OPEN** (corrected Aug 24, 2026 — do not trust the "COMPLETED" status claimed elsewhere in earlier revisions of this doc)
**Issue:** `resources/app/backup-firestore.ps1` exists on disk, but checking Windows Task Scheduler on Aug 24, 2026 (`schtasks /query`) found **no scheduled task registered for it or anything backup-related**. The script is not actually running automatically. This was previously marked "✅ COMPLETED" in this manifest based on the script existing, not on verifying it runs — that was wrong.

**Impact:**
If Finding #1's protection is ever bypassed (or you simply want history if you fat-finger a delete), there is currently no automated recovery path — only whatever you'd export manually.

**Recommendation:**
Actually register the scheduled task, e.g.:
```powershell
$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-File `"E:\DanfosalApp\resources\app\backup-firestore.ps1`""
$trigger = New-ScheduledTaskTrigger -Daily -At 2am
Register-ScheduledTask -TaskName "DanfosalFirestoreBackup" -Action $action -Trigger $trigger
```
Then re-verify with `schtasks /query` that it shows up before trusting this finding as resolved again.

**Estimated Fix Time:** 10 minutes  
**Business Risk:** Losing sales/customer history you rely on for business decisions, with no way to recover it

---

#### **5. FIREBASE ADMIN KEY BUNDLED INTO WINDOWS INSTALLER** — ✅ **RESOLVED (Aug 24, 2026)**
**File:** `resources/app/package.json` → `build.extraResources`

**Issue:** The electron-builder config copied the real `serviceAccountKey.json` (Firebase Admin credential — bypasses all Firestore rules) into every packaged `.exe`. Verified that neither `main.js` nor `export-pdf.js` (the only files that run inside the packaged app) ever read this file — only the standalone `easypos-ocr-bridge.js` process and the one-off maintenance scripts need it, and they read it directly from the source folder.

**Fix:** Removed the `extraResources` block. The key itself was not deleted or rotated (not needed for this internal single-user app), but it no longer ships inside build artifacts going forward. Note: any installer built *before* Aug 24, 2026 still has the old key baked in.

---

#### **6. VERSION NUMBER DRIFT ACROSS BUILD FILES** — ✅ **RESOLVED (Aug 24, 2026)**
**Files:** `package.json` (was 1.4.1), `android/app/build.gradle` versionName (was 1.4.0), `desktop-package.json` (was 1.3.1, unused/dead file, not referenced by any build config)

**Fix:** All three now read `1.4.1`. `android/app/build.gradle`'s `versionCode` (14) was intentionally left untouched — it's Android's monotonic install-ordering counter and only needs to increase on the next real Android build, not as part of a metadata cleanup.

---

### 🟢 **LOW SEVERITY** (Code Quality Issues)

#### **7. MONOLITHIC HTML FILES**
**Example:** `index.html` (1617 lines)

**Assessment:** This is fine for internal tools. Refactoring to a framework (React/Vue) would add complexity without significant benefit for a single-organization app.

**Recommendation:** Leave as-is unless team grows significantly.

---

#### **8. NO AUTOMATED TESTS**
**Issue:** No test suite found.

**Assessment:** For internal tools with known workflows, manual testing is often sufficient. The cost of writing tests may exceed the benefit.

**Recommendation:** Add tests only if bugs become frequent.

---

#### **9. REPO CLUTTER: ONE-OFF SCRIPTS, STRAY APK, HARDCODED KEYSTORE PASSWORD** — 🟢 **OPEN, not fixed (low priority); the keystore password part was fixed 20 Nov 2026 (Finding #88)**
**Found Aug 24, 2026:**
- ~27 customer-named one-off maintenance scripts live permanently in `resources/app/` root (`fix-<customer>-order.js`, `cleanup-<customer>.js`, `check-return-details.js`, etc.) — not shipped in builds, but clutter the working tree.
- A stray duplicate APK sits in the repo root (`Danfosal-App-v1.4.0-DATA-FIXED-2026-02-08_1921 - Copy.apk`, ~3.5MB, untracked).
- `sign-android-app.ps1` hardcoded the Android release keystore password. **Removed 20 Nov 2026 (Finding #88):** the script now asks for it.

**Assessment:** None of this is dangerous for a single-user internal app, but it's worth a cleanup pass eventually — mainly so future AI-agent sessions working in this repo don't get confused by dead scripts or accidentally touch the wrong file.

**Recommendation:** Move one-off scripts to a `scripts/adhoc/` subfolder or delete once done; remove the stray APK; leave the keystore password alone unless re-generating the keystore (changing it now would just mean remembering a new password for no real security gain on a personal device). *Superseded 20 Nov 2026: GitGuardian flagged the password as public - see Finding #88.*

---

#### **10. UI/UX AUDIT: TAILWIND CDN + FRAGMENTED ICON SYSTEM** — ✅ **RESOLVED (Aug 24, 2026)**
**Issue:** Full UI/UX audit found: (a) every page loaded Tailwind live from `cdn.tailwindcss.com`, recompiling in-browser on every page load with no offline fallback — confirmed via console warning "should not be used in production"; (b) icons were split across 4 unrelated systems — raw emoji, "Material Symbols Outlined", "Material Icons Round", and "Material Icons Outlined" — with 17 pages that used Material icon spans but had **no icon font loaded at all** (would have rendered as broken plain text, e.g. `inventory_2`, if the CDN version's icons were ever tested standalone); (c) the Products page back button was hardcoded to `store-sales.html` regardless of origin; (d) the low-stock badge threshold ignored each product's own `minStock` field.

**Fix:**
- Compiled Tailwind locally across all 28 pages that used it — see Tech Stack table above. **Critical constraint respected:** 6 pages turned out to have completely different, conflicting color palettes under the same class names (e.g. `primary` is indigo on Products, violet on Online Orders, bright green `#2bee79` on the POS screen) — each got its own dedicated compiled build using its *own* original config, rather than one merged config that would have silently repainted most pages the wrong color.
- Added the missing Material Symbols font `<link>` to 17 pages, then converted ~150 emoji instances to Material Symbols icons — but **only** where the emoji sat in true static HTML markup. Left untouched: anything inside `alert()`, `.textContent`, `<option>` labels, `<title>` tags, or placeholder attributes, since those render as plain text — an icon `<span>` there would show literal tag text to the user instead of an icon.
- **Explicitly not touched, per direct instruction:** `invoice-ocr.js`, `fiscal-invoice-scanner.js`, `store-invoice-scanner.js`, the four scanner-flavored pages (`albanian-invoice-scanner.html`, `invoice-scanner.html`, `smart-inventory-scanner.html`, `debug-ocr-extraction.html`), the barcode-scan section inside `notes.html`, and the AI chatbot (`ai-chatbot.js`/`ai-agent.js`) including its FontAwesome dependency — confirmed still in active use, not dead code.
- Fixed the Products/Customer Portal back buttons to use `window.history.back()` when history exists.
- Fixed the low-stock badge in `products.html` to honor `product.minStock || 5`, matching the dashboard's existing logic. Note: this doesn't by itself fix the "200/340 flagged low stock" symptom — most products don't have `minStock` set, so populating that field per-product (a data task, not a code task) is what would actually make the badge meaningful again.
- Added a "Recently Visited" widget to the dashboard (`index.html`), tracking the last 4 sections opened from the Operations & Analytics grid via `localStorage`.

**Verified:** Live in both a local test server and the actual packaged installer (`Danfosal App Setup 1.4.1.exe`, rebuilt Aug 24, 2026) — no Tailwind CDN warning, icons render with the correct font, AI Chatbot and Fiscal Scanner both confirmed still initializing successfully.

**Operational note:** Since Tailwind is now a compiled build instead of live CDN JIT, adding a *new* Tailwind utility class anywhere in `www/` requires running `npm run build:css` before it will actually render — it won't silently work like it did under the CDN.

---

#### **11. NSIS INSTALLER FALSE-POSITIVE ON UPGRADE-IN-PLACE** — 🟡 **KNOWN ISSUE, workaround only**
**Found Aug 24, 2026:** Running the new installer over an existing install showed "Danfosal App cannot be closed. Please close it manually and click Retry." with no way to proceed, even after confirming **no** related process was running (`Danfosal App.exe`, `electron.exe`, the `DanfosEasyPOSCapture` service — all confirmed absent/stopped) and even after directly testing that the installed `Danfosal App.exe` file was not locked (successfully renamed it and back). This is very likely a bug or overly-aggressive check in electron-builder's default NSIS "close running app" macro, not a real conflict.

**Workaround that worked:** Uninstall the existing version first via its own `Uninstall Danfosal App.exe`, then run the new installer as a clean install rather than an in-place upgrade.

**Also found in passing:** `weekly-report-scheduler.js` was running as **two simultaneous instances** — not intentional, cause not diagnosed (possibly launched by both the startup automation and a separate manual run that was never closed). Worth watching for after the next reboot; if it recurs, check what's launching it.

**Recommendation:** If this blocks a future update again, uninstall-then-reinstall is the known-working path. Consider testing whether `npm run dist:portable` (already available as a script) sidesteps the issue entirely, since a portable build has no install/uninstall wizard to get stuck in.

---

#### **12. THREE NEW FEATURES: WARRANTY PERSISTENCE, GLOBAL SEARCH, SERVICE TICKETS** — ✅ **BUILT (Aug 24, 2026)**

**a) Warranty cards now save, with serial numbers.** Previously, generating a warranty card only opened a print window — nothing was ever saved, and typed-in serial numbers vanished after printing. New Firestore collection `warrantyCards` records every card generated (customer, items, serial numbers, sale type, date). Fixed in the two *actually reachable* warranty flows:
- `store-sales.html` (`printWarrantyCard`) — saves the card and, when generating for a completed sale, writes serials back onto that sale's own `items[]`.
- `online-orders.html` (`printUnifiedWarrantyCard`) — same treatment; this page previously had **no way at all** to persist a typed serial number, only to display one if it somehow already existed.
- New page `warranty-cards-list.html` — searchable history of every card with a one-click Reprint.
- **Found in passing:** `orders_online.html` is a dead, unreferenced duplicate of `online-orders.html`, only reachable from the also-dead `index-simple.html`. Patched for consistency but confirmed unused — candidate for deletion, folds into Finding #9's repo-clutter list. **Correction (Aug 25, 2026, before actually deleting it):** this was wrong — `orders_online.html` was in fact reachable from three live, working code paths that had nothing to do with `index-simple.html`: `index.html`'s Alt+O keyboard shortcut, `ai-chatbot.js`'s "navigate to warranty" flow (including a `sessionStorage.pendingWarrantyOrder` handoff `online-orders.html` had no code to consume), and `ai-agent.js`'s intent-routing map (`'orders': 'orders_online.html'`). Deleting the file outright would have broken all three. Fixed by repointing all three references to `online-orders.html` and porting the missing `pendingWarrantyOrder` auto-open-modal handler over to it, *then* deleting both this file and `index-simple.html` (which really was fully unreferenced, confirmed by grep across the whole `resources/app` tree). Verified: `index.html`, `ai-chatbot.js`, `ai-agent.js` all confirmed to contain zero remaining references to either deleted filename after the fix.

**b) Global search / command palette (Ctrl+K).** The `⌘K` hint visible in Online Orders was purely decorative — no listener existed behind it. New self-contained `global-search.js` (injected via `<script type="module" src="global-search.js" defer>`) provides real Ctrl+K/Cmd+K search across: all ~27 real destination pages (instant, static index), live products and customers (Firestore, lazy-loaded on first open), and debtors/creditors (deep-links directly to their existing detail pages). Product and customer results deep-link via a new `?q=` param that `products.html` and `customer-portal.html` now read on first load to pre-fill and trigger their existing search boxes.
- **Deliberately not injected into:** the four scanner-flavored pages, `debug-ocr-extraction.html`, `fix-stock.html`, the two debug-check pages, or the two dead pages — kept fully untouched.
- **Prerequisite fixed along the way:** 9 more pages (`business-landscape.html`, `expenses.html`, `debts.html`, `debtors_list.html`, `creditors_list.html`, `invoices_list.html`, `invoice-scanner.html`, `smart-inventory-scanner.html`, `debtor_detail_page.html`) had no Material Symbols font loaded at all — needed since the search palette renders icons; same "font link missing" pattern as Finding #10.

**c) Service & repair ticket tracker.** New collection `serviceTickets` + new page `service-tickets.html` — create a ticket (customer, phone, product, serial number, issue), track status (Received → In Progress → Waiting for Parts → Completed/Cancelled) with running notes, search/filter by customer/product/serial. Fully new, doesn't modify any existing collection or page beyond adding nav links.

**Navigation added:** all three features are reachable from the Dashboard's Quick Actions menu and from the sidebars on `store-sales.html` and `online-orders.html`.

**Verified:** All three tested live against the real production Firestore project. Warranty-save logic verified via function-type checks (confirmed `async`, no console errors) rather than a live write test, to avoid leaving fake data in production sales/orders. Global search and the service ticket tracker were fully exercised end-to-end (create → update → search → delete) since neither touches existing records — all test data was created and then deleted, production left clean.

---

#### **13. RETROACTIVE WARRANTY CLAIMS FROM ORDER EDIT + NSIS INSTALL-CHECK FIX** — ✅ **BUILT (Aug 24, 2026)**

**a) Adding a serial number to an existing order now auto-creates/updates its warranty card.** Real gap: `customer-portal.html`'s "Edit Order" modal (opened from a customer's order history) had no serial-number field at all, and no connection to `warrantyCards`. Since that collection only started Aug 24, 2026, every order from before today has no warranty record — the only way to handle a walk-in warranty claim on an old sale was to manually reconstruct one. Fixed:
- `buildItemRow()` in the Edit Order modal now has a serial-number input per item.
- `saveOrder()` writes it onto the item, and — if any item has a serial number — calls a new `syncWarrantyCardForOrder()` that **upserts** a `warrantyCards` record keyed on `saleId` (queries for an existing one first; updates it if found, creates it if not). Works for both `onlineOrders` and `storeSales`.
- **Verified live, full cycle:** created a real test order → opened Edit Order → added a serial number → saved → confirmed a matching `warrantyCards` doc was created with the right customer/item/location/date → saved again with no changes → confirmed **no duplicate** was created (upsert, not insert) → confirmed it's findable by serial number in `warranty-cards-list.html` → deleted all test data, production left clean.
- **One bug caught and fixed during testing:** the first version stored `saleType` as the raw collection name (`"onlineOrders"`) instead of the singular value (`"onlineOrder"`) the list page's badge logic expects, so the badge silently fell through to "Manual". Fixed, and the update path now re-syncs `saleType` too so any existing bad data self-heals on next save.

**b) NSIS "app cannot be closed" false positive — root cause found and fixed.** Traced Finding #11 to a genuinely fragile line in electron-builder's stock installer template: for per-user installs, it shells out to `cmd.exe /c tasklist ... | find ...` to detect a running instance — a known-fragile pattern (piping through the shell). Replaced via electron-builder's documented `customCheckAppRunning` override hook (`resources/app/build/installer.nsh`, wired via `nsis.include` in `package.json`) with the same `nsProcess` Windows-API-based check electron-builder already uses for per-machine installs, applied universally instead. Build compiles clean with zero NSIS errors. **Caveat: not fully verifiable without an actual install run** — if the same dialog reappears, the documented uninstall-then-reinstall workaround still applies as a fallback.

**Installer rebuilt:** `dist/Danfosal App Setup 1.4.1.exe`, Aug 24, 2026, includes everything through this finding.

---

#### **14. SERVICE TICKETS: CUSTOMER/MACHINE AUTOCOMPLETE + REPAIR-HISTORY SYNC + DROPDOWN CONTRAST FIX + PROFILE BACKFILL** — ✅ **BUILT (Aug 24–25, 2026)**

**a) Service ticket creation now looks up the customer and their actual purchases instead of free-typing everything.** `service-tickets.html`'s New Ticket form gained a live autocomplete on the customer name field (searches `onlineOrders` + `storeSales`, loaded once via `getDocs` on page start, cached in memory — not `onSnapshot`, since this data doesn't need to be realtime for a lookup list). Selecting a customer auto-fills their phone number and reveals a "which machine?" dropdown listing every item they've ever purchased (newest first, showing serial number and purchase date inline where known). Selecting a machine auto-fills the product name and serial number fields, and stores `linkedSaleId`/`linkedSaleType` on the ticket for Finding #14b to use. Manual free-text entry still works for walk-ins with no matching purchase on file — the picker is a convenience layered on top, not a requirement.

**b) Marking a ticket "Completed" automatically logs the repair on the linked warranty card.** New `syncRepairToWarrantyCard()` in `service-tickets.html`, triggered only on the transition *into* `completed` (not on every subsequent save, to avoid duplicate entries): appends `{date, description}` to the linked `warrantyCards` doc's `repairs` array — creating that warranty card first if one doesn't exist yet (found by `linkedSaleId`; falls back to matching by serial number across all warranty cards if the ticket has no linked sale). `description` combines the ticket's issue description and its resolution notes.

**c) `warranty-card.html` now renders real repair history when reprinted.** The print template already had a static 4-row "Riparimet e bëra" (repairs made) table with empty `Data:`/`Lloji i riparimit:` cells that nothing ever filled in — pure dead UI until today. Added a `?id=<warrantyCardId>` param (now included by `warranty-cards-list.html`'s Reprint link) that fetches the record from Firestore and fills those cells with up to 4 real repair entries. **Bug caught during testing:** the first version fetched Firestore without signing in first, so every load silently failed with `permission-denied` (Firestore rules require `request.auth != null`) — fixed by adding the same anonymous-auth-then-fetch pattern used everywhere else in the app.

**d) Fixed unreadable status dropdowns.** Chromium renders a `<select>`'s open `<option>` list with a white popup background by default; the app's `text-white` styling was inherited by the options' text color too, producing invisible white-on-white text — exactly what the reported screenshot showed. Fixed with an explicit `select option { background: #1e293b; color: #fff; }` rule. **This exact bug likely exists on any other page using the same dark `<select>` pattern** (e.g. `customer-portal.html`'s order-status dropdown) — not yet audited across the whole app, flagged here rather than fixed everywhere.

**Verified live, full cycle, real production data:** autocomplete tested against a real customer (found her and her 3 real purchases correctly); create→complete→repair-sync tested with a fully fake test order (created, ticket created and linked, marked completed, confirmed a new `warrantyCards` doc was created with the correct repair entry, confirmed the reprint page renders it correctly after the auth fix) → all test data (order, ticket, warranty card) deleted, production left clean.

**Installer rebuilt again** to include this on top of Finding #13 — see the top of this document for the current build's exact date/contents.

**Follow-up fix (same day):** the phone auto-fill described in 14a didn't actually work for customers whose only purchase was an in-store sale — `storeSales` documents never carry a phone field at all (only `onlineOrders` do), and the original `loadCustomerData()` only looked at those two collections. Fixed by also querying the dedicated `customers` collection and letting its `phone` field win when present, matching the same "profile data overrides order-derived guesses" precedence `customer-portal.html` already uses. Verified live against a real customer whose only order is a store sale — phone now correctly appears in the autocomplete suggestion and fills on selection. Installer rebuilt again.

**e) "Update Profile" buttons for backfilling missing phone/serial data (Aug 25, 2026).** Most historical machines have neither a serial number nor a customer phone on file, so a warranty claim often means typing in data that should really be saved back to the source. Typing a phone or serial number that differs from what's on record now reveals an inline "Update Profile" button next to that field (`updateSaveButtonVisibility()`, driven by `knownPhone`/`knownSerial` baselines captured at customer/machine selection time):
- **Phone button** writes to the matched `customers/{id}` doc if one exists, or creates a new one (`name`, `phone`, blank `email`/`address`, `status: 'Active'`) if the customer has no profile doc yet — covers customers who only ever appear on order records.
- **Serial button** (only shown once a specific machine is picked from the dropdown) writes the serial back onto that exact item in the original `onlineOrders`/`storeSales` document, and upserts the matching `warrantyCards` record the same way Finding #13a's order-edit flow does — so a claim filed here shows up correctly in the warranty cards list immediately, no separate step needed.
- Both buttons flip to a "Saved" confirmation and re-run `loadCustomerData()` on success so the new value becomes the baseline immediately (editing again without changing anything won't re-show the button).
- **Bug caught during implementation, before testing:** an early version stored the singular badge-style value (`'onlineOrder'`/`'storeSale'`) in `linkedSale` and tried to use it directly as a Firestore collection path — those aren't real collection names (the actual collections are plural, `onlineOrders`/`storeSales`). Renamed the field to `linkedSale.collectionName` and made `ingest()` store the real collection name, deriving the singular label only where the schema actually wants it (the ticket's `linkedSaleType`, the warranty card's `saleType`).

**Verified live, full cycle:** two fake test customers — one with an existing `customers` doc and a `storeSales` order missing a serial (exercised the update-existing-doc path and the serial→order→warranty-card sync), one with no profile and no orders at all (exercised the create-new-doc path). Confirmed via direct Firestore reads after each click that `customers.phone`, the order item's `serialNumber`, and the new `warrantyCards` doc all landed correctly. All test data deleted afterward.

---

#### **15. NEW SIBLING APP: "DANFOS GARANCI" — STANDALONE WARRANTY ISSUING + CLAIMS APP** — ✅ **BUILT (Aug 25, 2026)**

> **Historical implementation notes:** Finding #19 documents the current installed Garanci 1.1.0. Its design, per-machine matching, save flows and service features supersede the corresponding August behavior below. The Hosting gap described here was resolved on August 25 (v3.7 release entry).

A design handoff (now `WarrantyApp/docs/design-handoff/` — `GOLDEN_MANIFEST.md` spec + `Garanci Nate.dc.html` clickable prototype) asked for a way for sales staff to issue Kärcher warranty certificates and register/track warranty claims. The handoff assumed a fictional PHP+WooCommerce backend with REST endpoints; remapped everything to this app's real Firebase Firestore backend instead.

**Built as a genuinely separate Electron app**, not pages bolted onto this one: new top-level folder `E:\DanfosalApp\WarrantyApp\` with its own `package.json` (`appId: com.danfosal.warranty`, `productName: "Danfos Garanci"`), its own installer, its own `main.js` — but it is **not a separate backend**. It connects to the exact same Firebase project (`danfosal-app`) with the same anonymous-auth pattern used everywhere in this app, and directly reads/writes collections this app already owns:

- **`warrantyCards`** gained new fields when issued from the Garanci app's Issue screen: `certNo` (`GAR-YYYY-NNNN`, atomically issued via a `counters/warrantyCertNo` transaction), `partsMonths`/`labourMonths` (24/12 default, locked per-card), `warrantyUntil` (a real Timestamp, not recomputed on read), `invoiceNumber`. Older cards without these fields remain valid — `warranty-card.html` and `warranty-cards-list.html` never required them.
- **`serviceTickets` is genuinely shared** — this was a deliberate architecture decision (confirmed with the owner over building a separate `warrantyClaims` collection instead): a claim filed in Garanci's Claim screen writes to the exact same collection [service-tickets.html](www/service-tickets.html) already reads, so both apps show the same open-repairs queue with no sync step. New fields: `claimNo` (`KRK-YYYY-NNNN`, same counter pattern), `priority` (`E ulët`/`Normal`/`Urgjent`), `mode` (`Në terren`/`Në servis`), `timeline` (array of `{title, when, who}`, auto-appended on create/approve/reject), `tech` (free text — no staff login exists anywhere in this app, by design, confirmed with the owner). A 6th `status` value, `rejected`, was added alongside the existing 5.
- **[service-tickets.html](www/service-tickets.html) patched** (small, additive) to display the new `priority`/`mode`/`claimNo` fields when present and recognize `rejected` as a status — so tickets filed from Garanci render sensibly in this app's own English UI too, proven live: a real UI-driven test claim showed up correctly here with a status change round-trip in both directions.
- **Print integration reuses `warranty-card.html` as-is** — Garanci never renders its own certificate. It opens `https://danfosal-app.web.app/warranty-card.html?product=&serial=&buyer=&date=&location=&id=` (same param scheme `warranty-cards-list.html`'s `reprintUrl()` already uses — **caught during testing**: the page fills its fields from these URL params, not from Firestore by `id` alone; an early version only passed `id` and rendered a blank certificate). **Gap found and not yet closed:** Firebase Hosting is already configured (`firebase.json`, confirmed live at `danfosal-app.web.app`) but the deployed copy is stale — missing Finding #14c's repair-history feature. Needs `firebase deploy --only hosting`; the CLI is installed but not logged in, so this needs the owner to run `firebase login` once.
- Reused rather than rebuilt: the customer/machine lookup and phone/serial write-back patterns are the same ones built for Finding #14/#14e, factored into `WarrantyApp/www/js/garanci-data.js` and `garanci-shared.js`.

**Verified live, full cycle, real Firestore:** issued a test certificate (auto-fill + MUNGON states, NIPT/phone cross-referenced from `customers` when the source order lacks them, atomic `GAR-2026-0001` numbering, serial written back to the source order) → confirmed the print page renders correctly with the fixed param scheme → filed a claim against that same test machine from the Claim screen (customer search, warranty badge computed live from the just-issued card, `KRK-2026-0001` numbering, seeded timeline) → confirmed the claim appears in both apps' pending/ticket lists → approved it via the detail screen's confirm+prompt flow, confirmed the status/tech/timeline update landed and is visible in both UIs. All test data deleted afterward, production untouched throughout.

Full details, architecture rationale, and known gaps: `WarrantyApp/README.md`.

**Follow-up (same day): multi-machine invoices, OCR-correction write-back, and a real product-catalog autocomplete on the Issue screen.** Real invoices often cover more than one machine, and OCR-scanned ones sometimes capture the customer name or product name wrong (or not at all — many `storeSales` records use "Walk-in Customer" as a generic placeholder). `WarrantyApp/www/issue.html` changed from a single-item dropdown to a **per-machine row list**:
- **One row per machine**, each with its own checkbox, name field (with product-catalog autocomplete), model-code field, and serial field. Rows pre-populate from the selected invoice's items (all checked by default); an "+ Shto makinë tjetër" button adds a blank row for a machine that isn't on the invoice at all. Unchecking a row excludes it from the certificate without deleting it — it stays visible and can be re-checked.
- **First version used one comma-joined text field per attribute** (Makineria/Kodi i modelit/Numri serial all holding "name1, name2", positionally matched) instead of real rows. **Replaced same day after live use surfaced a real gap**: a machine added via the autocomplete had no way to be excluded again short of deleting its text — there was no checkbox for anything not already on the invoice. The per-row redesign fixes this directly and is simpler besides (no more positional comma-index bookkeeping, no more segment-replace logic — each row's autocomplete just replaces that row's own name/code, full stop).
- **Machine-name autocomplete against the real `products` collection**, per row. **Bug caught during testing:** the dropdown was invisible except for a sliver — `.gn-card` (used both for the outer form card and, in the very first version, for each row) sets `overflow: hidden` to clip its own top accent bar, which was also silently clipping the absolutely-positioned suggestion list to the row's ~40px height. Fixed by dropping `.gn-card` for individual rows (plain bordered div instead) and adding `overflow: visible` to the one outer card whose children need to escape it.
- **Manual corrections write back to the source order, not just the certificate** — a corrected Klienti name updates that order's `clientName`; a corrected machine name/code (from the autocomplete or typed manually) updates that order's corresponding item, but only for rows that actually came from the invoice (`origIndex !== null` — a manually-added extra machine has nowhere on the order to write back to). Customer profile handling never renames an existing profile (placeholders like "Walk-in Customer" are shared across many unrelated sales) — a name correction always looks up or creates a profile *by the new name* instead, same safe pattern as the write-back prompt in Finding #14e/claim.html.

**Verified live, twice:** first pass confirmed the (since-replaced) comma-joined behavior end to end including the positional bug and its fix; second pass re-verified against the final per-row design — a fake two-item test order confirmed both rows default to checked with independent editable fields, confirmed the real product autocomplete surfaces genuine Karcher matches (typed "SC" against the live `products` collection, picked a real SC 4 EasyFix with its real code) with the dropdown now fully visible, and confirmed unchecking a row excludes exactly that item from the certificate while leaving the source order's untouched item unchanged — direct Firestore read after submit showed the certificate held only the checked machine. All test data deleted afterward, production untouched throughout both passes.

---

#### **16. GARANCI ANALYTICS: PRODUCT RELIABILITY, RENEWAL OUTREACH, SIMILAR-CLAIM MATCHING** — ✅ **BUILT (Aug 25, 2026)**

Three requested features, all built on data the app was already collecting but not doing anything with — no new inputs required from staff.

**a) Product reliability report** — new `analytics.html`, first section. Cross-references every `storeSales`/`onlineOrders` item (summed by quantity, grouped by normalized product name) against `serviceTickets` claim counts to compute a real defect rate per product (`claims ÷ units sold`), sorted worst-first, with products at ≥1.5× the cross-product average (and at least 2 real claims, to avoid one claim on a low-volume item reading as a "crisis") flagged. Products with fewer than 3 units sold are excluded entirely — too little volume for a rate to mean anything. **Known limitation, not solved here:** grouping is by exact normalized product name; naming inconsistencies across `storeSales`/`onlineOrders`/`serviceTickets` (the same OCR/typo problem behind Finding #15's product-autocomplete work) will under-count a product that appears under multiple spellings. Verified live against real production data — correctly surfaced the two real products with actual claims (SG 4/2 Classic *EU, K 7 Power Home *EU) at accurate rates cross-checked against known sold quantities.

**b) Renewal outreach queue** — same page, second section. Turns the previously-decorative "Skadojnë këtë muaj" home KPI into an actual actionable list: every `warrantyCards` record expiring in the next 30 days, with the customer's phone (cross-referenced from `customers`), machine, and cert number, plus a "✓ U kontaktua" button that stamps a new `outreachContactedAt` field so contacted customers drop out of the active list without losing the record (a "Të kontaktuar" toggle still shows them). **Also fixed in passing:** neither this tile nor the "Kërkesa në pritje" tile were actually clickable despite that being the original design intent (`index.html:60-64`) — both now link out, to `analytics.html` and `pending.html` respectively. Verified live: a fake warranty expiring in 10 days appeared correctly, marking it contacted moved it to the other tab and persisted (confirmed via direct Firestore read of the new field).

**c) Similar-past-claims matching** — new `www/js/garanci-similarity.js`, a dependency-free word-overlap (Jaccard) similarity scorer, no external API or ML model. Wired into `claim.html` (live, debounced, as staff types the defect description — same-product matches get a small score bonus) and `pending-detail.html` (static, computed once against every other ticket, excluding itself). **Real false-positive caught during testing, not a hypothetical:** a claim about an oil leak on a K 7 and an unrelated claim about a burnt SG 4/2 matched at just above threshold — turned out "makina" ("the machine") appears in nearly every claim description regardless of the actual defect, so it was inflating similarity between genuinely unrelated claims. Fixed by adding it (and a few other domain-universal words — pajisja/produkti and inflections) to the stopword list; re-verified the false match disappeared while the genuine match (typed a rephrased version of a real historical "rrjedh vaj" claim against the same customer's real machine) still correctly surfaced.

**Verified live throughout, real + disposable data:** reliability report checked against real sales/claims history; renewal queue and its "contacted" state tested with a disposable fake certificate, deleted afterward; similarity matching tested against two real historical tickets both to confirm a genuine match surfaces and, after the stopword fix, to confirm the false one no longer does.

---

#### **17. MAIN APP: CUSTOMER WARRANTY/CLAIMS VIEW + RISING-SUPPLIER-COST REPORT** — ✅ **BUILT (Aug 25, 2026)**

Two more features, this time for `resources/app/` itself rather than Garanci — both surface data that already existed, no new inputs, no new collections.

**a) Warranty & Claims section on a customer's profile.** `customer-portal.html`'s detail card only ever showed order history — to see a customer's warranty certificates or open claims meant switching to the separate Garanci app. Added a new section right below Order History (`loadWarrantyAndClaims()`, called from `showCustomerDetail()`) that queries `warrantyCards`/`serviceTickets` by `customerName` — the exact same collections Garanci writes — and renders each with the same visual language as the rest of the page (status pills, badges). No new data, no new API, genuinely just a missing view. Verified live against a real customer: both their real warranty card and their real, currently-`in_progress` claim rendered correctly, matching what Garanci itself shows.

**b) Rising Supplier Costs report**, `advanced-analytics.js`'s `identifyRisingCosts()` + a new collapsible section in `advanced-analytics.html`, following the exact visual pattern of the existing "Dead Stock" report. Compares each product's most recent restock cost (from its `batches` log — already recorded, never previously surfaced anywhere) against the average of its prior restocks, flagging anything up ≥10% with at least 2 real restocks to compare against. **Bug caught during testing, real data, not hypothetical:** the first version flagged 7 products at exactly "+100.0%" each — investigated one (`Carpet Glider- Steam Cleaner Accessories`) and found its `batches` array starts with a `{cost: 0, invoice: "LEGACY_STOCK"}` opening-balance placeholder that isn't a real purchase at all; averaging it in against the real restocks that followed manufactured a fake doubling on every product carrying one of these legacy entries. Fixed by excluding any batch with `cost <= 0` before computing the trend — re-verified live, the false 7 dropped to a single genuine flag (`Carpet nozzle flexible 240mm` up 85.7%, three same-invoice-number batches recorded minutes apart at wildly different costs — worth the owner's own look, quite possibly an OCR duplicate-scan artifact from the invoice-scanning pipeline rather than a real supplier increase, but that's a separate, pre-existing data-quality question outside this feature's scope).

**Verified live, real data throughout, no test data involved** — both features are read-only reports over existing production collections.

---

#### **18. SERVICE-TICKETS.HTML NEVER WROTE TO THE SHARED TIMELINE — FIXED** — ✅ **BUILT (Aug 26, 2026)**

**Real bug, reported by the owner with screenshots.** Garanci's "Ecuria e kërkesës" (Finding #15/#16c) reads `serviceTickets.timeline`, but the only place that field was ever written was Garanci itself (ticket creation, approve/reject/photo-request). `service-tickets.html`'s "Save Changes" — the *only* place status and notes get edited from this app — wrote straight to `status`/`notes` and never touched `timeline` at all. Every status change and every technician note made from this app was silently invisible to Garanci's timeline, which is exactly why the owner's real ticket for a customer (status `waiting_parts`, notes "Garancia eshte aprovu. Presim pjeset") showed a permanently empty "Ecuria e kërkesës" despite real activity having happened — **confirmed via direct Firestore read**: `timeline` field didn't exist on that document at all before this fix.

**Fix:** the save handler now diffs the new status/notes against the ticket's current values and appends a timeline entry for whichever actually changed — `Statusi u ndryshua: <label>` for a status change, `Koment: <text>` for a new/changed note — each with a real timestamp and `who: 'Teknik'`. Entries are Albanian regardless of which app wrote them, so the timeline reads as one consistent narrative no matter where staff are working from. Also seeded an initial "Kërkesa u regjistruar" entry on ticket *creation* from this app (previously only Garanci-created claims got a seed entry). New `STATUS_LABELS_SQ` map added, mirroring Garanci's own Albanian status labels (`received`→"Pa caktuar" etc.) for consistency.

**Verified live:** created a disposable test ticket through this app's own UI, changed its status and added a note, confirmed via direct Firestore read that both landed as separate timeline entries with correct timestamps, then confirmed Garanci's `pending-detail.html` rendered the full 3-entry history correctly. Also verified, against that real ticket, that clicking Save Changes with *unchanged* values writes nothing to `timeline` — no spurious entries. **Known limitation, not solved here:** this fix is forward-only — tickets edited before today (like the real one that prompted this fix) have no way to reconstruct what their status/notes history actually was or when changes really happened, since no timestamp for that was ever captured; their timeline starts fresh from whatever gets logged from here on.

---

#### **20. EASYPOS PIPELINE STALLED FOR 4 DAYS — STARTUP SCRIPT'S "ALREADY RUNNING" CHECK WAS ALWAYS TRUE** — ✅ **DIAGNOSED & FIXED (September 14, 2026)**

**Reported symptom:** invoices issued in the official EasyPOS app were not appearing in Danfosal App.

**What was actually broken.** The pipeline is: EasyPOS print job → `DanfosEasyPOSCapture` Windows service → PNG+JSON into `C:\Danfosal\Inbox\EasyPOS` → `easypos-ocr-bridge.js` (OCR + Smart Brain) → Firestore `storeSales`. The capture service was **healthy** (`STATE: 4 RUNNING`, today's receipts captured correctly). The **OCR bridge was not running at all** — its last log entry was a clean SUCCESS at `2026-09-10T11:59:21Z`, no crash, and every receipt printed since had been sitting unprocessed in the Inbox.

**Root cause — `DanfosalStartup.bat`.** Its "is the bridge already running?" guard was `tasklist /FI "IMAGENAME eq node.exe" | find "node.exe"` — matching **any** `node.exe`, not the bridge script. With the weekly-report scheduler, Vite and editor tooling all running Node, the check was permanently true, so every startup logged *"OCR Bridge already running"* and skipped starting it (`goto :bridge_done`). Confirmed in `startup.log`: that exact line on both 09.09 and 13.09 while the bridge was in fact dead. **This is the same fragile `tasklist | find` pattern already fixed once in the NSIS installer (Finding #13b)** — it reappeared here in the startup automation.

**Fixes applied to `DanfosalStartup.bat`:**
- Bridge detection (both the pre-start guard and the post-start verification) now matches the actual script: `@(Get-CimInstance Win32_Process).Where({ $_.Name -eq 'node.exe' -and $_.CommandLine -like '*easypos-ocr-bridge.js*' }).Count`. **Bug caught while writing the fix:** the obvious form without `$_.Name -eq 'node.exe'` matches the *PowerShell process running the query itself* (the pattern is in its own command line) and returns 1 forever — recreating the original bug exactly. Verified empirically: naive form returned `1`, name-filtered form returned `0`, against a genuinely stopped bridge.
- Added the same guard for `weekly-report-scheduler.js`, which previously had **no check at all**. Three Startup-folder shortcuts (`Danfosal EasyPOS.lnk`, `DanfosalStartup.lnk`, `start-easypos-pipeline.lnk`) each run this script at logon, so every logon spawned another scheduler — **2 were found running**, explaining the duplicate-scheduler symptom noted but never explained back in Finding #11.
- Replaced `timeout /t N /nobreak` with `ping -n N 127.0.0.1` — `timeout` aborts with *"Input redirection is not supported"* whenever the script's output is redirected (as Task Scheduler does), which skipped the wait before the bridge verification and produced false warnings.
- Rewrote the service-status block to use run-time `if errorlevel` instead of `%ERRORLEVEL%`, which inside a parenthesised block expands **once at parse time**. The stale value made the script log both *"Service 'DanfosEasyPOSCapture' is installed"* and *"Service not installed, skipping"* on the same run — contradictory noise that actively misled this very investigation.

**Recovery:** started the bridge via its normal launcher; it drained the backlog automatically (`Found 3 existing file(s) to process`). Two real invoices imported — one for a company (2 items, new customer created) and one for a walk-in (4 items) — and one receipt was correctly identified as a *"Veprim Arke"* daily cash-drawer marker and skipped, not a lost sale. Verified by direct Firestore query: invoice numbering is contiguous, so **nothing was lost** in the 4-day outage; Inbox drained to 0, Failed folder gained nothing (newest failure still from June).

**Verified end to end:** re-ran the fixed script twice — reports *"OCR Bridge already running (1 instance(s))"* / *"Weekly Report Scheduler already running (2 instance(s))"*, exits 0, spawns no duplicates, and `startup.log` is now internally consistent.

**Follow-up, same day — all three open items closed at the owner's request:**

1. **Watchdog now runs every 30 minutes, completely silently.** Scheduled task **"Danfosal EasyPOS Watchdog"** runs `wscript.exe //nologo "E:\DanfosalApp\run-startup-hidden.vbs"` every 30 min (interactive user, `MultipleInstances=IgnoreNew`, 10-min execution limit, Hidden). The new `run-startup-hidden.vbs` calls the batch file with `WshShell.Run(..., 0, False)` — window style 0 — because a `.bat` invoked directly (Startup shortcut, or Task Scheduler "run only when user is logged on") **always flashes a console window**, which the owner explicitly did not want. `wscript.exe` is a windowed host and shows nothing. **Verified by simulating the actual failure:** killed the bridge → 0 instances → ran the task → bridge back to 1, `LastTaskResult: 0`, no duplicate spawned on a second run, and no lingering hidden `cmd` afterwards.
2. **Weekly reports removed.** All 4 processes (2 × `node weekly-report-scheduler.js` plus their 2 `cmd.exe` parents) stopped after verifying each by command line, and the scheduler step was deleted from `DanfosalStartup.bat` so nothing restarts it. `weekly-report-scheduler.js`, `start-scheduler-hidden.vbs` and the SMTP `config/` folder were later moved to the quarantine folder during the Finding #22 cleanup, in case they are ever wanted again.
3. **Startup shortcuts pruned to one.** `Danfosal EasyPOS.lnk` (duplicate of the same `.bat`) and `start-easypos-pipeline.lnk` were moved aside rather than deleted (since Finding #22 they are in the quarantine folder, and `start-easypos-pipeline.ps1` now lives in `tools/easypos-print-capture/scripts/`). **`start-easypos-pipeline.ps1` turned out to be actively harmful, not merely redundant**: it launches the print-capture service in debug mode via `Start-Process powershell -NoExit` (a visible window that never closes) and then runs `node easypos-ocr-bridge.js` in the foreground **with no duplicate guard** — a second bridge. It also checks for a bare `Danfos.EasyPOS.PrintCaptureService` process, which is obsolete now that capture runs as a proper Windows service. The surviving `DanfosalStartup.lnk` was repointed at the silent VBS launcher, so logon is silent too.

**Additional hardening applied while wiring this up:** the batch file's two `pause` statements (Node-not-found and bridge-script-missing paths) would have blocked a *hidden* process forever, accumulating a new stuck copy every 30 minutes. Both are now skipped under `/silent`, as is the closing 10-second courtesy wait.

**Still open:** Finding #4 (Firestore backups) remains unscheduled — unrelated to this pipeline, but the same "no periodic trigger" gap.

---

#### **21. EASYPOS BRIDGE: REPRINT GUARD, OCR NAME/SERIAL CAPTURE, PRODUCT MATCHING & STOCK DEDUCTION** — ✅ **FIXED (September 14, 2026)**

Follows the pipeline recovery in Finding #20. A live test print (a reprint of invoice 352) exposed that the bridge double-counted it, and the owner reported three further capture problems. All diagnosed against the **actual stored receipt images** by running the bridge's own extractors over them, not by reading code alone.

**a) Reprint guard — the old one could never fire for walk-ins.** `checkInvoiceHistory()` only searched `customers.invoiceHistory`, but walk-in sales create no customer record, so the invoice number was never recorded anywhere and every reprint created a second sale. **All 7 duplicated invoice numbers in production were walk-ins** — consistent with exactly this. Replaced with `findDuplicateSale()`, which queries `storeSales` by `easypos.invoiceNumber` and treats a receipt as a reprint **only if invoice number, invoice date, total and the item name/quantity set all match**.

**Why not match on invoice number alone (important):** EasyPOS has been observed printing the *same* `Fatura Nr` for genuinely different sales — one number appears on two receipts a few days apart, for different goods. Re-running OCR over both stored receipt images confirmed **the OCR is correct and both receipts really carry that number** — this is an EasyPOS-side numbering problem, not a capture bug. A number-only guard would have silently discarded the second real sale. Five such collisions exist and were deliberately **left intact**.

**b) Customer name captured the Albanian label.** The label and value share one OCR line ("Emri <customer name>"), and OCR frequently mangles the label itself. The old code required an exact `Emri` prefix; anything else ("Emr") fell through to a branch that stored the whole line — producing a real customer record named **"Emr <name>"**. Now stripped with a tolerant pattern, verified against: `Emri X`, `Emr X`, `Emri: X`, and confirmed it does **not** damage a genuine name beginning with those letters (`Emanuel Hoxha` → unchanged). A bare label with no value now falls back to "Walk-in Customer" instead of creating a customer called "Emri".

**c) Hand-written serial numbers now captured.** Serials typed into the receipt's SHËNIME box were ignored entirely — there was no reference to serials anywhere in the bridge. OCR reads `S/N:123456` as **`SIN:123456`** (the slash becomes a letter), so the matcher accepts `S/N`, `SIN`, `S|N`, `S1N` etc. Serials are attached to the **most expensive item first**, so on a receipt containing a machine plus accessories the serial lands on the machine — verified: the serial → *SC 2 EasyFix \*EU*, not the bags. This feeds the warranty records, which key off `items[].serialNumber`.

**d) Items now matched to the product catalogue, and stock is deducted.** Every EasyPOS item was previously written with a synthetic `productId: "easypos-<slug>"`, `cost: 0` and no product code, so these sales never linked to inventory; **stock was only ever adjusted for returns, never for sales**. New `buildSaleItems()` matches each line against `products` and writes the real `productId`, `code` and `cost`; `deductStockForSale()` then decrements stock for matched items only. Matching is deliberately conservative because it mutates stock: exact name → punctuation-insensitive (this is what makes OCR's `K'5 Basic *EU` match the catalogue's `K 5 Basic *EU`) → containment with an 8-character floor, and **any tier yielding more than one candidate is abandoned rather than guessed**, logged as unlinked. Unmatched items are left untouched.

**Verified:** matcher checked against the live catalogue (`SC 2 EasyFix *EU`→`1.512-600.0`, `Qese per T11/1`→`FS65006`, `K'5 Basic *EU`→`K 5 Basic *EU`, `Filter WD5`, `Plastik Combo`, `Qese per WD3` — all correct, no false matches); stock deduction tested against a disposable product (10 → 7, unmatched item ignored, negative-stock warning fires, product deleted afterwards); reprint guard tested end to end by re-dropping an already-recorded receipt into the Inbox — bridge logged `REPRINT: Invoice … already recorded as sale …` and created no sale.

**Data cleanup:** the two genuine duplicates were deleted — the same receipt captured twice one second apart, and one created by the test reprint. The five number-collision pairs were left alone as real sales.

**⚠️ Open for the owner:** five sales share an invoice number with another sale because **EasyPOS issued the same number twice**. That is a fiscal-side issue outside this app — worth raising with the POS vendor.

**Historical stock drift, quantified (Sept 14, 2026) — calculated, NOT applied.** The 259 historical EasyPOS sales never decremented inventory. Scanned all `storeSales` (259 EasyPOS, 1,139 other, 98 returns excluded — returns are handled separately and already add stock back), resolving each line by stored `productId` first and the bridge's own matcher second:
- **579 units** across **105 products** were never deducted.
- **99 products / 538 units** correct cleanly to a non-negative result — safe to apply.
- **6 products would go negative** and must not be auto-applied — they need a physical count: `SC 3` (6 in stock, 24 sold → −18), `RM 760Classic` (1 → −12), and four items already at 0 (`Filter bags-fleece 10x T`, `NT 22/1 Ap L`, `CA 50 C ECO**1`, `HD 5/15 C Plus *EU`, each −1).
- **37 item names (76 units) have no catalogue match** and cannot be corrected automatically — mostly receipt names the catalogue doesn't carry verbatim (`Karcher SC 2`, `Karcher WD3`, `Karcher Puzzi 8/1`, `Nozzle set DN35`) plus OCR typos (`Micrafiber per pastrim…`). These need manual mapping.
- **Evidence the drift is real, not double-counting:** for the products that carry purchase history in `batches`, 9 of 10 have a current stock consistent with EasyPOS sales having *never* been deducted (comparing `purchased − other-channel sales` against `purchased − all sales`). Manual sales via `store-sales.html` do deduct correctly (`increment(-item.quantity)`), and both online-order paths only ever *restore* stock, so EasyPOS was the only leak.
- Per-product breakdown: `docs/records/stock-correction-2026-09-14.csv`. This is local only; `docs/records/` is gitignored because the remote is public.

**Matcher improvement made during this analysis:** added an exact-match-after-stripping-the-producer-prefix tier, so receipt names like `Karcher SC 3` resolve to the catalogue's `SC 3` (this alone recovered 28 units).

**✅ APPLIED (Sept 14, 2026).** At the owner's instruction the matcher was then made tolerant of close names, and the safe corrections were written.

*Matcher, final form* — five tiers, each requiring a unique winner or it refuses:
1. exact name · 2. exact ignoring punctuation (`K'5 Basic *EU` → `K 5 Basic *EU`) · 3. exact after stripping a producer prefix (`Karcher SC 3` → `SC 3`) · 4. containment on the bare token, **preferring candidates that *start* with it** · 5. edit-distance for OCR typos.
- Tier 4's start-with preference is what makes `Karcher WD3` and `Karcher Puzzi 8/1` resolve to the *machines* (`WD 3 V-15/4/20`, `Puzzi 8/1 *EU`) rather than their accessories (`Filter WD3`, `Qese per WD3`, `Pompe per Puzzi 8/1`), which all contain the same token.
- Tier 5 uses raw edit distance with a **strictly unique minimum**, not a similarity ratio: on a 30-character name, beating the runner-up by one character is only ~0.03 of ratio, so a ratio margin wrongly rejected `Micrafiber…45cm` (1 edit from the 45cm product, 2 from the 35cm one).
- **Digit guard, added after a near-miss:** `SC2`'s closest neighbour by edit distance is `SC 3` (one character), so fuzzy matching alone would have decremented the wrong product for any unknown model. Digits must now be identical — verified `SC 9`, `Karcher SC 7`, `WV 9 Plus`, `…95cm` are all refused. Exception: a digit followed by a token-final `l`/`1` is treated as a unit, because OCR reads litres `5L` as `51` (`Rulapak KC Degreaser 51` → `Rulopak KC Degreaser 5L`).
- Result: unmatched receipt names fell from **37 (76 units) to 13 (22 units)**; the 3 remaining ambiguous names are genuine product *series* (`Karcher AD` ×12, `Karcher SG 4/2` ×2, `T5` ×3) and are correctly refused. Most of the 13 no-match names are services, not stock (`Solucion per Tapete`, `Nderrim pllake per Makinen BD`).

*Correction applied:* **103 products, 573 units.** Backup of every prior stock value written to `docs/records/stock-backup-before-correction-2026-09-14.json` (local only); audit record at `stockCorrections/easypos-historical-2026-09-14` also acts as a **re-run guard** (a second run aborts, so the deduction cannot be applied twice). Verified afterwards: sampled products match their expected values exactly and **no product is left with negative stock**.

**Deployment model — the bridge is NOT in the installer, and that is deliberate.** `package.json`'s `build.files` ships only `www/**`, `main.js`, `preload.js`, `package.json` and `node_modules`. `easypos-ocr-bridge.js`, `DanfosalStartup.bat` and `run-startup-hidden.vbs` live outside that list and run from the source tree at `E:\DanfosalApp\`. So **rebuilding or reinstalling Danfosal App never updates the bridge**, and conversely a bridge edit needs no installer rebuild.

Packaging them was considered and rejected: the bridge needs `serviceAccountKey.json`, so bundling it would re-introduce the admin credential into the installer that Finding #5 removed; Electron's asar archive cannot run a `node` script directly (needing `asarUnpack` plus Tesseract language data); and the watchdog would have to discover the install path instead of a fixed one. More moving parts, for no operational gain — nothing in the installed UI calls the bridge.

**Staleness auto-restart added instead (Sept 14, 2026).** This gap bit during this very session: the matcher improvements were saved at 19:06 while the live process had started at 18:35, so the bridge silently ran old code until manually restarted at 19:12. `DanfosalStartup.bat` now also compares the script's `LastWriteTime` against the running process's `CreationDate` and restarts the bridge when the file is newer, so any future bridge edit goes live by itself within 30 minutes.
- **Only restarts while the Inbox is empty**, so a receipt is never interrupted mid-OCR. Even if one were, nothing is lost — an unfinished receipt stays in the Inbox and is reprocessed on the next start, and if it had already been saved the new reprint guard skips it rather than creating a second sale.
- Written with `goto` rather than an `if/else` block on purpose: `%VAR%` inside a parenthesised block expands at parse time, so reading the flag there would require delayed expansion — which would in turn swallow the `!` in the script's own echo lines.
- **Verified all three states:** current script → reports "already running", no restart (PID unchanged across runs); touched script with an empty Inbox → logs "OCR Bridge is running OLD code - restarting" and comes back on a new PID with exactly one instance; touched script with 1 and 3 pending receipts → correctly defers the restart.

**Rule of thumb going forward:** `www/` changes need an installer rebuild + reinstall; changes to the bridge or the startup scripts need nothing — the watchdog picks them up within 30 minutes.

*Deliberately not applied — 8 products need a physical count* (selling more than the system ever held means the count itself is wrong, not the arithmetic): `SC 3` (6 → −18), `RM 760Classic` (1 → −13), `SC 2 EasyFix *EU` (15 → −2), plus `WV6`, `Filter bags-fleece 10x T`, `NT 22/1 Ap L`, `CA 50 C ECO**1`, `HD 5/15 C Plus *EU` (each −1 from zero).

---

#### **22. REPOSITORY CLEANUP & REORGANIZATION: PUBLIC CUSTOMER-DATA EXPOSURE FOUND** — ✅ **DONE (September 14, 2026)**, 2 follow-ups open

**Starting point.** `E:\DanfosalApp` held **4.0 GB and ~26,000 files** (not counting `node_modules`), but only **209 were tracked in git**. The last commit was January 10, and all of `WarrantyApp/` had never been under version control. Roughly 90 loose files sat at the root of `resources/app`, with docs spread across four places.

**How it was made reversible.**
1. The commit `730105f` ("checkpoint full working tree", local only, never pushed) captured all source first, including WarrantyApp for the first time.
2. Nothing was deleted. Everything removed went to **`E:\DanfosalApp_QUARANTINE_2026-09-14\`**: 3.1 GB, 26,535 files, same folder structure as before. Its `QUARANTINE_MANIFEST.txt` records the reason for each item and the one-line restore command. **Delete that folder after a few days of normal use.**

**Quarantined:**

| Item | Size | Why |
|---|---|---|
| Old installers (1.3.2, 1.4.0, Garanci 1.0.0) and both `win-unpacked/` | ~2.2 GB | Build output that gets regenerated |
| `resources/app/android-sdk/` | 619 MB | Unused. `android/local.properties` points Gradle at `C:\Users\User\AppData\Local\Android\Sdk`. |
| Electron 37.10.1 runtime (exe, DLLs, `locales/`, `.pak`) at the repo root | ~300 MB | Unpacked there in Nov 2025. Used by neither the installed app, `npm start`, nor the pipeline. |
| `.venv/`, root `eng.traineddata`, APK "- Copy" | 20 MB | The venv was empty (only pip). The bridge reads the `resources/app` copy of the OCR data, because tesseract.js caches in its working directory. |
| 11 one-off Feb 2026 fix scripts (`fix-<customer>-order.js`, `cleanup-<customer>.js` …), `add-theme-manager.ps1`, `fix-all-auth.ps1` | small | Already applied, and nothing references them |
| Weekly report scheduler, its launcher, `config/` (SMTP), its log and PDF output | small | Feature retired by the owner (Finding #20) |
| `start`, `stop`, `query` | tiny | Accidental files. In PowerShell `sc` is an alias for `Set-Content`, so `sc query DanfosPOS_Service` wrote a file instead of running `sc.exe`. |
| `resources/app/.github/` | tiny | An inert CI workflow. GitHub only reads `.github/` at the repository root, so it has never run. |
| `electron-build.config.js`, `desktop-package.json`, `www/pdfjs-dist.min.js`, `www/*.code-workspace` | tiny | Unreferenced. electron-builder never loads a file with that name, and the pdfjs file was a placeholder stub. |

**Kept on purpose:** the `resources/app` path itself, which the print-capture service, the watchdog and the scheduled task all reference absolutely. The bridge, `start-bridge-hidden.vbs`, `firebase-admin-config.js`, `export-pdf.js` and `analytics-engine.js` stay at that root, because the bridge and `main.js:102` require them. Also kept: the `www/` utility pages (owner's decision), every `node_modules/` (the live bridge loads `resources/app/node_modules` at runtime), both keystores, and `functions/`. That function is **live**: the webhook verify handshake returns HTTP 200.

**Reorganized:**
- **One docs home**: `docs/guides/` (34 guides), `docs/archive/` (38 historical notes), and `docs/records/` (local-only business data, gitignored).
- **`resources/app/scripts/{data,deploy,android,maintenance}/`**. The 9 data tools had their `require('./…')` paths rewritten to `../../…`, and `package.json` scripts were updated to match. All 9 pass a syntax check and every relative require resolves. The 15 PowerShell scripts got a `Set-Location` guard pinning the working directory to `resources/app`. In 8 of them the guard had to go *after* a `param()` block, which PowerShell requires to come first, so it was placed using PowerShell's own parser. All 15 parse cleanly, and no file changed encoding.
- The design handoff moved to `WarrantyApp/docs/design-handoff/`, which also removes the space from the old `Warranty App/` folder name. `start-easypos-pipeline.ps1` moved beside the service it starts (`tools/easypos-print-capture/scripts/`). `www/.firebaserc` moved to `resources/app/.firebaserc`, where the Firebase CLI actually looks for it.
- `README.md` at the root was rewritten; before, it contained only a title. `resources/app/README.md` (UTF-16, describing v1.1.0 at a path that no longer exists) was replaced.

**Security findings from the audit:**
- **Customer data was publicly downloadable.** `www/shitje_me_adresa_online.xlsx` held **1,726 sales rows with customer names and phone numbers**. Firebase Hosting publishes `www/`, so it was served to anyone at `danfosal-app.web.app/shitje_me_adresa_online.xlsx` (verified HTTP 200). It is also **in the public GitHub repo's history** (`DanfosAl/danfosal-app` is public), and it was still in `origin/main`. Nothing in the app referenced it. It has now been removed from `www/`, and `firebase.json` Hosting now ignores `**/*.md`, `*.xlsx`, `*.xls`, `*.csv` and `*.code-workspace`, so internal notes stop being published too. **✅ Hosting redeployed September 15** (73 files) after the owner re-authenticated. The spreadsheet, the internal `.md` notes and the placeholder stub now return **HTTP 404**, while `index.html`, `warranty-card.html`, `customer-portal.html` and `service-tickets.html` return **200**. There is no way to know whether anyone downloaded the file while it was public. **⚠️ Still open:** purge it from git history and force-push, or make the repository private. This is the owner's decision.
- **Gmail SMTP password** in `config/email-config.json`. It was tracked locally but **never pushed**. It has been stripped from the checkpoint commit, is gitignored, and the file is quarantined. The scheduler's log shows Google already rejecting the credential. Still, confirm it is revoked.
- **The live Cloud Function's `/api/new-lead`** accepts unauthenticated writes to `onlineOrders`. This was flagged as a separate task.
- **`.gitignore` rewritten** around "only source is tracked". It now blocks secrets, `*.keystore`/`*.jks` (the remote is public), business data (`*.xlsx`, `docs/records/`, stock exports), toolchains and build output.

**Verified after the cleanup:** the watchdog ran exactly as the scheduled task runs it, exited 0, found the bridge at 1 instance with an unchanged PID, the print-capture service `Running`, and the inbox empty.

**Reinstall blocker found and fixed: Android files broke Windows updates.** The silent reinstall stopped twice with *"Failed to uninstall old application files. Please try running the installer again.: 2"*. Retrying cannot fix it, because the cause is deterministic:
- **Mechanism.** In update mode, electron-builder's uninstaller renames each installed file into `%TEMP%\nsXXXXX.tmp\old-install\<relative path>` so it can roll back. If any single rename fails, it runs `Abort`, which gives exit code 2. That temp prefix is 7 characters longer than `…\Programs\Danfosal App\`.
- **Cause.** The Windows build was shipping **Capacitor's Android native code**. That was all of `@capacitor/android`, plus `@capacitor/local-notifications/android/build/intermediates/…`, which are Gradle build outputs such as `*.png.flat`. The deepest path was 257 characters. Moved, it would become 264, over Windows' 260 limit (MAX_PATH). **84 installed files could never be renamed**, so the 1.4.1 install from August could not be updated in place. The build I had just made carried **128** such files, so it would have hit the same wall on its next update.
- **Why it's safe to exclude.** Electron never loads this code. The app only uses the `window.Capacitor` global, which the Android shell injects at runtime and which is guarded by `isNativePlatform()`. `main.js` and `preload.js` never reference Capacitor. The Android build compiles from the project's own `node_modules`, not from the Electron bundle.
- **Fix.** `package.json` `build.files` now excludes `node_modules/@capacitor/android/**`, `@capacitor/*/android/**` and `@capacitor/*/ios/**`, which also takes about 4.9 MB out of every install. To unblock the one-time update from the existing August install, the two offending folders were moved out of the installed app to `%LOCALAPPDATA%\Temp\dfs-capacitor-native-20260915\`. This was a same-drive rename, so it's reversible, and afterwards **0** installed files exceeded the limit.
- **Reinstalled September 15** with `/S /currentuser`, installer exit code **0**. The installed `app.asar` was replaced (dated 10:30, previously Aug 26). The new build and the new install both have **0** over-limit paths, so future updates will not hit this again. A listing of the installed archive confirms the customer spreadsheet, the placeholder stub, the internal `.md` notes, `.firebaserc` and the workspace file are all absent, and every app page is present.

---

#### **23. ALBANIAN INVOICE SCANNER READ THE PIXELS INSTEAD OF THE TEXT** — ✅ **FIXED & VERIFIED (September 21, 2026)**

**Reported:** a company customer's invoice came out almost entirely wrong — the customer's name with the `Emri:` label glued on, **Danfos's own address** as the customer's, wrong subtotal and total, and no items at all.

**Root cause.** `albanian-invoice-scanner.html` opened the PDF with pdf.js, **rendered each page to a PNG, and ran Tesseract OCR (English) on that picture**. A fiscal invoice from Platforma Qendrore e Faturave is digitally generated and already carries an exact text layer, which the page loaded and then threw away. Every field was therefore a guess at pixels: Albanian diacritics, the two-column layout and space-separated thousands (`2 750,00`) all came back mangled, which is where `200`/`750` came from. OCR was never needed for these files.

**Fixes:**
1. **Read the text layer** (`page.getTextContent()`), rebuilding visual lines from each item's coordinates: group by baseline `y`, order by `x`. pdf.js returns text in content-stream order, which separates a label from its value and interleaves table columns; regrouping restores the printed lines (`Shuma totale me TVSH: 1 200,00 EUR`) that the extractors expect. **OCR is kept as a fallback** for a page with no usable text layer (under 40 non-space characters), so photographed and scanned invoices still work.
2. **Buyer vs seller.** A fiscal invoice carries *two* parties with identical field names: the seller under `Shitës`, the buyer under `BLERËSI / KLIENTI`. A document-wide search for `Emri:`/`Adresa:` always found the seller because it is printed first — that is how Danfos's own address was being saved as the customer's. Extraction is now scoped to the buyer block, with NIPT captured too. Fallbacks only accept a bare `Emri:`/`Adresa:` when the document contains exactly one, so an ambiguous read leaves the field empty for manual entry rather than filling in our own company.
3. **Dual-currency totals.** These invoices print the same three labels twice, under `TOTAL NË EUR` and `TOTAL NË LEK`; whichever block came first won, making currency selection a matter of page layout. Totals are now read from the EUR block, and the subtotal is taken from the printed `Shuma totale pa TVSH` instead of being derived from `total - tax`.
4. **Items counted twice.** `SHPËRNDARJA E TVSH-SË` contains "TVSH", so it was mistaken for a product line; the name regex then failed, leaving the previous item pending, and the next VAT row banked it a second time. An item is now only banked when a new one genuinely starts, the accented spelling is matched, and the per-item appendix (`Specifikimi i hollësishëm…`, which reprints every row) ends the scan.
5. **Wrong product matched — this one would have moved stock.** The item matched **`BD 50/70 R Bp Classic`** when the catalogue contained the correct `BD 50/50 C Bp Classic (Stock: 15)`. In the word-by-word scorer, "karche**r**" matched the product word `R` and `C` matched "**c**lassic", so a 5-of-6 word score (70.8) beat the correct product's containment score (65). Nothing required the **model number** to agree. The matcher now disqualifies any candidate whose model numbers differ (`50/50` ≠ `50/70`), strips the `Karcher` prefix before comparing, and ignores single-letter words. A name that merely *contains* the search text without starting with it (`Filter WD3` for `WD3` — an accessory, not the machine) now scores below the auto-select threshold, so the user chooses instead of stock silently moving on the wrong product.
6. The banner said `EUR values extracted (EUR values ignored)`; it now names the LEK totals as the ignored ones.
7. The text path no longer spins up a Tesseract worker at all, so a digital invoice reads faster and still works if the OCR library fails to load.

**Verified end to end against the real invoice**, by driving the actual installed page (not a copy): pdf.js parsed the invoice PDF, and the shipped `albanian-invoice-scanner.html` plus `manual-pdf-processor.js` produced the right invoice number, date, customer, the buyer's address, subtotal, tax, total, and one item `Karcher BD 50/50 C Bp Classic` (qty 1) matched to the correct catalogue product — all 12 checks against hand-read values. Matcher spot-checks: `Karcher SC 3`→`SC 3`, `Karcher Puzzi 8/1`→`Puzzi 8/1 *EU`, `NT 30/1 Tact TE L`→`NT 30/1 Tact TE L *EU`, while `Karcher WD3` and an invented name correctly refuse to match.

**Follow-up, same day — the buyer's NIPT is now captured and used (September 21, 2026).** The buyer block extraction already read `NIPT: K00000000A` (the buyer's), but nothing downstream kept it. It now flows all the way through:
- A **NIPT** field appears on the review form, filled from the invoice and editable like every other field.
- It is stored as `customerNipt` on the `storeSales` record and as `nipt` on the customer profile.
- **Customer identification prefers it.** A NIPT is the registered tax identifier, so it matches a customer exactly, unlike the existing name comparison, which treats one name containing another as a match and can merge two different businesses. When an invoice carries a NIPT, profiles are matched on it first; when a profile is matched by name and has no NIPT yet, the invoice's NIPT is written to it, so the next invoice matches exactly instead of fuzzily.
- Also fixed in passing: the name comparison matched every customer when the name was empty, because `''.includes('')` is true. It now requires both names to be non-empty.

**Verified** against the same invoice: the form shows the buyer's NIPT, and the record that would be saved carries it as `customerNipt` alongside the correct customer, totals and item.

**Note on the invoice used for testing:** the owner saved that invoice from the fixed app at 11:45 on September 21. It is stored exactly once, with the right totals and one item matched to the real catalogue product `BD 50/50 C Bp Classic` (stock 15 → 14) — the correct machine, not the `BD 50/70 R` the old matcher chose. That sale and the customer's profile predate the NIPT change and therefore have no NIPT stored.

**Note:** `easypos-ocr-bridge.js` is a separate pipeline and genuinely needs OCR, because the print-capture service hands it PNG images of printed receipts. Its own matcher already carries the equivalent digit guard (Finding #21).

---

#### **106. E-INVOICES IN LEK FROM THE PLATFORM NEVER REACHED SALES** — ✅ **FIXED (December 30, 2026; tools only, nothing to release)**

The owner (30 Dec 2026) showed two rows under Sell › Import invoice › From Downloads: "?", €0.00, "needs
the day's exchange rate". One had waited since November.

- **Why**: `tools/paper-autopilot/sales-import.js` could convert easyPOS's e-invoices in lek, but not those
  of the Platforma Qendrore. They were kept with no data, so Review only said to import the PDF by hand.
- **Now**: a platform e-invoice in lek is converted at the Bank of Albania's rate (`settings/exchangeRate`)
  when that is within a week of the invoice, else at the till's rate of that week. When both are older it
  waits for the owner, but read, so Review opens it. The record says which rate was used.
- **Reading one again**: `node autopilot.js --sales --again "<file>"`, with `--rate` for a rate the owner gives.
- **Data**: the two invoices were added at the owner's word, and two older euro ones that had never been
  downloaded were filed and added the same day.
- **Checked**: `sales-import.test.js` (new) and the other paper-autopilot tests pass; a dry run gave the same
  figures as the saved sales; a second run adds nothing.

---

#### **105. NEW YEAR PRICES 2027: MACHINES +8.1%, WITH THE SHOP PC OFF ON THE DAY** — ✅ **DANFOSAL DONE (December 30, 2026); THE WEBSITE FOLLOWS BY ITSELF ON 1 JANUARY, 00:05** (tools only, nothing to release)

The owner (30 Dec 2026): prices up 8.1% from 1 January, machines only ("not accessories or detergents"),
without a cloud job, and the shop PC off over the holiday.

- **Danfosal**: `tools/price-rise/price-rise.mjs` raised 93 machines on 30 Dec in one transaction, with a
  backup (`dataFixes/price-rise-2027-01`), a mark on each product and a price-history entry. It runs once;
  `--undo` puts the old prices back and leaves alone any price changed since. Two machines were then kept
  at a higher price by the owner (`dataFixes/price-keep-higher-2026-12-30`).
- **Machines** are Kärcher part numbers starting with 1., plus a short list of the other brands' machines.
- **Website**: a small WordPress plugin of our own (`danfos-cmimet-2027`, kept with the site's other
  plugins, not in this repository) raises the same machines once, at 00:05 on 1 January.
- **Order matters**: the website sync copies Danfosal's Lek prices to the site, so
  `tools/website-sync/website-sync.mjs` sends no price before that hour.
- **Rounding**: Lek to the nearest 100 (under 1,000: nearest 10), whole-number sums in both tools, compared
  on 4,208 Lek values with no difference.
- **Checked**: `resources/app/tests/price-rise.test.mjs`; after the run all 93 were right and no other
  product had moved; the sync's dry run said the website prices are held.
- **To clean up in January**: see that the website's rise ran, then remove the plugin and the hold.

---

#### **104. THE VAT PAYMENT ORDER WAS NOT RECOGNISED: PAPER AUTOPILOT LEFT IT IN DOWNLOADS** — ✅ **FIXED (December 14, 2026; tools only, nothing to release)**

The owner (14 Dec 2026) asked for the new tax and service papers in Downloads to be filed and recorded as
expenses. Paper Autopilot's plan filed the social-insurance payment order (1900) and a service invoice,
but left the November VAT payment order (1000, `ReturnSheetPaymentOrder_...pdf`) as "Not recognised".

- **Why**: the tax office's VAT order spells its heading `URDHËR PAGESE` (no Ë) and carries no "deri
  më:" date, only "Nxjerrë në". `tools/paper-autopilot/classify.js` looked for `URDHËR PAGESË` only.
  The rule now takes both spellings, dates the paper by "Nxjerrë në" when there is no "deri më", and
  names VAT in full (`Tax payment order 1000 Tatimi mbi Vlerën e Shtuar 2026-11`), where the first four
  words cut it off. Insurance and profit-tax orders are named as before.
- **Data**: the owner's word, the same day. The November VAT and social/health insurance were added in
  Money › Expenses (category Taxes, Lek amount at the Bank of Albania rate of the order's day, kept in a
  `lek` field). The service invoice is the accountant's monthly fee: rather than a second expense, the
  repeating cost "Accountant" now carries the invoice's Lek amount for every month since it started
  (record `dataFixes/accountant-fee-2026-12-14`). Filing the papers out of Downloads is left to the
  owner (Check Downloads now, or the plan's `--apply`). A non-Kärcher purchase invoice is not read into
  the app by `sync.js`, so it is filed only.
- **Checked**: a dry run over the real Downloads files the VAT order under Tax › Payment orders › 2026 with
  the name above; the 26 tax papers already filed re-classify to the same names as before the change;
  the paper-autopilot unit tests (`node --test *.test.js`) pass.

---

#### **103. A WARRANTY CARD'S BUYER WENT NOWHERE: THE WALK-IN SALE KEPT NO NAME** — ✅ **RELEASED (December 14, 2026: Danfosal App 1.4.26)**

The owner (14 Dec 2026): a till sale made minutes earlier (Puzzi 10/1, 15:32) showed "walk-in" in
All sales though the warranty card written from it (GAR-2026-0041) named the buyer: "if i fill a name
in warranty it should show on the sale list and create a customer for that sale". Danfosal's
warranty dialog (`www/app/warranty.js`, used from the till's "Sale saved" panel and from a sale)
saved the name on the card only. (Garanci's issue form already writes a changed name onto the sale it
picks, with a confirmation.)

- A sale or order with no name (empty, or a walk-in placeholder per `WALKIN`) takes the card's buyer
  as `clientName`; the till's "Sale saved" panel shows it. A sale already in someone else's name keeps
  it (the card may be for whoever uses the machine).
- When the card's buyer is the sale's, and no customer profile carries that name (own name, alias or
  merged, compared by `customerKey`), a profile is created: `customers` {name, status Active,
  source 'warranty'}. `hasProfile()` exported for that check.
- Data: the 15:32 sale given the name and the buyer a profile (record
  `dataFixes/warranty-card-name-0041-2026-12-14`). No other sale had a named card and no name. At the
  owner's word the six earlier buyers named on both sale and card (GAR-2026-0033 to 0039) were given
  profiles too, with the phone and address their order carried where there was one (record
  `dataFixes/warranty-buyer-profiles-2026-12-14`). Every warranty-card buyer now has a profile.
- Test: `tests/warranty-sale-flow` (danfosal): a walk-in till sale's card names the buyer, the sale
  and the list take it, one profile; a second card for the same buyer makes no second profile; a card
  for a named sale's buyer makes the profile.

---

#### **102. ONLINE ORDERS HAD NO MARGIN AND COUNTED IN NO PROFIT** — ✅ **RELEASED (December 14, 2026: Danfosal App 1.4.26)**

The owner (14 Dec 2026), on Sell › All sales: online orders not processed yet show no margin, "is
this because they are not delivered yet or what". Neither: an online order that never went through
the till (no linked EasyPOS receipt, Finding #87) had `margin: null` hard-coded in the list, and every
profit figure (Insights, its dashboard pages, Today's 30-day margin and this month's gross) counted
its revenue but none of its cost or profit. Over the 12 months to 14 Dec 2026 that left out 54 orders,
53 of them costable.

- `orderCosting(m)` (data.js): an order's goods cost, net, from each line's product at today's cost
  (costs were corrected from Kärcher's invoices in Sep 2026; the cost older order lines carry was
  written then, in two conventions: VAT-inclusive and net), else the line's own cost; null when any
  line has neither. `goodsNet` leaves the delivery fee out; `shipNet` is that fee. `orderMargin(m, o)`
  = margin on the goods.
- The ledger (`salesLedger`) gives each order `cost` = goods cost + delivery fee (the fee goes to the
  courier), so its profit is its goods' and revenue is unchanged. Insights' monthly bars put online
  orders in profit / cost / cost unknown like any sale (the separate blue "Online orders" segment is
  gone; the tooltip still says how much was online); Gross profit, Margin and Costed include them;
  dashboard monthly `costed_net`/`cost`/`uncosted_net` and the 12-month snapshot too; `analyze()`'s
  30-day margin and the month's gross take them in.
- Sell › All sales shows each order's margin on its goods; the summary counts orders; the order
  drawer shows "Margin €x · y%" (or "on its receipt" / "a cost is unknown").
- Live effect: the 12-month gross profit rose by those orders' profit; the margin fell about one point
  (online orders sell slightly below the shop's average). The 12 Dec web order stays
  without a margin until "Rulopak Sanitary Anti-Lime Quick 0.7L" gets a cost price.
- Test: `tests/warranty-sale-flow` (danfosal): an order with a €4 delivery fee shows 39% in the list
  and "Margin €58.00 · 39%" in its drawer; an order with an unknown cost shows "–".

---

#### **101. COURIER FEE: WHAT DELIVERY COSTS, BY TOWN AND WEIGHT (DANFOSAL + DANFOS HQ)** — ✅ **RELEASED (December 14, 2026: Danfosal App 1.4.25 on GitHub, Hosting, this PC and Danfos HQ)**

The owner (14 Dec 2026), with the courier's price list open in Chrome: a button in Danfos HQ to work out
the courier fee when a customer asks, in Danfosal too if needed, and for orders to know each machine's
weight: "since there are no weights registered now in the system, the system will know as we go, once
manually added it saves to that machine".

- **The price list** (Mr. Courier portal, Tarifat: 5 zones, 110 named places, base price for the first
  2 kg, per kg up to 50 kg, per kg 50 to 100 kg, per 20 kg over 100 kg, volume sizes M/L/XL/XXL, 1 to 8
  euro pallets) is the owner's negotiated price, so it lives in Firestore `settings/courierRates`, not in
  this public code. Five other names are kept with it (`aliases`): Tiranë (Zona 1, inside the ring road),
  Kamëz (2), Fushë-Krujë (3), Bajram Curri (5) and Prrenjas (5, not on the list; the owner's parcel of 9
  Dec 2026 was charged so). Data loaded by `loadAll()` as `model.courierRates`.
- **How it counts** (`www/app/courierfee.js`, pure): the zone's base covers 2 kg; each further kilo,
  rounded up, adds the zone's price; a bulky box costs at least its size's price. Checked against the
  owner's last 100 parcels in the portal: 83 match to the lek; the rest are older prices (Zona 4
  cost less per kg before June), Tirana addresses outside the ring road (charged Zona 2) and places the list
  doesn't name. With the saved list, the app's code gives 18 of 18 sampled recent charges exactly.
  Places are found the way people write them: "Durrësi", "Shkodra", "Korça", "Corovode", the start of a
  name; in an address the town named last wins, and a named part of Tirana (Kashar) beats "Tiranë". 305
  of the 313 order addresses on file get a place.
- **Weights:** `products.shipWeightKg` (packed, kg), `shipWeightFrom` ('karcher' | 'owner'),
  `shipWeightAt`, optional `shipSize` (M/L/XL/XXL). Typed once in the calculator (or Stock › a product)
  and kept. 55 products were given Kärcher's own packed weights from the packing lists in
  `E:\Danfos Papers\Kärcher` (per piece, gross; the middle value where lists differ: SC 3 4.5 kg, SE 4
  11.1 kg, Puzzi 10/1 14.6 kg); record `dataFixes/courier-fee-setup-2026-12-14`. They agree with what the
  owner declared to the courier (SE 4 parcel 11 kg, SC 2/SC 3 5 kg).
- **Screens** (`www/app/couriercalc.js`): **Sell › Courier fee** (products in the parcel, place, zone,
  box size, anything else in kg; the fee in Lek and euros, how it was reached, "Copy for the customer":
  "Transporti me korrier për në Durrës: … lekë."); Online orders has a link to it; the **online order
  form** has a Courier section that finds the place in the address and offers "Use as shipping fee";
  **Stock › a product** has Packed weight and Courier box size. `sell.html?bare` (workspace.js) shows one
  screen without title, tabs or search bar.
- **Danfos HQ** (`E:\Danfos HQ\app\courier-fee.js` + `.css`, index.html; backup
  `index.html.backup-2026-12-14`): "🚚 Courier fee" in the top bar opens `/danfosal/sell.html?bare=1#courier`
  in a side panel (HQ's own Danfosal copy, same sign-in); it loads once and stays ready; ↺ starts a new
  parcel. Works once `sync-apps.py` has copied this release into HQ.
- Tests: `tests/courierfee.test.mjs` (made-up price list) and `tests/courier-flow` (calculator, weight
  kept, bulky box, ?bare, order form, Stock). HQ checked on a scratch copy with the same stand-in.

---

#### **100. A WARRANTY CARD MADE IN DANFOSAL PRINTED NO CATALOGUE NUMBER** — ✅ **RELEASED (December 14, 2026: Danfosal App 1.4.24)**

The owner (14 Dec 2026), printing GAR-2026-0039 for an Instagram order: "Numri i katalogut" was empty.
Danfos Garanci saves each machine's `modelCode`, but Danfosal's own dialog (Sell › a sale or an online
order › Warranty card, `www/app/warranty.js`) saved only `{name, serialNumber}` and opened the print page
without it.

- `catalogueNumber()`: the line's own code, else the code of the product it points at (`productId`,
  `costProductId`, or an online order line's `id`), else the catalogue's one product with exactly that
  name. The dialog shows it beside each machine; the card saves `modelCode` and `sourceItemIndex` (as
  Garanci does), and the print page gets `catalog=` plus the card's `id` (so it also shows the
  certificate number, as a reprint does).
- Data: GAR-2026-0039 given 1.081-150.0 from the product its order line points at (backup
  `dataFixes/warranty-card-0039-catalogue-2026-12-14`). Six older cards had the same gap; at the
  owner's word they were filled from their sale lines (backup `dataFixes/warranty-cards-catalogue-2026-12-14`):
  four Kärcher/Star catalogue numbers, and the Star products' short Stock codes ("BORA", "STAR HEAT")
  where the catalogue has nothing longer. Every live card now has its catalogue number.
- Test: `tests/warranty-sale-flow` (danfosal) makes a card from a sale whose lines carry no code: the
  dialog shows the numbers, the card saves them with the line index, the print link carries them.

---

#### **99. CUSTOMS THAT ARRIVED AFTER THE DELIVERY WAS BOOKED; DUTY SHARED BY CUSTOMS CODE, NOT OVER EVERYTHING** — ✅ **RELEASED (December 14, 2026: data fixed; Danfosal App 1.4.23 on GitHub, Hosting, this PC and Danfos HQ)**

The November Kärcher delivery was booked into stock on 4 Dec before its Albanian customs declaration
(Finding #93, the owner's choice), so its cost was Kärcher's net price only. The final declaration
(ASYCUDA, dated 7 Dec, signed 8 Dec) reached Downloads on 14 Dec, and the owner asked to "file it properly
in the cost of the machines and all financial datas".

- **Filed:** the Paper Autopilot read it as `Customs/2026/2026-12-07 Customs declaration <number> KARCHER
  D.O.O.pdf` (a copy was filed, so Downloads was not touched; the weekly sweep sends the Downloads copy to
  the Recycle Bin as an exact copy) and synced it into `purchaseDocs`. Purchases links it to the four
  invoices of 27 Nov by itself: the declared value equals the three invoices plus the free warranty part's
  "Custom limit".
- **Why the old sharing was wrong for it** (`purchasing.js`): duty was shared over every line without EU
  preference, by value. On this delivery no line was marked EU, yet duty depends on the customs code: the
  vacuum cleaners and SE 4 / WV 6 paid 10%, the detergent 6%, the steam cleaners, Puzzi and accessories
  nothing. Shared by value, the SC 3 would have carried duty it never paid. Now `dutyByCode()` gives each
  declared item's duty (ASYCUDA states it per item) to the invoice lines with the same customs code, by
  value; when it cannot place all of it (an invoice known only from the statement, lines without codes)
  the whole declaration falls back to the old sharing, never half and half. Fees (everything but duty and
  VAT) are still shared by value; import VAT is still left out (reclaimed on the VAT return).
  `tests/purchasing.test.mjs` +2 tests (made-up numbers).
- **Data written** (backup `dataFixes/customs-<declaration number>`), with the same reasoning as Purchases:
  the 13 products' 4 Dec batch gets `cost` = landed unit cost, `extraCost` (duty + fees per unit) and
  `customs`; each product's `baseCost`/`cost` follow (all still held the booked cost). The free K7 part
  stays at 0. The 7 sales recorded since the booking with the booked cost (warranty sales, Finding #98)
  carry the landed cost. Nothing goes to Expenses: customs is part of the goods' cost there (it would
  count twice), and Expenses only holds rent and salaries.
- **Check:** duty placed = the declaration's duty to the cent, fees likewise; every product still sells
  above its new cost.

---

#### **98. A MACHINE SOLD WITH A GARANCI CARD BEFORE ITS EASYPOS RECEIPT WAS NOT A SALE AT ALL** — ✅ **RELEASED (December 14, 2026: Danfosal App 1.4.22; Danfos Garanci 1.3.0 built, the owner installs it)**

The owner (14 Dec 2026): "sometimes i do sell out of easypos and record them later since i still didnt
upload in the magazine the new items or if the easypos system doesent work, but i release a warranty for
those sales. can you make so when i make a warranty card if nothing is coming from easy pos, you still
record it as sale and identify the machine and everything, and latter when if i print any invoice from
easypos you make the prooper link". Asked, the owner chose: the price box filled in with the shop
price; ask in Danfosal when unsure; record and link the old cards.

- **Cause:** Garanci's "Lësho garanci" without a receipt from the list saved only the card
  (`saleType: 'manual'`, `saleId: null`). No sale, no stock movement, no revenue. When the receipt was
  printed later, nothing linked it to the card. Of 32 cards on 14 Dec, 14 had no sale. 3 had a receipt
  that is surely theirs (348, 368, 387/2026). 8 from December had none, and their machines had not
  left stock (SC 3, SC 2 EasyFix, WD 3 + FJ 6, a STAR vacuum). 3 are unclear (a BD 50/50 from
  September, a K 5 + PCL 6 and a K 4 from October).
- **Garanci (issue.html):** with no receipt picked, a ticked box "Regjistro shitjen në Danfosal" adds a
  price box to each machine. Picking the machine fills in the shop price (Lek for a product priced in
  Lek, at the day's rate from `settings/exchangeRate`). The review shows the sale, its total and what
  leaves stock. The card's transaction also writes a `storeSales` doc: `type: 'store'`,
  `source: 'warranty'`, the machines linked to Stock by code (else exact name), their serials, `cost`
  and `netCost`, the customer, the day of purchase, and
  `warrantySale: {status: 'waiting', certNo, cardId}`. Linked machines get `stock: increment(-1)`, and
  the card gets `saleId`/`saleType: 'storeSale'` with machine k = line k. A machine with no price is
  refused. If the typed receipt number is a sale Danfosal already has (`findSalesByInvoice`: the
  receipt number with or without the device suffix), the card goes with that sale and nothing new is
  recorded. Unticked, it is the card alone, as before. Waiting sales are left out of "5 faturat e
  fundit".
- **Danfosal (warrantysale.js, warrantylink.js):** when the data loads (Today and every workspace), each
  waiting sale is paired with the EasyPOS receipts printed from a day before to 45 days after it. The
  same machine means the same Stock product, else the same code, else one name inside the other.
  Receipts are left out when they are an online order's, have a card of their own, or are returns. A
  pair joins by itself when the receipt carries the number typed on the card, or the card's customer,
  or when it is the only receipt with all of the sale's machines and nobody else's name, for the only
  sale it can be (or the only sale whose machines it has exactly). Anything else is a question in Sales
  ("Same sale" / "Not the same", kept in `settings/warrantySales.notSame`, or "pick its receipt"), with
  an item on Today.
- **Joining (one transaction):** the receipt becomes the sale. It gets the serials, the card's customer if
  it says walk-in, and the day the machine was sold (`timestamp`; the print time is kept in
  `warrantySale.receiptAt`). It also gets `warrantySale: {status: 'linked', certNo, cardId,
  recordedSaleId, recordedTotal}`. The waiting sale is deleted, or keeps only the machines the receipt
  didn't have. The card's `saleId`, `sourceItemIndex` and invoice number move to the receipt. Stock
  that both took comes back once: Garanci's line and the bridge's matched line (`productId`). A
  receipt line the till didn't know gets the warranty line's product as `costProductId`, so Stock ›
  Link receipt items doesn't ask about it and take it twice. "No EasyPOS receipt for N days" uses
  `receiptAt`. The EasyPOS bridge is unchanged.
- **Checked:** `tests/warrantysale.test.mjs` (10 tests: product by code/name, shop price, the sale behind
  a card, a typed receipt number, which receipt can be whose, joined only when nothing else could be
  meant, joining, two of one model on one line, a machine the receipt lacks, the Garanci copy). All 133
  `node --test` tests pass. `tests/warranty-sale-flow/warranty-sale-flow.cjs` (Electron, fake
  Firestore) passed both screens: Garanci 20 checks, Danfosal 9. `tests/lease-flow` still passes after
  the shared fixture learned increment, range queries and `tx.delete`. Danfos HQ's `sync-apps.py`
  patch still applies to the new issue.html. A read-only run against the live data showed what the
  backfill would write: no receipt printed since matches the 8 December cards.
- **Old cards (14 Dec, the owner's OK; backup `dataFixes/warranty-sales-2026-12-14`):** GAR-0006, 0016 and
  0036 now point at receipts 348, 368 and 387/2026. GAR-0022 and 0023 (October) and the 8 December
  cards are sales waiting for their receipt, at shop prices (Lek at 89.43). Their machines left stock,
  except the K 4 of GAR-0023: the 30 Nov count had already set it to 0, so that line carries the product
  as `costProductId` only and takes no stock. GAR-0017 (BD 50/50, 30 Sep): the owner first thought of
  the 21 Sep invoice, but the name on the card is the one on receipt 367/2026 (10 Oct), and the owner
  said to link it there (backup `dataFixes/warranty-card-0017-2026-12-14`). Every live card now has a
  sale.
- **Release (14 Dec):** GitHub release v1.4.22 published, so desktops update themselves; installed on
  the shop PC; Danfos HQ's copies refreshed. The Hosting step stopped because the Firebase sign-in had
  expired. The owner signed in again and Hosting was deployed the same day: the web version and the
  phones' manifest say 1.4.22.

---

#### **97. THE MORNING WEBSITE SYNC GAVE UP WHEN THE PC HAD JUST WOKEN AND THE INTERNET WAS NOT BACK YET** — ✅ **LIVE (December 14, 2026: the scheduled task runs the checkout's `tools/website-sync`, no app release needed)**

Found in the owner's check-up of 14 Dec 2026 ("can you check how the apps are doing"). The owner, asked: "yes do both".

- **Cause:** the shop PC sleeps at night and over the weekend. On 11 Dec it woke at 09:20, and the
  scheduled task started `website-sync.mjs --daily` six minutes later. The internet was not back yet, so
  the first Firestore read failed with `14 UNAVAILABLE: Name resolution failed for target
  dns:firestore.googleapis.com:443`. Nothing tried again that day: the 07:30 trigger had passed and the
  logon trigger fires at a logon, not at a wake-up. That day had no rate, no stock push and no order
  catch-up. The website order webhook still brought orders in on its own.
- **Fix:** the scheduled run (`--daily`) first waits for the internet. Every 30 seconds, for up to 20
  minutes, it looks up the names of `firestore.googleapis.com` and the website, and logs "No internet
  yet ... waiting" once. If a run then fails because of the internet (`isNetworkError`: UNAVAILABLE,
  ENOTFOUND, EAI_AGAIN, fetch failed, ...), it tries again 10 minutes later, at most 3 tries in all. A
  refusal by the website or any other error is not tried again. A run that is waiting keeps its
  `running.lock` fresh, so the logon trigger does not take it over after 15 minutes. The run itself moved
  into `syncOnce()` unchanged; trying it again is safe because every step compares before it writes (Lek
  recount, website changes, order plans). `--website-only` (started by the app), `--dry-run` and
  `--push-only` do not wait and do not retry.
- **Checked:** `tests/website-apply.test.mjs` (new: which failures count as the internet; waiting until
  the internet is back, waiting in vain, no waiting when online). All 123 `node --test` tests pass. A real
  `--dry-run` worked, and the waiting worked against the real names and a made-up one.

---

#### **96. A TILL RECEIPT WRITTEN IN LEK WAS COUNTED IN EUROS AT A FIXED 95.5, NOT THE DAY'S RATE** — ✅ **LIVE (December 5, 2026: the bridge runs from the shop PC's checkout, no app release needed)**

The owner (5 Dec 2026): "i made a sale now but i think the exchange rate registered from the danfosal is wrong".

- **Cause:** a EUR receipt prints its own total in euros, so no rate is involved. A receipt written in lek
  prints only `TOTAL LEK` and no `Kursi`, and `easypos-ocr-bridge.js` then fell back to
  `LEK_PER_EUR = 95.5`, a rate from early 2026. With the Bank of Albania at 89.52 the sale was booked
  about 6% short. `settings/exchangeRate` (website sync, Bank of Albania page) was right all along:
  89.52 of 4 Dec, and the Bank had published nothing newer.
- **Fix:** before each receipt the bridge reads `settings/exchangeRate` (`loadLekRate`; the last good
  value is kept if a read fails). `lekRateFor` picks a rate printed on the receipt first (a EUR receipt's
  lek total was worked out at it), then the day's Bank of Albania rate, then 95.5 with a WARN. Total and
  lines use the same rate. A lek sale (and a lek refund) now stores `easypos.lekTotal`, `lekRate` and
  `lekRateFrom`. `easypos.lekPerEur` is unchanged: it is still the till's printed rate, which the Paper
  Autopilot reads.
- **Data:** it was the only lek receipt in `storeSales`. It was recounted at 89.52, before/after in
  `dataFixes/sale-lek-rate-2026-12-05`. Its item, CA 50 C Eco 5 l (6.296-054.0), had never been in
  Stock although bought on two Kärcher invoices, so it was added the way Stock › New product does (Lek
  price, cost from the invoice, stock from the records with a note to count). This sale and the two
  earlier till sales of it were linked the way Stock › Link receipt items does (`costProductId`,
  `costSource: 'linked:owner'`), without taking stock off again.
- **Checked:** `tests/easypos-ocr-bridge.cjs` (new: a made-up lek receipt at 89.52; the 95.5 last
  resort; a EUR receipt keeps its own rate and gets no lek fields); all 120 `node --test` tests pass;
  `loadLekRate` read 89.52 (Bank of Albania 2026-12-04) from Firestore; the bridge was restarted
  through `run-startup-hidden.vbs` (inbox empty) and started cleanly.

#### **95. THE DESKTOP APP NEVER INSTALLED AN UPDATE: EVERY DOWNLOAD WAS REFUSED AS "NOT SIGNED"; EVERY DEVICE NOW REPORTS ITS UPDATES** — ✅ **RELEASED (December 4, 2026: Danfosal App 1.4.20)**

The owner (4 Dec 2026): "i dont have the on the air update for the android and desktop app".

- **Desktop, cause (proven on the shop PC):** electron-builder wrote `publisherName: Danfosal` (from
  `build.win.publisherName`) into the installed `resources/app-update.yml`. With that, electron-updater
  checks the downloaded installer's Authenticode signature before running it; our installers aren't
  code-signed (`Get-AuthenticodeSignature`: NotSigned), so every update was downloaded and then thrown
  away ("New version ... is not signed by the application owner"). No log was kept, so nothing showed.
  Finding #80's "the desktop apps were not affected" was wrong: they never updated either.
- **Desktop, fix:** `build.win.verifyUpdateCodeSignature: false`, so `app-update.yml` no longer asks for
  a signature (an update still comes only from the GitHub release over HTTPS, checked against the
  SHA-512 in `latest.yml`). `main.js` keeps `<userData>/update-log.txt` (each check, download, error).
  An installed 1.4.19 or older keeps its own `app-update.yml`, so each PC installs
  `Danfosal-App-Setup-1.4.20.exe` once; from then on it updates itself.
- **Android:** the manifest, the zip, its SHA-256, CORS and the plugin calls were all checked and are
  right; no phone or emulator was at hand to see what a phone does. The likeliest cause is that the
  phones still run the 1.4.2/1.4.3 APK, whose update code can't reach the plugin (Finding #80) and which
  can't fetch the fix itself: each phone installs the newest APK once.
- **Reports (new):** `www/app/updates.js` writes what each device last found to Firestore
  `appDevices/<device id>` (the id is made once per device and kept in its storage): `platform`
  (android/windows), `model` (phone model or PC name), `version` running, `apk` (phone), `latest`,
  `status` (latest, next-start, needs-apk, offline, downloading, ready, error), `error`, `checkedAt`.
  Phones report after every check (hourly, or Settings › Check for updates) and when the start
  confirmation fails; PCs report their updater's state a minute after the app opens and then hourly.
  A failed phone check now shows its reason in Settings instead of a bare "Couldn't check".
- **Checked:** `tests/updates.test.mjs` (6 tests, 2 new: a phone's report including a failed download;
  the desktop report, at most hourly and never from the source folder); all 120 tests pass.
  electron-builder 24.13.3 adds `publisherName` to `app-update.yml` only when
  `verifyUpdateCodeSignature` isn't false (`getAppUpdatePublishConfiguration`); the web version was
  loaded in the browser: nothing runs there, no errors.
- **Proven on the devices (4 Dec 2026, evening):** 1.4.20 was installed by hand on the shop PC and the
  owner's phone (Samsung SM-S931B); the installed `app-update.yml` has no `publisherName`; both reported
  to `appDevices`. 1.4.21 (no app changes) was then released with `--skip-install`. Shop PC
  (`update-log.txt`): 20:42:57 downloading 1.4.21, 20:43:04 ready (accepted - the step every earlier
  version failed), restart, 20:45:06 running 1.4.21. Phone: 20:45:36 next-start (downloaded, checksum
  passed), the owner left the app and came back, 20:47:23 running screens 1.4.21 on APK 1.4.20, status
  latest. The other Windows PC and the second Android device still need 1.4.20 (or newer) by hand once.
- **Small lag:** a PC's report goes out at most once an hour, so after an update its `appDevices` entry
  can show the old version for up to an hour; `update-log.txt` on the PC is immediate.

#### **94. AN ORDER LINE FOUND ITS PRODUCT BY NAME ONLY: A RENAMED PRODUCT WAS BOOKED WHILE ITS LINE KEPT WAITING** — ✅ **RELEASED (December 4, 2026: Danfosal App 1.4.19)**

The December Kärcher delivery was booked into stock, but the RM 760 iCapsol line on the order list stayed
"waiting": the product had been renamed after it was ordered ("1KG" -> "0.8KG", the real pack size),
and Stock › Order list and Receive delivery matched an order line to its product by name only.

- `orderlist.js` `productForLine` (used by the Order list and by Receive delivery to tick lines off) now
  takes the product the line was put on the list for (`productId`), else the same Kärcher material number
  (`code`, ignoring dots, dashes and spaces), else the name as before - the same order Stock › Next order
  (`nextorder.js`) already used.
- The one line affected was put right by hand the same day; nothing else changed.

#### **93. A DELIVERY THAT CAME AS PAPER: LAYERED SCANS READ, AN ORDER'S PART PAYMENT COUNTED ONCE** — ✅ **FIXED (December 4, 2026; the app part ships with the release after 1.4.17)**

The November Kärcher delivery (two orders, plus a free warranty part) reached the owner only as paper:
the customs agency scanned the invoices and Kärcher's Croatian export declarations. Danfosal showed
nothing and filed nothing ("Scan: not recognisable"). The owner asked what it had recognised, and to
get the costs and the customs right.

- **Why the scans were unreadable**: the agency's scanner saves each page in layers, a faint
  low-resolution grey picture underneath and the text on top as a sharp 1-bit mask
  (`paintImageMaskXObject`, CCITT). `tools/paper-autopilot/ocr.js` read only `paintImageXObject`, i.e.
  the near-blank background. It now also takes image masks (their data sits in `page.objs` under the
  mask's id) and reads the biggest picture: both scans now read cleanly. `classifyScan` also knows a
  Croatian export declaration (`DEKLARACIJA`, `Carinarnica`, `Izvoznik`) as customs papers. A scan is
  still never read for figures, only told apart and filed.
- **The invoices themselves**: typed from the scan into `purchaseDocs` (same shape as
  `readKarcherInvoice`, `readFrom: 'scan'`, every line and total checked against the invoice and the
  export declarations' value), so Stock › Purchases links them to their orders and payments. What
  Kärcher didn't deliver yet stays waiting on the order list by itself.
- **Part payment against an order invoiced in parts** (`purchasing.js`): a "Pagesë pjesëshme ..."
  payment naming the order was compared with each invoice on its own, so every invoice smaller than
  the payment looked paid and the rest never reached You owe. The order's invoices (PDFs and the
  statement's) now use the money up once, oldest (then lowest number) first: paid, part paid with what
  is open, or open. `tests/purchasing.test.mjs` (4 tests).
- **Into Receive** (`purchases.js`, `receive.js`): a part-paid invoice sends only what is open to You
  owe (it sent the whole invoice), and the due date comes from the invoice's terms ("30 days netto"),
  not today.
- **Customs**: the Albanian declaration comes after the agency's draft; until it is in, the delivery is
  not booked (owner's choice, so customs is in the cost). For the agency, a product list whose weights
  add up to the papers: Kärcher's net weight per customs code from the export declarations, each
  invoice's printed gross shared over its lines.
- Data written: 4 `purchaseDocs` (`dataFixes/karcher-delivery-2026-12-04`). Checks: paper-autopilot
  tests pass; app tests 118/118.

#### **92. MACHINE LEASES: DAILY RENTAL WITH A PRINTED A4 AGREEMENT, IN DANFOSAL AND DANFOS GARANCI** — ✅ **RELEASED (December 4, 2026: Danfosal App 1.4.17 on GitHub, Hosting and this PC; Danfos Garanci 1.2.0 built, the owner installs it)**

The owner asked (3 Dec 2026) for a lease agreement for renting machines by the day: pick the machine,
serial, condition, prepayment, a deposit that comes back, days, accessories; the Danfos logo on top;
"as bulletproof as possible" under Albanian law; photos of the ID card and of the machine (phone camera);
a NIPT for companies but always the signing person's name and personal number; a printable PDF to sign.
Owner's decisions: a list of rental machines; late = every started day at the daily price; a company's
signer also guarantees personally (surety); **euro**; a day = 24 h from handover with 1 h grace; back
early = unused full days refunded; ID photos deleted 6 months after settling; signed on paper.

- **Code** (one copy, used by both apps): `resources/app/www/app/lease/lease-core.js` (rules: day count,
  settlement, NIPT / personal number check, Albanian amounts in words, photo compression),
  `lease-store.js` (Firestore), `lease-ui.js` (all screens, `lang` en/sq, own `lz-` styles that take the
  host app's colours). Copied to `WarrantyApp/www/js/lease/`; `tests/lease.test.mjs` (17 tests) fails while
  the copies differ. Danfosal: Service › **Leases** (`service.html#leases`, menu entry). Garanci: **Qiraja**
  (`qira.html`, `js/qira.js`, menu entry).
- **Agreement**: `www/lease-agreement.html?id=` + `app/lease/lease-print.js`, Albanian, A4 with the Danfos
  logo (`assets/danfos-logo.jpg`, from danfosal.com), footer "Kontratë qiraje QRA-… · Faqe X nga Y · Sigla"
  on every page (CSS @page margin boxes). Parties (person, or company + representative), Table 1 machine
  (serial, condition, accessories, value if lost), Table 2 period and money (amounts in words), 17
  articles citing the Civil Code (lease 801-821, delay 450 / 482, set-off 514-516, surety 585-590,
  express termination 702), Law 124/2024 on personal data, Tirana first-instance court without limiting
  consumer rights; main signatures; the onerous clauses approved separately (art. 686); the guarantor's
  declaration for companies; Annex 1 handover protocol with photos; Annex 2 return protocol (filled in after
  the return, blank lines before); optional copy of the ID. A deposit is "depozitë garancie" - not "kapar"
  (art. 601-602 would make it forfeit / double) and not insurance. `?demo=person|company|returned` shows
  made-up data without signing in. Desktop: opens in its own window with "Ruaj PDF" (main.js gives that
  window the preload; save-page-pdf `cssPage` uses the page's own @page) into `E:\Danfos Papers\Reports\Leases`;
  phone and Garanci: the hosted page in the browser (print / save as PDF there).
- **Data**: `leaseFleet`, `leases` (+ `photos` subcollection), `leaseSettings/main` (who signs for Danfos),
  `counters/leaseNo` -> QRA-YYYY-NNNN (see the data model). No rule change (the owner's account reads all).
- **Checks**: lease tests 17/17; all 14 main-app test files pass; Garanci models PASS; the whole flow run in
  Electron against an in-memory Firestore stand-in, in Garanci (Albanian) and Danfosal (English): new lease
  with ID + machine photos (compressed to ~25-30k characters), numbering, payments at handover, extend,
  return 1 day 3 h late with a missing accessory and cleaning (6 days charged, 120 kept from the 150 deposit,
  30 back), closing, ID photos due 6 months later, the 6-month clean-up of an old lease's ID photo (machine
  photo kept), fleet status. The agreement rendered to PDF: 5 pages for a person, 6 for a company.
  That flow is kept as `resources/app/tests/lease-flow/lease-flow.cjs` (+ `fixture.js`; never contacts
  Firebase): `.\node_modules\.bin\electron tests\lease-flow\lease-flow.cjs` in resources\app runs both apps
  (or add `danfosal` / `garanci`), screenshots in %TEMP%\danfosal-lease-flow. Run it after any lease change.
- **Released 4 Dec 2026**: Danfosal App 1.4.17 with `release.mjs` (GitHub release v1.4.17, Hosting - so
  danfosal-app.web.app/lease-agreement.html, which Garanci and the phone print from, is live - and this PC;
  screens only, phones keep their APK). The script stopped at its last commit because GOLDEN_MANIFEST.md was
  edited while it ran (it checked the whole working tree); the PC install and Danfos HQ refresh were done by
  hand, and the check now looks only at the staged phone manifest. Danfos Garanci 1.2.0:
  `WarrantyApp\dist\Danfos Garanci Setup 1.2.0.exe`, package check passed; the owner installs it.
- Still to do: the owner adds the rental machines and who signs for Danfos (Leases › Fleet); no real lease
  data yet. A lawyer's read of the agreement is still advised.

#### **91. SELL › ONLINE ORDERS: WEBSITE ORDERS ARRIVE BY THEMSELVES, EVERY DETAIL FILLED IN** — ✅ **LIVE (December 2, 2026: cloud function, WooCommerce webhooks, morning sync and AI Commerce 4.12.2 live; the app screens below ship with the next app release)**

Asked by the owner on 2 Dec 2026: "when someone makes an online order, it shows on our danfosal app
automatically with all the details filled". Found: the morning website sync already copied website
orders, but only once a day, it had never fired (13 website orders in 13 months, the last #17331 on
18 Aug, outside its 45-day window), it filed them as "Processing" (Danfosal's "receipt printed", so
receipt linking skipped them), took no stock, dropped the email and showed no website details.
Owner's choices: instantly via the cloud; take the stock (give it back if cancelled on the website);
arrive as Ordered, show all details, a Today alert.

- **One module, two ways in** (`resources/app/functions/website-order.js`, tests
  `tests/website-order.test.mjs`, 8): `fromWoo` reads a WooCommerce REST order (name, phone, email,
  address lines 1+2, city, note, payment, `date_created_gmt`, where the buyer came from from WooCommerce's
  order attribution, items with the AI Commerce link code or the SKU); `planWebOrder` decides create /
  update / link / skip; `applyWebOrder` writes the order and its stock in ONE Firestore transaction
  (doc `onlineOrders/web-<WooCommerce id>`, so the webhook, a repeat delivery and the morning sync
  never add it twice or take stock twice). Status map: processing -> **Ordered**, pending/on-hold ->
  Pending, completed -> Paid, cancelled/failed -> Cancelled, refunded -> Returned; WooCommerce's open
  statuses never pull an order back from Processing/Shipped/Delivered/Paid. New orders take their
  matched items from stock (`stockDeducted`, like a typed order); cancelled/refunded on the website
  gives back only what the order took (none once its easyPOS receipt is linked, which already hands
  the stock over); reinstated takes it again. A typed order with the same name/phone within 4 days is
  linked, not doubled. Checked on the 13 real past orders (in memory): every item matched a product,
  the 2 typed by hand were found.
- **Instantly** - WooCommerce › Settings › Advanced › Webhooks 1 "Danfosal App – porosi e re" (Order
  created) and 2 "… e ndryshuar" (Order updated), API v3, both active, delivery URL
  `https://instagramwebhook-fhxphpymhq-uc.a.run.app/website-order`. It is a route on the existing
  public `instagramWebhook` function (now Node 22, firebase-functions 6.6.0 / admin 13.10.0) because
  info@danfosal.com may neither make a NEW function public nor grant Secret Manager access. The
  signature (base64 HMAC-SHA256 of the body) is checked with `WOO_WEBHOOK_SECRET`, a function setting
  from `functions/.env.danfosal-app` (git-ignored, not packaged in the app; owner's choice) - the owner
  pasted the same secret into both webhooks (fingerprints matched). Unsigned `webhook_id=` pings get
  200; a bad signature 401; an order placed over 3 days ago is not created (editing an old order
  can't import it). Items are matched with `websiteSync/links` (website id -> shop code, 87 links,
  written by every sync run). An unused Secret Manager secret `WOO_WEBHOOK_SECRET` (version 1) was
  left from the first attempt.
- **Backstop** - `tools/website-sync/website-sync.mjs` uses the same module for its 45-day window
  (each order its own transaction), and writes `websiteSync/links`. AI Commerce 4.12.2 `website_orders`
  adds email, address line 2, `date_created_gmt` and `via` (danfosal.com's WordPress clock is UTC).
- **App** (`online.js`, `data.js`, `today.js`): the order shows the email, a "From danfosal.com" section
  (website order #, payment, came via, arrived by itself / by the sync, the customer's note); search
  finds email and website number; opening it sets `seenAt`. Today: "New website order: <name>, €…"
  (warn) until opened, Open goes straight to it (`sell.html?id=web-…#online`). Previewed with made-up
  data and a stubbed database (desktop and 375 px, no overflow).
- **Verified live:** function ping 200, bad signature 401, old order skipped; a made-up TEST order
  (id 900000001, no shop product, no stock) was created as Ordered with every detail, a repeat did
  nothing, the cancellation set Cancelled, then it was deleted. WooCommerce -> function: a hidden
  meta `_danfos_webhook_check` on #17331 made WooCommerce deliver "Order updated" 4 s later, signature
  accepted, skipped as old. Tests: 94 app, 100 AI Commerce.
- **3 Dec 2026 (owner: "do what you think is best"):** the public function's two old order-writing routes
  are gone - `POST /api/new-lead` (now 404) and the Instagram "/." message on `POST /webhook` (now 200,
  writes nothing); both wrote `onlineOrders` with no check of the sender and had never created an order.
  Instagram orders come from the Python bot. Retested: /website-order ping 200, bad signature 401, old
  order skipped. Tidied: the unused Secret Manager secret `WOO_WEBHOOK_SECRET` destroyed; the test meta
  `_danfos_webhook_check` removed from #17331 (status/total unchanged). Released as Danfosal 1.4.15 the
  same morning (the app screens above).
- **What the customer pays in Lek, 3 Dec 2026 (owner: do it; chose order details, orders list + courier
  cash, Today alert; and one real test order, removed after):** since danfos-lek-price 1.1.0 a cart with a
  Lek product is shown, taken and emailed in Lek (cash on delivery), while WooCommerce and Danfosal keep
  euros - so the cash to collect was only on the website. Now: **danfos-lek-price 1.3.0** adds
  `danfos_lek` {total, subtotal, shipping, fees, discount, rate, lines [{id, product_id, quantity, unit}]}
  to the order JSON (`woocommerce_rest_prepare_shop_order_object`; the REST API and the webhooks; the line
  Lek prices are hidden item meta WooCommerce leaves out). `functions/website-order.js`: `lekOf` (falls back
  to the `_danfos_lek_*` order meta) -> `w.lek` + each item's `lek_unit`; a new order gets `lekTotal`,
  `lekShipping`, `lekRate` and each line `priceLek` (euro fields unchanged); an order already in Danfosal
  without them, or a typed one being linked, gets them on the next delivery (once). **AI Commerce 4.12.3**:
  `website_orders` returns the same `lek` and `lek_unit` (the morning backstop; uploaded via cPanel, the
  3 old files in the cPanel Trash, zip `ai-commerce-4.12.3.zip`). App: Sell › Online orders - the details
  show "Customer pays 21,300 L" beside "Total €237.00", each line in Lek with its euros, and the website box
  "priced in Lek: the customer pays … (1 € = 89.72 L)"; the list shows the Lek under the euro total; "Cash
  with the courier" shows each Lek order's Lek and "… of it to collect in Lek"; the Paid toast says the
  Lek; Today: "New website order: Name, 21,300 L … priced in Lek (€237.00)". Lek in the app's own format
  (`lekText`, "21,300 L"). Tests: 97 app (3 new), 100 AI Commerce, plugin 5 new + earlier suites. Live
  test (approved): guest order #17766 from the built-in browser (TEST name, the shop's own email, pickup,
  COD), SC 3 + floor cloth set through the small "Blihen shpesh bashkë" box: checkout and thank-you
  21.300 Lekë; REST/webhook `danfos_lek` 21300 with lines 18500/2800; Danfosal `web-17766` by the webhook
  within a minute with lekTotal 21300 and line priceLek, stock taken (SC 3 0 -> -1, floor set 3 -> 2);
  sync.php 4.12.3 returned the same; the four screens checked in the preview (owner signed in; the order
  marked Shipped to see the courier panel); cancelled on the website -> "Cancelled by website" in Danfosal
  within seconds, stock back (0 / 3); the WooCommerce order trashed, the Danfosal order deleted, nothing
  listed by the sync after. Also: Danfosal product "Karcher RM 760 OA, Tapete, 1KG" renamed "…, 0.8KG"
  (Kärcher's pack 6.295-849.0 is 0.8 kg; no receipt names on it). Released as Danfosal 1.4.16 the same
  day (GitHub release, Hosting, shop PC installed, HQ refreshed).
  Record: `E:\AI Commerce\content\lek-on-web-orders-2026-12-03.json`.

---

#### **90. PRICES IN LEK, AND THE WEBSITE'S STOCK STATUS AND LEK PRICES SET FROM THE SHOP** — ✅ **LIVE (November 30, 2026: the app in version 1.4.14; AI Commerce 4.12.0 on the website the same afternoon)**

Asked by the owner on 30 Nov 2026: "when I receive the machines that are out of stock in the web,
the status on the web [should] change to in stock and not the amount", and prices set in Lek should
be in Lek on the website while the app counts them in euros at the day's rate, as it does for a
Lek receipt. Interview answers: the Lek price is typed in Danfosal; the website shows Lek and euro
together (no WordPress add-on); the status changes right after a delivery is booked; and both ways
(sold out -> Out of stock).

- **The day's rate:** `tools/website-sync` reads the Bank of Albania's official rate page once a day
  (`website-apply.mjs` `parseBoaRate`: the EUR row and "Last update") into `settings/exchangeRate`
  {lekPerEur, date, source, fetchedOn}. Checked on the live page: 89.76 L, 27 Nov 2026. The page
  failing keeps the last rate. (The EasyPOS bridge's own fallback, 95.5, is only used when a Lek
  receipt prints no "Kursi" and was left as it is.)
- **Prices in Lek** (`www/app/lek.js`): a product may carry `priceCurrency: 'ALL'` and `priceLek`
  (VAT included, as typed); `price` stays the euro figure everything else reads, `priceLek / rate`,
  recounted by every sync run (`lekRecount`). The product editor has € / L next to the price (L
  needs a known rate) and says what it is in euros and what the website shows; the catalogue shows
  the Lek price under the euros; switching back to € removes the Lek fields. Stock › Prices, a
  delivery's new price and Stock › Website go through `priceFields`, so a Lek product stays in Lek
  (the nearest 100 L). The EasyPOS price list shows the Lek price as the till price, and treats a
  Lek product's EasyPOS sale as the same price within 2% (the euros move with the rate). Daily
  recounts are not price changes: no price history, nothing on the EasyPOS list.
- **The website** (`website-apply.mjs` `websiteChanges`, AI Commerce 4.12 `apply_website`,
  `DanfosalLink::planApply/applyWebsite`): only website products confirmed as linked. Stock status
  both ways (shop stock > 0 -> instock, else outofstock), status only; left alone: Manage stock on,
  onbackorder with no shop stock, two website products linked to one shop product. Lek products:
  `regular_price` = whole euros at the day's rate and `<p class="danfos-lek"><strong>Çmimi: 25.000
  Lekë</strong></p>` at the top of the short description (read in edit context; removed when the
  product is back in euros). Sale prices (website offers) are never touched. Lek products get no
  price proposals. AI Commerce 4.11 answers "Veprimi nuk njihet": the sync logs it and goes on.
- **When:** the daily 07:30 run, and `website-sync.mjs --website-only` started by Danfosal App on
  the shop PC (`autopilot-runner.js` `runWebsiteSync`, IPC `website-sync-run`, `websitenow.js`)
  right after a delivery is booked (Receive) or a Lek price is saved; it prints a JSON summary that
  the app shows as a toast. One run per tool at a time (the runner now locks per script). On the
  phone or the web there is no PC to run it: the morning run does it.
- **Dry run on the live site, 30 Nov 2026:** 16 linked products would change status (10 to In
  stock, 6 to Out of stock); NT 22/1 Ap TE L and NT 30/1 share one shop product and are left alone.
- **Tests:** `tests/lek.test.mjs` (3), `tests/website-apply.test.mjs` (5); AI Commerce
  `tests/run-tests.php` 99 (11 new), check-routes 13. The product editor checked on a local copy with
  stand-in data: 25,000 L = €278.52 at 89.76, € and back, and what Save writes in both cases.
- **The website package:** `E:\AI Commerce\releases\ai-commerce-4.12.0.zip` (steps in
  `UPGRADE-4.12.md`), uploaded by the owner.
- **Installed, 30 Nov 2026:** the first upload was unpacked one folder too high (`public_html/danfos-ai/`,
  which exposed an unconfigured `setup.php`); at the owner's request Claude moved the zip into the app
  folder, sent the 36 misplaced items to the cPanel Trash, unpacked it in place and checked from
  outside (`apply_website` answers, `/danfos-ai/setup.php` 404). `config.php` and `storage/` untouched.
- **First run, 30 Nov 2026:** the owner counted first: 9 products the app still had (35 units, e.g.
  K 4 Universal x3, Inox Shine Plus x23) are not in the shop and were set to 0
  (`dataFixes/stock-count-2026-11-30` keeps the old counts; each has a `stockNote`); NT 70/2 Me
  Classic is there (1). Then `--website-only` changed 7 statuses (6 to Out of stock, NT 70/2 to In
  stock); the public shop showed them so; a dry run afterwards wanted nothing.
- **Links fixed, 30 Nov 2026** (AI Commerce `link_save`, in the owner's logged-in panel): website
  "Karcher NT 22/1" -> 1.378-600.0 NT 22/1 Ap L; "Karcher NT 22/1 Ap TE L" -> 1.378-610.0 (was the
  NT 30/1 Tact); "Karcher Nt 30/1" -> 1.428-568.0 NT 30/1 Me Classic Edition (was the NT 30/1 Tact,
  €780). Kärcher's invoices name 1.378-610.0 "NT 22/1 Ap Te L *EU": the Danfosal product was renamed
  from "NT 22/1 Ap L *EU" (`nameBefore` kept; its easyPOS name "NT 2211 Ap L" still links). NT 30/1
  Me Classic set to 0 too (owner), so all three are Out of stock and no website product shares a link.
- **All 87 links checked, 30 Nov 2026** (website name and description, Kärcher's invoice name, both
  prices): 75 right. Changed with the owner's OK: VC 3 -> VC 3 Plus 1.198-060.0 (the page describes the
  Plus); Star 60 CC (unlinked) -> STAR E 60 CCM 1610; HD 9/20-4 -> HD 9/20-4 Classic 1.367-308.0 (not
  the M Classic); SG 4/2 -> SG 4/2 Classic 1.092-301.0 (not the entry without a code); Rulopak
  Degreaser 0.7L -> Rulopak KC Degreaser 0.75L 400039; Floor Pro Cleaner 1L -> CA 50 C ECO 6.296-053.0;
  Floor Pro Deep Cleaner 10L (RM 69, not stocked) -> "not sold in the shop". 4 statuses followed (VC 3,
  Degreaser, Floor Pro 1L in; HD 9/20-4 out). Left as they are: WD 5 (the page describes the WD 5 P,
  the shop has the S), and the Star SC 4500 B / SC 5100 B, each with two catalogue entries in Danfosal.
- **The owner's second count, 30 Nov 2026** (`dataFixes/stock-count-2026-11-30` part2, `stockNote`s):
  VC 3 Plus 5 -> 0, STAR E 60 CCM 5 -> 1, HD 9/20-4 Classic 0 -> 1, HD 9/20-4 M Classic 2 -> 1, Star
  SC4500B 7 -> 1, Star SC5100B 4 -> 1 and its second entry "STAR SC 5100 B FLOOR SCRUBBER MACHINE"
  2 -> 0 (one machine, counted once; the SC 4500 B's second entry was already 0). New products:
  "RM 69 FloorPro Deep Cleaner 10L" (€80, 0 in stock; sold in the shop, cost and Kärcher number to fill
  in) linked to the website's Floor Pro Deep Cleaner 10L; "Rulopak Sanitary Anti-Lime Quick 0.7L" (€3,
  20) linked to the website's 0.7L, and the old one renamed "... 5L" (€15, 24). Its cost (€0.84) may
  belong to the 0.7L: to check. AI Commerce then showed 87 of 87 linked, 0 stock differences.
- **Prices checked, 30 Nov 2026:** of 87 linked products 39 had the same price on both sides. The
  owner decided: Rulopak 0.7L €5 / 5L €10 as in Danfosal (the website's €3 / €15 replaced for Alcohol
  Plus, Degreaser and Inox Shine 0.7L, Car Shampoo, Descaler and Floor Pro 5L, through the signed
  `apply_website`; the Degreaser at €3 was below cost); the 7 website offers stay and Danfosal took
  them (Blancus Ride On 85 €10,000, BD 50/70 €9,200, Star SC4500B €2,500, K 7 Power Home €690, SC 2
  €140, SC 3 €185, HD 9/20-4 Classic €1,499; in the price history, so on the EasyPOS price list); the
  32 other differences are left as they are. Afterwards 52 of 87 matched (the rest: those 32 and 3
  rounding cases). The anti-lime keeps its own prices (0.7L €3, 5L €15).
- **Descaler 5L, 30 Nov 2026:** the website's "Rulopak Descaler 5L" is Rulopak BC Sanitary Antilime 5L
  (the owner's photo): relinked to Danfosal's "Rulopak Sanitary Anti-Lime Quick 5L" (400043, €15, 24),
  website price back to €15. Danfosal's "Ultra Descaler 5L" is not on the website.
- **Website texts, 30 Nov 2026:** all 87 descriptions checked (missing, describing another model,
  text left from another market, copied between products). With the owner: 4 wrong texts rewritten
  (VC 3 -> "Karcher VC 3 Plus" without the "Asian family home" line; Floor Pro Cleaner 1L describes the
  CA 50 C; WD 5 -> "Karcher WD 5 S" describing the V-25/5/22 the shop sells; Descaler -> "Rulopak
  Sanitary Anti Lime 5L"), 8 missing written, 13 thin ones expanded, and a short description for the
  80 products without one. Written in Albanian without a paid AI, reviewed by the owner on a review
  page (`E:\AI Commerce\content\`), published through the panel's manual plan + confirm (each change
  undoable in Historiku); read back from the live pages: 80/80 short, 25/25 full, 3/3 names.
- **Website images, 1 Dec 2026:** 380 product images (377 files; the Car Shampoo 1L/5L share 3 gallery
  photos) checked: none broken or under 600 px, 2 over 1 MB (WD 3 #6, S4 Twin #9). Wrong photos fixed
  with the owner's pictures (1 Dec): WD 5 S main photo is now the stainless WD 5 S (media 17424; the old
  plastic-WD 5 main photo 16639 and the workshop shot 16642 taken off the product, usage shots kept),
  Floor Fresh 5L shows the Rulopak FC10 FRESH bottle (17425, only 300 px - the owner's picture) instead
  of the Floor Pro bottle (16683). Old files stay in the Media Library. Star SC 4500 / Star D8 keep the
  Blancus photos: the owner says Star machines are also sold under the Blancus name.
  HD 7/20 G and HD 9/25 G use the same photos (alike machines).
  Car Shampoo confirmed by the owner (1L bottle, 5L canister). Alt text: 378 of 380 had none (2 had
  "vacuum-sub"/"pressure-washer"); all 377 set from the owner's WordPress login in Chrome through the
  WP REST media endpoint (the AI Commerce panel can't edit images): "<category> <product>", gallery
  "– foto N", detergents without the category, shared photos without the size. Read back 377/377 from
  the Store API. Before/after record: `E:\AI Commerce\content\alt-text-2026-12-01.json`.
- **Machine descriptions, 1 Dec 2026:** the owner set the BD 50/50 page as the model (short description;
  long text = intro, Përfitimet kryesore, Të dhëna teknike, Përdorime të përshtatshme, closing line) and
  asked for every machine with specs from the internet, leaving those without a source as they are.
  56 rewritten from official sources: 44 Kärcher (kaercher.com product pages by part number via the
  sitemap; K 7 Power Home, K 4 Universal Edition, FC 4-4 and VC 3 Plus from Kärcher's PDF data sheets
  s1.kaercher-media.com/documents/datasheets/machines/<lang>/<code>_PI_<lang>.pdf) and 12 Star from the
  maker's own site starmakina.com.tr (SC 4500 / SC 5100 are listed there as Blancus SC4500 B / SC5100 B).
  Left: BD 50/50, BD 50/70, 35/15 C, SGV 8/5, WD 3, Puzzi 8/1 (already in the format) and Star Sweeper,
  Star D8, Blancus Tiger 40, Blancus Ride On 85 (no specs online). Where Kärcher's page contradicted itself
  the spec table won (WD 5 S 280 W, WD 6 300 W); Star 603 WDM air flow left out (maker lists it below the
  602). Owner reviewed and approved; published through WordPress REST (wc/v3, the panel was logged out),
  read back 56/56 from the Store API. Texts and the previous versions:
  `E:\AI Commerce\content\machines-2026-12-01.json` (review page next to it).
- **Website product names, 1 Dec 2026:** owner's choices: full official model names, brand written
  "Karcher" (no umlaut, in names only - descriptions keep Kärcher), Rulopak sprays 0.75L (labels say
  750 ml), Kärcher detergents = code + plain name ("Karcher RM 610 Car Shampoo 3-in-1 1L"). 54 renamed
  (e.g. K4 -> K 4 Universal Edition, 35/15 C -> BD 35/15 C Classic Bp Pack, Nt 30/1 -> NT 30/1 Me
  Classic Edition, Star 60 CC -> Star 60 CCM, Star SC 4500/5100 -> ... B); 33 unchanged. Links (slugs)
  unchanged. Alt texts follow the names (355 updated, no "Kärcher" left in names or alts). Via WP REST,
  read back 54/54 names. Before/after: `E:\AI Commerce\content\names-2026-12-01.json`.
- **Website categories, 1 Dec 2026:** Profesional (8) / Shtëpiake (10) / Solucione; every product in
  exactly one leaf category on the right side, category images right, brands (product_brand: Kärcher 59,
  Starmakina 16 incl. Blancus, Rulopak 12) all assigned. Owner's choices: Profesional › "Fshesë
  Elektrike" renamed **Thithëse Elektrike** (id 84, slug unchanged; its 13 alt texts follow); Solucione
  split by use AND brand side by side - new subcategories 134 Dysheme, 135 Banjo dhe Kuzhinë,
  136 Xhama dhe Sipërfaqe, 137 Automjete, 138 Tapete dhe Mobilje, 139 Oborr dhe Fasada, 140 Karcher,
  141 Rulopak (each detergent in one use + one brand group, no longer directly in 127; Solucione page
  still lists all 21); added as a dropdown under Solucione in Main navigation (67), Mobile navigation
  (68) and Kategoritë (62, which had no Solucione at all; Markat/Shërbimet/... moved 8 places down).
  26 subcategory descriptions (what the products are for + "Si të zgjidhni"), reviewed and approved by
  the owner, published via WP REST (all were empty before); shown at the top of each category page
  (26/26 checked live). Texts: `E:\AI Commerce\content\category-descriptions-2026-12-01.json`.
- **Tags and attributes, 1 Dec 2026:** no product tags exist (none used, none left over); owner agreed to
  keep it that way. Attributes: 4 theme-demo leftovers (Color with 5 demo colours, Size, "Kärcher"
  pa_karcher-mark, "Star" pa_star-mark), used by no product; 3 empty filter widgets pointed at them
  (2x Filter by color, 1x Filter by size). Owner approved deleting all of it; done via REST. Shop sidebar
  now: price filter, categories, brand filter (woocommerce_brand_nav), stock status; pages load clean.
  Owner declined a "Furnizimi" (power source) filter. Record: `E:\AI Commerce\content\attributes-removed-2026-12-01.json`.
  Brand filter widget (woocommerce_brand_nav-3) title fixed "FILTRO SIPAS MARKES" -> "Filtro sipas Markës".
- **Website menus, 1 Dec 2026:** only 3 menus render (67 Main navigation, 68 Mobile navigation,
  62 Kategoritë); all 37 links answer 200. Owner's choices: Shtëpiake, Profesional, Solucione in that
  order everywhere (mobile and Kategoritë had Profesional first); Profesional › Thithëse Elektrike moved
  back into alphabetical place; brands (product_brand) renamed Kärcher -> **Karcher** (99) and Starmakina ->
  **Star** (100), slugs/brand links unchanged, Markat menu + brand pages follow; the 8 theme-demo menus
  (63-66, 69-72: "Woman Dress", US stores, Purchase Theme, WPML/currency switchers) and the 3 footer
  nav_menu widgets pointing at them deleted. Record: `E:\AI Commerce\content\menus-removed-2026-12-01.json`.
- **Website pages, 1 Dec 2026:** 14 pages, all published, links/images fine. Owner-approved fixes, all
  via the Elementor editor (keeps Elementor revisions): footer "për ju" + address, Kontakti and the
  home contact section ("E Hënë – E Premte", "sa më shpejt"), Rreth Nesh "Bashkëpunimi", Shërbimet
  "Fletët e të dhënave të përmbajtjes materiale", privacy policy (2x "danfosal.comdanfosal.com" glitch),
  Karcher/Star brand pages heading -> Thithëse Elektrike, Puzzi banner (slide 17208) -> current product
  URL; address now "Konferenca e Pezës" everywhere. English page titles -> Shporta, Përfundo Porosinë,
  Krahaso, Shtëpiake, Profesional, Karcher, Star (slugs unchanged). TranslatePress: English removed and the
  floating switcher off (it showed untranslated Albanian under /en/; /en/<page>/ now 301s to the Albanian
  page). Left open: WooCommerce My account page id points to a deleted page (/my-account/ 404, unlinked),
  Returns page = privacy policy, no Terms page, theme 404 text in English.
  Record: `E:\AI Commerce\content\pages-fixes-2026-12-01.json`.
- **Website footer, 1 Dec 2026:** footer = Elementor HTML block 15785 + WoodMart theme option
  "copyrights". The bottom line read "Created by [PLACEHOLDER] 2025" -> now "© Danfos Albania. Të gjitha
  të drejtat e rezervuara." (no year, owner's choice). Footer menu: Ballina pointed at "#" -> "/", links
  got trailing slashes, added Shërbimet and Politika e Privatësisë (nothing linked the privacy policy
  before); phone/email are tel:/mailto: links; Facebook/Instagram use the plain profile URLs instead of
  app share links. All footer links answer 200 (Facebook only refuses bots). Same record file.
  Contact form (CF7 id 89): the empty box above "Emri dhe Mbiemri" was CF7's hidden-fields fieldset drawn
  with a theme border -> WoodMart Custom CSS `.wpcf7-form .hidden-fields-container { display: none; }`
  (hidden inputs still submit). WP Armour honeypot fields are correctly off-screen. Chrome "access other
  devices on your local network" prompt in the Elementor editor: no site/Elementor request to a local
  address found (only URL-parsing placeholders in editor-mcp/http-client) - most likely a browser
  extension; owner told to click Block.
  Open items closed with the owner: customer accounts off (0 customer accounts, all 30 web orders guest;
  registration -> no, My account page setting that pointed at deleted page 87 cleared; guest checkout
  unchanged), Returns page setting (pointed at the privacy policy) cleared, no Terms page (owner's choice),
  Albanian 404 page "Faqja nuk u gjet" (page 17597: text, product search, Ballina/Produktet buttons) set
  as WoodMart custom_404_page - missing URLs still answer 404.
- **Website forms, 1 Dec 2026:** CF7 form 89 (Kontakti + home): both CF7 forms had "Unsafe email config"
  (auto-reply Mail (2) to the typed address = spam relay from info@danfosal.com). Owner-approved: Mail (2)
  off, optional "Numri i telefonit" field (+ Telefoni line in the notification), Mesazhi required, Albanian
  validation_error, unused demo form 1572 deleted -> 0 config errors. NOTE: CF7's REST update returned
  the new data but did NOT save - edit in the CF7 admin editor. Gmail SMTP "Connected" (info@danfosal.com,
  TLS 587). MC4WP installed but never configured, no form shown. Checkout (classic, COD "Para në dorë"):
  delivery method (free_shipping, zone Albania) renamed "Porosi me dërgesë (tarifa e korrierit nuk
  përfshihet)" at the owner's request; billing + shipping postcode optional (Checkout Field Editor by
  ThemeHigh - only its Edit dialog saves); order-summary label "Shipment" -> "Dërgesa" via WoodMart
  custom_js (no translation plugin). Search: unspaced models (k4, wd5, sc4...) find nothing since the
  official names have spaces; 25/87 SKUs set, 3 wrong. Owner approved the list: 69 short descriptions got
  a last line "Kodi: <model without spaces> · <Kärcher part no.>" (e.g. "Kodi: K4 · 1.679-300.0"), SKUs set
  from the Danfosal link code on 60 products and corrected on 3 (NT 30/1, NT 22/1 Ap L, HD 9/20-4); 86/86
  updates OK via WC REST. Verified: k4, wd5, vc7, nt70, rm610 and part numbers now find the product in the
  live search and the full search (one hit -> WooCommerce jumps to the product). Before/after:
  `E:\AI Commerce\content\search-codes-2026-12-01.json`. Keep the "Kodi:" line when rewriting descriptions.
- **Product reviews & theme leftovers, 1 Dec 2026:** WooCommerce reviews are off (owner keeps them off),
  0 reviews in any status, no stars or rating schema on product pages. Blog: 14 posts were open for
  comments (0 ever) -> closed, plus default comment/ping status closed. Product tab "Si funksionon
  porosia" (WoodMart additional_tab_text) got "Nëse zgjidhni dërgesën me korrier, tarifa e korrierit nuk
  përfshihet në çmim." Wishlist was on with no wishlist page (hearts + mobile-bar item linked to a random
  product) -> wishlist off. Mobile bottom bar (sticky_toolbar_fields): My account + Wishlist removed ->
  Produktet / Filtrat / Shporta. English theme labels (Quick view, Add to compare, Browse Wishlist,
  Compare products, toolbar Shop/Filters/Cart) translated by WoodMart custom_js (danfosLabels, with a
  MutationObserver for AJAX-loaded cards); custom_js also holds danfosShipLabel ("Dërgesa").
- **Shipping settings, 1 Dec 2026:** one zone (Albania) with free_shipping "Porosi me dërgesë (tarifa e
  korrierit nuk përfshihet)" (min 0) and local_pickup; no shipping classes, taxes off, EUR, 0 decimals.
  The shop sold to all countries but only Albania had delivery (others got "no shipping methods" at the
  last step) -> selling limited to Albania (owner's choice). Store address was empty -> "Konferenca e
  Pezës, Mistomame", Tiranë 1023, AL-11. Pickup renamed "Marrje nga Depo (Konferenca e Pezës, Tiranë)".
  Checked on the live checkout with a test cart (emptied, no order placed).
- **Payment settings, 1 Dec 2026:** only cash on delivery ("Para në dorë") is on; bank transfer and
  cheque off (owner keeps them off). All 30 web orders were COD and "completed" - 24 within 2 minutes of
  being placed: the plugin "Order auto complete for WooCommerce" closed every order at once, and
  website-sync maps completed -> Danfosal "Paid", so web orders arrived as Paid before delivery or payment.
  Owner-approved: that plugin deactivated (new web orders stay "processing" -> Danfosal "Processing";
  a later WooCommerce status change still syncs within 45 days), WooCommerce PayPal Payments deactivated
  (all 12 methods were off), COD instructions (thank-you page + email) now add "Nëse zgjidhni dërgesën me
  korrier, tarifa e korrierit nuk përfshihet në çmim dhe paguhet veçmas." Plugins only deactivated.
- **Website emails, 1 Dec 2026:** sent by the Gmail SMTP plugin (OAuth, info@danfosal.com, "Connected"),
  designed by Kadence WooCommerce Email Designer (Appearance › Customize › Email Designer). Found: the
  completed-order subject was "Detajet e porosisë suaj ({order_numer})" (typo, so customers got the raw
  placeholder - with auto-complete that was every web order), cancelled "ështe", no own subject/heading on
  the order-received email (now the main one) and refund/invoice/failed (WooCommerce defaults, English in
  admin), English refund/invoice/on-hold bodies, completed heading "Po ju vijnë gjëra të mbara!", English
  table labels (Order #, Product, Quantity, Price, Billing/Shipping address), footer "Danfos AL —", no logo,
  WooCommerce purple. Owner-approved: Albanian subjects/headings/bodies for all active emails ("Porosia juaj
  #{order_number} në {site_title} u pranua/përfundua/rimbursua", admin "Porosia #… është anuluar/ka
  dështuar"); footer "Danfos Albania · Konferenca e Pezës, Mistomame, Tiranë · +355 69 203 6908 ·
  info@danfosal.com"; the website logo on top; header/headings/links black. Table labels: new tiny plugin
  **"Danfos – email në shqip"** (`E:\AI Commerce\plugins\danfos-email-sq`, zip in `releases\`) - gettext
  swap only between the woocommerce_email_header/footer actions and only for still-untranslated strings
  (checked: off = English, on = Porosia #/Produkti/Sasia/Çmimi/Adresa e faturimit/Adresa e dërgesës). A
  WordPress language update during the install made "Shipping:" read "Dërgim:". MC4WP (never connected)
  deactivated. One order-received preview sent to the owner's Gmail. DNS: danfosal.com had two SPF TXT
  records (hosting + Google) = SPF permerror for every receiver; mail still passed DMARC through Google's
  DKIM. Merged in cPanel (owner signed in to Namecheap; UAPI DNS::mass_edit_zone, serial 2025052902 ->
  2026120100): line 10 = `v=spf1 +a +ip4:66.29.146.41 +ip4:66.29.146.44 include:spf.web-hosting.com
  include:_spf.google.com ~all`, Google-only line 19 removed. `+mx` dropped (MX = Google's inbound
  servers, outbound covered by the Google include) -> 9 of the 10 allowed DNS lookups; with `+mx` it was
  exactly 10. DMARC (p=none), DKIM default + google, MX unchanged.
  Record: `E:\AI Commerce\content\emails-2026-12-01.json`. Jetpack Protect lists 2 low-severity
  known vulnerabilities (WoodMart 8.1.2 theme, Blockons 1.2.20) - not changed here.
- **Home page category tiles, 1 Dec 2026:** the Shtëpi & Kopsht / Profesional / Karcher / Star tiles
  (Elementor page 7271, section 61fe763, four image widgets + the green "Solucione" HTML button) did not
  line up: left tile and Profesional banner at their natural 565 px inside 591 px columns, the Karcher/Star
  pair full width (sticking out), the banner squashed to 147 px (natural 160), the button 10/80/100 px
  below depending on width (container margins 100/80 and -90), and on phones the banner 345x147 and
  Karcher/Star stacked as two 414 px tiles. Owner asked for it "perfect and square". Fixed with one block in
  WoodMart Custom CSS (no Elementor edit): every tile fills its column, 12 px gaps everywhere, left tile
  stretches to the right column's height (object-fit cover, ~1% crop), button 12 px below with square
  corners, phones: tiles stacked full width with Karcher + Star side by side. Phone layout uses plain
  blocks because Elementor's grid/flex boxes collapse to 0 height before a lazy image loads. Measured at
  390/768/1024/1280/1920 px with images loaded and not loaded: same edges, same gaps.
  CSS + screenshots: `E:\AI Commerce\content\home-tiles-2026-12-01.*`.
- **Markat menu, 1 Dec 2026 (owner report):** Markat › Karcher opened the BD 35/15 C product, Star gave
  the 404 page, Rulopak opened Rulopak Alcohol Plus. Cause: the brand base (Settings › Permalinks) was
  empty, so WordPress built brand links with the Albanian default "markë" (/markë/karcher/) while the
  stored rewrite rules used "brand" - /markë/... matched nothing and WordPress guessed the nearest product
  by slug. Fixed: brand base set to **marka** (permalinks saved = rules rebuilt), so the menu (taxonomy
  items 17002-17004, desktop 67 + mobile 68) and the brand links/logos on product pages all go to
  /marka/karcher/ (59), /marka/star/ (16), /marka/rulopak/ (12). Star slug starmakina -> star (owner OK;
  the old address was never reachable). Brand counts were 0 (stale) -> WooCommerce "Term counts" tool.
  3 empty junk brands named "99", "100", "101" (ids 102/112/120, from an earlier update that sent ids as
  names) deleted with the owner's OK. No page/post/block hard-codes a brand URL.
- **Updates + plugin cleanup, 2 Dec 2026:** WordPress 7.1.5 and every plugin were current; only WoodMart
  8.1.2 -> 8.6.8 (Jetpack: known hole, fixed in 8.5.4) - but its licence isn't activated for danfosal.com,
  so it can't download; owner left the theme for now. FOUND: two full-site backups (.wpress, 1 GB June 2025
  + 950 MB May 2025, database incl. customers/orders/password hashes) in wp-content/ai1wm-backups answered
  HTTP 200 to anyone who knew/guessed the name; the active "All-in-One WP Migration" was an unofficial
  "unlimited" copy of 6.77 (folder all-in-one-wp-migration-unlimited-main, invisible to Jetpack's checks).
  Access logs 31 Oct - 2 Dec (~277k requests, all the host keeps): no request to the backups except this
  session's checks. Owner-approved, with the rule "nothing the site, security or spam filtering needs":
  backups, Blockons (unpatched hole, unused), both migration plugins, 10 already-off plugins (Akismet,
  Extendify, Site Assistant, Hello Dolly, Loginizer + Pro, MC4WP, Order auto complete, PDF Invoices,
  PayPal) and 5 unused themes moved to cPanel Trash (recoverable); Gutenberg + AI Engine switched off only.
  Kept: All-In-One Security (spambot detection), Jetpack (brute-force + account protection), WP Armour
  honeypot. Verified: 21 pages/posts + brand/product pages + 29 categories 200, no PHP errors, pages ~47 KB
  lighter. Record: `E:\AI Commerce\content\cleanup-2026-12-02.json`.
  WoodMart update (same day): the owner activated the licence for danfosal.com and updated the theme
  8.1.2 -> 8.6.8 (Jetpack's hole fixed in 8.5.4); I updated the required Woodmart Core 1.1.1 -> 1.1.9 from
  WoodMart › Plugins. Checked after both: 22 pages/posts/products 200 without PHP errors, child theme still
  active, custom CSS (now printed inline by 8.6.8) + custom JS (Albanian labels, "Dërgesa") + Albanian 404
  + footer intact, home tiles measure exactly as before at 1920/1024/390, search "k4" still lands on the
  product, WordPress reports everything up to date. Not applied: one WoodMart Patcher patch (Gutenberg
  attribute filter - not used here). Jetpack re-checks once a day.
- **Google listing + SEO, 2 Dec 2026:** Google for WooCommerce was active but never connected, and Albania
  isn't a supported country for Google free listings / Shopping ads -> plugin off + cPanel Trash. SEO had no
  plugin: no descriptions, no social previews, home title "Danfos AL", sitemap full of WoodMart demo junk
  (9 Latin portfolio pages, 5 project cats, empty demo blog cats) plus cart/checkout/compare/404 and a
  users list exposing both admin logins (admin, kushtrimth; display names and author slugs = logins).
  Owner-approved and done: demo items to Trash / deleted, "Uncategorized" -> "Këshilla pastrimi"; both
  users shown as "Danfos Albania" with non-login author slugs + own plugin "Danfos – fshih përdoruesit"
  (no public /wp/v2/users, author pages and ?author=N -> home, no users sitemap/oEmbed author); The SEO
  Framework 5.2.3 with "Danfos Albania" in titles, "–", no archive prefixes, large Puzzi sharing image,
  Organization card (logo, Facebook, Instagram), reviewed Albanian home/shop/landing/contact/about texts
  (saved via the editor's meta-box request only, Elementor layouts verified identical) and brand
  descriptions; compare + 404 page noindex; new sitemap /sitemap.xml. Order emails keep "Danfos AL".
  Owner to submit /sitemap.xml in Search Console. Record: `E:\AI Commerce\content\seo-2026-12-02.json`.
  Search Console (same day, owner signed in and asked me to do it): no sitemap had ever been submitted;
  478 indexed pages = ~140 real + 171 view-parameter copies (now clean canonical) + 115 /en/ + 11 /brand/
  + demo portfolio/project-cat/tags + 2 author pages. Done: /sitemap.xml submitted (Success, 112 pages),
  home re-index requested, temporary removals for /portfolio/, /project-cat/, /tag/, /author/, /en/; 9 empty
  demo tags deleted; third own plugin **"Danfos – ridrejtime"** (`E:\AI Commerce\plugins\danfos-redirects`):
  301 /brand/... and /markë/... -> /marka/..., /category/uncategorized/ -> Këshilla pastrimi, no more
  "guess a random product" redirects for unknown addresses (they show the Albanian 404), 404 title
  "Faqja nuk u gjet – Danfos Albania" (was "Pa titull").
- **Phone speed + logo alt, 2 Dec 2026:** header logo (media 17158) alt "Danfos Albania". PageSpeed mobile
  home 70 (LCP 7.6 s: 1.09 MB man_cleaning.png + 822 KB Puzzi slider photo, no page cache, unused add-on
  files), product page 88. Owner-approved: man photo -> 150 KB JPEG (media 17709, alt "Pastrimi i oborrit me
  pompë lavazhi Karcher", Elementor widget 6e19fc3), Puzzi photo -> 126 KB JPEG in place (original in cPanel
  Trash + E:\AI Commerce\content\originals-2026-12-02); TranslatePress off (its /en/ redirects now in
  danfos-redirects 1.0.2) and Jetpack contact-form module off; **LiteSpeed Cache** 7.9.4 with page cache,
  browser cache, REST-API cache OFF (AI Commerce/sync never get stale data), 1-day page lifetime, no CSS/JS
  optimisation. Verified cart/checkout/Store API never cached and a real product change refreshes its page.
  Home now 86 (LCP 3.8 s, CLS 0). Record: `E:\AI Commerce\content\speed-2026-12-02.json`.
- **Product pages on phones, 2 Dec 2026:** all 87 fit a 390 px screen (no sideways scroll or overflow).
  MY REGRESSION, fixed: turning TranslatePress off (speed work) made the shop English for ~25 min, because
  WordPress's Site Language was English and only TranslatePress switched the front-end to Albanian ->
  TranslatePress back on, cache purged, no orders in that window; then (owner OK) WordPress Site Language
  -> Shqip, both admin profiles -> English (admin unchanged). **Keep TranslatePress ON.** English labels
  left on every product page fixed: "About brand"/"Share:"/"Sold out" via danfos-email-sq 1.1.0 (front-end
  gettext, untranslated strings only; "SKU:" kept by owner), StoreCustomizer sold-out texts -> "S’KA
  STOK"/"S’ka stok". Karcher brand image was a wrong triangle emblem -> official Kärcher logo from
  kaercher.com (owner OK) as a 600x600 PNG (media 17715). Record:
  `E:\AI Commerce\content\mobile-products-2026-12-02.json`.
- **Buying path on phones + leftovers, 2 Dec 2026:** category list, add to cart, side cart, cart page and
  checkout all work and read Albanian at 390 px (stopped before ordering; test item removed). Fixed: cart
  button "Vazhdo me Checkout" -> "Vazhdo me porosinë" (danfos-email-sq 1.2.1 prints WooCommerce's button
  with our text - a gettext swap loses to TranslatePress), "Hot" badge -> "Top", unused WordPress
  media-player CSS no longer loads (danfos-redirects 1.0.3; no page has a player). Left alone: the site
  builder's Additional CSS (it hides the mobile bottom bar). Note: WoodMart 8.6.8 Custom JS edits did not
  persist although it said "saved". Jetpack re-scan: no vulnerabilities (21 plugins, 3 themes). Search
  Console baseline 478 indexed / 112 in sitemap - re-check ~9 Dec. Record:
  `E:\AI Commerce\content\checkout-and-leftovers-2026-12-02.json`.
  Later the same day (owner): phone bottom bar shown - removed only `.wd-toolbar { display: none!important; }`
  from the site builder's Additional CSS (rest kept; old CSS in the record); bar Produktet / Filtrat / Shporta
  works (Filtrat opens the Albanian filter panel; product pages show Produktet / Shporta). Search Console:
  all 5 removals approved, sitemap Success 112, pages report not refreshed yet; the 7 old "5xx" URLs (9-10
  Oct filter crawls) answer 200 now.
- **"Me porosi" for products on order, 2 Dec 2026:** 43 of 87 website products showed "S'ka stok". Matched
  Danfosal's open `toOrder` lines (Kärcher orders 7571164237 + 7571164238, both 18 Nov) to the website by SKU:
  11 are on order (7 accessories on the same orders aren't sold online). Owner-approved: those 11 switched
  outofstock -> onbackorder with a custom field `danfos_arrival` - SE 4 "vjen javën e ardhshme", the other 10
  (SC 2, SC 3, WD 3, WD 6 P S, WV 6 Plus, Puzzi 8/1, Puzzi 10/1, T 11/1, SG 4/2, RM 519) "vjen brenda 2
  javësh"; danfos-email-sq 1.3.0 shows "Me porosi – <note>" for backorder products only. Can be bought;
  website-sync leaves onbackorder alone while stock is 0 and sets instock when the delivery is booked
  (website-apply.mjs:56). Record: `E:\AI Commerce\content\me-porosi-2026-12-02.json`.
- **"Me porosi" automatic + one sold-out label, 2 Dec 2026 (owner):** shop cards showed two sold-out labels -
  StoreCustomizer's `wcz-shop-add-soldout` set 1 -> 0, WoodMart's "S’ka stok" badge stays. The website sync now
  sets linked products itself: stock > 0 -> instock; none but on a PLACED Kärcher order (`toOrder` line with
  `orderNo` or `sentAt`; warranty replacements and lines only planned don't count) -> onbackorder ("Me
  porosi"); otherwise outofstock, so a cancelled order goes back to "S’ka stok" (`onOrderByProduct` +
  `websiteChanges(..., onOrder)` in website-apply.mjs, passed by website-sync.mjs; 2 new tests). Needs AI
  Commerce 4.12.1 (`planApply` accepts onbackorder; uploaded via cPanel, old files in the cPanel Trash,
  release zip `ai-commerce-4.12.1.zip`) and danfos-email-sq 1.3.1 (no `danfos_arrival` note -> "vjen brenda 2
  javësh"). Checked: dry run and real run 0 changes (the 11 hand-set products are all on orders
  7571164237/238); the panel accepts onbackorder for SE 4 without changing it. Record:
  `E:\AI Commerce\content\me-porosi-auto-2026-12-02.json`.
- **Prices for Kärcher orders 7571164237/238 in Lek, Lek-only on the website, 3 new web products, 3 Dec 2026
  (owner):** first the 4 website prices the shop had moved were set to the shop prices (NT 22/1 Ap L 250->300,
  NT 22/1 Ap Te L 290->330, NT 30/1 Me Classic 300->309.82 = €310 on the site, which shows whole euros; SG 4/2
  999->900). Then, from a numbered list (buying price from the order confirmations - Kärcher's net after the
  contract discount, e.g. SE 4 €207.03 -10% = €186.33 - current and proposed selling price), the owner set
  14 products in Lek (checked back in euros at 89.72 first): SC 3 18.500, SC 2 14.500, RM 760 2.800, T 11/1
  17.500, hand nozzle cover set 2.800, SE 4 30.000, Puzzi 10/1 85.000, WD 6 P S 24.000, RM 519 1.200, Puzzi 8/1
  69.000, WD 3 10.000, WV6 11.000, SG 4/2 85.000, floor cloth set 2.800 L. Danfosal: `priceCurrency 'ALL'`,
  `priceLek`, `price` = euros at the day's rate, `priceHistory` entry (so Stock › Prices lists them for
  EasyPOS). Lines 1, 4, 11 (not on the web) unchanged. Website: the 7 offers (sale prices) on those products
  removed (an offer would override the Lek price); the sync set whole-euro prices + the Lek line. New plugin
  **danfos-lek-price 1.0.0** (`E:\AI Commerce\plugins`, zip in releases): products with the `p.danfos-lek` line
  show only "18.500 Lekë" on product pages and lists (`woocommerce_get_price_html`), the line itself hidden;
  cart/checkout/emails stay in euros (store currency EUR; checked: SC 3 = €206 in the cart, test item
  removed). 3 new web products from kaercher.com photos/facts, Albanian texts, SKU = Kärcher code so AI
  Commerce links them by SKU (90 links): 17737 RM 760 OA iCapsol 0.8 kg (Solucione › Karcher + Tapete dhe
  Mobilje; Danfosal's name says 1KG, Kärcher's pack is 0.8 kg), 17739 hand nozzle cover set and 17741 universal
  floor cloth set EasyFix (Shtëpiake › Pastruese me Avull - the site has no accessories category); Me porosi
  / Në stok from the sync. Also: WordPress timezone UTC -> Europe/Tirane. Record:
  `E:\AI Commerce\content\prices-lek-2026-12-03.json`.
  Later the same day (owner: "the client should see only Lek if he ordered in Lek"; chose "Lek when the cart
  has Lek" over switching the whole shop): **danfos-lek-price 1.1.0** - when the cart holds a Lek-priced
  product, cart, side cart, header total, checkout, thank-you page, My account and the order emails show only
  Lek: Lek products at exactly their Lek price, anything else (euro products, shipping, fees, discounts) at the
  day's rate to the nearest 100 L. The order saves its Lek amounts at checkout (`_danfos_lek_total/subtotal/
  shipping/fees/discount/rate`, line meta `_danfos_lek_unit`), so later price or rate changes don't alter it;
  the admin order screen stays in euros with a "Klienti paguan (Lekë)" row. Carts without a Lek product stay
  in euros. The website reads the Bank of Albania rate itself (WP-Cron twice a day, option `danfos_lek_rate`,
  shown on the Plugins page; first read 89.72). Checked live: SC 3 + K 5 Basic -> 18.500 + 35.000 = 53.500
  Lekë in cart, checkout review, side cart and header, no € anywhere (test cart emptied, no order placed);
  the order side (thank-you, emails, admin row) tested offline with made-up orders (12 checks). WooCommerce
  and Danfosal still hold the order in euros (SC 3 = €206).
- **Accessories category + "Blihen shpesh bashkë" boxes, 3 Dec 2026 (owner: "a new category for accessories
  ... people bought together when you open a steam cleaner"; chose Aksesorë › Për Pastruese me Avull with the
  sets moved there, the box unticked, and "all the solutions you can relate to products"):** new product
  categories 145 **Aksesorë** › 146 **Për Pastruese me Avull** (17741 floor cloth set + 17739 hand nozzle
  cover set moved out of Shtëpiake › Pastruese me Avull), added under Produktet in the main (67) and mobile
  (68) menus and to the "Kategoritë" menu (62). WoodMart 8.6.8's own "Frequently bought together" (bundles =
  post type `woodmart_woo_fbt`, meta `_woodmart_fbt_products` [{id, discount}], `_woodmart_show_checkbox` 1,
  `_woodmart_default_checkbox_state` uncheck, `_woodmart_hide_out_of_stock_product` 1; a machine points at
  its bundle with product meta `woodmart_fbt_bundles_id`; drawn on `woodmart_after_product_tabs`). 9 bundles,
  no discount, on 31 machines - fits from kaercher.com's "compatible machines" lists where Kärcher lists the
  model, otherwise by type where our own product text says it suits that machine:
  17754 floor cloths + hand nozzle covers -> SC 2/3/4/5 EasyFix; 17756 hand nozzle covers -> SG 4/2;
  17757 RM 519 -> SE 4, SE 3-18; 17758 RM 760 -> Puzzi 8/1, Puzzi 10/1, Star Combo 10/1 CC, Star 60 CCM
  (spray extractors, by type); 17759 RM 610, RM 619, RM 613, RM 623 -> K 2 Classic, K 4 Universal (tank),
  K 5 Basic (hose); 17760 RM 610, RM 613 -> K 7 Power Home (Plug 'n' Clean: 1 l bottles only); 17761
  CA 50 C, RM 69, RM 776, Rulopak Floor Pro -> scrubber-dryers BD 35/15, BD 50/50, BD 50/70, Star SC 5100 B,
  SC 4500 B, D8, Blancus Tiger 40, Ride On 85; 17762 Rulopak Car Shampoo 5L -> the 5 HD washers; 17763
  Rulopak Pro Glass 5L -> WV 2 Plus, WV 6 Plus, WVP 10. Not linked: CA 30 C (mopping, no machine), the other
  Rulopak products, single-disc machines (BDS 43/150, Star C 43), vacuums and FC (nothing on the web fits).
  An out-of-stock machine hides its box and an out-of-stock item drops out, both by themselves (now: 12
  machines without a box, RM 69 and Floor Pro hidden). **danfos-lek-price 1.2.1** (1.2.0 the same minus the
  cart label): the box's total follows the cart rule - in Lek once a Lek product is counted (Lek exact, the
  rest at the rate to 100 L), else euros; each product keeps its own price; done by noting the products drawn
  between priority 9 and 11 of `woodmart_after_product_tabs` (and in the `woodmart_update_frequently_bought_price`
  AJAX) and replacing `wc_price` only when called from WoodMart's `get_subtotal_bundle_price`. Albanian for
  the theme's untranslated words: "Blihen shpesh bashkë", "Për %s produkt(e)", "Shtoje në shportë", and
  "Blerë bashkë" for the "Bundled product" label in the cart/order. Tested offline (17 checks + the 1.1.0
  suites) and live: SC 3 box 18.500 -> 21.300 -> 24.100 Lekë as the sets are ticked; the box's button put the
  3 items in the cart at 24.100 Lekë, no € (cart emptied after); Star 60 CCM 750 € + RM 760 -> 70.100 Lekë;
  K/BD/HD boxes stay in euros; phone width: cards slide, no sideways scroll; all 31 pages checked as a
  visitor after Purge All. Record: `E:\AI Commerce\content\accessories-bought-together-2026-12-03.json`.
  Later the same day (owner: "add blihen bashk ... beneath [the add-to-cart button], before description as
  smaller icons, also the similar products should not show something that is out of stock"; chose the small
  box only, and "hide S'ka stok, fill from the family"): new plugin **danfos-product-page 1.0.0**
  (`E:\AI Commerce\plugins\danfos-product-page`, zip in releases). (1) A small "Blihen shpesh bashkë" box at
  `woocommerce_single_product_summary` 31 - right under the add-to-cart form, before SKU/category: 48 px
  pictures, tick boxes (unticked), name (links to the product), price, total + "Për N produkt(e)", button
  "Shtoji bashkë në shportë" (disabled until something is ticked). Its own small script (WoodMart's needs its
  carousel) calls WoodMart's AJAX `woodmart_update_frequently_bought_price` for the total (Lek via
  danfos-lek-price) and `woodmart_purchasable_fbt_products` to add, then triggers `added_to_cart` so the
  header and side cart update. Same bundle rules as WoodMart (out-of-stock machine -> no box, out-of-stock
  items left out). WoodMart's big box is removed (`remove_action('woodmart_after_product_tabs', [Frontend::
  get_instance(), 'get_bought_together_products'])` on `wp`). (2) `woocommerce_related_products` filter:
  "S'ka stok" dropped, "Me porosi" kept, the row (WoodMart shows 3) filled with in-stock/Me porosi products
  of the same top-level family (Shtëpiake, Profesional, Solucione, Aksesorë), random. Tested offline (19
  checks) and live: SC 3 18.500 -> 21.300 -> 24.100 Lekë, the picture ticks too; the button put the 3 items
  in the cart, header "3 items 24.100 Lekë", side cart opened in Lek (cart emptied after); as a visitor 8
  pages: small box only, no out-of-stock in "Produkte të afërt"; phone width fine.
- **Fonts from the old development address, 3 Dec 2026 (owner: "fix the font issue"):** every page asked for
  Roboto / Roboto Slab from `http://karcher-ks.local/...` (the site's development address), blocked as mixed
  content - about 225 console errors a page. Cause: Elementor's local copies of its Google fonts were made in
  April 2025 on the development site (`uploads/elementor/google-fonts/css/roboto.css` + `robotoslab.css`,
  ver 1745223431, cached by browsers for a year) and `Google_Font::enqueue()` keeps serving a saved copy even
  though "Load Google Fonts Locally" was later set to Disable. Fix through Elementor's own settings (Settings >
  Performance): "Load Google Fonts Locally" Enable, "Google Fonts Load" swap -> auto -> swap (a change of
  `elementor_font_display` runs `Google_Font::clear_cache`, which deletes the copies and the option). The next
  page view downloaded fresh copies: 162 + 63 font URLs all `https://danfosal.com/...`, `font-display: swap`,
  new versions (1796308482 / ...511) so browsers drop the year-cached file; LiteSpeed Purge All. Checked as a
  visitor: home, SC 3, shop, contact and Aksesorë pages reference only the new files; the browser console shows
  no errors on the home and SC 3 pages (was ~225). The visible text uses Inter and League Spartan (the theme's
  fonts, unaffected); Roboto is Elementor's default kit font. Record:
  `E:\AI Commerce\content\fonts-2026-12-03.json`.
- **New home page, 3 Dec 2026 (owner: "the front page is a little boring and many white spaces ... act as a
  lead designer"; audit: 8,943 px on a computer / 13,515 on a phone, a third of it the 12-post blog and the
  "Çdo ditë..." text; the banner sold an ended Puzzi offer; 3 cards that looked clickable weren't; offers only
  pro machines €1.5k-9.2k, nothing in Lek; no trust signals, no WhatsApp). Owner chose: keep the banner as the
  deals slot, for now the Kärcher SE 4 with a pre-order button and a photo showing the whole machine (their
  pick: Kärcher's hallway photo, taken from a Finnish shop's page they saved - Kärcher's own site has only the
  portrait version); quick fixes + trust bar + "shop by need" + product tabs + home/business + servis;
  WhatsApp on every page (+355 69 203 6908); remove the Koha article; dealer wording "Shitës i autorizuar
  Kärcher dhe Star" confirmed.** Built: WoodMart slider **"Oferta ballina"** (term 147, settings copied from
  "Coffee slider") with slide **17772 "Oferta – Kärcher SE 4"** (Elementor: yellow block with "ME POROSI",
  title, text, black "POROSIT PARAPRAKISHT | 30.000 LEKË" button to the SE 4 page; photo 17771 on computers,
  Kärcher's portrait 17767 on phones; the block sits 64 px down on phones, under the header). The Puzzi slide
  17208 is untouched in "Coffee slider" for a future deal. New plugin **danfos-home 1.0.2**
  (`E:\AI Commerce\plugins\danfos-home`, zips in releases): shortcodes [danfos_trust] (black bar: authorized
  dealer, servis/garanci, courier delivery, pay on delivery in Lekë), [danfos_needs] (8 tiles, Tabler icons
  MIT, each opening its categories - several at once via /shop/?product_cat=a,b), [danfos_tabs bestsellers=""]
  (WoodMart's own product grid: Më të shiturat = the shop's real best sellers from Danfosal storeSales + online
  orders, last 12 months, out of stock skipped - SC 2 39, WD 3 35, SC 3 35, WV 2 Plus 22...; Në ofertë; Të
  reja; 8 each), [danfos_home_business] (home: the old "Çdo ditë" photo; business: Kärcher BD 35/15 shop-floor
  photo 17784; "Kërkoni ofertë" on WhatsApp), [danfos_servis] (black strip, services page + phone); the
  WhatsApp button on every page (bottom right on computers, bottom left on phones above the theme bar; product
  pages prefill the product); "Continue reading" -> "Lexo më shumë". Home page 7271 (Elementor data via REST,
  then saved in Elementor so CSS and the element cache rebuild): banner -> "Oferta ballina", trust bar under
  it, "Çfarë doni të pastroni?" + tiles, "Produktet tona" + tabs, Kärcher banner, category tiles with two bars
  (Solucione black / Aksesorë yellow, was a green bar), home/business, servis, video, blog 3 posts (no 200 px
  gap), contact; removed the 3 cards, "Çdo ditë...", Koha and an empty block; inner 90-100 px margins zeroed.
  Built as draft 17779 first (owner reviewed screenshots), then live; private backup of the old page: page
  17778 "Ballina – kopje rezervë (3 Dhjetor 2026)"; draft moved to the Trash; LiteSpeed Purge All. Checked as a
  visitor: 6,361 px on a computer (was 8,943), 8,638 on a phone (was 13,515), no sideways scroll, every block
  present, no Koha / "Çdo ditë" / karcher-ks.local. Lessons: Elementor caches each element's output - after a
  REST change to _elementor_data, open the page in Elementor and save; wd_* nested element creation through
  $e needs one create per element. The home page's share image (og:image), still the Puzzi flash-sale photo
  that day, was replaced the same evening (see "Share picture" below). Record: `E:\AI Commerce\content\home-redesign-2026-12-03.json`.
  Same evening (owner: "change this part ... as it was to show only offers"): the "Produktet tona" tabs block
  was replaced by the original "Produkte me Ofertë" block from the backup page (WoodMart carousel, sale
  products, out of stock hidden, autoplay), keeping only the 60 px gap; saved in Elementor, LiteSpeed purged;
  live as a visitor: carousel back, no tabs, all other new blocks unchanged, 6,053 px on a computer.
  [danfos_tabs] stays in the plugin, unused.
- **Share picture, 3 Dec 2026 (owner: "yes change the share picture"; links to danfosal.com on Facebook,
  WhatsApp and Instagram still showed the ended Puzzi 8/1 flash sale):** new 1200x630 picture
  **danfos-albania-share.jpg** (media **17806**, 100 KB): yellow slanted panel with the Danfos logo, "Pajisje
  pastrimi / Kärcher dhe Star", "Për shtëpinë dhe biznesin", "Servis dhe garanci në Tiranë" and a black
  danfosal.com box; on the white side the Kärcher BD 35/15 (business) and K 5 Basic (home) from the shop's own
  product photos, League Spartan like the site; made with System.Drawing (scratchpad script, not kept; copy of
  the picture: `E:\AI Commerce\content\share-image-2026-12-03.jpg`). The SEO
  Framework: home page social image and the site-wide default social image both -> 17806, so every page
  without its own picture (shop, categories, home) shares it; product pages keep their product photo. LiteSpeed
  "Purge All" did not drop the cached home page - "Purge Front Page" (Toolbox) did. Checked as a visitor:
  home (computer, phone, Facebook's crawler), shop and Aksesorë show og:image + twitter:image = the new
  picture, 1200x630, with alt text; no puzzi-flash-sale left on the home page. Facebook keeps its own copy of
  a link's picture for a while: Sharing Debugger "Scrape Again" refreshes it. Record:
  `E:\AI Commerce\content\share-image-2026-12-03.json`.
- **Articles: "Këshilla" page, aligned cards, article data, 3 Dec 2026 (owner: the home page should keep 3 articles,
  newest only, aligned, with a button / page for more articles, "more articles help me with seo and aio", "fix the
  seo and aio if needed").** Audit: Search Console 90 days - the 14 articles had ~1,200 of the site's 4,180
  Google impressions (29%) but 16 of 317 clicks; Google's generative AI report (Search Console › Performance ›
  Generative AI) 808 impressions / 55 clicks for the site, ~150 impressions on articles (gëlqere 40, avull 28,
  rërë 21). Problems: after the home redesign only the 3 newest were linked anywhere (no posts page, no menu
  link, articles were dead ends - WoodMart related posts need tags, none set); home cards uneven (title 2 vs 3
  lines); no article structured data (TSF free gives WebPage only); FAQ sections not marked up; 8 articles
  without product links. Already fine: AI crawlers (GPTBot, OAI-SearchBot, PerplexityBot, ClaudeBot) get 200,
  every article in the sitemap, old theme demo URLs 404/noindex/301. Owner chose: page "Këshilla" at
  /keshilla/; same-height cards with the button in line; "Lexoni edhe", article + Q&A data, product links in 8
  articles; better Google titles for 4 articles (date line and Bing not chosen). Built: plugin
  **danfos-keshilla** ("Danfos – këshilla" 1.0.2, `E:\AI Commerce\plugins\danfos-keshilla`, zips in releases):
  same-height WoodMart cards (CSS on .wd-blog-holder .blog-design-masonry, "Lexo më shumë" at the bottom);
  [danfos_keshilla_btn] "Lexo më shumë artikuj" -> posts page; H1 + intro on the posts page and category
  pages through woodmart_after_header (padding clears the floating header: 150 px computers, 120 tablets,
  115 phones); "Lexoni edhe" after every article (3: same category first, then newest; phone: compact rows)
  + "Të gjithë artikujt"; JSON-LD BlogPosting on every article (headline, image, dates, author/publisher
  Danfos Albania with logo, sq, section, word count) and FAQPage from the h3 questions under the
  "Pyetje të shpeshta" h2 (none if fewer than 2). Page 17808 "Këshilla" = WordPress posts page, 12 per page
  (was 10) with pagination /keshilla/page/2/; WoodMart blog archive design "Mask on image" -> "Grid"
  (masonry), so the Këshilla page and category pages use the home cards. Menu item "Këshilla" (17813 main,
  17814 mobile) between Shërbimet and Rreth nesh (Rreth nesh / Kontakti moved to 40 / 41). Home: shortcode
  widget 62700cb under the blog block (margin -14 / 56). 8 articles (17264, 17267, 17270, 17275, 17278,
  17283, 17287, 17596): first mention of SC2 / SC3 / SE4 linked to the product, "pastrimit me avull" and
  "fshesë për xhama" to their categories, plus a "Produkte të lidhura me këtë temë" list (same markup as the
  newer articles; only products in stock or on order); copies in `E:\AI Commerce\content\originals-2026-12-03`
  and WordPress revisions. The SEO Framework titles/descriptions for 17267 (steam: "Pastrues me avull: ...",
  searches "pastrues me avull" 37), 17283, 17325, 17319 and the Këshilla page. LiteSpeed Purge All + Purge
  Front Page (menus and theme settings don't purge by themselves). Checked as a visitor: menu item on every
  page; home 3 newest, cards 436 px each, button to /keshilla/; Këshilla 12 + 2 cards, H1; all 14 articles
  valid JSON-LD, 7 with 4-6 questions, "Lexoni edhe" and products on all; no sideways scroll on a phone;
  Google Rich Results Test: Article valid (FAQ isn't shown as a rich result for shops since 2023 - the data is
  for AI answers). New articles appear on the home page and Këshilla by themselves (LiteSpeed purges front
  page, home and archives on publish). Record: `E:\AI Commerce\content\keshilla-2026-12-03.json`.
- **Products in Google, delivery & returns page, home H1, 3 Dec 2026 (owner picked "Products in Google" and
  "Delivery & returns for Google").** Audit: 87 of 90 product pages in Google (the 3 missing were added after
  Google's 30 Nov data); old junk in the index (query, /en/, http:// URLs) already answers noindex / 301 and
  drops out by itself; the home page had no H1; Google's Merchant listings asked for a return policy and
  shipping details; no delivery / returns page existed; http://danfosal.com/ redirected but inner pages
  answered 200 on http (LiteSpeed cache). Owner chose: tiles title as H1; cPanel "Force HTTPS Redirect";
  delivery "it varies, show no price"; returns "only faults (warranty)". Built: page 17835 **"Dërgesa dhe
  kthimet"** (/dergesa-dhe-kthimet/, one HTML block: H1 + intro using the danfos-keshilla heading style,
  courier all over Albania - fee not in the price, varies; payment on delivery; "Me porosi" time on the product
  page; depot pickup Konferenca e Pezës Mon-Fri 9-18; no return for a change of mind, faults go to the
  authorised servis under the warranty; "does not limit your legal consumer rights"; contacts) with its SEO
  Framework title / description; **danfos-product-page 1.0.1**: every WooCommerce offer gets
  hasMerchantReturnPolicy (AL, MerchantReturnNotPermitted, link to the page; nothing while the page is
  unpublished) - no shippingDetails on purpose; footer list (Elementor 15785, widget 529a67e) "Dërgesa dhe
  kthimet" before "Politika e Privatësisë"; home title widget bdece69 h3 -> h1 (own 39 px typography, looks
  the same). LiteSpeed Purge All + Purge Front Page; Search Console "Request indexing" for the new page,
  /keshilla/, the 3 new products and the home page. Checked as a visitor: one H1 on the home page; new page
  title, description, H1, canonical, sitemap, footer link; product JSON-LD has the policy; Rich Results Test
  (WD 6): Product snippets, Merchant listings, Breadcrumbs valid - only optional validFrom / shippingDetails
  left. Note: Albanian consumer law usually gives online / phone buyers a withdrawal period; the page keeps
  legal rights intact. Phones don't see the footer list (WoodMart widget hidden on mobile). HTTPS: cPanel's
  "Force HTTPS Redirect" switch is greyed out (the certificate covers danfosal.com + www, not the mail alias),
  so with the owner's OK the same redirect went into public_html/.htaccess as a "Danfos Force HTTPS" block at the
  very top (danfosal.com / www over http -> 301 to https://danfosal.com, same path and query; /.well-known/
  left alone for certificate renewals); backup `.htaccess-backup-2026-12-03` next to it (403 on the web).
  Tested as 302 first, then 301: inner pages, www and query URLs redirect in one step; https pages, the AI
  Commerce panel, Store API and wp-cron unaffected. Record: `E:\AI Commerce\content\products-google-2026-12-03.json`.

#### **89. SERVICE › FIND THE SALE: WHO BOUGHT THE MACHINE THAT CAME BACK** — ✅ **LIVE (November 30, 2026, version 1.4.14: GitHub release v1.4.14, Hosting, shop PC installed, HQ refreshed)**

From the second deep dive (30 Nov 2026) the owner chose this one: of warranty and claims, the time
goes into finding the sale when a machine comes back (not writing cards, Gewa forms or repair
follow-up). A walk-in receipt names nobody ("Pa klient"), so a name search found nothing.

- **One search** (`www/app/findsale.js`, Service › Find the sale): every word must fit the same sale
  line - receipt or invoice number ("351/2026", a number stands whole: not "1351/2026"), phone (typed
  any way, last 8 digits), model ("sc3" / "SC 3" finds "SC 3 EasyFix", not "SC 30"), serial number,
  card number, name, date (12.03.2026, 03/2026, 2026). Sources: store sales (easyPOS receipts,
  invoices, till, the 2025 import), online orders (a receipt with its online order counts once and
  takes the order's phone), and warranty cards with no sale behind them.
- **What it shows:** date and source, buyer and phone, the machine (and its catalogue name), the
  receipt, the card, "in warranty until" (the card's own date, else 12 months from the sale,
  Finding #63), repairs on it, and a refund on that sale.
- **Serial numbers:** on the card or a repair; and Kärcher's invoices list every machine's serial
  (purchaseDocs, 690 serials Sep 2024 - Sep 2026): a serial found there shows which delivery brought
  it, and only that product's sales from then on.
- **Machines only** by default (Kärcher 1.xxx numbers; other makes from €60 a piece; anything with a
  card), Everything one press away; a search that finds no machine shows everything it found.
- **Start repair** opens New repair filled in (customer, phone, machine, serial) and linked to that
  sale (or card), so the repair and the warranty card find each other.
- **Checked on the live records (read-only):** 1,969 sale lines indexed in 33 ms; a search takes
  1-4 ms; an exact receipt number finds only that receipt; a card's serial finds its one machine.
  On a local copy with stand-in data: the tab, the serial note, Start repair filled in, and the
  ordinary New repair unchanged. Tests: `tests/findsale.test.mjs` (12).

#### **88. THE ANDROID KEYSTORE PASSWORD WAS PUBLIC: REMOVED FROM THE REPOSITORY** — ✅ **FIXED IN THE REPOSITORY (November 20, 2026); the password itself left as it is (owner's decision, low risk)**

GitGuardian e-mailed the owner on 19 Nov 2026 ("Keystore Password exposed on GitHub",
DanfosAl/danfosal-app). Checked on 20 Nov:
- **What was public:** the release-keystore password, hard-coded in
  `resources/app/scripts/android/sign-android-app.ps1` since 8 Jan 2026, and printed three times in
  this manifest (Finding #9 and the old APK signing guide). Yesterday's pushes did not add it; they
  changed this manifest, which is probably when GitGuardian read it.
- **What was not:** the keystores themselves (`resources/app/my-release-key.keystore`,
  `danfosal-app.keystore`, both PKCS12, Nov 2025) were never committed (`*.keystore` is git-ignored),
  so the password alone opens nothing. The APKs in use since Oct 2026 are signed with the debug key
  (`C:\Users\User\.android\debug.keystore`, backed up in `E:\Danfos Backups\Android signing key`),
  not with this release key.
- **The rest of the history was scanned too** (private keys, service-account keys, GitHub/Meta/AWS/
  OpenAI-style tokens, Google API keys): `serviceAccountKey.example.json` is only a placeholder; the
  two real server keys never appear; the only Google keys are the Firebase web config of
  `danfosal-app`, which is public by design (every web app ships it; access is closed by the
  owner-only rules, Finding #64).
- **Fixed:** the script no longer contains the password. It asks for it (or reads
  `$env:DANFOSAL_KEYSTORE_PASS`) and passes it to keytool/apksigner through that variable, never on a
  command line; the manifest no longer prints it.
- **Not done on purpose: rewriting git history.** The old password stays in old commits. It has been
  public for ten months and GitGuardian already has it, so removing it from history would not make
  it secret again, and rewriting would change every commit and the release tags the updater relies
  on. Only changing the password would make the old one worthless (below).
- **The password itself was left unchanged (owner's decision, 20 Nov 2026):** it only opens the two
  keystore files, which never left the shop PC, and the APKs in use are signed with another key -
  whoever could copy those files would already be inside the PC. **If the release key is ever used**
  (for example for the Play Store), change the password first. The key itself stays the same, so
  anything ever signed with it still updates; keytool asks for the current and the new password
  itself, so neither is typed into a chat or a file:

  ```powershell
  & "$env:JAVA_HOME\bin\keytool.exe" -storepasswd -keystore "E:\DanfosalApp\resources\app\my-release-key.keystore"
  ```

  Then the same for `danfosal-app.keystore` (if the old password doesn't open it, it already had a
  different one and needs nothing). Keep the new password in a password manager: without it the
  release key can't be used. If the old password was ever used anywhere else, change it there too.

#### **87. AN ONLINE ORDER AND ITS EASYPOS RECEIPT ARE ONE SALE: COUNTED ONCE, AS ONLINE; PRINTING THE RECEIPT MOVES THE ORDER TO PROCESSING** — ✅ **LIVE (November 19, 2026, version 1.4.12: GitHub release v1.4.12, Hosting, shop PC installed, HQ refreshed)**

The owner (19 Nov 2026): "when I have the online order I usually make the sale through easyPOS and a
receipt is printed - make sure the app registers it as an online sale and doesn't count it double;
and when I print the receipt the order should change to preparing or ready to ship."

- **What was wrong:** an online order and its easyPOS receipt were both counted - revenue, units
  sold (Stock › Next order), customer totals, the plan, Money, Sell › All sales - and stock twice
  when the order had taken it too. On the real data: 15 pairs where the receipt carries the order's
  customer name (counted twice until now); 9 more likely pairs where the receipt has no buyer name.
- **Pairing** (`www/app/orderreceipts.js`, pure): *strong* - the receipt is in the order's customer
  name (or phone), every product of the order is on it and the money agrees (€2 / 3%), a day before
  to 10 days after; *exact* - the order is still open, a receipt after it (within 7 days) with the very
  same products and quantities and the same money within €1, and no other candidate on either side.
  Both are linked automatically; anything less clear (e.g. the order already shipped, the receipt
  nameless) goes on a "Counted twice?" list with **Same sale** / **Not the same**
  (`settings/orderReceipts.notSame`) - only for orders of the last 30 days (`SUGGEST_DAYS`): the
  owner didn't want the 9 old ones ("it is in the past and I don't care anymore"). They stay as
  they were; a pair can still be linked by hand from the order (easyPOS receipt › This one).
- **Linking** (`www/app/receiptlink.js`, one Firestore transaction per pair, so two devices can't do
  it twice) writes `onlineOrders.receiptSaleId / receiptLinkedAt / receiptLinkedBy` and
  `storeSales.onlineOrderId`; an order still New Lead / Ordered / Pending moves to **Processing**
  with "easyPOS receipt printed" in its history; if the order had taken stock and the receipt's lines
  are linked to the same products (the till bridge took stock for them), that stock is given back
  once. It runs whenever Danfosal loads its data - Today (every 5 minutes while open) and every
  other page - so the status follows the receipt within minutes, not at the instant of printing.
- **Counting** (`data.js countedOrder`): a linked order is no longer a sale of its own in the ledger,
  customers, the analysis, the dashboard, the plan, Money and All sales; its receipt counts, marked
  online (the monthly figures put it in online money). Sell › All sales marks the receipt "online
  order"; Online orders shows a receipt mark, the receipt in the order (Not this receipt / or the
  receipts it could be, This one), and the "Counted twice?" list; Today mentions that list.
- **Checked:** `tests/orderreceipts.test.mjs` (6, made-up data) - strong, exact, someone else's
  receipt, before the order, two open orders for one receipt, written links kept, Not the same,
  Processing, stock given back only for product-linked receipt lines, suggestions only for the last
  30 days; 62 tests in all. A read-only dry run on the real data (15 strong, 0 open, 0 with stock
  taken twice, 0 suggestions after the 30-day limit). In the
  browser with a stand-in database: the list, the receipt in the drawer, the automatic writes (the
  open order to Processing, the paid one only linked) and Same sale.

#### **86. CUSTOMERS › PHONE NUMBERS: THE NUMBER A CUSTOMER TYPED ON INSTAGRAM, ADDED IN ONE CLICK** — ✅ **LIVE (November 19, 2026, version 1.4.11: GitHub release v1.4.11, Hosting, shop PC installed, HQ refreshed)**

Only 18 of 166 customer profiles had a phone (18 Nov 2026); 375 customers who bought something have
none. The owner chose idea 4 of the fifth list.

- **`phoneSuggestions`** (`www/app/igcustomers.js`): a customer without a phone, whose name has
  two or more words, gets a number suggested when their full name appears in a customer message of
  an Instagram chat and that message carries a number (or the chat has exactly one number), or when
  the bot's last order for a chat was in their name. Private chats and the shop's own messages are
  left out; a chat with two numbers and the name alone suggests nothing.
- **Customers › Phone numbers** (new tab, also in the menu and the search): the customer, the number,
  where it was found (@username, the date, the message itself), **Add** (puts it on the profile, or
  makes a profile with it) and **Not them** (never suggested again: `settings/customerReview.phoneNotThem`).
- **The older inbox:** the bot's memory starts on 19 Nov 2026, so today it finds none. The Instagram
  inbox downloaded on 18 Nov 2026 for the assistant tests (local only) holds 43 such matches; they
  can be brought in once as `phoneSuggestions` documents (name, number, username, date, the one
  message, at most 140 characters) - only with the owner's yes. **He released 1.4.11 without it
  (19 Nov 2026): the inbox stays on the PC; the tab fills from new chats.**
- **Checked:** `tests/phones.test.mjs` (3, made-up names and numbers); 56 tests in all. The real
  Customers page in the browser with a stand-in database: both kinds of suggestion listed, Add wrote
  the phone to the profile, Not them saved the pairing and closed the stored suggestion.

#### **85. CASH WITH THE COURIER, INSTAGRAM ON THE CUSTOMER'S PAGE, THE BOT'S REPORT CARD, SAME TIME LAST YEAR** — ✅ **LIVE (November 19, 2026, version 1.4.10: GitHub release v1.4.10, Hosting, shop PC installed, HQ refreshed; the updaters compare versions number by number, so 1.4.10 is newer than 1.4.9)**

From the fourth list of ideas the owner chose 1, 5, 6 and 7. Danfosal only; no AI.

- **Cash with the courier** (`www/app/courier.js`): online orders are paid in cash to the courier,
  so an order marked Shipped or Delivered and not Paid is money the courier still holds. Sell ›
  Online orders opens with that list (oldest first, when it was shipped from the order's history,
  the amount, late after a week) and a **Paid** button that marks the order Paid the same way the
  order's status does (status + activityLog; stock untouched). Today shows the total once the
  oldest has been out 3 days.
- **Instagram on the customer's page** (`igcustomers.js chatsForCustomer`): Customers › a customer
  shows their Instagram chats (matched like "Bought before": a phone they typed, a bot order from
  the chat, or its name) - @username, how many messages from them the bot holds, the last one, and
  Open chat. Read once per visit, only when a page opens.
- **The bot's report card** (`botReportCard`, Sell › Instagram › Bot report card): per week, the
  orders the new bot wrote (ids `ig-…`, from its `order_created` log) - kept as written, corrected,
  deleted - and which fields were corrected. Online orders › Edit now writes `ownerEdits {at,
  fields}` (`changedFields`: name, phone, address, products, price) when the owner saves a change to
  a bot order.
- **Same time last year** (`sameTimeLastYear`, Stock › Next order): what people asked about in the
  coming 30 days a year ago, 3+ people and at least 1.5x an average month of that year. The chatbot
  log starts 30 Oct 2025, so it covers the coming year from now.
- **Checked:** `tests/igmore.test.mjs` (5, made-up data); 53 tests in all. In the browser with a
  stand-in database: the courier panel (total, the late order highlighted, Paid writes Paid) and the
  report card (written 3, kept 1, corrected 1 - phone, deleted 1).

#### **84. A SMARTER INSTAGRAM BOT: AGREED PRICES, LEARNED WORDS, CHECKS ON BOT ORDERS, ITS OWN HEALTH ON TODAY, DEMAND RISING, POST IDEAS** — ✅ **LIVE (November 19, 2026, version 1.4.9: GitHub release v1.4.9, Hosting, shop PC installed, HQ refreshed; the bot's side deployed on Render the same day)**

From the third list of ideas the owner chose 3, 4, 5, 6, 7, 8 and 9 (photos were dropped: "it was a
mistake"). No new AI calls; the bot's reading grows by two small fields.

- **Agreed price and courier fee (bot):** the reading also returns the price per unit the shop
  stated in the chat and the delivery fee the shop told the customer. Kept only when that number
  really appears in the shop's own messages, so a guess can't change an order's money. The order
  then carries the agreed price (with `catalogPrice` when it differs, and `priceAgreed`) and
  `shippingFee`. The order drawer shows "Price agreed in the chat: … (catalogue €…)".
- **Learned words (`productAliases`, doc id = the words squashed):** taught in Sell › Instagram ›
  Asked for with **This means…** (pick the catalogue product for a "not in your catalogue" line), or
  learned when the owner edits a bot order and replaces exactly one item the bot couldn't place with
  exactly one catalogue product. The bot reads them with the catalogue (hourly), matches them first
  and lists them in its prompt; the reports and Next order match them too.
- **Check on bot orders (`www/app/ordercheck.js`):** an open order the bot made gets a **Check**
  chip in Online orders and a "Check before shipping" box in its drawer when: only one name, no
  address, no Albanian town or area in the address (municipalities, main towns, Tirana/Durrës
  neighbourhoods), a Kosovo address (not delivered), no phone or one that isn't an Albanian
  mobile, a product to fill in (unmatched or "00"), or a second order from the same person that day.
- **The bot's health on Today:** the bot writes `settings/instagramBot` (lastWebhookAt,
  lastCustomerMessageAt, lastAiOkAt, lastAiError). Today shows a red item when its last AI read failed
  after the last good one (credit used up or another error), and a warning when no customer message
  has arrived for 3 days. On 19 Nov 2026 the bot was found to have received nothing since 17 Oct;
  this is so that can't go unseen again.
- **Demand rising (`demandTrend`):** a product (or a model not in the catalogue) asked about by
  3+ people in 30 days and at least twice the monthly average of the 90 days before. Shown in Stock ›
  Next order ("Asked about more than usual on Instagram") and as "↑ asked more lately" in Asked for.
- **Post ideas (`postIdeas`):** a sixth button in Sell › Instagram: up to six ideas a week - back in
  stock, asked more than usual (in stock), what people keep asking for, unsold stock as an offer of
  the week - each with the reason and a plain Albanian caption to copy and edit (no AI).
- **Checked:** `tests/igsmart.test.mjs` (9, made-up data) - checks, agreed prices, learning from a
  correction, learned words in the counts, demand trend, post ideas, the health rule; 48 tests in all.
  The bot: 37 tests (agreed price used, a price nobody wrote ignored, a learned word mapped and shown
  in the prompt, health written). In the browser with a stand-in database: This means… saved the word
  and the line became the catalogue product, the rising chip, Post ideas, the Check chip with its
  reasons, the drawer's check box with the agreed price, the chat.

#### **83. INSTAGRAM: WHO IS WRITING (BOUGHT BEFORE), THE CHAT BEHIND A BOT ORDER, AND HOW FOLLOW-UPS ENDED** — ✅ **LIVE (November 19, 2026, version 1.4.8: GitHub release v1.4.8, Hosting, shop PC installed, HQ refreshed)**

Three more from the second list of ideas (owner, 19 Nov 2026: 2, 5 and 8). No AI, no change to the bot.

- **Bought before** (`www/app/igcustomers.js`): each Follow up row shows, in green, when the person
  writing is already a customer - matched on a phone number they typed in the chat (or gave for a
  bot order) against Customers and online orders, on a bot order made from that very chat
  (`instagramId`), or on the name of the bot's last order for the chat (6+ letters). It says how many
  purchases, the last one and what it was, the total spent, and any warranty still running (from the
  warranty cards). Phone numbers are read from the stored messages when Sell › Instagram opens and
  kept in memory for that visit only.
- **The chat behind a bot order** (`online.js`): an Online order the bot made (`instagramId`) shows
  "From the Instagram chat" in its drawer - the messages up to half an hour after the order, newest
  25, phone numbers in bold - next to the name, phone and address the bot wrote down, with Open the
  chat. Read from the bot's memory when the order is opened. Orders from before 19 Nov 2026 have no
  `instagramId` and show nothing extra.
- **How follow-ups ended**: Done in Follow up now asks one question - Sold, Too expensive, Bought
  elsewhere, No stock, No reply, Other - and writes `followUpReason` plus a line in `followUpLog`
  (arrayUnion). Under the panel: how follow-ups ended in the last 90 days.
- **Checked:** `tests/igcustomers.test.mjs` (6, made-up records): phones typed by the customer but
  not the shop, the three ways to match, what is said about a customer, the messages behind an order,
  phones in bold, Done reasons (39 tests in all). In the browser with a stand-in database of made-up
  chats: the green line, the Done menu (the row leaves, the summary counts it) and the chat in the
  order drawer. On that check the browser first served an older cached `online.js` - a fresh reload
  showed the new one; the installed apps carry their own files.

#### **82. WHAT THE INSTAGRAM CHATS ARE WORTH: BACK IN STOCK, IDLE STOCK OFFERS, ASKED FOR, WHERE CHATS COME FROM, ANSWER SPEED** — ✅ **LIVE (November 19, 2026, version 1.4.7: GitHub release v1.4.7, Hosting, shop PC installed, HQ refreshed; the bot's side deployed on Render the same day)**

Of the eleven ideas for the Instagram bot (19 Nov 2026), the owner chose five: tell people when
what they asked for is back; offer idle stock to the people who asked about it; what customers ask
for that the shop doesn't sell; which posts and ads bring chats; answer speed against sales. All
five read what the bot already writes, so none of them costs an AI call.

- **The bot** (its own repository) now also keeps, per chat: `askedProducts` (every product asked
  about, with its catalogue id and **the stock at that moment**; the catalogue is re-read hourly)
  and `sources` / `firstSource` (what the customer's message came with: a Click-to-message ad and
  its title and photo, a reply to a story, a shared post or reel, a story mention, an ig.me link).
- **`www/app/iginsights.js`** (pure, tested) puts every product question together: the bot's
  memory (exact product, since 19 Nov 2026) and the older chatbot log (Oct 2025 on, matched to the
  catalogue by model number - the matching moved here from `leads.js`). The old log's lines filed
  under the shop's own Instagram account (the echo bug fixed on 19 Nov) and private chats are left out.
- **Sell › Instagram** has five buttons under the figures:
  - *Back in stock* - people who asked while it was out of stock (or before the last delivery, by
    `lastRestockDate`) and haven't ordered it from the bot since; per product, with **Copy message**
    (a short note in Albanian) and **Open chat**. Today shows how many are waiting for that.
  - *Offer idle stock* - Danfosal's unsold stock (in stock, nothing sold in 90 days) with the people
    who asked about that product or its model in 90 days; the message leaves the price to the owner.
  - *Asked for* - every product question in the period, per product: in stock, out of stock, or
    not in the catalogue (grouped by model, e.g. "RM 519").
  - *Where chats come from* - chats per source (ad, story reply, shared post, link, wrote
    directly), how many became orders, the rate.
  - *Answer speed* - a new question (a customer message after 6 quiet hours) and how fast the shop
    answered, in bands, against how many became an order within 14 days; the typical answer time.
- **Stock › Next order** counts Instagram questions for every catalogue product (detergents and
  accessories by the exact product; machines still by model), and lists what 2+ people asked for
  in 6 months that isn't in the catalogue.
- **Limits:** sources, answer speed and the stock-at-the-time start with the bot's memory (19 Nov
  2026); older questions only count as "back in stock" when a delivery was received after them.
  People from the older log show as "visitor 12345" until the bot meets them again - except the
  people who asked in the 12 months before, whose @username was looked up once through the Graph
  API on 19 Nov 2026 with the owner's yes: 234 at first, then the first run hit Graph's hourly
  "application request limit" and a slower second run found 193 more - 427 of 435 chats have one
  (the other 8 answered with an error, e.g. deleted accounts). Lesson: Graph look-ups go 1.5 s apart
  and stop at the first limit answer.
- **Checked:** `tests/iginsights.test.mjs` (8, made-up data), the existing tests (33 in all); the
  real Sell › Instagram screen was opened in the browser with a stand-in database of made-up chats
  (a first run showed the screen passed the log in another shape than Next order - fixed) at desktop
  and phone width. The bot: 33 tests in its repository.

#### **81. SELL › INSTAGRAM: FOLLOW UP - WHO IS WAITING FOR AN ANSWER, WHO WENT QUIET AFTER ONE** — ✅ **LIVE (November 19, 2026, version 1.4.5: GitHub release v1.4.5, Hosting, shop PC installed, HQ refreshed; the bot's side deployed on Render the same day)**

The Instagram bot that writes the online orders (a separate Python service on Render, its own
private repository) had kept its chat memory in a file the free plan wipes on every sleep. On
19 Nov 2026 it moved that memory into Firestore and started keeping, per chat, its own reading of
it. The owner asked to put that to use in the app.

- **The bot's memory** is `instagramBotChats/{instagram user id}` (written only by the bot, with
  server credentials; the owner-only rules cover it for the app): the last messages, `lastCustomerAt`
  / `lastShopAt`, the customer's `username` (looked up once through the Graph API, free), and `card`
  = the AI's latest reading: `stage` (asking, deciding, ordering, ordered, after-sale, other), a
  one-line `summary`, the `nextStep`, and the `products` with catalogue ids. Private chats (the owner
  types `#privat`, or the AI sees a clearly private chat) are flagged `ignored` and hold no messages.
- **Follow up** (`www/app/followups.js` decides, `www/app/followpanel.js` draws, `www/app/leads.js`
  wires it) is a panel on top of Sell › Instagram with two lists: *waiting for your answer* (the
  customer wrote last, up to 7 days, unless the AI's reading says there is nothing to do) and *went
  quiet after your answer* (a product question the shop answered 1-14 days ago, no order since). Each
  row: @username, stage, summary, next step, the products with price and stock, **Open chat**
  (`ig.me/m/<username>`, the inbox when the name is unknown), **Add as order** (the products filled
  in) and **Done** (`followUpDoneAt` on the chat; it comes back when anyone writes after it).
- **Elsewhere:** the people and questions lists show @username instead of "visitor 12345" when the
  bot knows it; Today has an item when customers are waiting for an answer; the Sell entry in the
  sidebar counts them on Today.
- **Privacy:** the app reads the chats slimmed (`slimChat`): the message texts are never put in the
  browser's session storage, only the reading, the times and the name.
- **Private from the app (version 1.4.6, released the same day):** the owner asked to mark an account private
  from the app, for good, until he says otherwise. **Private** on a Follow up row, or on anyone in
  the People list (even someone who wrote before the bot kept a memory), merges `privateFields()` into
  `instagramBotChats/{id}`: `ignored: true, ignoredBy: 'owner', ignoredAt`, and drops the stored
  messages and the reading. The bot checks that flag before anything else, so from then on it stores,
  reads (no AI cost) and logs nothing from that account. A **Private chats** panel lists every ignored
  account, with who decided (you, or the bot when the AI saw a clearly private chat), and **Not
  private** (`publicFields()`) gives it back to the bot. `#privat` / `#biznes` typed in the chat set
  the same flag. Tests: one more in `tests/followups.test.mjs`; the panel checked in the browser with
  made-up chats.
- **Checked:** `tests/followups.test.mjs` (7, made-up chats): waiting order, "thanks" is not
  waiting, the 1-14 day window, an order / Done / a private chat take a chat off, Done comes undone
  by a new message, names and links. The panel was looked at in the browser with made-up chats at
  desktop and phone width (a first version squeezed the text on a phone; the row now wraps). The
  bot's side has its own tests in its repository.

#### **80. THE PHONE NEVER UPDATED ITSELF: IT LOOKED FOR A FUNCTION THE ANDROID APP DOESN'T HAVE** — ✅ **FIXED AND RELEASED (November 18, 2026, version 1.4.4: GitHub release v1.4.4 with the APK, Hosting manifest 1.4.4, shop PC installed, HQ refreshed); each phone installs the 1.4.4 APK once**

The owner (18 Nov 2026): after 1.4.3 the phone still showed 1.4.2, and Settings › Check for
updates said "You have the latest version".

- **Cause:** `www/app/updates.js` (Finding #78) reached the live-update plugin through
  `window.Capacitor.registerPlugin`. That function comes from `@capacitor/core`, which these pages
  never load (no bundler); the Android runtime's own bridge (`native-bridge.js`, injected into
  every page) offers `window.Capacitor.nativePromise(plugin, method, options)` instead. So on a
  real phone `updates.js` decided it wasn't the Android app: no start confirmation, no hourly
  check, and Settings turned the unknown answer into "You have the latest version". The tests of
  Finding #78 used a fake runtime that had `registerPlugin`, which is why they passed.
- **Fix:** `updates.js` calls the plugin through `registerPlugin` when a page has it and through
  `nativePromise` otherwise (the plugin's Android methods `notifyAppReady`, `current`, `list`,
  `download`, `next` checked in its source; it verifies downloads with SHA-256, which is what the
  release publishes). Settings never says "latest" when it doesn't know: the web version says it
  is the web version, anything unexpected says it couldn't tell.
- **Checked:** `tests/updates.test.mjs` runs `updates.js` against a runtime shaped like the real
  one (nativePromise only): it fails on the 1.4.3 code and passes on the fix (start confirmed,
  newer screens downloaded once with their checksum and set for the next start, a newer-APK
  release shows the install bar, offline, web). No emulator or phone was available on the shop PC
  to run it on a real device.
- **What it means for the phones:** 1.4.2 and 1.4.3 can't fetch the fix themselves. Each Android
  device installs `Danfosal-App-1.4.4.apk` once (same signing key, over the old app); from then on
  the screens update by themselves. The desktop apps were not affected (electron-updater).

#### **79. STOCK › NEXT ORDER: ONE PROPOSAL FOR THE NEXT KÄRCHER ORDER, READY FOR THE PORTAL; KÄRCHER'S DELIVERY DATES ON EVERY LINE** — ✅ **LIVE (November 18, 2026, version 1.4.3)**

From the deep dive of 18 Nov 2026 the owner chose two things only: deciding what to order from
Kärcher, and entering it (their words: deciding and entering the order are among the slowest
admin). Before, the decision was spread over Reorder, Out of stock still wanted, the Yearly plan
and the Instagram questions, and the order list's "Copy order" gave names, not the portal's
material numbers.

- **Stock › Next order** (`www/app/nextorder.js`, the numbers in `www/app/proposal.js`) replaces
  the Reorder tab at the same address (`stock.html#reorder`; Today, Insights and the search point
  to it). Per supplier, Kärcher first. A product is proposed when it sells and the shelf plus the
  order list won't last the 6-week restock; when it is out of stock but sold 2+ in 12 months; when
  it is out of stock and was asked for 2+ times on Instagram in 6 months; or when the yearly plan
  (this year's and next year's v2 plans), at the pace sales really go, expects more to sell within
  the restock than there is. Quantity: enough for the restock plus a month (`COVER_DAYS` 30) at the
  faster of the 90-day and 12-month rates, or the plan's expectation, whichever is more, less shelf
  and list. Products sitting unsold (stock, nothing sold in 90 days) are never proposed by
  themselves and are flagged when they come up (plan, or added by hand). Each line says why.
- **Money:** the total at Kärcher's last price per material number (newest invoice or order;
  otherwise the landed cost, marked "est."), and the cash it takes with customs from the last 12
  months' matched declarations (duty and fees, plus import VAT that is reclaimed later).
- **Entering:** "Put on the order list" writes the ticked lines to `toOrder` (`plannedIn
  'next-order'`, `plannedAt`, `productId`, material number as `code`, the reasons). Lines on the
  list and not ordered yet are shown the way the owner enters them: by hand, on Kärcher's order
  page (owner, 18 Nov 2026). **Excel file** with Name, SKU (the material number, kept as text) and
  Quantity for every line (SheetJS 0.18.5 from cdnjs, loaded on click; desktop and web), **Copy
  the list** (the same three columns, for the phone), **Copy SKUs and quantities**, and **I've
  placed the order** (`sentAt`, so the same order isn't placed twice). A line whose catalogue code
  isn't a Kärcher material number keeps that code as its SKU, marked "check".
- **When Kärcher's order is filed** (Paper Autopilot, `sync.js`): a waiting line for the same
  product without an order number - planned here or added by hand - gets the order number and the
  ordered quantity instead of a second line (`plannedLineFor`). Zagreb's "Order Confirmation" is
  now read with each line's confirmed quantity and delivery date (`purchase-read.js`); the
  newest confirmation of an order wins, the portal summary (no dates) is skipped
  (`deliveryDates`, `arrivalOf` in `purchasing.js`). The order list shows "due 19 Nov", "was due"
  or "not confirmed yet" per line, and "not ordered yet" / "placed" for planned lines; Today shows
  "N lines from Kärcher due this week" (overdue ones raise it to Soon), from `arrivingSoon`.
- **Data:** the 14 stored Kärcher order records were backed up
  (`C:\Danfosal\Backups\purchaseDocs-orders-before-delivery-dates-2026-11-18.json`) and the 10
  order papers re-read with `node autopilot.js --reread-orders` (order list untouched): the two
  November orders now carry their dates (one confirmed for 18-25 Nov, the other not confirmed yet).
- **Checked:** `tests/next-order.test.mjs` (13: proposal rules, prices, customs share, plan
  expectation across the year end, waiting lines, portal text, delivery dates, Today's list) and
  `tools/paper-autopilot` `purchase-read.test.js`, `sync.test.js` (all made up); the proposal run
  read-only on the live data in Node (16 Kärcher lines, every one with a material number); the
  screen in a stubbed preview with made-up data (proposal, quantities and ticks updating the totals,
  put on the list, ready for the portal, placed, the order-list chips, Today's line, phone width).
- **Released as 1.4.3** the same day (`tools/release/release.mjs`): GitHub release v1.4.3 with the
  installer, blockmap, latest.yml, APK and screens zip; Hosting serves the new manifest and screen;
  installed on the shop PC (archive identical to the build); Danfos HQ refreshed. Devices on 1.4.2
  update themselves (desktop within 4 hours or at the next start, phones at the next start).
- **Not done (owner's choice):** the other ideas of the deep dive (clearance, arrival in one step,
  month-end, Garanci merge) wait.

#### **78. EVERY DEVICE UPDATES ITSELF: GITHUB RELEASES, ELECTRON-UPDATER, LIVE SCREENS ON THE PHONES** — ✅ **LIVE (November 18, 2026, version 1.4.2)**

The owner asked (18 Nov 2026) that devices with the app installed receive new builds over the
internet instead of the app being shared by hand. Devices: the shop PC (where releases are built),
another Windows PC, the owner's phone and another Android device; the web version already updates
with every Hosting deploy. Owner's choices: publish on **GitHub Releases** of this (public)
repository; phones get **screen updates silently, a new APK with one tap**.

- **What was there:** `main.js` checked a Firebase Storage `updates/update-manifest.json` that never
  existed (404), so no update was ever offered; electron-updater was a dependency with a GitHub
  `publish` config but was never asked to check; the phone app had no check at all and the
  `app-version.json` meant for it (February, version 1.4.1 / versionCode 3) was never on Hosting.
  The only GitHub release was v1.0.2 (Aug 2025). The version stayed 1.4.1 across every release, which
  an updater can't work with. The installer carries no admin key (checked again: only library
  placeholder keys), and Firestore admits only the owner's account, so a public installer opens
  nothing by itself.
- **Desktop** (`main.js`): electron-updater checks GitHub 10 s after start and every 4 hours,
  downloads in the background - only the changed blocks, now that the installer gets its
  `.blockmap` (`nsis.differentialPackage` was false) - and installs when the app closes, or at
  once on *Restart now*. Settings › Check for updates shows the state. The installer is now
  `Danfosal-App-Setup-<version>.exe` (no spaces, the name `latest.yml` points to); releases are
  published, not drafts (`publish.releaseType`).
- **Phones** (`www/app/updates.js`, loaded on its own by every page, so it also runs on the sign-in
  form and offline): the live-update plugin `@capgo/capacitor-updater` 6.53.0 (MPL-2.0), with
  Capgo's online service off in `capacitor.config.ts` (no automatic checks, `statsUrl`/`updateUrl`/
  `channelUrl` empty - its code skips statistics when the URL is empty). Every start confirms the
  screens started (`notifyAppReady`; otherwise the plugin goes back to the APK's own). At most
  hourly it reads `https://danfosal-app.web.app/app-version.json`: newer screens that this APK can
  run (its native version ≥ the manifest's `minNative`) are downloaded once, checked against their
  SHA-256 and used from the next start; a release that needs a newer APK shows a bar whose Install
  opens the APK's download in the browser (Android asks to install; Later hides it for a day). A new
  APK drops downloaded screens (`resetWhenUpdate`). Settings shows the version and checks on demand.
  The plugin needs `compileSdkVersion` 35 (target stays 34) and Android 6.0 or newer (`minSdkVersion`
  22 → 23); its added permissions are the background-work ones (network state, wake lock, boot,
  foreground service), none asking the user.
- **Releasing** (`tools/release/release.mjs`, one command): next version in package.json,
  package-lock.json, build.gradle (versionCode + 1) and `www/app-version.json`; desktop installer,
  APK and the screens' zip; commit + push; GitHub release `v<version>` (a draft until all five files
  are up: installer, blockmap, latest.yml, APK, zip); Hosting deploy (the manifest goes live last, so
  a phone never looks for files that aren't there); install on this PC; Danfos HQ refreshed.
  `--native` when a release changes the APK's native side (a plugin, capacitor.config.ts, the
  manifest): phones are then asked to install the APK. GitHub sign-in: `GH_TOKEN`, else the
  credential git already uses to push from this PC (scopes repo; never printed). The repository's
  `app-version.json` at `resources/app/` (stale) is gone; old scripts under `scripts/deploy` that
  wrote it are superseded.
- **Checked:** `updates.js` against a fake Android app (up to date; newer screens downloaded once
  with their checksum and set for the next start, not downloaded again; a newer-APK release shows the
  bar and downloads nothing; offline; not Android); `cap sync` lists the plugin and the APK builds;
  the merged manifest's permissions; the GitHub sign-in can write the repository; main.js, preload,
  settings syntax. The first release, 1.4.2, is below.
- **One manual step left per device:** the devices still on 1.4.1 have no working updater; each needs
  1.4.2 installed once (Windows: `Danfosal-App-Setup-1.4.2.exe`; Android: `Danfosal-App-1.4.2.apk`,
  same signing key, so it installs over the old app). From then on they update themselves.
- **Released 18 Nov 2026 as 1.4.2** (release commit a123482, by `tools/release/release.mjs`; a first
  run stopped before publishing anything - cmd wouldn't start `gradlew.bat` by bare name here, fixed
  in 5a88294). GitHub release v1.4.2 with the installer (132.5 MB, down from ~490 MB now that it is
  built for differential updates), its blockmap, latest.yml, the APK and the screens' zip; Hosting
  serves the manifest with CORS; the zip downloaded from GitHub matches the manifest's SHA-256; an
  Electron app claiming 1.4.1, using electron-updater with the installed app's `app-update.yml`, is
  offered 1.4.2; installed here (identical to the build); Danfos HQ refreshed.

#### **77. KÄRCHER'S "ORDER CONFIRMATION" FILED AND READ; A PART PAYMENT AGAINST AN ORDER LEAVES THE REST OPEN** — ✅ **LIVE (November 18, 2026)**

The owner pressed *Check Downloads now* (18 Nov 2026) with two Kärcher papers in Downloads; the
bank payment beside them was filed, the two Kärcher papers were not.

- **Cause:** they were Kärcher Zagreb's **"Order Confirmation"** - an order on account ("Within 30
  days"), on the same form as the proforma - which the filer had never seen (it knew the proforma
  and the portal's "Your Order Summary"). Its "Invoice Address" block made the Kärcher-invoice rule
  try it, `parseKarcher` found no invoice, and a paper no rule reads stays in Downloads.
- **Fix** (`tools/paper-autopilot`): `classify.js` files it as a Kärcher order confirmation under
  `Kärcher/Orders/<year>` (the invoice rule skips it); `purchase-read.js` reads it with the
  proforma's reader (`karcherOrderForm`, source `confirmation`) - a confirmed line carries its
  delivery date between the quantities and the price, which the line pattern already allowed.
  Item names now stop at Kärcher's page footer and the "Kupac" signature line (one 2025 proforma's
  item name had swallowed the footer; its stored record is left as it was).
- **Part payments in words:** the payment's details said "Pagesë pjesëshme faturës nr. <order>"
  (a part payment). `paymentRefs` only knew "(part)" after a number, so the payment counted as
  paying the order in full: when the invoice came, Purchases would have called it prepaid and the
  Kärcher account would have shown the rest as paid. Now a payment that calls itself partial
  ("pjesëshme", "pjesshme", "partial") is a part payment of every number it names, and
  `purchasing.js` gives an invoice whose order was part paid the status **part** with what is left
  open, which the Kärcher account counts (`account.open`, `openInvoices`). Stock › Purchases shows
  the order as "€paid of €total paid" and the invoice as "part paid · €… open". The one stored
  payment record was given `partial` (what the reader now gives); an older payment worded the same
  way changes nothing, since a second part payment followed it.
- **Checked:** the filer's verdict on all 286 archived PDFs (Kärcher, sales and purchase invoices,
  bank, proformas) before and after: only the two new papers changed (plus that proforma's item
  name); both read completely (9 lines each, totals equal to the papers). The real sweep filed
  both, synced them to `purchaseDocs` and put their 18 lines on the order list (17 matched to the
  catalogue). `buildPurchasing` on the live papers is identical with the old and the new code; with
  a made-up invoice for the part-paid order added in memory, the invoice is *part* and the account
  shows the rest open (the old code: prepaid, nothing open).
- **Released 18 Nov 2026** (commit 144ce80): filing and reading worked at once (the autopilot runs
  from the repository); Stock › Purchases' part payments on the desktop (reinstalled, `app.asar`
  identical to the build), Hosting (served files equal to local), the Android APK and Danfos HQ.

#### **76. E-INVOICES MADE IN EASYPOS GO INTO SALES; THE IMPORT READER'S CRASH FIXED** — ✅ **LIVE (November 17, 2026)**

The owner issued an e-invoice from easyPOS (a business customer, in lek, paid by bank transfer),
pressed *Check Downloads now*, and the sale never reached Sales.

- **Cause:** easyPOS prints two papers in its "DETAJE" layout. A **"Faturë Tatimore"** is a till
  sale: the till prints it and the EasyPOS bridge records it from that print. A **"Faturë
  Elektronike"** is an e-invoice in the e-invoice series ("N/2026", shared with the Platforma
  Qendrore's): never printed on the till, so the bridge never sees it - and the automatic sales
  import (Finding #56) only took the Platforma's PDFs. The paper was filed as "Invoice …" and left.
  The app's text builder also runs this layout's words together, and the shared reader
  (`manual-pdf-processor.js`) crashed on it: `extractCustomerInfo` used an undefined `searchText`
  whenever the buyer block had no "Emri:" line (since Finding #45's rewrite, 21 Sep) - Sell › Import
  invoice would have failed on it too.
- **Fix:** `tools/paper-autopilot/easypos-invoice.js` reads the layout from the filer's own text
  lines (words kept apart): kind, number, date, buyer and NIPT from the side-by-side party block,
  lines (name / code / barcode running on to the next lines), totals in the invoice's money.
  `sales-import.js` takes "Faturë Elektronike" papers too (never a "Faturë Tatimore", never a credit
  note), matches each line by its item code first, then by name, and saves through the same
  processor (`source` stays "Manual PDF …", which the app reads as line prices without VAT). One in
  **lek** is converted at easyPOS's own rate: the "Kursi" on the newest till receipt the bridge
  recorded up to the invoice's day. The bridge now keeps it on every till sale
  (`easypos.lekPerEur`); a rate more than a week older than the invoice converts it but sends it for
  a look, and with none at all it waits for the owner's rate as before. The filer names these papers
  with their total (an e-invoice prints no "Valuta" line). `searchText` → `text`.
- **Checked:** `node --test easypos-invoice.test.js` (made-up invoices: lek with a code running
  on, euros with a name running on, a till receipt, another layout) and the bridge test (reads the
  rate); the reader on the real paper and on a till receipt and a Platforma invoice (left alone);
  a dry run, then the real import: one sale, the product matched by code, stock down by one, the
  customer created by NIPT, its cost attached; a second run adds nothing. The first rate was taken
  from the previous day's till receipt and written onto that sale, as the bridge now does itself.
- **Note:** the bridge change takes effect when the bridge restarts (DanfosalStartup.bat restarts a
  bridge older than its file at the next start of the PC).
- **Released 18 Nov 2026** (commit 144ce80, with Finding #77): the Paper Autopilot runs from the
  repository, so the import worked from the day; desktop rebuilt and reinstalled (installed
  `app.asar` identical to the build) for the reader fix, Hosting deployed (files served live equal
  to local), Android debug APK built after `cap sync`, Danfos HQ's app copies refreshed.

---

#### **75. SUGGESTED SELLING PRICES: ON EVERY DELIVERY, AND A PRICE REVIEW FROM THE SALES** — ✅ **LIVE (October 24, 2026)**

The owner asked (24 Oct 2026) that importing goods suggest the selling price from the products'
cost, the shop's running costs, the products' sales history and demand, and that the sales
recommend price adjustments. Until now a new product got cost + VAT + 40% whatever it was, and a
delivery never looked at an existing product's price - even when its cost went up.

- **What the data said** (read-only study of the live database, 24 Oct; the figures stay out of
  this public repository - Stock › Prices shows them to the owner): rent, the only repeating cost
  recorded, takes a large share of a 2026 month's sales (2026 is the baseline, owner, 22 Sep), so a
  sale must keep a good part of its price before it makes any profit; margins differ a lot by kind
  of product (supplies and detergents far above machines); EasyPOS often charged less than today's
  price; more than half the catalogue has not sold for half a year, most of it priced like its peers.
- **The rules** (`www/app/pricing.js`, pure, every step kept so the screens can say why):
  1. Start from today's price; when a delivery costs more, carry the price up with the cost so the
     margin stays. A product with no price starts from the median margin of **similar products**
     (same family, half to twice the cost, the ones that sell first).
  2. **Demand:** sells 3+ in 90 days at full price, or 5+ chatbot questions in 6 months (and it
     sells) → up to +5% (rounded down, never overshooting). Priced above its peers by 5+ points,
     no sale for 6 months, €100+ standing at cost → a little less, never under the peers' margin.
     After a change, 60 days of sales at the new price come first (`settling`).
  3. **Floors:** a sale must pay its cost and its share of the running costs (**loses money**
     below that) and should leave the profit asked (**profit too thin** below that) - after the
     discount the product (or its family) usually gets, counted at most 15%. Sales are compared
     with the price they had that day (`priceHistory`), so a raise doesn't make the sales before it
     look discounted and lift the next suggestion again.
  4. Rounded the shop's way (halves under €10, whole euros to €100, fives to €300, tens to
     €1,000, fifties above). Under 2%, or rounding alone: keep the price.
- **Stock › Prices** (new tab, `prices.js`): what the rules stand on (running costs, sales a month,
  share per € sold, profit asked, what a sale should keep, the real 12-month margin), then every
  product whose price should change, worst first, with filters (Loses money, Check the data,
  Profit too thin, Sells well, Not selling, Kept), *Why?*, **Use** (writes the price and a
  `priceHistory` entry) and **Keep** (`settings/pricing.kept`, asked again only when the suggestion
  changes); *Use all shown* per filter. A price far under its cost (a hose priced at a fifth of its cost) is
  **Check the data**, not a tenfold raise. Below: the price changes made in the app, with units
  sold before and since (*selling less* when they halved). The tab's badge counts products that
  lose money.
- **Receive delivery:** a **Selling price** column. Existing products show today's price → the
  suggestion (editable) with a *change* tick - ticked by itself when the delivery's cost went up or
  the price no longer pays its costs, left for the owner when it's only demand. New products get
  the suggestion instead of the flat +40%. The confirmation lists the new prices; each is kept in
  `priceHistory` ("Delivery <invoice>").
- **Product drawer:** the suggested price for the cost typed, *Use* (fills the field) and *Why?*;
  saving a new price adds to `priceHistory` ("Catalogue").
- **Settings › General:** "Profit a sale should leave after running costs" (`settings/pricing.
  minProfitPct`, default 10%), with the running-cost figures it works from.
- **EasyPOS price list** (asked the same day: the prices chosen here must reach EasyPOS, which the
  app never changes - it is the official fiscal till): `pricelist.js`. Stock › Prices shows
  *"N prices changed here: type them into EasyPOS"* and an **EasyPOS price list** button, with two
  lists: **changed prices** since the list was last marked entered (old → new, the name EasyPOS
  prints, and ✓ when an EasyPOS sale after the change already charged the new price) or **every
  product's price** (optionally only what's in stock; changed ones shaded; ≠ where EasyPOS's last
  sale after the price was set charged something else), by name or by code, with a tick box per
  line. White A4 portrait sheet, nothing else on it. Desktop saves it as a PDF, the web prints it,
  the phone shows it. **They're in EasyPOS** stores `settings/pricing.easyposDoneAt`; the next
  list starts there. Every price change now lands in `priceHistory`, the website's *Use* too.
- **PDFs** (this list and Insights › Export PDF) are offered in `E:\Danfos Papers\Reports` (price
  lists in `Price lists` under it) when that exists, not in Documents, which Windows redirects into
  OneDrive on the shop PC. `save-page-pdf` takes `{ landscape, folder }` (main.js, preload.js).
- **Website sync:** a website price that hasn't changed since the last run no longer becomes a
  "use the website price?" question when the shop's price moves - that is a fix for the website,
  logged as *shop price changed* (AI Commerce › Produktet shows it). README updated.
- **On the live data** (10% profit): a handful of products lose money, two have a price far under
  their cost (to check), most suggestions are *profit too thin* - Kärcher machines at their usual
  dealer margin leave little after rent (lower the profit asked in Settings to see fewer) - and a
  few sell well or stand still. Products without a cost get no suggestion.
- **Checked:** the rules on the live database (read-only); the screens in a local test copy fed
  a snapshot (no sign-in, writes kept in memory and inspected): Use, Keep, filters, *Why?*, the
  drawer, Receive (cost up → the new price ticked; untick → price unchanged; typed price used; new
  product at the suggestion; history entries), Settings; desktop and phone width; bridge test
  passes; website sync dry run unchanged. The price lists printed to PDF (headless Edge and the
  app's own Electron, portrait) from seeded changes: a change and change-back is left out, the ✓
  and ≠ marks, EasyPOS names, sorting; *They're in EasyPOS* writes the mark and empties the panel.
- **Released 24 Oct 2026** (commit 28ecbe3): desktop rebuilt and reinstalled (installed
  `app.asar` identical to the build, with the portrait/E: PDF saving), Hosting deployed (the new
  modules served live), Android debug APK built after `cap sync`, Danfos HQ's app copies
  refreshed. The website sync change works on the shop PC from its next morning run.

---

#### **74. INSIGHTS GETS THE "DANFOSAL OVERVIEW" DASHBOARD AS LIVE PAGES; AVERAGE SALE AND REORDER FIXED** — ✅ **LIVE (October 24, 2026)**

The owner built a "Danfosal overview" dashboard with Claude (23 Oct 2026, from a read-only snapshot)
and asked for it inside the app, live, in the app's design, wherever it fits best, without
compromising the app. The handoff (page reference, data builder, definitions and check figures)
was kept in `docs/records/claude-dashboard/`, out of this public repository; once the pages were
live the owner had it sent to the Recycle Bin (24 Oct 2026) - `dashboard-data.js` is now the reference.

- **Where:** six new tabs of **Insights**, beside Overview: **Money** (this month against the
  target, gross profit against running costs, the Kärcher account since the last statement, who
  was paid, margin before and after import duty), **Stock** (clearance planner with group and
  discount, what people ask the chatbot for vs what's on the shelf, questions by type, stock by last
  sale, when each family sells, Kärcher cost changes, running out, money standing still),
  **Customers** (businesses vs private buyers, win-back list with search, bought together, new vs
  returning, how often they buy, when the shop sells), **Instagram** (bot orders arrived vs missing,
  best time to post, messages heatmap, month by month, funnel, most asked, online orders by channel),
  **Purchasing** (invoices, payments and customs by month) and **Your apps** (EasyPOS per day,
  warranty certificates, data health, website prices waiting, with search). Deep links
  (`insights.html#money` ...), the sidebar's Insights menu and Ctrl K reach each page.
- **Overview** keeps its cards and gains the 12-month takeaway, "this month so far vs the same days
  last month", the pace to the monthly target, "owed to you", and the target as a dashed line on
  the monthly chart.
- **Live, read-only:** `dashboard-data.js` works the pages out from Firestore when Insights opens,
  through `data.js` - revenue, cost, margin, customers and refunds are not defined a second time.
  The list of sales and refunds that Insights built for itself moved into `data.js`
  (`salesLedger()`), so Overview and the new pages share one copy. `loadAll()` is read once per
  visit; the chatbot log (`analytics_events`, ~7,000 documents, only the fields used) and
  `purchaseDocs` are read only for the pages that need them and kept 15 minutes in the window's
  session; **Refresh** reads everything again. The pages never write.
- **Look:** app.css only - dark, violet the one accent, sky blue as the second series (as Insights'
  online orders), green/amber/red only for state. Charts are hand-drawn SVG (`charts.js`, shared
  with Overview's tooltip), so they work offline on Windows and Android. Names reach the page only
  through `esc()`; the win-back list shows customer names, never phones or addresses.
- **Monthly target** is a setting (Settings › General, "Targets · every device"), stored in
  `settings/targets` (`monthlyRevenueNet`, default 12,000 net of VAT), not a constant.
- **Average sale** on Insights counted refunds as sales (515 receipts + 19 refunds = 534): refunds
  now leave both the total and the count, and the sale count under Net revenue is the receipts.
- **Reorder** could never show a best seller that ran out - with no stock it can't sell, so its
  90-day sales fall to nothing (SC 3, SC 2). Stock › Reorder now opens with **"Out of stock, still
  wanted"**: products with no stock that sold 2+ in the last 12 months (`analyze().outOfStockWanted`,
  `soldUnits12`), or that people asked the chatbot about twice or more, with "Add" to the order list.
  Today's "runs out before a restock" item and the Stock badge keep their meaning.
- **Checked:** the new `dashboard-data.js`, run on the live database (read-only, admin key) at the
  moment of the 23 Oct check, reproduced **every** check figure in the handoff, identical to the
  reference builder; the only differences are deliberate (the out-of-stock list, the website-price
  table's own below-cost count beside the sync's, cost changes sorted rises first, `id:` codes
  hidden). The screens were then driven in a local test copy fed the same snapshot (no sign-in
  used): every page's figures match, group switch, slider, chart click and both searches work, no
  page wrote anything, the phone layout holds (tables scroll inside their card). Bridge test passes.
- **Released 24 Oct 2026:** desktop rebuilt and reinstalled (installed `app.asar` identical to the
  build), Hosting deployed (`dashboard.js`, `dashboard-data.js` and `charts.js` served live), Android
  debug APK built after `cap sync` (sideload `android/app/build/outputs/apk/debug/app-debug.apk`),
  Danfos HQ's app copies refreshed with `sync-apps.py`.

---

#### **73. AI COMMERCE LINKED TO DANFOSAL APP; REDESIGNED IN DANFOSAL'S LOOK** — ✅ **LIVE (website 4.11.0 since ~12 Oct; Stock › Website shipped October 19, 2026)**

The owner: link AI Commerce to Danfosal App - "when I do changes on the web, the Danfosal app should
ask me to change them on the Danfosal, and the sync should happen once a day in the morning"; stock
differences proposed and confirmed, not automatic; review newsletters, prices, availability and every
function; redesign it to be friendlier and modern (design approved before building).

- **The link (no Danfosal key on the web server).** `tools/website-sync/website-sync.mjs` runs on the
  shop PC once a day (07:30 or at logon, at most once; `schedule-sync.ps1`, to be turned on by the
  owner). It signs every request (HMAC-SHA256, key made in AI Commerce › Cilësimet, kept in a
  git-ignored `website-sync.local.json`) and: sends the products (code, name, stock, price, landed
  cost, sold 90 days, on order); reads the website's prices and writes **`websitePriceProposals`**
  when a website price is new and differs (Accept / Ignore in **Stock › Website**, and a Today item);
  copies website orders into **`onlineOrders`** (source *Web*, `wooOrderId`, status mapped, does not
  take stock; a hand-typed duplicate is linked instead); writes **`websiteSync/status`**. Products
  without a code go out as `id:<doc id>`. Dry-run against the real database: 341 products, 313 with a
  cost; real names matched 37 website products as suggestions, all plausible.
- **AI Commerce 4.11.0** (`E:\AI Commerce\dev`, package `E:\AI Commerce
eleasesi-commerce-4.11.0.zip`,
  steps in its `UPGRADE-4.11.md`): `sync.php` for the shop PC; **Produktet** compares every website
  product with its shop product (stock, both prices, margin, state), links suggested by name and
  confirmed by the owner; fixing stock, prices or SKUs builds a plan with before → after and an
  orange confirm, verified per product and undoable; website offers are never overwritten from
  there. **Margins are now net of VAT on both sides** (they compared VAT-inclusive prices with net
  costs, overstating every margin by about a sixth). **Newsletter**: monthly email from the newest
  articles and offers, previewed, copied into Mailchimp (the website's mc4wp list), which sends it
  with the unsubscribe link; the panel sends nothing. **Login lockout** after repeated wrong
  passwords. **Redesign**: dark Danfosal look, five sections (Sot, Produktet, Porositë, Përmbajtja,
  Analiza) with every earlier tool as a tab, one command bar, phone layout.
- **Tests:** AI Commerce 88/88 unit, 13/13 route, frontend checks, release check 7/7 on the package;
  end to end on a local stand-in shop (signed snapshot, 401 for a bad signature, links confirmed,
  an 8-product stock plan published and verified, newsletter generated). Danfosal side: the dry run
  above, and Stock › Website rendered with test data (Accept writes the product price and the
  proposal; Ignore only the proposal).
- **Owner's setup, done by October 12:** 4.11.0 uploaded, key created, `website-sync.local.json`
  filled, links confirmed (86 of 87 website products), the daily task on.
- **Follow-up, October 19.** The sync had run every morning (the 18th missed: PC off) and left 48
  price proposals unanswered, because Stock › Website was not in the installed app yet - shipped
  with this build. Fixed the same day: a second copy of the settings file named
  `website-sync.local.json.json` (Windows doubling the extension) was not git-ignored and would have
  published the key with the next commit - sent to the Recycle Bin; the 07:30 and logon triggers
  started two runs at once on the 17th - a lock now lets one run at a time; two website products
  ("NT 22/1 Ap TE L" and "Nt 30/1") linked to the same shop product rewrote one proposal every
  morning - such products are now skipped and named in the log (*CHECK LINKS*), the owner corrects
  the link in AI Commerce. Several proposals are website mistakes rather than discounts (NT 30/1:
  300 € online vs 780 € in the shop): those are corrected on the website, not accepted here.

---

#### **72. AI COMMERCE MANAGER: AUDITED FROM OUTSIDE; THE WEBSITE'S STOCK AND PRICES DRIFT FROM THE SHOP'S** — 🟡 **UNDERSTOOD; ADDRESSED BY #73 (October 10, 2026)**

The owner asked for an audit of AI Commerce Manager (the Desktop "AI Commerce" app, HQ's Commerce
station). It has **no Golden Manifest** and **no source on this PC**: it is a PHP app on the website's
hosting, installed as a Chrome app; the release zips (v4.5.5-v4.10.1, 10-14 Aug 2026) are gone from
Downloads. Checked without logging in (the assistant does not use the owner's password):

- **What it is:** an Albanian-language private panel for the danfosal.com WooCommerce store - an AI
  assistant that finds and edits products, bulk edits, purchase costs, sales and stock insights, CSV
  export/import, ad copy, order search/status/replies, image analysis, SEO, voice commands, and an AI
  Content Studio that writes articles with images and publishes them to WordPress. Every change is a
  plan the owner previews and confirms; history with undo.
- **Security, from outside: good.** Strict security headers and content policy, a hardened session
  cookie, CSRF on every call, private files and folders refused, the API refuses calls without a
  session, HTTP redirects to HTTPS. Minor: no HSTS header. The browser code holds no secrets.
- **The real gap is between systems:** the website's catalogue (87 products, no product codes) is
  maintained separately from this app's products (341, real stock from EasyPOS and Kärcher invoices).
  The Instagram chatbot reads the website's public product data, so customers see the website's stock
  and prices. On 10 Oct, matched by model: ~12 machines in stock at the shop showed "out of stock"
  online (K 4 ×3, WD 3 ×6, K 7, HD 5/15 C, NT models…), 2 the reverse (VC 7, BDS 43/150), and ~25
  prices differed by more than 5% in both directions.
- **Code audit (same day):** the owner downloaded the server folder (`E:\danfos-ai-product-manager.zip`,
  unpacked to `E:\AI Commerce\source-2026-10-10`; full report `E:\AI Commerce\AUDIT-2026-10-10.md`,
  kept off this public repository because the package holds live credentials). It has its own
  machine-readable Golden Manifest (v1.1-v1.4), tests and changelogs; deployed version 4.10.1. Sound:
  hashed password, CSRF everywhere, hardened cookie, HTTPS, server-side credentials, web access
  refused to config/code/data (verified live), every store change previewed and confirmed with undo,
  customer replies drafted only. Barely used: 9 store changes (Aug), 2 articles. To act on: no backup
  or version history (the zip is now the only copy), no lockout on password guessing, an unused Gemini
  key still configured, old upgrade/video leftovers on the server, the daily briefing has no address
  to send to, its own docs out of date, and - only if it is sold - the Danfoss trademark and an
  unreviewed licence.

---

#### **71. DANFOS HQ: A NEW ROOM PHOTO THAT HOLDS THE OBJECTS; THE BRIEFING STARTS FOLDED** — ✅ **DONE, LIVE IN HQ (October 10, 2026)**

The owner: the briefing should start closed (folded), and the objects of #67-#70 "look like icons
plastered on top of the picture" - redesign the room so they belong in it. With the owner's go-ahead
for paid images, the workshop photo was edited with Digital Atelier (GPT Image through its local
service, five edits plus two asset images): same camera and framing, with the clock, cork boards,
sticky notes, trophies, tags, mug, radio, phone, printer, robot dock and two floor zones painted in.
HQ's code was refitted to the photo's coordinates (signs, lamps, windows, desk zones, floor-wash area,
robot route and cut-outs) and now only animates what changes (hands, glows, steam, LEDs, ink, seals,
receipt, parcels/pallet and the robot as cut-out photographs, the daylight view from a second
"day outside" edit of the photo). The OUTGOING/INCOMING words are laid on the floor in perspective
(a homography, `HQScene.quad`) because the model can't letter that small. The briefing card starts
folded on every start. Prepared and tested in a staging copy (`E:\Danfos HQ\next`, served on 8768),
then copied over; the previous HQ is kept in `work\before-new-room-2026-10-10`.

---

#### **70. DANFOS HQ: THE SKY AND WEATHER IN THE WINDOWS, THE SEASONS, AND SMALL TOUCHES** — ✅ **BUILT AND TESTED (October 10, 2026)** — the last of the immersive list

- **Windows** (`scene4.js`): three window panes of the photo get a sky tint by phase (dawn/day/dusk
  from Open-Meteo's sunrise/sunset for Tirana, else an approximation) and weather overlays (overcast,
  fog, rain streaks, snow, storm flashes) from Open-Meteo's current `weather_code` (every 30 min,
  cached in `hq-weather`; only the city's coordinates are sent). The sky sits in a `scene-glow`
  layer in front of the room's shading, screen-blended, so daylight reads as daylight.
- **Seasons**: New Year lights (10 Dec - 7 Jan), frost (Dec - Feb), red/black bunting (25 - 30 Nov),
  blossoms and petals for Dita e Verës (12 - 15 Mar), along the window sill.
- **Small touches** (`scene5.js`): tool pointers per sign, a neon hum on hover (Sound on), lamps of
  the desk under the mouse raise their intensity (`--intensity`; the lamps' flicker owns `filter`).
- Tested: captures for day, dusk, December snow with lights, 28 November rain with bunting; a live
  Open-Meteo call ("21° and overcast in Tirana", real sunrise/sunset); nearness for all four desks.

---

#### **69. DANFOS HQ: A WALL CLOCK, A RADIO, A COFFEE MUG, A PHONE AND A HOSE REEL TO CLICK** — ✅ **BUILT AND TESTED (October 10, 2026)**

Third batch (`scene3.js`): the round caged lamp by the bench became a lit clock with real hands
(click: today's timeline = `analyze().activity`); a radio on the rack plays procedurally generated
lo-fi or a time-of-day workshop ambience (Web Audio; `hq-radio`; Quiet mode mutes); a mug on the
bench drives the Today board's focus timer (`HQBoard.focusToggle()`), steaming while it runs; the
counter phone lists *who to call today* (`HQBriefing.calls()`: repair finished / parts arrived since
`lastCustomerContactAt`, warranty ending within 30 days, prepaid goods in stock by product name,
money owed; phone from the ticket or the customer record - few are saved; "Called" is HQ-local,
`hq-called`, 14 days); the hose reel sprays water and leaves drops on the "glass". Read-only.
Tested with the stand-in: each object, the dialogs, the radio cycle, the timer, "Called".

---

#### **68. DANFOS HQ: CERTIFICATES, PARCELS, A KÄRCHER PALLET, STICKY NOTES AND A TROPHY SHELF IN THE PHOTO** — ✅ **BUILT AND TESTED (October 10, 2026)**

Second batch of the immersive list (`scene2.js`, styles in `scene.css`), all read-only:
today's warranty cards pinned to the pegboard (`state.cardList`, new in `app.js`); open online orders
as parcels on the dock threshold (Danfosal's open = not Paid/Returned/Cancelled); a Kärcher pallet
from `HQBriefing.deliveries()` - Danfosal App's own `buildPurchasing` stages (ordered, prepaid,
warranty replacement claimed, arrived not booked, booked with lines outstanding; 168 + 1 extra reads
per briefing load); the Today board as sticky notes (`HQBoard.tasks()/toggle()` added to
`today-board.js`, `hq:board` event; tearing one ticks it); a trophy shelf of kind milestones
(`HQBriefing.stats()`, HQ's own `hq-stats` for opened days and washed floors; what is already true
is shelved quietly the first time). Tested with the stand-in: every tip, tearing a note, the shelf
dialog, the seventh wash earning "Spotless week", placement at 1600×900.

---

#### **67. DANFOS HQ: OPENING AND CLOSING THE SHOP, A RECEIPT PRINTER, REPAIR TAGS, A SHOP ROBOT** — ✅ **BUILT AND TESTED (October 9-10, 2026)**

The owner wanted HQ more fun and immersive while keeping the photo workshop (no camera moves -
the 3D room and Explore room were removed at their request). First three of the list:

- **Opening/closing rituals** (`shop.js`): once a day the shutter rolls up, lights come on bank by
  bank, neon flickers on, the briefing prints. *Close shop*: a floor wash (spray the dust off a
  canvas laid over the photo's floor; 82% clean = "Spotless!"; skippable), signs and lights off,
  shutter down, the day in chalk (from the briefing's model: sales, best seller by value, cards
  issued, repairs completed). State per day in `localStorage` `hq-shop`.
- **Objects in the photo** (`scene.js`, `scene.css`): a layer laid out in the photo's coordinates
  (1672×941, the same cover-fit as the lamps) right after the photo, so its shading applies. A
  **receipt printer** on the counter (a receipt per new sale, hover = full receipt, click = the sale
  in Danfosal) and **repair tags** on the bench edge (amber/swaying when parts are here).
- **The robot** (`robot.js`): roams two floor zones, routed round a corner; the machines, tool
  cart and bin are cut from the photo (`clip-path` polygons) and laid over it so it passes behind
  them; spins on a sale; a fact of the day (`HQBriefing.facts()`); docks in Quiet mode/closed.
- Sounds are synthesized (Web Audio) and only with Sound on. Everything respects Quiet mode and
  reduced motion; nothing writes to the business data.
- Tested with a Firebase stand-in: the rituals frame by frame, the wash to "Spotless!", the chalk
  summary, reopening, a sale printing its receipt, the tags, the robot's route and its bubble,
  layouts at 1600×900. Captures with HQ's own Electron (off-screen rendering).

---

#### **66. DANFOS HQ: A BRIEFING, REPAIRS ON THE BENCH, LIGHTING BY THE CLOCK, A TILL BELL** — ✅ **BUILT AND TESTED (October 9, 2026)**

The owner uses HQ as the daily shortcut to everything and chose three of the suggestions; every
desk stays.

- **The briefing** (`briefing.js`, `briefing.css` in HQ): a card on the home screen - greeting,
  then what matters today: Danfosal App's Today "Now" items, the repair whose parts are here (and
  since when, from the Service timeline), the last day's sales and today's (counted as the Today
  page counts them), open prepayments, money owed, open online orders. Each line opens the right
  screen inside HQ; "–" hides it until the next day. It imports Danfosal App's own `data.js` and
  `today.js` from HQ's copy - **`today.js` now exports `needsYou`** for this - and loads them only
  after HQ has signed in, so a computer that isn't signed in sees one sign-in form, not two.
  Refreshes every 30 minutes and ~20 s after a new sale or repair change (one load ≈ 2,600 reads,
  the same as opening the app).
- **Repairs on the warranty bench:** HQ also listens to `serviceTickets`. The bench monitor has
  *Sales & warranties* | *Repairs*; repairs follow Service's statuses (open = not completed,
  rejected, cancelled, delivered, closed), parts-received first, each opening
  `service.html?id=…#tickets`. While one waits, the bench lamps breathe amber and the sign reads
  *1 REPAIR WAITING FOR YOU*. No new desk - the bench in the artwork is the repair bench.
- **Lighting by the clock** (default; switched on once over the saved mood): original before noon,
  golden hour 12-18, neon night from 18:00; the other moods still pick one.
- **The till bell:** a soft two-note ding for each new sale (not returns), part of Sound (off until
  switched on; switching it on plays the bell); rings with HQ behind other windows, silent in Quiet
  mode.
- Tested with a stand-in for Firebase and sample records: briefing lines and their links, layout at
  1920×1080, 1600×900 and 1366×768 (no overlap with signs, toolbar or footer), the Repairs view and
  tabs, hide/show, the bell on a sale and not on a return, the lamp and sign; with the real Firebase
  modules, one sign-in form and no errors. Test files removed.

---

#### **65. DANFOS HQ MATCHES THE APPS AGAIN, AND RUNS FROM E:, NOT ONEDRIVE** — ✅ **DONE AND TESTED (October 9, 2026)**

The owner asked for an audit of Danfos HQ (Finding #51) so that it matches Danfosal App and Danfos
Garanci - warranties and online orders in particular - and then: OneDrive is never to be used.

**What the audit found**

- **The running HQ was the wrong copy.** Windows had moved Desktop and Documents into OneDrive; the
  Desktop shortcut and the running server/Electron used `OneDrive\Documents\Codex\...`, an older copy
  without the 3D room and later work, which lived only in `C:\Users\User\Documents\Codex\...`. HQ's
  own README said the opposite.
- **Its bundled apps were 21-Sep snapshots and had stopped working:** the classic Danfosal pages it
  linked to (`online-orders.html`, `warranty-cards-list.html`, `customer-portal.html`) were retired
  from the app that day, and since #64 they and the Garanci form were refused by the database
  (anonymous). That Garanci form also issued 24-month cards from the day of issue.
- **Orders:** every order offered "Review & fulfill", Paid and Cancelled alike (29 of the newest 30
  are Paid); the badge counted recent records, not open orders.
- **Sales:** a sale that already had a card (6 of the newest 30) still offered "Prepare warranty"; a
  prepayment invoice did too; a cancelled sale was labelled "no warranty" but clicking it still opened
  the form.
- **Invoice number:** Garanci's form filled it only from a top-level `invoiceNumber`, which a till
  receipt rarely has (it keeps it in `easypos.invoiceNumber`) - 27 of the newest 30 sales would give
  a card with no invoice. This was in Danfos Garanci itself, not only HQ.
- Records dated with a number (9 docs) sorted as the oldest; Garanci's top bar showed inside the
  monitor because its class had been renamed.

**What changed**

- **HQ moved to `E:\Danfos HQ\app`** (logs `E:\Danfos HQ\work`), from the newer non-OneDrive copy;
  the Desktop shortcut points there and the server was restarted from it. Both old folders are kept
  untouched as backups, each with a `_RETIRED` note. OneDrive itself is the owner's to switch off.
- **`sync-apps.py`** (in HQ) refreshes `danfosal/` and `garanci/` from this repo's `resources/app/www`
  and `WarrantyApp/www`, adds HQ's adapter (`embed.js`) to each page and HQ's sale preselect to the
  Garanci form; it stops if the form changed too much. **Run it after every Danfosal App or Garanci
  release.** The copies share HQ's sign-in (same address).
- **Orders** read as in Danfosal App (`online.js`, `data.js`): status and what is left (*Ordered · to
  ship*, *Delivered · not paid yet*, *Paid · done*, *Cancelled · not a sale*...), closed ones dimmed,
  the badge = open orders over the whole collection (not Paid/Returned/Cancelled). An order opens
  itself: **Online orders now accept `?id=`** (`www/app/online.js`, like Repairs).
- **Sales:** HQ also listens to `warrantyCards`; a sale with a card (same `saleId`, not cancelled -
  Danfosal's `cardOf`) shows *Warranty GAR-… · print* and opens to its cards with **Print this card**
  (the current print page, repair lines included) and *Issue another card for this sale*.
  Prepayments say so and offer no warranty (it comes from the final invoice); cancelled sales open a
  note instead of the form. A plain sale opens the **current** Garanci form: invoice as printed, the
  sale's date, 12 months, the next GAR number - the same record Danfosal App writes.
- **Danfos Garanci** (`issue.html`): the invoice number from `invoiceNumber` or
  `easypos.invoiceNumber`, shortened to `12/2026`; rebuilt and installed on the shop PC 9 Oct 16:03.
- HQ hides Garanci's top bar and Danfosal App's sidebar inside the monitor; Quick Find shows the same
  status lines and finds till invoice numbers.

**The same afternoon, after the owner reopened HQ from E::** they asked to remove the **3D room** -
its files (`workshop-3d.*`, `workshop-architecture/benches/equipment.js`, the unused
`workshop-robot.js`, the `vendor/` 3D library) moved to `E:\Danfos HQ\work\removed-3d-room-2026-10-09` -
and then **Explore room** too (`room-depth.js/.css` → `...\work\removed-explore-room-2026-10-09`); the
workshop is the still photo with its four stations, as before 24 Sep. They also saw the order cancelled on 28 Sep in the
dispatch bay and took it for deleted: it was cancelled on 5 Oct, never deleted (still in
`onlineOrders`). The dispatch bay now leaves out Cancelled and Returned orders, as Danfosal App's
sales and its Online orders' default view do, and says how many; deleting one for good stays the
owner's button in Danfosal App.

**Not yet released:** the `?id=` link is in the repo and in HQ's copy, not in the desktop, web or
Android builds; it goes out with the next release (nothing else uses it).

**Tested** with a stand-in for Firebase and sample records in the browser: labels and counts, an
order opening in its drawer, the card screen and print page, prepayment and cancelled screens,
issuing through the embedded form (invoice, date, 12 months, GAR number, saved signal) and Quick
Find; the real pages load to the sign-in form. No real record was written; test files removed.
The owner closes and reopens HQ once from the Desktop shortcut so its window also runs from E:.

---

#### **64. ONLY THE OWNER GETS IN: EMAIL SIGN-IN ONCE PER DEVICE, DATABASE LOCKED TO THAT ACCOUNT** — ✅ **SHIPPED AND LOCKED (October 9, 2026)**

The owner: nobody else should have access; the password should be asked once on each device and
remembered. Until now every app signed in anonymously and the rules let in any signed-in user, so
anyone holding the app's public web config could read and write everything.

- **The account:** Firebase Auth Email/Password, one user created by the owner in the console (uid
  `ekPs5bxBhZeWrRohSWmhOwbpJGl1`).
- **`www/app/signin.js`** (copied to `WarrantyApp/www/js/signin.js`): a sign-in form the first time on
  a device, then Firebase's local persistence keeps the session until "Sign out"; "Forgot the
  password?" sends a reset email; an old anonymous session is signed out and replaced. Used by
  Danfosal App (`firebase.js` → `ready`), the print page `warranty-card.html`, and Danfos Garanci
  (`garanci-app.js`, `issue.html`, `analytics.html`, `claim.js`) - every `signInAnonymously` is gone.
  Settings › General shows who is signed in on the device and has **Sign out**.
- **`firestore.rules`:** read/write only when `request.auth.uid` is the owner's. Deployed after the owner
  had signed in on all four: the PC's Danfosal App, Danfos Garanci, the phone, and the browser (where
  Garanci opens print pages). Checked: a request without sign-in is refused (403) for reading sales
  and for writing an order.
- **Not affected** (server credentials, which rules don't apply to): the Instagram chatbot on Render
  (`onlineOrders`, `analytics_events`), the `instagramWebhook` function, the EasyPOS bridge, the Paper
  Autopilot. Checked after the lock: the server key still reads; the bridge saved receipts as before.
- **Danfos HQ** (Finding #51) read its live orders/sales anonymously and showed "Connection
  unavailable" after the lock. Its `live.js` now signs in through a copy of `signin.js` (both HQ
  folders, the old file kept as `live.js.backup-2026-10-09`); HQ asks once and remembers. Its bundled
  Garanci snapshot (24-month cards) and classic-app copy stay anonymous and blocked, on the owner's
  choice.
  The owner signed in on HQ the same day (15:35); its live view is back.
- **Anonymous sign-in switched off** by the owner the same day (Authentication › Sign-in method: Email/
  Password enabled, Anonymous disabled). 363 old anonymous accounts remain listed; they open nothing.
- Tested in the browser with a stand-in for Firebase (form, wrong password, success, remembered email,
  Settings line); no real password handled by the assistant.

---

#### **63. WARRANTY IS 12 MONTHS ON A MACHINE, FROM THE SALE** — ✅ **SHIPPED TO DESKTOP, WEB, ANDROID AND DANFOS GARANCI; ALL 13 CARDS CORRECTED (October 7, 2026)**

The owner: Danfos gives 12 months on machines, counted from the sale (no warranty on parts or
services, and that is not to be written on any card). The apps issued "parts 24 months, labour 12":
every card in the app (GAR-2026-0006 to -0018) was covered for 24 months, and Danfos Garanci counted
them from the day the certificate was written, not the sale.

- Danfosal App (`warranty.js`) and Danfos Garanci (`garanci-shared.js`, the repair page, `issue.html`)
  issue 12 months from the purchase date (Garanci from the issue day only when no purchase date is
  given); `partsMonths`/`labourMonths` both 12. Garanci's Issue page and its confirmation say "12 muaj,
  nga data e blerjes"; the machine page shows one "Garancia N muaj" instead of parts/labour.
- All 13 cards corrected: cover = purchase date (or the issue day where none was recorded) + 12
  months. The K7's card (created earlier without a number) got GAR-2026-0019, its sale's date
  (06/09/2025) and catalogue number; its cover ended 06/09/2026 - the Kärcher claim was filed on
  26/08/2026, inside it.

---

#### **62. A REPAIR ON A MACHINE WITHOUT A CARD ISSUES A PROPER ONE; PRINT IT FROM THE REPAIR** — ✅ **BUILT, TESTED, SHIPPED TO DESKTOP, WEB, ANDROID AND DANFOS GARANCI (October 7, 2026)**

The owner completed a warranty repair (an SG 4/2, sold 19 Nov 2025) and its printed warranty showed
the repair day as the purchase date, as a new card with no number and no cover date; and printing it
meant finding it in the Warranty cards list.

- **Why:** that sale never had a warranty card in the app, so completing the repair (Danfos Garanci,
  and Danfosal App the same way) created one with only the repair: `createdAt` today, which the print
  page shows when there is no `purchaseDate`.
- **Now** (both apps) such a card is issued as Sell would have issued it on the sale: the next
  `GAR-YYYY-NNNN` from the shared counter, `purchaseDate` = the sale's date, the invoice number (a till
  receipt's too), the catalogue number, `partsMonths` 24 / `labourMonths` 12, `warrantyUntil` = sale +
  24 months. A card that exists (linked to the repair, or issued on the sale) is still updated, never
  duplicated.
- **Printing:** Service › Repairs has a "Warranty card" print button on every repair whose machine has
  a card, and in the repair panel; completing a repair offers to print the card right away. Garanci's
  repair page has "Printo kartën e garancisë" (opens the print page in the browser).
- **The card from 7 Oct fixed:** GAR-2026-0018, purchase date 19 Nov 2025, covered to 19 Nov 2027,
  catalogue number 1.092-301.0 (Kärcher's papers and the catalogue; the till line said 1.100-240.0).
- **Tested** in both apps against a local copy of the data with a made-up open repair: card issued
  GAR-2026-0019 from the sale's date (7 Feb 2026 → 7 Feb 2028) with the repair line, ticket linked,
  print opened; Garanci's page shows the print button where a card exists.
- **Six-digit serials:** a Kärcher machine's serial has six digits (a label reads 012345), but its invoices
  drop the leading zero (153 of 669 serials read had five digits). `karcher-invoice.js` restores it;
  all 168 purchase papers re-read (`--resync`): 692 serials, all six digits; Purchases unchanged. The
  replacement SG 4/2 on GAR-2026-0018 carries its six-digit serial (card, repair line and ticket).

---

#### **61. PREPAYMENTS AND THE FINAL INVOICES THAT DEDUCT THEM** — ✅ **BUILT, TESTED, SHIPPED TO DESKTOP, WEB AND ANDROID; TWO PREPAYMENTS IN SALES (October 7, 2026)**

The owner filed an e-invoice (a company customer, 25 Jun 2026: "Parapagim 70% per makinen
B 50 W Bp") - a prepayment for the B 50 W that arrived on 6 Oct - and it wasn't in Sales. The final
invoice will list the machine at full price less the prepayment, naming the prepayment invoice.

- **How Danfos invoices it** (all 7 cases in the archive, 2025-2026): the prepayment has one line
  "Parapagim ..." (sometimes platform type 386 "Faturë parapagimi"); the final invoice lists the goods
  at full price plus a negative line "Zbritje parapagimi sipas fatures 12/2025 date 01.02.2025" /
  "Zbritje sipas parapagimit te fatures nr.34/2025"; its total is what is left to pay.
- **The reader couldn't read a final invoice:** a long description wraps onto two lines, units other
  than "Copë" ("m2") weren't recognised, a minus sign broke the quantity line, and the date was taken
  from the first date anywhere (the one quoted in the deduction). Fixed in `manual-pdf-processor.js`;
  a deduction is kept as one unit at a negative price. Regression run on all 65 archived sales
  invoices: 60 read exactly as before, 5 improved (the archive's two final invoices, and three with a
  line named "20,83"/"183,33"/"37,50" that now carry their real names); lines add up in 36 of 36 (34).
- **`www/app/prepayment.js`** (shared by Sell › Import invoice and the automatic import): tells a
  prepayment from a final invoice; prepayment and deduction lines are no product and get `noStock`
  (without it the processor's name match would take the B 50 W off the shelf at the prepayment);
  after saving, a prepayment is tagged `prepayment: {status: 'open', productName}`, and a final
  invoice is linked to it: the prepayment becomes `settled` (`settledBy`), the final gets `prepaid`,
  and the goods' cost is shared in proportion to the amounts - the prepayment line carries
  cost × prepayment/goods, the deduction line the same amount negative (`lineNetCost` accepts it).
  Both invoices then show the real margin and add up to the goods' cost. Checked in memory on the
  B 50 W: the same margin on both invoices, and net and cost add up to the whole sale.
- **Automatic import:** a final invoice whose prepayment isn't in Sales waits for review ("it deducts
  prepayment 34/2025, which isn't in Sales"). Older e-invoices are still left alone; the owner can
  name one: `autopilot.js --sales --include "<archive path>"`.
- **Sales shows it:** "prepayment · not delivered" / "prepayment · settled" / "less prepayment
  12/2026" on the row, a Prepayment section in the sale, line costs that say where they come from.
  Import invoice says what saving will do. Tested in the browser against a local copy of the data.
- **Imported at the owner's word:** the B 50 W prepayment and the
  Blancus 230 one (28 Jul) as open prepayments on their own dates; a third one
  left out (owner's choice). The Blancus 230 isn't in the catalogue yet.

---

#### **60. WARRANTY PARTS RECEIVED MOVE THE REPAIR ON; THE CARD SAYS WHAT WAS REPLACED, INSIDE ITS BOX** — ✅ **BUILT, TESTED, SHIPPED (October 6, 2026)**

The owner: when a warranty claim's parts are processed to the customer, the repair's status should
change to "parts received" by itself; and the reprinted warranty card should say in its repair line
what was changed, in text that stays inside its box.

- **New status `parts_received`** ("Pjesët mbërritën" / "Parts received"), an open status after
  `waiting_parts`, in both apps that share `serviceTickets`: Danfosal App (Service: label, filter)
  and Danfos Garanci (`service-model.js` labels, the board gets a fourth open column, machine
  passport, schedule, `isOpenTicket`).
- **Purchases › "To the customer"** now also moves each claim's repair ticket: matched by a link
  made before (`supplierClaimNos`), by serial ("123456" = Kärcher's "0000123456"), or - only when
  the ticket has no serial - by machine model, which the dialog leaves unticked for the owner to
  confirm. The ticket gets status Parts received (unless already past waiting), its `parts` list in
  Garanci's shape with each arrived part (a whole machine as "Makineri e re SG 4/2 Classic (S/N
  <new serial>)"), the Kärcher claim number, and two timeline steps by "Blerjet". One transaction with the
  receipt and the order-list ticks.
- **Completing a repair** (either app) writes `U ndërrua: <arrived parts>` (+ the notes) as the
  warranty card's repair line, instead of the problem text; without parts it stays as before. The
  main app's repair panel lists the parts and previews that line.
- **warranty-card.html:** each repair line keeps to its row's own height (two lines at 8pt): it
  wraps, shrinks half a point at a time to 6pt (three lines), and only beyond that ends in "…";
  `table-layout: fixed`, date cells padded to fit "06/10/2026". Measured: four rows of 8pt, 8pt,
  6pt and clamped text, every row 39-40 px, the box exactly as tall as when empty.
- **Applied to the 6 Oct delivery** (marked received before this existed): the K7 ticket (serial
  match) and the SG 4/2 ticket (owner confirmed) are at Parts received with their parts.
- **Tested:** the Purchases dialog against a local copy of the live data (K7 ticked by serial, SG
  4/2 unticked by model; the writes checked), and the card's fitting in the browser.

---

#### **59. THE OCTOBER KÄRCHER DELIVERY: CROATIAN INVOICES, FREE LINES AT CUSTOMS VALUE, WARRANTY GOODS TO THE CUSTOMER** — ✅ **SHIPPED; THE DELIVERY BOOKED AND CLOSED (October 6, 2026)**

The owner received the goods, filed the customs declaration (6 Oct)
and its payment, and nothing moved: the three waiting orders (the prepaid B 50 W and two warranty
claims) stayed "prepaid" / "claimed", the declaration "not matched".

- **Why:** Purchases ties customs to a delivery through Kärcher's invoices, which weren't in
  Downloads. Once downloaded, two more gaps showed. Kärcher Zagreb now issues invoices **in
  Croatian** ("Naš br. narudžbe" = order no., "Otpremnica br." = delivery note, "Zemlja podrijetla"
  = origin, "Serijski br." = serials), so the reader found no order numbers; and the warranty
  replacements are invoiced at €0 but declared at their **"Custom limit"** (a few hundred euro in all), so
  what was invoiced could never match what was declared.
- `karcher-invoice.js` reads both languages and keeps each free line's `customsValue`;
  `purchasing.js` counts an invoice at what it declares (net + free lines' customs values), while
  duty and fees still follow what was paid. Result on the real papers: the declaration matches
  both invoices exactly; B 50 W lands at its invoice price plus a few euro of duty and fees, prepaid,
  nothing to You owe; the free invoice covers both claims. Kärcher's free invoice has no cylinder
  head (9.002-525.0): it shows as still to come and stays on the order list.
- **Warranty goods to the customer** (the owner's answer: the SG 4/2 replacement goes to its
  customer, the K7 parts into the repair): a new **"To the customer"** action on a free invoice
  marks it received without stock - a `purchaseReceipts/{invoiceNo}` record, the claims' order-list
  lines ticked off - and the order reads "Received · to the customer". Before, Receive delivery was
  the only way out, and it can only add stock.
- `purchase-read.js` also reads every item of a customs declaration (description, tariff, origin,
  weight, value, statistical value, its own duty); not needed for this match, kept for detail.
- **Reprints:** a numbered paper (Kärcher invoice, customs declaration, e-invoice...) downloaded
  again with other bytes - Kärcher's portal stamps each download - used to be filed as "(2)"; it now
  goes to the Recycle Bin as "Already filed (downloaded again)", the filed copy checked unchanged.
- **Checked:** both invoices read from Downloads and the live papers run through `buildPurchasing`;
  the Purchases screen rendered in the browser against a local copy of the data, "To the customer"
  clicked: it writes the receipt and ticks 5 lines (SG 4/2, 3 pistons, guidance, seals, oil),
  leaves the cylinder head, touches no product.
- **Closed on live data (6 Oct, after the release):** the free invoice marked "to the customer" (the
  owner's word) - both claims received, 5 order-list lines ticked, the cylinder head still waiting;
  the B 50 W booked as a new catalogue product: stock 1, at its landed cost, with the price
  the app's rule suggested (owner's choice), its order-list line ticked. Purchases: nothing to book.
- **Receive delivery** didn't tick off the order-list line of a product it creates (the list knows
  it by code and paper name, not yet by catalogue name), which invited a second "Receive" on the
  list and double stock. A new product now ticks its line by code or name and links it.
- **The "missing" cylinder head wasn't missing:** Kärcher invoiced the claim's cylinder head
  (9.002-525.0) as "Piston guidance K7"; the owner confirmed every K7 part arrived. A receipt can now
  carry `alsoReceived` lines, which Purchases counts as delivered and the invoice notes. Shipped the
  same day with the Receive fix (desktop, Hosting, APK).

---

#### **58. EVERY CREDIT NOTE WAS SAVED WITH INVOICE NUMBER "te"** — ✅ **FIXED, TESTED, SHIPPED; ALL 19 STORED RECORDS CORRECTED (October 5–6, 2026)**

The bridge log said "for invoice te..." on every return. `findInvoiceNumber` tried two patterns on
each line in turn: `Fatura Nr`, then a loose fallback (`invoice|receipt|no|#`). A credit note prints
"Korrigjuese - Note Krediti" above its Fatura Nr line, so the fallback took the "No" in "Note" and
returned "te". Debit notes ("Note Debiti") were read the same way, and the bridge records any
"Korrigjuese" receipt as a return, debit notes included. Every one since at least February was
stored in `returns` that way, and any sale or online order one of them marked Returned got
`cancelledInvoiceNumber: "te"`.

- **Fixed:** every line is searched for `Fatura Nr` first. The fallback only runs when no line has
  it, and only on whole words, so "no" cannot come out of Note, Nota or Konferenca.
- **The number never linked a refund, and now must not.** A credit note prints its own number, the
  next in the same series as the sales, and nothing that names the sale it reverses.
  `findOriginalTransaction` skipped its number lookup for "te" (too short), so every credit note was
  linked by customer and amount (Finding #47b), the only way that can work. Reading the real number
  would have switched the lookup back on. There it can only find a sale that OCR gave the same
  number, and mark that sale Returned: in the stored captures, one credit note would have done
  exactly that, to a later sale with a different customer and amount. Credit notes now skip the
  number lookup (`isCreditNote()`, which shares `CREDIT_NOTE_KEYWORDS` with
  `detectReturnOrCancellation`). Other returns still look their number up.
- **The app was not misled:** it ties refunds to sales by `linkedSaleId` and customer, never by
  number, and the warranty "Invoice cancelled (…)" note already hid numbers of 3 characters or fewer.
- **Checked:** `resources/app/tests/easypos-ocr-bridge.cjs` is the bridge's first test, on made-up
  receipts only. A credit note reads its own number. A normal sale still parses (number, date,
  currency, total, lines). The fallback works on whole words. With a stand-in Firestore, a credit
  note links by customer and amount even when an unrelated sale carries its number. The test fails
  on the old parser (`'te'`) and without the guard (it links the unrelated sale). Run it from
  `resources/app` with `node tests\easypos-ocr-bridge.cjs`. Over all 300 stored captures, the 17
  corrective invoices (14 credit notes, 3 debit notes) now read their own numbers and no other
  receipt changes.
- **Shipped:** commit `2d8128a`, pushed. The bridge was restarted on the fixed code at 17:03 on 5 Oct.
- **Stored records corrected on 6 Oct, with the owner's approval and a backup**
  (`C:\Danfosal\Backups\returns-te-fix-2026-10-05.json`, outside the repo): **19 `returns`** (16
  credit notes, 3 debit notes) and the one store sale a credit note had marked Returned
  (`cancelledInvoiceNumber`). All 20 were written in one transaction that would have stopped if any
  field no longer said "te". Afterwards nothing in `returns`, `storeSales`, `onlineOrders` or a
  customer's `invoiceHistory` says "te".
  - **A return's receipt is found by job id and capture timestamp together.** The till's job ids
    start over (one id has 7 captures), so `easypos.captureJobId` alone matched only 3 of the 19. The
    script (`C:\Danfosal\Backups\fix-te-returns.cjs`) matches on both, then checks that the receipt
    is a corrective invoice and that its date and amount agree with the return.
  - **Two returns had no saved text** (`_data.json`), only the receipt image. One is from the
    bridge's first days, when it read the same receipt three times: as a sale, then a duplicate, then
    a return. The other is the 24 Sep credit note for the machine of Finding #43. Both were
    read again with the bridge's own OCR. The one with no date to compare was confirmed by the till's
    sequence: its number is the only gap between the receipts either side.
  - The first try on 5 Oct stopped at Firestore "Quota exceeded" (the same quota as Finding #56).
    The scheduled run at 09:30 on 6 Oct stopped at a permission prompt, so the correction was run by
    hand after the quota reset.

---

#### **57. A CANCELLED ONLINE ORDER NO LONGER COUNTS AS A SALE; "DELETE ORDER" CAN BE SEEN** — ✅ **FIXED, CHECKED ON MADE-UP RECORDS, SHIPPED TO DESKTOP, WEB AND ANDROID (October 5, 2026)**

The owner cancelled an online order and it still showed in Sales, and found no way to delete it.

- **Cancelled and Returned orders counted everywhere.** Sell › All sales listed every online order
  whatever its status, and Today's revenue (day, month, last month to date, the daily chart, the
  sales count, new customers, the activity list), Insights, units sold for reorder advice, each
  customer's spent / purchases / last purchase / machines owned, Service's "bought by" list and
  Ctrl K's "Last purchase" all added them in. Only Money and the yearly plan left them out.
  Now one rule, `soldOrder()` in `data.js`, is used by all of them. The order itself stays in
  Online orders under its status, and in the customer's history without an amount.
- **The delete button was off the edge.** The order drawer's delete was an unlabelled bin icon;
  with "Take from stock" also shown, the footer didn't wrap and pushed it 26 px past the drawer's
  edge on the desktop. It is now **Delete order**, and drawer footers wrap on every screen size.
- **Checked:** `analyze()` and `customerDirectory()` run in the browser on made-up records (a €100
  sale, a €50 paid order, a €70 cancelled one): revenue €150, 2 sales, 1 new customer, the
  cancelled buyer at €0 with the order kept in their history. The drawer measured with an open
  and a cancelled order: Delete order inside the drawer both times.

---

#### **56. NEW E-INVOICES GO INTO SALES ON THEIR OWN** — ✅ **SHIPPED; FIRST INVOICE ADDED AND CHECKED IN THE DATABASE (October 6, 2026)**

The owner: an e-invoice saved from the Platforma Qendrore is already filed into `Sales invoices`
correctly - it should also reach Sales, without Sell › Import invoice by hand.

- `tools/paper-autopilot/sales-import.js` runs after filing in every sweep (Monday, the button,
  the phone) and alone as `node autopilot.js --sales [--dry]`. It reads each Danfos e-invoice dated
  **1 Oct 2026 or later** with the app's own code: the text builder and product matcher, now shared
  in `www/app/invoice-text.js` (Sell › Import invoice imports the same functions), and
  `www/manual-pdf-processor.js`, whose `saveToDatabase` writes the sale, the stock and the customer
  exactly as a manual import does (through a small Admin SDK adapter).
- **Saved only when nothing needs a person.** Otherwise the invoice waits, already read, in Sell ›
  Import invoice under "Waiting for a look" with the reason (Review opens it filled in; Dismiss
  drops it). Reasons: lek total (needs the day's rate), a line not matched to a product, lines not
  adding up to the subtotal, no buyer, no total.
- **No double sales:** an e-invoice and a till receipt can share a number ("12/2026"), so a sale
  counts as the same only with the same number AND (an invoice-type sale or the same total).
- **Older e-invoices are left alone:** 40 of the 45 archived ones aren't in Sales by number, but
  many were recorded another way (a till sale; amounts in lek), so only the owner can tell.
- Each outcome is a record in Firestore **`salesImports`** (`imported` with the sale id,
  `needs-review` with the read invoice, `already`, `dismissed`); `sales-import.json` in the reports
  folder remembers which files were handled. The button's result says "Added to Sales: …" or how
  many invoices wait, and offers **Review invoices**.
- **Checked:** dry run on the owner's example, an e-invoice for one Kärcher trigger gun:
  buyer, NIPT, total and the catalogue product all read correctly, confidence 80. The waiting list,
  Review prefill and Dismiss were tried in the preview with a marked test record (now dismissed).
- **First real run (6 Oct, after the project moved to the Blaze plan):** it was saved as an
  invoice-type sale, net plus VAT equal to the total, linked to the catalogue product with its cost; stock
  3 → 2; a new customer with its NIPT; `salesImports` record `imported`. Two fixes it showed: the
  buyer's name kept the e-invoice's quotes (`"ABC"` for ABC), now stripped; and the processor stamps a
  sale with the moment it is saved, so a Monday run would date last week's invoices today (and a
  30 Sep invoice in October). An auto-imported sale now gets its invoice day at noon; that invoice was
  moved to 2 Oct (it had 6 Oct 11:46). Manual imports are unchanged: the owner imports on the day.

---

#### **55. THE ARCHIVER READS THE REST: WORD, SPREADSHEETS, BANK EXPORTS, SCANS** — ✅ **BUILT, CHECKED BY DRY RUN (October 5, 2026)**

After the first filing, 448 files were still in Downloads: 93 spreadsheets, 17 Word files, 29 scans,
21 unrecognised PDFs, 12 PDFs without ".pdf", 19 bank exports, plus photos, installers and music.
The archiver now places **183 more papers** (dry run, real Downloads, nothing moved) with no change
to what it already knew: all 457 papers filed on 26 Sep re-classify to the same type under their
original names.

- `formats.js`: real type from the first bytes (12 extension-less PDFs, among them **10 Kärcher
  invoices of 27 Nov 2025** that Purchases lacked, e.g. one of several thousand euro); Word text; Raiffeisen
  XML/CSV statements (account, period); spreadsheet column labels (files under 3 MB, labels only).
- `ocr.js`: scans read with pdf.js (page picture, any encoding) + the app's Tesseract and English
  data. Placed by whose paper it is and its kind: 9 scanned Kärcher bundles, 8 Turkish export /
  origin papers, a Bayersan e-invoice, leaflets and a certificate.
- `classify.js`: Bayersan proformas (matched to their transfer), Kosovo supplier invoices,
  contracts, tenders (before contracts: "njoftim për dhënie të kontratës"), reports, vehicle papers,
  warranty letters, shop signs, marketing, manuals/MSDS; name and label rules for spreadsheets.
- **Never touched:** key and recovery-code files (four Firebase Admin SDK keys and three
  recovery-code files sit in Downloads; they are not opened, hashed, moved or copied, only
  reported) and a 530,000-row spreadsheet of plates and owners' names (left as it is).
- **Photos and installers too, at the owner's word:** once a week old, photos to `Photos/<year-month>`
  and installers to `E:\Installers` (beside the archive; frees ~2.9 GB on C:). Tested on a sandbox
  (old files moved, new ones kept, shortcut made). Real dry run: 379 files to file - 183 papers, 31
  installers (2.9 GB), 165 photos - and 68 left (music, zips, keys, the plates sheet, odd files).
  The next button press or Monday run files them.

---

#### **54. "CHECK DOWNLOADS NOW": THE MONDAY FILING ON DEMAND, FROM THE PC OR THE PHONE** — ✅ **BUILT & VERIFIED (October 5, 2026)**

The owner: goods arrive mid-week, and logging them shouldn't wait for Monday's filing. Stock ›
Purchases and Receive delivery now have a **Check Downloads now** button that does the Monday
sweep at once and says what it did.

- **One sweep for everything.** `autopilot.js` now has a single `sweep()` used by the Monday task
  and by `--now`, so the button can never do something the schedule doesn't. `--now` has no
  15-minute waiting period (pressing it means "file what I just downloaded"; `.crdownload`/`.part`
  are still skipped), doesn't touch the weekly state, and prints a JSON summary. Every run is a
  line in `sweep.log`, the button's marked `[button]`; `sweep.lock` keeps all of them to one at a time.
- **Desktop:** `ipcMain` `paper-autopilot-run` → `autopilot-runner.js` (new, packaged via `build.files`)
  spawns the tool on the PC's Node (Electron's own as a fallback), joins a run already going, and
  returns the summary, or the line of a crash that says what failed.
- **Phone / web:** the button writes `autopilotRuns/{id} {status: 'requested'}`. Every screen of the
  desktop app listens (`serveRemoteRequests`, started by `mountShell`), claims all waiting requests
  in transactions, runs one check for them and writes `{status: 'done'|'failed', result}`, which the
  phone is watching. No answer in 90 s: the phone says the PC's app isn't open, and the request
  waits for it. A request left "running" over 20 minutes is marked cut off.
- `www/app/autopilot-run.js` holds the button, the request/serve logic and the result dialog
  ("2 papers filed … Read into Purchases: 1 invoice, 1 customs declaration" → Open Purchases).

**Verified:** the runner with plain Node on a sandbox copy - a normal run, two presses sharing one
run, a press while locked (`busy`), a missing tool, chatter before the JSON, a crash (6/6). The
phone → database → PC → phone loop through live Firestore with a stand-in PC returning a canned
result (no real sweep): the phone showed "Asking the shop PC…", "The shop PC is checking…", then
the result; the PC ran once. The desktop path with a stand-in handler; the Receive panel; no
console errors. One test request (`from: 'web'`, done) is left in `autopilotRuns`.

**Shipped 5 Oct 2026:** desktop installer installed (app.asar 11:03, the runner packaged - main.js
requires it at start); Android APK rebuilt after `cap sync` (11:05, contains the button; the phone
app runs its own copy of www, so it doesn't need Hosting). **Hosting deploy refused**: HTTP 429,
the project's Hosting storage quota is full. The site is ~1 MB and only the `live` channel exists,
so it is stored release history: 230 versions, ~200 GB, almost all from Oct-Nov 2025 builds that
carried multi-GB files (up to 5.4 GB a version); the newest 10 are 2 MB. The owner set Release
storage settings to keep 10 (site config `maxVersions: 10`, confirmed through the API), after
which the deploy went through and the five changed files were checked live. Firebase removes the
older versions in the background.

---

#### **53. STOCK › PURCHASES: EVERY KÄRCHER ORDER FROM PROFORMA TO SHELF, AT LANDED COST** — ✅ **BUILT & VERIFIED ON LIVE DATA (September 26, 2026)**

The owner asked for the purchase cycle to close itself: an order logged when the proforma comes,
marked prepaid when it is, and booked into stock at its real cost - price, customs and all -
without a prepaid delivery ever reaching Money › You owe.

**What the papers already say, and what the app now reads from them:**
- The owner writes the order or invoice numbers into each bank transfer (`inv. 7571…`), shorthand
  included (`7570000101, 102, 103`), so a payment names what it paid.
- Every Kärcher invoice prints its order number, delivery note, and per line the country of
  origin, the EU-preference mark (`P` no Albanian duty, `*` duty) and the serial numbers.
- Kärcher's account statement (.xlsx) lists every invoice with its order number and whether and
  when it was cleared. A transfer "Pagese faturave te mbetura" matches the statement's open total.
- A customs declaration states the invoice total it covers, the rate, and its taxes per item:
  duty (DOG), import VAT (TVS), fees.

**Built:**
- `tools/paper-autopilot/purchase-read.js` reads those six kinds of paper; `sync.js` writes them to
  **`purchaseDocs`** (150 on the first run) and puts a new order on the order list. The weekly sweep
  runs it after filing.
- `www/app/purchasing.js` (pure, shared) links them per order and costs every invoice line:
  **landed = what was paid (less cash discount credited back) + duty (only on lines without EU
  preference) + fees (by value)**. Import VAT is left out: it is reclaimed on the VAT return.
- **Stock › Purchases** (`www/app/purchases.js`): the Kärcher account, deliveries to book, prepaid
  orders on their way, import costs this year; one row per order with its payment, invoices,
  customs and stage; a drawer with every paper and the landed cost per line.
- **Book into stock** hands the invoice to Receive delivery at landed cost with "Already paid"
  chosen when the papers show it paid, so only an unpaid invoice goes to You owe. Batches keep
  `invoiceCost` and `extraCost` beside the landed `cost`.
- `karcher-invoice.js` also returns order numbers, delivery notes, origin, preference and serials
  (additive; all 88 archived invoice files give the same totals as before).

**Verified on the real papers and live data:** 4 of 4 Kärcher customs declarations matched their
invoices within 0.3%; 88 of 88 invoices got a payment status (82 from the statement, 4 by named
transfers, 2 free replacements); the account shows the 30 Jul statement settled by the 10 Aug
transfer. The Purchases tab, drawer and the hand-off to Receive were checked in the browser
without saving anything. The one open order is prepaid and on its way.

**Guard against double stock:** deliveries that arrived before 26 Sep 2026 are history
(`BOOK_FROM` in purchasing.js). Most were never booked through Receive but their stock is long in
the counts, so booking one asks first.

**Same day, after the owner's check ("everything showing in the order list is already cleared and
logged; only the prepaid B 50 W and the warranty-claim parts are waiting"):**
- The 24 order-list lines left waiting since Nov 2025 - Jan 2026 were marked received, **stock not
  changed** (`dataFixes/order-list-received-2026-09-26`, backup in `docs/records/`).
- **Warranty claims are read too** (`readKarcherWarrantyClaim`): the claim number works as the order
  number the free replacement is later invoiced against. Goods coming back (a replacement machine,
  repair parts) go on the order list at cost 0 marked "warranty claim"; the service-hours line is
  labour Kärcher credits, not goods. Purchases shows "Warranty claim · waiting" or "Labour claim ·
  credit due". The end customer's name and phone on a claim are not stored.
- The order list now waits for exactly what the owner named: the B 50 W (prepaid 19 Aug), the SG 4/2
  replacement (one claim) and five K 7 parts (another).
- **Receive fix:** a line booked at 0 (a free replacement) used to set the product's cost price to 0;
  it now adds stock and leaves the cost alone.

**Gaps the owner can close:** no customs declaration PDFs for 2026 in the archive (two customs
payments stand alone); 29 of the statement's 115 invoices have no PDF, so their lines can't be
booked or costed. Other suppliers (Star, Rulopak) are filed but not linked yet.

**Shipped 26 Sep 2026** (version kept at 1.4.1, as on 24 Sep): desktop installer built and installed
(installed `app.asar` dated 16:27, contains Purchases); Hosting deployed and the five changed files
checked live on danfosal-app.web.app; Android APK rebuilt after `cap sync` (16:29, contains
Purchases) for the owner to install on the phone.

---

#### **52. PAPER AUTOPILOT: DOWNLOADS FILED INTO E:\DANFOS PAPERS** — ✅ **457 PDFs FILED, 77 COPIES RECYCLED, WEEKLY TASK ON (September 26, 2026)**

**Finished the same afternoon.** The owner re-ran the plan: 457 already filed, 77 copies to the
Recycle Bin (each one's twin verified intact), then emptied the bin. At the owner's request:
scheduled task **"Danfosal Paper Autopilot"** (Mondays 09:00 with catch-up, plus every logon;
`--weekly` does the work once per week, first start on or after Monday), and 14
`_Archive - ….lnk` shortcuts in Downloads, one per archive folder, refreshed by every run.
Details in `tools/paper-autopilot/README.md`.

**The real run (owner, 13:23):** 457 PDFs moved to `E:\Danfos Papers`, each checked afterwards
against the journal (`journal-2026-09-26T13-23-19.jsonl`): same SHA-256, nothing left behind.
The 77 copies were **not** recycled, and none were harmed: `recycle.ps1` read its list with
Windows PowerShell's `ConvertFrom-Json`, which hands a JSON array back as a single object, so all
77 paths became one invalid path (SHFileOperation error 124). Every earlier test had one copy,
which hid it. Fixed: the list is now plain UTF-8 lines. Apply is also resumable now (files moved
by an earlier journal count as done, and their copies recycle against where they now are), and
a PDF downloaded again after filing is recognised by content in its destination folder and
recycled instead of filed as "(2)". Both tested on dummy files. A read-only check found all 77
copies ready: each one's twin exists with the same SHA-256 (44 on E:, 33 still in Downloads).

**Later the same day:** the owner chose **`E:\Danfos Papers`** as the destination (Windows keeps
Documents in OneDrive, which the owner does not want; E: is a fixed partition of the same SSD, so
it is tidy storage, not a backup). `apply` carries out a reviewed plan, checking each file's
SHA-256 first, never overwriting, moving C: to E: by copy-check-remove with the date kept, and
sending exact copies to the Recycle Bin (never deleting). Every step is journalled as it happens
and `undo` puts moved files back. `sweep` plans and applies in one go but leaves anything
downloaded in the last 15 minutes; `cache.json` spares it re-reading unchanged files. Tested on
copies: a changed file and a taken name were both refused, 30 files went C: to E: with matching
SHA-256 and dates, and undo returned all of them. A fresh plan against the real Downloads matched
the reviewed one file for file (only the destination root differed). **The real run is the
owner's to start**: Claude Code's safety check does not let the agent move and recycle files in
Downloads itself. No scheduled sweep exists either; `sweep-hidden.vbs` is ready for one if the
owner wants it.

Downloads held 983 files: 507 distinct PDFs and 77 byte-for-byte copies (607 MB). The names said
almost nothing: 63 were `Document (N).pdf`, which are Raiffeisen payment advices and account
statements. `ReturnSheet_*` are VAT returns and `PaymentOrder_*` tax payment orders, not Kärcher
paperwork. `GewaConfirmationReport_*` are Kärcher warranty claims, and name the machine and serial.

`tools/paper-autopilot` reads each PDF's text, recognises 27 document types and plans a folder
and a readable name for each. It **writes a plan and a report and changes nothing**. The first run
would file 457 PDFs into `Documents\Danfos Papers`, recycle the 77 copies and leave 449 files
(399 non-PDF, 29 scans with no text, 21 one-offs). Plan and report go to
`C:\Danfosal\Reports\paper-autopilot\`: local only, because they name customers and amounts.

**One change to the app:** `parseKarcher()` moved out of `www/app/receive.js` into
`www/app/karcher-invoice.js`, a file with no imports, so the autopilot runs the same function
under Node. `receive.js` imports it and re-exports it; behaviour is unchanged. Verified: the
autopilot read all 122 Kärcher invoice PDFs (90 distinct invoices), and Stock > Receive delivery
loads with no console errors and parses through the re-export. Shipped with Finding #53 on 26 Sep.

Personal records (contracts, birth and criminal-record certificates, passports) are recognised
by type and filed under their own names; nothing is extracted from them, and the plan stores no
fields for them. Next: `--apply` (refusing files whose SHA-256 changed since the dry run,
copies to the Recycle Bin, never deleted), then a watcher, then booking into the app.

---

#### **51. DANFOS HQ: WHAT IT IS, AND THE TWO THINGS IT REVEALS** — 🟡 **CHECKED (September 24, 2026)**

**Danfos HQ** is a separate desktop companion built 21-22 Sep, living in
`Documents\Codex\2026-09-21\can-x20\outputs` (moved to `E:\Danfos HQ\app` on 9 Oct, Finding #65). **Two copies of it exist** - that path and the OneDrive
one - as separate files that OneDrive keeps in sync; the Desktop shortcut points at the first and
the running server had been reading the second. An earlier version of this finding called them "the
same files" on the strength of their contents matching; editing one and seeing nothing change is how
that was disproved. A Python server on `127.0.0.1:17846` plus an Electron shell; it was
**running at the time of this check** (`{"app":"Danfos HQ","version":2}`). It reads `onlineOrders`
and `storeSales` from the same Firebase project, newest 30 of each, and this week's changes do not
affect it - fields were added, none removed.

Two things it makes visible, neither of them its fault:

1. **A certificate means different things depending on where it was issued.** HQ carries a snapshot
   of the Garanci issue form, which does it properly: a number from `counters/warrantyCertNo`
   (at seq 15), `partsMonths: 24`, `labourMonths: 12`, `warrantyUntil`, `purchaseDate`. **Danfosal
   App's own warranty dialog (`www/app/warranty.js`) writes none of those** - only
   `{saleId, saleType, customerName, items, location, createdAt}`. That is exactly the "No number /
   covered until: not set" row the owner deleted on 24 Sep. Any certificate issued from the till was
   unnumbered and had no end date, so Service could not say whether it was still active.

   ✅ **Fixed the same day.** `warranty.js` now takes its number from the same
   `counters/warrantyCertNo` the Garanci app uses, in a transaction, so one series runs across both
   apps and neither can hand out the same number. It writes `partsMonths: 24`, `labourMonths: 12`,
   the invoice number, and **dates the cover from the day of the sale** rather than the day the card
   was printed - a certificate written a week late still covers the machine from when it was bought.
   Proven on a disposable sale dated 20 Sep: the till issued **GAR-2026-0016** (Garanci having
   issued 0015 that morning), covered to 20 Sep 2028. Test records removed and the counter handed
   back to 15, so the shop's next real certificate is 0016.
2. **The retired classic app is still reachable.** HQ bundles a full copy of it (`danfosal/` -
   `ai-dashboard.html`, `creditors_list.html`, `albanian-invoice-scanner.html` and the rest), and
   those pages still write to the live database with the conventions Phase 5 retired. Nothing is
   wrong today, but a write from there lands in data the new app has to interpret.

Also found and stopped during this check: five `serve_www.py` test servers left running from my own
earlier sessions. Only HQ's server remains.

✅ **Both faults fixed in HQ on the owner's instruction (24 Sep).** Records now read their invoice
number (`12/2026`), taken from `easypos.invoiceNumber` as well as the top-level field and trimmed of
the device suffix; a cancelled sale stays listed but marked *Invoice cancelled - no warranty*, and
its detail explains that the goods went back to stock and the certificate was settled, linking to the
certificates instead of the warranty form. The change had to go into **both `app.js` (the station
panel) and `rooms.js` (the workbench cards)**, which hold their own copies of the same rendering, and
into both copies of the folder. HQ's own README now records all of that, including the two traps.
Originals kept as `*.backup-2026-09-24`. Verified live after a restart: the cancelled invoice no longer offers a
warranty for the machine that came back.

---

#### **50. A SCHEDULED TASK HAS BEEN FAILING EVERY 30 MINUTES** — 🟡 **FOUND, NOT FIXED (September 24, 2026)**

Turned up while working out who keeps rewriting the `analytics` collection. Windows runs two tasks
for this shop:

- **`Danfosal EasyPOS Watchdog`** - `wscript //nologo E:\DanfosalApp
un-startup-hidden.vbs`, last
  result **0**. This is the one that matters, and it is healthy.
- **`DanfosRefreshViews`** - `node scripts
efresh_views.cjs`, working directory **`E:\danfos-ig-rag`**,
  every 30 minutes, last result **2147942667** (`0x8007010B`, "the directory name is invalid").
  **That folder does not exist.** The task has been failing on every run, silently, for as long as
  the folder has been gone.

✅ **Deleted on the owner's instruction, same day.** Its definition was exported first to
`Documents\Danfosal backups\DanfosRefreshViews-task-2026-09-24.xml`, so it can be recreated exactly
with `Register-ScheduledTask -Xml (Get-Content <file> | Out-String) -TaskName DanfosRefreshViews` if
that project comes back. Deleting it needed elevation - the task ran at "Highest" run level - so
Windows asked for confirmation before it went.

`Danfosal EasyPOS Watchdog` is untouched and healthy (last result 0). The chatbot's own writing
(`analytics`, `analytics_events`) carries on regardless: it happens off this machine, which is why
deleting the task changes nothing about Finding #41.

---

#### **49. CANCELLING AN INVOICE NOW SETTLES THE WARRANTY TOO** — ✅ **BUILT & TESTED ON A REAL CANCELLATION (September 24, 2026)**

Cancelling an invoice already gave the goods back and recorded the refund. The certificate it was
sold with was the part nobody could act on: it went on covering a machine that had come back, and a
certificate can cover several machines, so only a person can say which one it was.

**What the app does now**

- A refund linked to a sale that still has a live certificate is raised in three places: Today's
  "needs you", a banner on Service › Warranty cards, and inside the refund's own drawer in Sell.
- It **asks which machine came back**, ticking the one whose serial matches the credit note.
- What stays keeps the certificate, its number, its customer and **the date it was issued** - the
  reprint is the same certificate one machine lighter, so the remaining warranty still runs from the
  day of the sale rather than from the day of the cancellation.
- What comes off is written onto the card (`removedItems`: name, serial, reason, when).
- If nothing is left the certificate is **cancelled, not deleted** (`cancelledAt`, `cancelReason`),
  reads as cancelled in Service, is excluded from the active count, and says CANCELLED on its own
  print page. The refund is marked `warrantyHandledAt` so the app stops asking.
- Every certificate can be edited this way at any time, from the row's own button - needed when a
  refund covers only part of an invoice and so cannot be matched to its sale automatically.
- The print page now fills from **every** machine still on the card, not just the first, so a
  two-machine certificate reprints correctly after one is taken off. The sheet is unchanged.

**A second fix, in the bridge.** Returned goods went back to "the first product whose name contains
this one" - and "Filter WD3" contains "WD3", so a returned vacuum could have credited a filter. It
now uses the same five-tier matcher a sale uses and leaves stock alone when it cannot be sure.

**Tested on the real thing.** Rehearsed first on disposable records (a two-machine certificate
issued the day before, a refund for one of them; the right machine pre-ticked, the issue date kept,
the reprint showing only the machine that stayed, and the card cancelling when the last one came
off - all test records deleted afterwards). Then the owner cancelled an invoice (a
customer's BD 50/70 R Bp Classic, sold the day before). The log reads, in order:

```
RETURN DETECTED: Negative total amount
-> Found the store sale it reverses: <sale id> (<customer>, EUR <amount>)
   In-store sale marked as Returned
   Return recorded: Ea9KUyHWz2ilxegVQHR5
   BD 50/70 R Bp Classic: 0 + 1 back in stock
RETURN processed successfully!
```

Every one of those lines is something that did not work before this month: the store-sale search
(Finding #47b - it only ever looked at online orders), the item line itself (Finding #43 - the
price's thousands comma), the stock going back to the right product, and `processReturn` finishing
at all rather than throwing on an undefined variable. The owner then answered the app's question,
and the certificate ended: `items: []`, cancelled 24 Sep 10:15, `removedItems` holding
*BD 50/70 R Bp Classic, S/N <serial>, "Invoice cancelled"*, **`createdAt` still 23 Sep 2026** and
`warrantyUntil` still 23 Sep 2028.

**Two things the test exposed, both then fixed the same day:**

1. **Today read "−EUR X · -1300% of your EUR 500 goal".** The money was right - the whole sale went
   back out - but a share of a sales goal means nothing on a day that gave more back than it took.
   It now reads **"EUR X refunded today, nothing sold yet"**, and the goal bar stays empty
   instead of going negative. `analyze()` returns the day's two halves (`soldToday`,
   `refundedToday`) so the screen can say what happened rather than divide by a goal.
2. **A refund was not taken off a customer's lifetime spend.** The customer still read the full price
   after her invoice was cancelled, while revenue, profit and the plan had all removed it.
   `customerDirectory` now collects each customer's refunds (`e.refunds`, `e.refunded`) and takes
   them off `e.revenue`, and the profile says **"after EUR X refunded"** so the lower figure
   explains itself. Their total is now EUR 0 on one purchase, and the shop's customer total drops by
   the refunds that belong to named customers. Walk-in refunds
   stay where they are, because there is no customer to take them off.

---

#### **48. A PHONE LAYOUT, AND THE ANDROID APP REBUILT FROM IT** — ✅ **BUILT & VERIFIED (September 24, 2026)**

The app was drawn for the shop's PC: a 220px sidebar and four columns of figures. Measured at 375px
it left **43px per figure** and the page scrolled sideways - it could be opened on a phone, not used.

- **Below 760px the sidebar becomes a bottom bar**, where a thumb reaches; under 400px the labels
  go to the screen reader (`.nav-label`, visually hidden, not `display:none`) so nine destinations
  fit as icons. Figures go two across, a drawer arrives from the bottom with rounded top corners
  like every other Android app, modals do the same, and buttons and fields grow to 40-42px with
  16px text so the browser does not zoom when one is tapped.
- **Tables keep their own sideways scroll inside their card**, and capped heights are dropped so a
  screen scrolls as one thing rather than a small box inside a big one.
- Two things had to insist: **Insights sets its column split inline**, so the phone rule carries
  `!important`, and a row of controls is capped (`.toolbar > * { max-width: 100% }`) so a five-button
  period switch scrolls inside itself instead of widening the page by 56px.
- The viewport meta on all nine pages now says `viewport-fit=cover`, and the bars pad themselves
  with `env(safe-area-inset-bottom)`.

**Checked on all 25 screens and tabs at 375px** (`scratchpad/phonesweep.mjs`, which walks each one
and measures): every page 375px wide, **none scrolling sideways**, and no tap target under 30px.
What still measures "past the edge" is table content inside its scrolling card and the icons of the
tab strip - both intended.

**The Android app was rebuilt from it.** `npx cap sync android` replaced its bundled copy, which was
still the classic pages from before the redesign, and `gradlew assembleDebug` produced
`android/app/build/outputs/apk/debug/app-debug.apk` (4 MB), copied to `Documents\Danfosal App.apk`.
It is a debug build - installable directly on a phone, not signed for the Play Store - and it reads
the same Firestore data as the desktop app, so the phone needs to be online.

Two things to know: the desktop installer would not replace its own files on this run (the folder's
timestamp moved, the files did not), so the fresh `app.asar` was copied into the installed app
directly - same version, same Electron, exactly what the installer does; and Firebase Hosting was
not redeployed because the CLI's credentials expired again, so **the web copy is one commit behind
until `firebase login --reauth`**.

---

#### **47. WHAT THE SHOP COSTS TO RUN, ENTERED ONCE** — ✅ **BUILT & VERIFIED (September 23, 2026)**

Money's expenses screen could already show net profit; it had nothing to show it from. **Five
expense entries exist in the whole database, all from December 2025**, because rent and salaries
had to be retyped every month, and nobody does that.

- **New `recurringCosts` collection** and an "Every month" drawer: a name, an amount, a category,
  and the month it started. A cost that stops gets an end month rather than being deleted, so past
  months keep counting it - removing one instead raises the profit of every month it appeared in,
  which the confirmation says out loud.
- Money's four figures are now **Costs / Gross profit / Net profit / Break even**, the twelve-month
  table counts the repeating costs in every month they cover, and Next 30 days uses them instead of
  guessing from the last month anything was recorded in.
- **Today gains "Profit this month"**: gross profit minus what the shop costs to run, with the sales
  needed to break even at that month's own margin. Until costs are entered it says so, and links to
  where they go, rather than showing a flattering number.

Verified on live data with a disposable test rent: September read *what it costs to run the shop,
the net profit and the break-even sales at the month's margin*, and Today matched. The test
entry was removed afterwards; the installed app now reads "add what the shop costs to run".

---

#### **47b. THE REFUND HANDLER THREW ON EVERY CREDIT NOTE** — ✅ **FIXED & VERIFIED (September 23, 2026)**

`processReturn` ended with `linkedOrder ? linkedOrder.orderId : null` - a variable that does not
exist - so it threw **after** recording the refund and putting the stock back. And its search for
the sale being reversed only ever looked at `onlineOrders`, never at the store sales that are nearly
all of the shop's trade. Between them, that is why all 18 refunds carry `linkedSaleId: null` and no
sale is marked *Returned*.

Both fixed: the undefined variable, and a store-sale search on the same terms the online one uses -
same customer, same amount, the sale at or before the refund and within four months, **a single
candidate only** (two sales of the same amount to the same customer cannot be told apart, and
guessing would mark the wrong one). Run against all 17 real credit notes: **7 now link to the sale
they reverse, 2 are ambiguous and left alone**, the rest are walk-ins or partial refunds with no
match.

**The existing refunds were then linked, on the owner's say-so** (`scratchpad/backfill_returns.cjs`,
backup in `scratchpad/returns-link-backup.json`): 7 of the 18 now carry `linkedSaleId`, and those 7
sales are marked *Returned* with the date and reason from the credit note. Seven refunds
were linked to the sales they reverse, each to one customer's invoice.

**No money moved**, and that was checked rather than assumed: twelve-month store-sale revenue read
the same across 627 sales before and after, and the refunds total the same. A sale's
`status` is only ever read for online orders, so marking a store sale *Returned* records what
happened without touching a figure - the refund was already being subtracted separately.

---

#### **46. WARRANTY CERTIFICATES CAN BE DELETED, AND THREE DUPLICATES WERE** — ✅ **BUILT & VERIFIED (September 23, 2026)**

Two places can issue a certificate for the same machine - the till (Sell › Warranty card) and Danfos
Garanci - so the BD 50/70 sold on 23 Sep ended up with two: a hand-made one with no number, created
while the receipt parser was still dropping the machine (Finding #43), and GAR-2026-0014 once the
sale carried its item again. Until now the spare could only be removed from the database by hand.

- **Each row in Service › Warranty cards has a delete button.** The confirmation names the customer,
  the machine and its serial, says how many repairs are recorded on the card (they go with it) and
  how many repair tickets lose their link, and states plainly that the sale itself is untouched.
- **Tickets are unlinked in the same batch** (`warrantyCardId` removed with `deleteField`), so no
  ticket is left pointing at a certificate that no longer exists.
- Pressing delete does not also open the print page, which the row click does.

Verified on a disposable card first (`ZZZ-TEST-0001`, created and removed through the button), then
used for real: the numberless BD 50/70 card, and **GAR-2026-0011** - AK Aviation's CVH 3 Plus had two
certificates for one machine (same sale, same serial, same invoice, same cover to 15
Sep 2028, no repairs on either), so the later of the two was removed and GAR-2026-0010 kept. Its
document is backed up at `scratchpad/warrantycard-GAR-2026-0011-backup.json` in case the customer's
printed copy carries the other number. Cards went 13 → 11, and **no machine now has more than one.**

**`xxxxxx` is not a mistake** - it is what the owner types when a machine has no serial number, or
when nobody knows it. The app used to print it back as though it were one ("S/N xxxxxx" on six
cards, on the customer's machines, on sale and order lines) and a serial search matched every one of
them at once. `realSerial()` in `data.js` now reads a run of x's, dashes or "n/a" as no serial, and
the screens say **"no serial number"** instead: the warranty list, the ticket list and drawer, the
delete confirmation, the customer's machines and history, and the sale and order drawers. It is also
skipped when collecting a machine's serials and when searching tickets.

**The record keeps exactly what was typed, and the certificate still prints it.** Verified on
GAR-2026-0007 in the installed app: six cards read "no serial number" on screen, `xxxxxx` appears
nowhere on screen, real serials still show as before - and the printed certificate still says
`xxxxxx`, because that is the paper the customer is handed.

---

#### **45. THE SCANNER READS 6 AS 8 IN THE LINE-TOTAL COLUMN** — ✅ **FIXED & VERIFIED (September 23, 2026)**

Six receipts had lines that did not add up to their own printed total - five by exactly EUR 2, one
by EUR 70. They are all the same thing, and it is not arithmetic:

- Five carry a line reading `1 cope X 6.00 8.00`. The unit price is 6.00 and the line total prints
  as 8.00: the scanner reads a 6 as an 8 in that column. (The same misread turned "6.30" into
  "8.30" on the discounted invoice in Finding #43.)
- One is a credit note whose minus went missing: `-5 cope X 7.00 35.00`, which should be -35.00.
  Its four lines came to -41 instead of the -111 printed on it.

**Quantity times unit price now wins when the two disagree**, the receipt's own number is kept
alongside as `printedLineTotal`, and the disagreement is logged. Every receipt is also checked as a
whole: the lines must add up to the total, allowing for a credit note whose total line lost its
minus. **All 294 captures that have both items and a total now reconcile** (it was 288 before this
fix, 289 before the whole day's work).

**Nothing in the database was wrong because of this**: a saved sale keeps the *unit* price and takes
its total from the `TOTAL EUR` line, and both of those were read correctly. It was the parser that
was internally inconsistent. One refund record did keep the unsigned 35.00 on a line; it was tidied
to -35.00 (backup: `scratchpad/refund-line-backup.json`, the receipt's own figure kept as
`printedLineTotal`, the refund's total unchanged).

Where the data now stands: **all 38 refund lines agree with quantity x price, and every EasyPOS sale
with items adds up to its own total.**

---

#### **44. A RECEIPT WRITTEN IN LEK WAS COUNTED AS EUROS** — ✅ **FIXED & VERIFIED (September 23, 2026)**

Chasing what looked like a wrong cost price (a pad sold at about a hundred times its cost)
turned up something else: **one invoice was written in lek, and stored as if its number were
euros.** The receipt prints `TOTAL LEK 2,400.00` and nothing else - no `Valuta EUR`, no `Kursi`,
no `TOTAL EUR`. In lek the amount made sense: about what the same disk had sold for a month earlier.

- `findCurrency` returned `'EUR'` whenever no `Valuta` line was found - so "no currency stated"
  and "euros" were the same answer. It now reads a lek invoice as `ALL`, because a EUR invoice
  always says so.
- `findGrandTotal` preferred `TOTAL EUR`, then fell through to *any* TOTAL line - which on a lek
  invoice is the lek one. It now converts, using the rate printed on the receipt when there is one
  and `LEK_PER_EUR = 95.5` (what the till printed all through 2026) when there is not, and logs
  which it used, so a drifting rate shows up instead of sitting silently in the numbers.
- The item lines are in lek too, so `extractInvoiceData` converts them with the same rate and keeps
  `originalPricePerUnit` and `exchangeRate` on each line. A sale's parts and its total now agree.

Across all 296 captures exactly one stored total changes: that invoice, from the lek figure to its euro value. Two other
receipts have no EUR total either, but no readable total at all.

**Corrected in the data, with the owner's approval and a backup** (`scratchpad/lek-fix-backup.json`):
the sale is now in euro with a note saying what it was and why, and the product's price went from
its lek price to the euro price it sold for on 20 Apr. **The cost was right
all along.** Twelve-month revenue falls by the amount the shop never took.

---

#### **43. THE TILL PARSER LOST EVERY ITEM PRICED OVER EUR 999, AND EVERYTHING SOLD BY WEIGHT** — ✅ **FIXED & VERIFIED (September 23, 2026)**

The owner asked why a machine sale of 23 Sep arrived with no machine and no serial number.
The OCR had read the receipt perfectly - the capture on disk holds `Karcher BD 50/70 R Bp Classic`,
`1 cope X 1,500.00 1,500.00` and `SIN:123456`. The parser threw the line away.

`extractItems` matched a quantity line with `/^(-?\d+)\s+cope\s+X\s+([0-9.]+)\s+(-?[0-9.]+)/`.
Three things that expression cannot read, each of which dropped the item in silence while the sale
itself was still saved with its total:

- **a thousands separator**: `[0-9.]+` stops at the comma in `1,500.00`, so **every item priced
  1,000 or more** was lost. (`findGrandTotal` allows commas, which is why the total was right and
  only the line was missing.)
- **any unit but pieces**: `5kg X 11.00 55.00` - Repox is priced and stocked per kg. 19 lines.
- **the scanner's own typo**: `10 cape X 1.00 10.00`, "cope" misread. 2 lines.

A fourth layout turned up while checking the fix: a **discounted item wraps onto three lines** -
`STAR 3435 WDM` / `1 cope X 280.00` / `280.00 (-10.00%) 252.00` - and the old expression needed the
money on the same line as the quantity, so a whole eight-line invoice had
nothing on it, and another sale was missing its machine while keeping its two accessories.

Fixed with two definitions on the class. `ITEM_LINE`: the unit is optional (an unfamiliar one can no
longer drop a line), the "X" is what makes it a quantity line, the line total is optional, commas are
stripped, and the quantity is a decimal because half a kilo is a quantity. `DISCOUNT_LINE`: reads the
following line, and **checks the printed money against the printed percentage**, because on this
shop's receipts the scanner has read "6.30" as "8.30" and "(" as "{". The arithmetic wins when the
two disagree - which is what makes that invoice's eight lines add up to its printed total exactly rather
than 70 cents off.

**Checked against all 296 captures the shop has printed** (`scratchpad/verify_bridgefix.cjs`, which
runs the patched parser over each stored `_data.json` and compares with what was saved at the time):
268 identical, **27 lines recovered**, 1 receipt gained a line it had been missing, **0 regressions**.
Recovered: 19 Repox kg lines, one 10-bag line, and the machines - SGV 8/5, HD 9/20-4
(twice), HD 7/20 G, Qeleshe disk and the BD 50/70.
Three of the refunds that Finding #37 could not cost are the same bug: their credit notes carry the
same big numbers.

Across all 296 captures, **288 now have lines that add up to their own printed total**, 6 are off by
small amounts that predate this work (five of them by exactly EUR 2), and 2 have no readable item
line at all.

The bridge was restarted from its own hidden-PowerShell startup command, so the fix is live (log:
watching again from 17:19).

**The records were repaired, with the owner's approval and a backup** (`scratchpad/backfill_items2.cjs`,
backup in `scratchpad/backfill-backup.json`): 22 sales and 4 refunds got their lines back, built by
the bridge's own `buildSaleItems` so a repaired sale is exactly what a fresh import would have
written - same product matching, same cost, same "the serial goes to the most expensive line". Today's
machine sale now carries *BD 50/70 R Bp Classic*, its serial and its cost. EasyPOS
sales with no items went from 22 to 1 (a EUR 0 receipt), refunds with no lines from 4 to 0, and the
share of 12-month revenue whose cost is known rose from 89% to 91%.

**Stock was deliberately not touched** for the old sales: they are months old and the 14 Sep count set
stock from what is on the shelf, so deducting now would take the same goods off twice. One exception,
corrected on the owner's say-so: the **BD 50/70 sold on 23 Sep went from 1 to 0**, because that sale
is *after* the count and never deducted it (the product carries a `stockNote` saying why).

---

#### **41. UNUSED COLLECTIONS DELETED, AFTER A BACKUP** — ✅ **DONE (September 23, 2026)**

Five Firestore collections nothing in the app reads, backed up to JSON first at the owner's request:
`analytics` (3 docs – an old dashboard cache), `competitor_tracking` (9 – Globi price comparisons,
last touched in the classic app), `instore_sales` (1 – a "TEST123" record), `storeOrders` (5 – a
first draft of online orders, superseded by `onlineOrders`) and `suppliers` (7 – names only).

- **Backup:** `C:\Users\User\Documents\Danfosal backups\unused-collections-2026-09-23\` – one JSON per
  collection, each document keeping its `_id`, plus a README saying how to put them back.
- **Guard:** the delete script refuses to run unless the backup holds the same count and the same
  document ids as the live collection (`scratchpad/delete_unused.cjs`).
- **`suppliers` can come back on its own:** `smart-inventory-scanner.js` still adds a supplier name
  there when Receive delivery books an unknown product. Nothing reads it; left as it is.
- **`analytics_events` was NOT deleted** – it looked like chatbot telemetry, but it is the only
  record of what people ask for on Instagram. It is now the source of Sell › Instagram (Finding #38).

⚠️ **Correction, 24 Sep 2026: `analytics` came back the next day**, with the same three document ids
(`dailyMetrics`, `customerInsights`, `productTracking`) and two of the three holding different
content from the backup - so something is generating them, not restoring them. **The writer is
`E:\instagram-chatbot\dashboard_updater.py`**, found on 24 Sep: it calls
`analytics_ref.document('dailyMetrics').set(...)`, `.document('productTracking').set(...)` and
`.document('customerInsights').set(...)` every time the chatbot's dashboard refresh runs. Nothing in
*this* repository writes that collection, which is why the first check said it was unused.
**Deleting it again would achieve nothing.**
The other four - `competitor_tracking`, `instore_sales`, `storeOrders`, `suppliers` - have stayed
deleted. Lesson for this manifest: "nothing reads it" was checked against this repository only, and
this Firebase project has more than one writer.

---

#### **40. THE TILL ASKS FOR A PHONE NUMBER** — ✅ **BUILT & VERIFIED (September 23, 2026)**

446 buyers have no phone number, which is why only 53 of the 199 customers worth winning back can
be written to. The till now asks – but only when it is new information.

- A **Phone** field appears under the customer name in Sell › New sale **only** when that customer
  has no number yet ("ERALB has no number yet") or the name is new ("new customer"). A known
  customer with a number, a blank name or a walk-in never sees it.
- On charge, the number is saved to the customer's profile (a profile is created if they had none)
  and onto the sale as `customerPhone`. It is saved **after** the sale commits, in its own
  try/catch: if it fails, the sale still stands and the toast says so.

---

#### **39. WIN BACK: 199 CUSTOMERS FORGOTTEN** — ✅ **BUILT & VERIFIED (September 23, 2026)**

New tab **Customers › Win back**: everyone who bought at least twice and hasn't been back for 6
months, a year or two years, sorted by what they spent or how long they've been away.

- **The message writes itself** in Albanian, naming the machine they own (a machine family is
  preferred over the mop it came with) – opened in WhatsApp through `wa.me`, with Albanian mobile
  numbers normalised (069… → 35569…). **Nothing is ever sent by the app**: WhatsApp opens with the
  text ready and the owner presses send. "Copy" puts the same text on the clipboard.
- **The gap is visible:** 199 customers who had bought repeatedly, and only 53 have a phone
  number – which is what Finding #40 is for.
- **"Pa klient"** ("no customer") is now read as a walk-in placeholder everywhere (`WALKIN` in
  `data.js`), not as a customer with 80 purchases.

---

#### **42. SELL › INSTAGRAM: THE FOUR FIGURES ARE THE FOUR VIEWS** — ✅ **BUILT & VERIFIED (September 23, 2026)**

The owner asked for the four figures at the top to be pressable, each showing what is behind it,
and for those rows to be workable rather than read-only.

- **People who wrote** – one row per Instagram sender: messages, questions, first and last time
  they wrote, and the last thing they asked for. Pressing a row shows only that person's questions.
- **Asked about a product** – the questions table, with the topic summary above it.
- **Orders the bot logged** – every `order_created` event: whether it is in the app, its amount and
  item count, and the two actions ("Add to the app", "Nothing to do" / "Undo"). See Finding #38 for
  what these events actually are.
- **Online orders recorded** – the real orders in the period; a row opens the existing order drawer,
  where the status, the items, stock, a warranty card and deleting all already live.

**Today says it too, without opening the tab.** `loadAll()` now reads just the bot's `order_created`
events (about 150, not its 6,700 message events, via a single-field query) and `analyze()` returns
`botMissing`: events from the last 90 days that carry money, are not marked handled, and match no
order. Today shows them as a **Now** item – currently "1 Instagram order the chatbot took is not in
the app · 9 Sept, €X, 6 items".

The chatbot itself runs outside this machine (the deployed `instagramWebhook` function has seen
nothing but verification pings since 14 Sep, so the bot writes to Firestore directly and cannot be
fixed from here). What the app can do, it now does: show every line the bot writes, on Today and in
Sell › Instagram, and let the shop act on it.

Verified end to end with a disposable event (`order_id: ZZZTESTORDER`, €1.23): "Nothing to do" wrote
`handled`, "Undo" cleared it, "Add to the app" created the order and wrote `linkedOrderId` back, the
row then showed the order with "Open", and deleting that order through the same screen put the stock
back (Filter WD3: 104 → 103 → 104). Both test records removed afterwards.

---

#### **38. SELL › INSTAGRAM: THE QUESTIONS NOBODY IN THE SHOP COULD SEE** — ✅ **BUILT & VERIFIED (September 23, 2026)**

The chatbot answers on Instagram and writes what happened to `analytics_events`. Nothing read that
collection, so **25 product questions a month** arrived and left again unseen – the most recent one
five hours before this screen was built.

- **What was asked, and whether you stock it.** A question is matched to the catalogue only through
  model numbers built from any part of a product name ("Steam cleaner sg 4/4" → *Floor Tool
  Replacement SG 4/4*). Keys must mix letters and digits: keying on words matched "fshesë me larje"
  to *Fshes me korent STAR 3420 WD* and "karcher" to any Kärcher product. 6 of 25 name a model; the
  rest describe what they want, and are tagged by topic instead (Albanian shop words: avull, fshes,
  solucion, tapet…) so the demand is still readable.
- **"What people ask for"** groups the period by topic – a topic you keep being asked about and
  don't stock is a gap you can see.
- **The orders the bot logs are not orders.** 146 `order_created` events, 55 of those ids in
  `onlineOrders`. Looked at by month, the 91 unmatched ones are two different things: **66 are from
  Oct-Nov 2025**, the bot's first weeks, where *nothing* landed (0 of 66) - a launch/test period,
  long since cleaned up; **25 are from Dec 2025 onward**, where 55 of 80 do land. Of those 25, all
  but two carry `revenue: 0` with one item, which is the bot logging an order it started and never
  finished. The two that carry real money - **9 Sep** and **12 Jun** - have
  no order on that day at all, and those are real losses. So the honest reading is "the bot's log
  is not a reliable order list", not "91 orders were lost".
- **Nothing it logs is invisible now.** Every event is listed with the money and item count it
  carries; one that has no order can be turned into a real one ("Add to the app", which opens the
  new online order drawer) or marked **"Nothing to do"**. The decision is written back onto the
  bot's own event (`handled`, `handledAt`, `linkedOrderId`), so it survives a reload and the same
  order is never entered twice. `openNewOrder` now takes an `onSaved` callback for that link.
- Instagram gives the bot a scoped sender id only – no name, no phone, and the text of ordinary
  messages is not stored (only its length). So a lead is "someone asked for X on this day", and the
  reply still happens in the Instagram inbox. The screen says that too.
- Reads only the last year of events, once per session, straight from `analytics_events` – not part
  of `loadAll()`.

---

#### **37. REFUNDS NOW COUNT, AND TWO PRODUCTS WERE PRICED BELOW COST** — ✅ **FIXED & VERIFIED (September 23, 2026)**

**A year of refunds was invisible.** When the till bridge reads a credit note it
writes it to `returns` and leaves the original sale standing – and nothing in the app read
`returns`. So the shop counted money it had handed back. (This is not the `isReturn` flag: those 98
sales are old imported records, already excluded, and none of them is one of these 18 refunds.)

- **`data.js` loads `returns`** and defines them once: `returnTime`, `returnTotal` (VAT included,
  like a sale), `returnNet`, `returnLines` (name-matched to products through `productNameIndex`,
  which reads a product's own name and the till names linked to it) and `returnNetCost`.
- **Revenue** takes the refund off the day it was given back – Today, Sell, Money and the 12-month
  figures. **Margin** reverses both sides: the money went back to the customer and the goods came
  back to the shelf, so only refunds whose cost is known come off the costed pair.
- **The yearly plan** doesn't buy a replacement for a machine that came back: refunded units are
  taken off their own month in `unitsByMonth`, never below zero.
- **Sell › All sales** shows refunds as their own rows ("money back", negative amount, source
  *Refund*) with a drawer showing what came back; **Today** lists them in the day's activity.
- Effect on the real numbers: 12-month gross revenue and gross profit fall by the refunds; margin unchanged. 28 of 34 refunded lines match a product;
  9 of 18 refunds are fully costed.
- **New Data health check: "priced below cost".** Two products lose money on every sale – *Carpet
  nozzle flexible 240mm* and *Gyp fleksibil 34 MM*, each priced at about a tenth of its cost. Neither was touched by the 22 Sep cost correction; both prices are simply wrong.
- Found in passing, not fixed (it is outside this app): `processReturn` in `easypos-ocr-bridge.js`
  ends with `linkedOrder ? …`, a variable that doesn't exist – it throws after the refund is
  recorded and the stock put back. That is why all 18 refunds have `linkedSaleId: null` and no
  original sale is marked *Returned*.

---

#### **36. INSIGHTS: THE STOCK-AGE BAR IS NOW A REORDER TOOL** — ✅ **BUILT & VERIFIED (September 23, 2026)**

"How long your stock has been waiting" showed the bands but only ever listed the slow stock, so the fast-selling bands couldn't be acted on.

- **Every band is pickable** (the bar itself and its legend entry, by mouse or keyboard). The table underneath then lists exactly those products; picking again, or "Show 3+ months", returns to the default slow-stock view.
- **The table answers the reorder question:** in stock, units sold in 90 days, how long the stock lasts at that rate (red under the 6-week restock), when it last sold, and the money tied up.
- **Order of the rows matches the decision:** the two "still selling" bands are sorted by what runs out soonest; the slow bands by the money tied up.
- **A row opens that product in Stock › Catalogue.**

Live figures: within 30 days = 27 products (led by CVH 3 Plus and Universal floor cloth set, 90 days of cover each); 31–90 days = 42 products; the default slow view = 208 products.

---

#### **35. WARRANTY CERTIFICATE: NEW SCREEN, IDENTICAL PRINT** — ✅ **DONE & PROVEN IDENTICAL (September 23, 2026)**

The last page still on the old look. The owner asked for it to be redesigned **but to print exactly as before**, so every new rule lives in `@media screen` and the sheet (`.page-container`, its CSS and its `@page A4 landscape`) was not touched.

- **On screen:** the app's dark bar (title, what the certificate is for, violet Print, Close) and the sheet shown as white paper on a dark stage, scaled to fit the window (`--wc-scale`, recalculated on resize; never enlarged past 100%). The sheet keeps black text on screen, so the preview matches the paper.
- **Printing:** the chrome is `.no-print`, the wrappers carry no print styles, and the scale only exists on screen.
- **Two bugs fixed:** opening a card from Service (`?id=`) filled only the repair history, so the product, catalogue number, serial, buyer, date and location **printed blank**; they now come from the saved card. The dead "AI assistant" path (its page was retired in Phase 5) and its pop-up are gone.
- **Back** goes to wherever it was opened from, instead of the retired Store Sales page.

**Proof the print is unchanged:** the certificate was rendered before and after in print media at A4 landscape (2246 × 1588 at 2×) and compared pixel by pixel: **0 of 3,566,648 pixels differ**, and `printToPDF` gives the same 1-page, 69,133-byte document.

---

#### **34. YEARLY PLAN: SEE THE PLAN ITSELF, MONTH BY MONTH** — ✅ **BUILT & VERIFIED (September 22, 2026)**

The owner couldn't tell what a save had produced: the screen only showed tracking columns (all "0 / 0" for a year that hasn't started), and a partial save still listed every other product.

- **Two views**, switched in the toolbar: **The plan** (a Jan–Dec grid, one row per product, with a year total, the cost, and a sticky totals row) and **How it's going** (the tracking table as before). A plan for a year that hasn't started opens on the grid; the current year opens on tracking. Switching year re-picks the default.
- **The grid shows either** the sales expected each month or the deliveries to order each month (the same netting against stock and the order list), with a line explaining which.
- **Saving is visible:** after a save the screen switches to the grid, the saved products sort to the top with a "just planned" chip, and the filter resets to All.
- **"Make the plan only these products"** in the dialog replaces the whole plan with the ticked ones (it says how many others would be removed). Unticked, it keeps the rest, as before.
- **Mixed bases are stated honestly:** once single products are re-planned from different years, the header says "N different sets of years" instead of claiming one.

**Verified** on the owner's 2027 plan: the grid shows SC 3 as Jan 8 · Feb 3 · Mar 2 … 159 for the year, deliveries mode shows nothing until May (stock and the order list cover it), and the totals row reads 1,207 planned units / 645 to order / their value. A save of 2 ticked products with "only these" produced a 2-product plan; the 102-product plan was then restored from a snapshot taken first.

---

#### **33. YEARLY PLAN: PICK THE PRODUCTS AND THE BENCHMARK YEARS** — ✅ **BUILT & VERIFIED (September 22, 2026)**

Asked for by the owner: tick specific machines, plan only those, and choose which years' sales the plan is built from.

- **Tick boxes** on every plan row (plus a select-all in the header). Ticking never opens the product panel. A bar shows what is ticked and offers "Plan these products…". The product panel has "Re-plan this product…".
- **Benchmark years.** The dialog lists every year with sales (and how many months each has), and several can be ticked. Each month is then the **average of those years**, and the growth % is applied to that: Jan 2025 = 3 and Jan 2026 = 4 with +10% gives 4 for Jan 2027 (`basisFromYears()` + `buildPlan({ years })`).
- **Partly recorded months** (till-only, e.g. Dec 2025 and Jan 2026) are skipped when another chosen year has that month properly recorded; a tick-box turns that off.
- **Partial rebuilds** keep the rest of the plan: `mergePlan()` replaces only the chosen products' rows. Each row stores its own `growth`, `basisYears` and `basisText` ("4+0"), which the panel shows as "Jan 14 → 16 · Feb 4+0 → 3 …". Firestore rejects an array inside an array, which is why the working is stored as text.
- **A live preview** in the dialog shows the first ticked product month by month before anything is saved.

**Verified** on the owner's real 2027 plan: SC 3 re-planned from 2025 + 2026 with +10% went from 140 to 167 planned units (Feb 4+0 → 3, Mar 1+2 → 2), the other 101 products were untouched, and the plan header now reads "from 2025 + 2026 +10%". All 24 tabs still render in the installed build with no errors.

---

#### **32. COST PRICES CORRECTED FROM THE KÄRCHER INVOICES** — ✅ **APPLIED & VERIFIED (September 22, 2026)**

**What the owner confirmed:**
- 2026 sales volume really is about a third of 2025, so plans should start from 2026's own months.
- The stored costs were wrong.

**Source.** All 70 Kärcher invoices (`C:\Users\User\Downloads\7573*.pdf`, Dec 2024–May 2026) were read with `parseKarcher()`, giving 180 priced lines. Each product took the latest invoice price for its material code, net and after any line discount; the 3% prepayment discount was *not* applied. Where a later delivery (booked after that invoice) was within 10% of the invoice price, that newer price was kept instead.

**Products** (`dataFixes/costs-from-invoices-2026-09-22` holds every before/after value):
- 81 of the 105 products that match an invoice changed: 7 missing costs filled and 74 corrected.
- Most stored costs were about 0.85 of the invoice price. For example:
  - BD 50/50 and SGV 8/5: up to the invoiced cost
  - HD 9/25 G Classic: none → the invoiced cost
- Three special cases:
  - Folding column: down to a third (the old scanner had saved the line total).
  - Pad per 35/15 and O-Ring SC: invoiced as sets of 5 and sold singly, so the cost is ÷5.
- `baseCost` and `cost` (×1.2) are set, with `costSource` and `costCheckedAt`. The re-read matched all 81 exactly.

**Past sales** (`dataFixes/sale-costs-from-invoices-2026-09-22`):
- 338 lines on 324 sales of those products got the corrected `netCost`/`cost`. Each line keeps `costBefore`/`netCostBefore`, so it can be reverted.
- **Last 12 months:** gross profit went down by the corrected costs, and margin by 2 points.
- **Stock value at cost:** recalculated from the corrected costs.

---

#### **31. EVERY REMAINING CLASSIC PAGE REBUILT OR RETIRED — AND THE BUGS FOUND DOING IT** — ✅ **DONE & VERIFIED (September 22, 2026)**

The owner asked for every page still on the old design to be rebuilt the same way. The owner's decisions:
- **Expenses:** rebuild in Money.
- **"You owe" (creditors):** rebuild in Money.
- **Forecasts / Yearly plan:** *"I use them at the end of the year… make it dynamic: if I sell more than planned, the forecast should notify me to increase or decrease the order."*

The app now has **9 pages**, down from 43 before Phase 5: Today, Sell, Stock, Customers, Service, Money, Insights, Settings, plus the warranty print page. Five batches, each tested on live data with ZZZ TEST records (0 left afterwards) and committed separately:

**1. Money** (`4dc0d9a`)
- **Expenses:** month view by category, and net profit after expenses, shown only for months that have expenses recorded (otherwise such a month looks like pure profit). One click copies last month's recurring costs. Finding: December 2025, the only month with expenses, came out below zero net.
- **You owe:** supplier invoices with due dates and overdue flags, payments in a transaction, and undo. Classic shapes kept. `addSupplierInvoice()` lives in `payables.js`, because importing a workspace module boots it.
- **Next 30 days:** replaces Forecasts' cash-flow chart, which invented payment dates. It uses only sales at the 90-day pace, supplier invoices with due dates, the latest month's expenses and planned deliveries. Customer debts are listed without dates rather than guessed.
- **Display:** negative amounts now read "−€120" (a minus sign, not a hyphen).

**2. Stock** (`6c1eab4`)
- **Order list:**
  - Per-supplier view, with "Karcher" and "Kärcher" grouped together.
  - Receiving a line raises stock in the same batch.
  - Lines can be edited and removed.
  - "Copy order" produces text to paste into an email.
  - Lines waiting 60+ days are flagged: all **24 lines have waited since Nov–Dec 2025**.
- **Receive delivery:**
  - **Kärcher invoices are read exactly from the PDF text layer.** All **70 Kärcher invoices in the owner's Downloads (Dec 2024–May 2026) parse to the cent**: 177 lines, including ZSA/M units and €0 warranty replacements.
  - Other suppliers fall back to the classic reader, with OCR.
  - Lines match by Kärcher material code; each shows the cost change and the stock after.
  - One batch books stock, cost, the purchase record and the order-list lines. The 3% prepayment discount is optional. "Pay later" goes to You owe.
  - **Two duplicate guards:** the classic OCR booked one invoice three times on one product, and stored a misread number (from the header's order number) with the line total as unit cost (the Folding column at three times its cost).
  - The invoice audit found 7 products with no cost whose cost the invoices do show, and **74 products stored ~15% below the invoiced cost** (e.g. BD 50/50). Left for the owner to decide (rebate or old price list).

**3. Sell** (`ddd50d1`)
- **Online orders:**
  - **Fixed a stock bug:** creating an order never lowered stock, but cancelling one raised it. New orders now take stock in the same batch (`stockDeducted`), and only those give it back. Older orders get "Take from stock".
  - Verified with a ZZZ product: stock went 5→3→5→3→2→5 through create, cancel, reopen, edit and delete.
  - Cancelled orders no longer count as open on Today.
  - No online order has been recorded for 63 days.
- **Import invoice:**
  - The new screen wraps `ManualPDFProcessor`.
  - **Fixed:** "Manual item (no stock deduction)" still deducted stock through a loose name fallback. Lines marked `noStock` are now skipped; verified with BD 50/50 staying at 14.
  - Refuses an invoice number that is already a sale, and recognises the customer by NIPT.
  - `window.ManualPDFProcessor` is now exported, so the class can be loaded on demand.
- **Warranty dialog:** moved to `warranty.js`; it now works for online orders too.

**4. Yearly plan** (`f1d9882`, `planmodel.js` + `plan.js`)
- **Why the classic logic was unreliable:**
  - It summed last year and this year per month (double-counting).
  - It matched sales by exact name only and costed at VAT-inclusive prices.
  - It ignored the order list and the restock time.
  - It compared planned *purchases* with actual *sales*.
- **The new plan** (`predictions/{year}-plan`, v2) stores planned sales per product and month: the same month a year earlier (two years back if that month was till-only), plus growth. It also stores the deliveries needed, netted against stock, the order list and a half-month buffer.
- **Tracking through the year:** planned vs actual to date, the pace, and what the rest of the year needs at that pace. Products that are selling faster or slower, or running short, are flagged in the plan **and on Today** ("28 products are off your 2026 purchase plan").
- **Finding: 2026 unit sales are 34% of the same months in 2025.** Either sales fell or the imported 2025 history counts differently. This needs the owner's answer.
- **Month coverage** is now decided by majority, so one imported sale no longer makes Dec 2025 "imported". Today's list is sorted by urgency. The test plan was deleted; the owner makes the real one.

**5. Settings, tools, retirement**
- **Settings, rebuilt:**
  - **General:** daily goal, sale pop-ups and sound, update check, and the services / not-same lists.
  - **Data health:** replaces Check Firebase, Check duplicates and Fix stock.
  - **Tools:** "read a file's text" (replaces OCR debug) and a JSON backup.
  - Dropped settings that did nothing on the desktop: themes, reading mode, pull-to-refresh, long press, WhatsApp auto-send.
- **Data health findings:**
  - **5 receipt numbers are shared by different real sales.** The bridge's OCR misread the numbers (different days, amounts and items). The check first told the owner to delete the "copy", which would have lost a sale; it now separates real duplicates (same number, same amount, within a day: none) from misreads (no action).
  - 15 online orders *may* be entered twice (worded as a check, not a deletion).
  - The catalogue has **no duplicate products**, contrary to an earlier note in this log (some sale lines carry the exact name without a product link).
- **Quarantined** to `E:\DanfosalApp_QUARANTINE_2026-09-22` (31 files, 0.8 MB, including the old `settings.html`):
  - pages: import invoice, online orders, order list, receive delivery, yearly plan, Forecasts, expenses, the two creditor pages, fix stock, the two check pages, OCR debug, import sales history
  - `global-search.js` and the scripts only they loaded
  - the whole Tailwind setup (configs, compiled CSS, npm packages)
- **Hosting redirects** now cover 34 old addresses. Installer: 520 → 470 MB.

**Verified:** the installed build was opened on **all 24 tabs**, with no missing files and no uncaught errors.

---

#### **30. REDESIGN PHASE 5 — RETIRING WHAT THE NEW WORKSPACES REPLACED** — ✅ **DONE & VERIFIED (September 21, 2026)**

**Method.** A reference graph of every file in `www/` (which page loads or links to which) was built, plus every reference from outside it (main process, bridge, Garanci, functions). Starting from the pages that stay, anything no kept page can reach was retired. Nothing was deleted: **47 files (1.5 MB) moved to `E:\DanfosalApp_QUARANTINE_2026-09-21\resources\app\`**, with the original paths kept, so any file can be moved back. Git history keeps them too.

**Retired (20 pages):**

| Replaced by | Pages |
|---|---|
| Today | `classic-dashboard` |
| Sell | `store-sales` |
| Stock | `products` |
| Customers | `customer-portal`, `loyalty-dashboard` |
| Service | `service-tickets`, `warranty-cards-list` |
| Money | `debts`, `debtors_list`, `debtor_detail_page`, `invoices_list` |
| Insights | `analytics`, `advanced-analytics`, `executive-report`, `visual-analytics`, `business-landscape`, `smart-dashboard`, `ai-dashboard` |
| Albanian invoice scanner | `invoice-scanner` |
| Nothing (owner doesn't use it) | `notes` |

The same move took:
- 14 scripts that no page loads (AI agent/chatbot, anomaly detection, old fiscal/OCR scanners, one-off fix scripts)
- the 5 Tailwind builds and 6 Tailwind configs that only those pages used
- `export-pdf.js` and `analytics-engine.js`: the executive-report PDF path, whose `generate-executive-report` IPC nothing called any more. Its npm scripts and the `puppeteer` dependency were removed too; Insights' Export PDF replaces it.

**Kept on purpose:**
- Classic screens that haven't been rebuilt: invoice import, online orders, order list, receive delivery, yearly plan, forecasts (`business-intelligence`), expenses, settings and the admin tools.
- **Creditors** (`creditors_list`, `creditor_detail`): Receive delivery records supplier invoices there, and Money doesn't cover "you owe" yet.
- `warranty-card.html`, the print page that Garanci and Service open.

**Links repointed** to the new screens:
- Online Orders' own sidebar (5 links)
- the "back" buttons in the invoice scanner, Receive delivery, the warranty card and Creditors
- Settings' analytics button
- the classic pages' shared search (`global-search.js`): its page list, plus its product, customer and debtor results
- the new app's "classic" fallback tabs and Settings' "Classic dashboard" entry, removed
- **Danfos Garanci**: after issuing a certificate it opened the hosted `customer-portal.html`; it now opens `customers.html` (Garanci rebuilt and reinstalled, and `package-check` passes)

**Firebase Hosting redirects** (`firebase.json`): all 20 retired addresses 301-redirect to their replacement, so bookmarks and older Garanci installs land on the new screen instead of a 404.

**Existing bugs found by the check and fixed:**
- **Settings** started a second Firebase app with a stale config after the shared search had started one. That threw `duplicate-app` and stopped the page's script. The page never uses the database, so the setup was removed.
- **Fix stock** read the database without signing in (`Missing or insufficient permissions`). It now uses the shared `app/firebase.js` and waits for sign-in.
- Order list and Import sales history linked a `main.css` that has never existed.

**Verified** on the installed build: every one of the 23 remaining pages was opened, with **no missing files and no uncaught errors**. All seven workspaces still render with live data.

---

#### **29. REDESIGN PHASE 4 — MONEY AND INSIGHTS** — ✅ **BUILT & VERIFIED WITH LIVE WRITES (September 21, 2026)**

**Money** (`money.html`, `app/money.js`) — "Owed to you" replaces the seven classic debt pages. It shows what is still owed on 7 invoices from 4 customers; one customer accounts for most of it.
- **Layout:** each customer shows how much of their total is paid off. Their panel lists each invoice with its payments and a link to the matching sale.
- **Actions:**
  - record a payment (with a date, and a guard against paying more than is owed)
  - mark an invoice paid in full
  - remove a payment recorded by mistake
  - record a new debt, with an optional deposit
- **Data shape:** debts stay in the classic shape (`debtors/{id}`, `invoices/{id}` `{number, totalAmount, remainingBalance, items, payments[{amount, timestamp}]}`). New debts also get `createdAt`.
- **Safe saving:** every payment change runs in a **transaction** that re-reads the invoice and recalculates `remainingBalance` from the payments themselves.
- **Not rebuilt:** Expenses (5 records, the last in Dec 2025) and creditors (none ever recorded) stay classic.

**Insights** (`insights.html`, `app/insights.js`) replaces Analytics, Advanced analytics and Executive report. The charts are hand-drawn SVG (no library, works offline). Every amount is **net of VAT**, and margin counts only sales whose cost is known. A period switch (90 days, 12 months, this year, last year, all time) drives:
- **KPIs:** net revenue, gross profit, margin, average sale, costed share, and stock at cost. A "mixed recording" flag appears when the period spans different recording methods.
- **Revenue and profit by month, with a coverage band.** The owner's data has three eras:
  - Jan–Nov 2025: imported history, 120–200 sales a month
  - Dec 2025–Jan 2026: till only, so incomplete
  - from Feb 2026: EasyPOS and PDF invoices, 30–50 a month

  The band stops the drop between 2025 and 2026 from reading as a collapse in sales. Bars split profit, cost, cost unknown (hatched) and online orders.
- **Where the profit comes from:** a squarified treemap of product families (`productFamily()` in `data.js`, tuned on the real names until only one OCR-garbled line was left as "Other"). Area is revenue and colour is margin; clicking a family filters Best sellers.
- **Best sellers:** products grouped by name, because some products have two catalogue records under the same name.
- **Every day of the last year:** a calendar heatmap that also makes the till-only gap visible.
- **When customers buy:** weekday × hour from EasyPOS receipts. The imported history has no time of day, so it is left out.
- **How long your stock has been waiting:** stock value by time since last sold, including what has never sold; the biggest items are listed.
- **Supplier price changes:** from purchase batches, deduplicated by invoice (Puzzi 8/1 −11%, SG 4/2 +3%, …).
- `lineNetRevenues()` spreads each sale's net revenue across its lines, so family and product totals add up to the same figures Today uses.

**Export PDF:** a new `save-page-pdf` IPC (in `main.js`, exposed as `electronAPI.savePagePDF`) saves the page with `printToPDF` (A4 landscape, dark background kept) and opens it. `@media print` hides the navigation and adds a dated header. In a browser (Hosting), the button falls back to `window.print()`. Tested by rendering Insights in Electron with the same options: 4 pages, and the print layout was checked as an image.

**Verified:**
- A ZZZ TEST debt was taken through every step, each confirmed in Firestore:
  1. created at €100 with a €20 deposit
  2. a €30 payment recorded
  3. an overpayment refused
  4. the €30 payment removed
  5. marked paid in full (balance 0, payments 20 + 80)
- The test debt was then deleted, leaving 0 ZZZ records.
- On the installed build, all seven workspaces rendered with no uncaught errors. The sidebar now links Money and Insights to the new screens.

---

#### **28. REDESIGN PHASE 3 — CUSTOMERS AND SERVICE WORKSPACES** — ✅ **BUILT & VERIFIED WITH LIVE WRITES (September 21, 2026)**

**One answer to "who is this customer".** `customerDirectory()` in `data.js` lists every customer once: each profile, plus every named buyer with no profile yet. A profile's own name, its `aliases` and any profile merged into it all count as the same person. Walk-in placeholders are excluded (including two "Klien(t) Privat" *profiles*). The result: 685 customers who bought, matching Today's customer count definition.

**Customers** (`customers.html`, `app/customers.js`):
- **List** with segments that replace the classic Loyalty page: bought in 90 days (45), regulars with 3+ purchases (134), not back in 6 months (199), owes money (4), open repair (2), business/NIPT (45) and no phone number (444). Search covers name, alias, phone digits, NIPT and address; Ctrl K now opens customers here (`customers.html?q=…`), including by an old spelling.
- **Profile panel:** spend, purchases and last purchase (or amount owed), a prompt for a missing phone/NIPT, an edit form, "What they own" (lines bought, with serials and a warranty chip) and one history of receipts, invoices, returns, online orders, warranties, repairs and debts, each linking to its screen. Saving writes the classic fields `{name, phone, email, address, status, image}` plus `nipt`; a buyer without a profile gets one on first save (`source: 'app'`). Renaming keeps the old spelling in `aliases`, so past sales stay attached. There is **no delete** here (the classic delete cascaded to the customer's sales and orders).
- **Review names:** pairs whose normalised names are 1 letter apart (2 for long names), or share a NIPT. Pairs with two different phone numbers or NIPTs are flagged and listed last. **Same customer** records the other spelling as an alias on the kept profile (creating it if needed), fills its blank contact fields and marks the other profile `mergedInto` — nothing is deleted. **Different** stores the pair in `settings/customerReview.notSame`. 8 pairs are waiting for the owner.

**Service** (`service.html`, `app/service.js`):
- **Repairs:** the shared `serviceTickets` list with Garanci's status values, filters (open, not started, in service, waiting for parts, past promised date, closed), age and last timeline step. The panel edits status, technician, promised date and notes **in a transaction that follows Garanci's rule**: it re-reads the ticket, refuses if someone else changed the same fields, and appends Albanian timeline entries (`Statusi u ndryshua: …`, `U përditësua servisi: …`, `who: 'Servisi'`) to the *current* timeline. **Completing** sets `completedAt` and `warrantyCardId`, and adds `{ticketId, createdAt, date, description, serialNumber, productName}` to the machine's warranty card only once per ticket, or creates the card, as in Garanci. It also offers "Customer contacted" (`lastCustomerContactAt` + timeline) and copies Garanci's customer update message.
- **New repair** uses the classic shape (`status: 'received'`, timeline `Kërkesa u regjistruar` by `Recepsioni`). Picking the customer fills in their phone and lists what they bought; choosing an item sets `linkedSaleId/linkedSaleType/linkedItemIndex`, which Garanci uses to find the warranty.
- **Warranty cards:** all cards with certificate number, machine and serial, "covered until" and number of repairs; a click opens `warranty-card.html?id=` for printing. Noticed in passing: GAR-2026-0010 and GAR-2026-0011 are the same machine (same invoice, same serial), a certificate issued twice.

The sidebar and Today now point to the new screens. Classic Customers and Repairs stay reachable as "classic" tabs until Phase 5. `firebase.js` exports `runTransaction`.

**Verified** with disposable **ZZZ TEST** records, and each step was confirmed in Firestore:
- Two lookalike profiles appeared as a pair and merged correctly (alias kept, `mergedInto` set, nothing deleted). The old spelling then opened the merged profile.
- "Different" pairs are stored and not suggested again.
- A new repair from the customer prefilled the phone. Saving it produced the right timeline.
- A simulated colleague edit was **refused** by the conflict check.
- Completing created the warranty card with one repair. Reopening and completing again did **not** duplicate it.

Afterwards there were **0 ZZZ records** in customers, tickets or cards, and the review setting was back to empty. The installed build was checked over CDP: every screen rendered with live data and there were no uncaught errors.

---

#### **27. REDESIGN PHASE 2 — STOCK AND SELL WORKSPACES** — ✅ **BUILT & VERIFIED WITH LIVE WRITES (September 21, 2026)**

**Priorities came from the data.** The classic till records about one manual sale a month; nearly all sales arrive by themselves from EasyPOS, or through invoice PDFs. So Phase 2 put the most-used, highest-value screens first, and left the recently fixed PDF import and Online orders on their classic screens for now (marked "classic" in the tabs and the sidebar flyouts).

**Stock** (`stock.html`, `app/stock.js`):
- **Catalogue:** a dense, sortable table of all products with no image tiles (no product has an image). Columns: stock, price, net cost, margin at list price, units sold in 90 days, last sold, and value at cost. Filters show live counts: in stock, out of stock, **no cost price (35)**, not sold in 90 days (211), and needs a count (7). A side panel edits a product with the classic field set `{name, code, producer, price, baseCost, cost = baseCost × 1.2, stock}`, lists the receipt names linked to it, shows its recent sales and purchase batches, and deletes it (with a warning that states how many sale lines reference it). It opens directly from Ctrl K (`stock.html?q=…`) or from Today's "Enter costs" action (`?filter=nocost`).
- **Reorder:** every product with 2+ units sold in 90 days, ranked by stock left, with a bar that marks the 6-week restock. Today nothing is urgent; VCH 4 has the least cover at 51 days. "Add N" writes the classic order-list shape `{name, quantity, supplier, quantityReceived: 0, smartSuggestion: true, urgency, daysUntilStockout, reason, estimatedCost, addedAt}`, and products already on an open order list show "on list". Next to it is the unsold-in-90-days list, at cost.
- **Link receipt items:** all 13 EasyPOS names that never matched a product. "Link to product" rewrites the affected sale lines (setting `costProductId`, plus cost and `netCost` where it was missing, with `costSource: 'linked:owner'`), adds the name to the product's new `receiptNames` array, and optionally takes the never-deducted units off stock, all in **one atomic batch**. "It's a service" marks the lines `isService` (no stock cost, so the sale counts as costed) and records the name in `settings/receiptNames.services`. Suggestions use approximate matching (edit distance, shared words, producer prefix stripped), because these are precisely the names that don't match exactly: "NT 2211 Ap L" suggests NT 22/1 Ap L, "CA 50 C Eco*™ 5l cleaner" suggests CA 50 C ECO**1, and "Stone and Facade 5L" suggests Stone & Facade 5L. The owner always picks; nothing links by itself.
- **OCR bridge, tier 0:** `matchProduct` checks `product.receiptNames` before any other rule, so a linked name matches from the next receipt onward. Tested on the real code: 5/5 (linked names match regardless of case or spacing, and unlinked names match exactly as before). The watchdog loads the change by itself.

**Sell** (`sell.html`, `app/sell.js`):
- **All sales:** the first single list of every EasyPOS receipt, PDF invoice, till sale, imported sale and online order. It filters by period, source and free-text search (invoice number, customer or product), and shows revenue, gross margin, profit and the costed share, plus a margin on every sale. Its figures agree with Today to the cent (30 days: 19 sales, the same revenue, margin and profit). The detail panel shows lines with net cost (or "unknown"), serials, customer and NIPT. It can reprint a **warranty card** (the same `warrantyCards` record and print URL as the classic till, with serials written back to the sale) and **delete** a sale, restoring stock for linked lines in the same batch and warning first what will change.
- **New sale (till):** keyboard-first (F2 search, arrows, Enter adds, F9 charges), products ranked by how often they sell, and customer autocomplete from every named buyer. It shows net, VAT and live margin. It writes the classic record `{items{name, price, cost, quantity, productId, image}, total, paymentMethod, notes, timestamp, type: 'store', clientName}` plus `netCost`. The **sale and its stock decrements go in one batch**, where the classic till wrote them one after another and could leave a sale without its stock change. Selling beyond the system's stock asks for confirmation instead of blocking outright, since the stock figure is known to be wrong for some products.

**Shared pieces:** `app/workspace.js` (the bootstrap: shell, a single data load, tabs with classic links, reload after each save); drawers, dialogs and toasts in `ui.js`; `rankProducts` and `suggestProducts` in `data.js`, which also gained `isService` handling, `unlinkedReceiptLines()` and last-sold dates. Sidebar badges are identical on every screen (`navCountsFor`). Ctrl K now opens products in Stock and invoices in Sell.

**Verified:** every screen was checked against live data. The write paths were proven end to end with a disposable **ZZZ TEST** product, and each step was confirmed directly in Firestore: create (exact classic shape, `cost` 6 = 5 × 1.2), edit, a till sale (exact classic shape plus `netCost`, stock 4 → 2 atomically), deleting the sale (stock back to 4), and deleting the product. Afterwards: **0 test records** in products, sales or the order list, and the catalogue back to 340 products and its stock value. The link dialog was exercised on all 13 names and cancelled each time, so nothing was written. One real defect was found and fixed during testing: link suggestions were empty because search required every word.

---

#### **26. REDESIGN PHASE 1 — APP SHELL, DESIGN SYSTEM AND TODAY** — ✅ **BUILT & VERIFIED ON LIVE DATA (September 21, 2026)**

**What changed for the owner.** Danfosal now opens on **Today** instead of the old tile dashboard. Today has one sidebar with the seven workspaces plus Settings, **Ctrl K** search from any screen, and a home screen that starts with what needs attention rather than totals. The old home screen is kept, working, as `classic-dashboard.html` (Settings › Classic dashboard), so nothing is lost during the transition.

**Structure** (plain ES modules, no build step, the same approach Danfos Garanci already runs from disk):
- `www/index.html`: a minimal shell page. It still loads `notifications.js` (new-order alerts, started exactly as before), `keyboard-navigation.js` and `receipt-listener.js`. The listener's `new-sale` event now refreshes Today; note that nothing in `main.js` currently sends it.
- `www/app/app.css`: **the design system**, one token set (night `#0b0d18`, panel `#13162a`, violet `#8b5cf6` as the only accent, orange `#f97316` reserved for money and stock actions, green/amber/red for state only) plus shared components (shell, nav flyouts, buttons, panels, the needs-you list, chips, the activity feed, KPI tiles, the command palette and loading/error states). Dark only and desktop first, per the owner. Type: Bricolage Grotesque for headings, Geist for the interface, Geist Mono for figures.
- `www/app/firebase.js`: **one Firebase setup** (SDK 11.6.1 with anonymous sign-in, the same as every other page) instead of a copy per page.
- `www/app/data.js`: **one definition of every number**, being net revenue, VAT-aware line and sale cost (a partly costed sale counts as unknown and never as a flattering margin), product net cost, product linking through `costProductId`, customer identity (spelling-normalised, walk-ins excluded), reorder (42-day restock, 2+ sold in 90 days), unsold stock, open tickets and orders, debts (`debtors/{id}/invoices.remainingBalance`) and pipeline freshness. Future workspaces reuse these instead of inventing their own, which is how the old app ended up with three customer counts.
- `www/app/shell.js`: the sidebar with live badges, flyouts listing each workspace's classic screens (each marked "Opens the classic screen until … is rebuilt"), and the command palette. The palette searches screens (with English and Albanian synonyms, e.g. *reorder*, *borxh*, *garanci*), products (code, stock, price, with the ones you sell most first), customers (last purchase) and invoices/receipts. Products and customers open the classic pages already filtered via their existing `?q=` support. The five retired pages are not linked from the shell.
- `www/app/today.js` and `main.js`: Today refreshes every 5 minutes, when the window regains focus after 2+ minutes, and on `new-sale`.

**Today, as verified against live data on 21 Sep:** Today's sales ("€500 goal reached"; it reuses the retired Smart Dashboard's `dailyRevenueGoal` setting so the goal carries over); this month 16 sales, +119% against the same days of August (both periods are EasyPOS-era, so they are comparable); 30-day gross margin with 100% of sales costed; owed to you across 7 unpaid invoices. **Needs you:** 7 products need a physical count (the 8 from the 14 Sep correction, minus one whose stock has since changed), 2 receipt items not linked to a product ("Nderrim pllake per Makinen BD" and "T5"), 2 repair tickets open with the oldest 27 days old and no promised date, and 1 online order not marked paid (62 days old). **Activity:** a receipt arrived at 15:09 *while this was being built*, next to the company invoice above. **Stock:** 65% of the value at cost unsold in 90 days, 77 products selling. **Data health:** last EasyPOS receipt 2 hours ago, 100% of 30-day sales costed, 0 addresses left to clean. The sidebar's EasyPOS status turns amber after 48 hours without a receipt and red after 96, and at 96 hours Today raises a "pipeline may have stopped" item, because the bridge once died for four days unnoticed.

**Checks:** every new file loads (HTTP 200); search results were confirmed for a customer name (the customer and their invoice), an invoice number, "sc 3", "bd 50" (BD 50/50 above BD 50/70 once ranked by sales), "reorder", "borxh" and "garanci", with the keyboard (↑ ↓ ↵ Esc) working; the classic dashboard still renders under its new name. Three layout bugs found in the review screenshot were fixed: the hidden-attribute override on the "Show" list, missing spacing between sections, and the search box wrapping.

**Next:** Phase 2, rebuilding Sell and Stock natively inside the shell.

---

#### **25. REDESIGN PHASE 0 — MAKING THE NUMBERS TRUE** — ✅ **APPLIED & VERIFIED (September 21, 2026)**

**Context.** The owner asked for a full redesign. The evidence-based proposal is published as the artifact *Danfosal, Rebuilt* (36 pages → 7 workspaces). It found that the app's biggest problem was untrustworthy data, not its looks, so the plan puts a data phase first. Owner's decisions: Instagram is still a channel, EasyPOS records every store sale, keep debts, desktop first, dark only, retire the five "no decision value" pages (Visual Analytics, Business Landscape, Smart Dashboard, AI Command Center, Notes & Tasks), and a Kärcher restock takes 6+ weeks.

**What the dry run found** (read-only, then checked by hand before anything was written):
- **Profit was invented.** 71 of 77 sales in the last 90 days carried no cost. EasyPOS receipts before 14 Sep and every scanned PDF invoice saved cost as 0, so Analytics showed profit equal to revenue.
- **VAT bases were mixed.** A product's `cost` is `baseCost × 1.2`, with a median of exactly 1.200 across 71 products, and the 2025 import's line costs are also VAT-inclusive (median 1.200 across 1,129 lines). Invoice PDF prices are net, and receipt totals include VAT. Margin is therefore computed net-to-net.
- **Two traps would have produced false margins.** First, one purchase batch stored a 12-unit line total as the unit cost of VCH 4 UV Clean, which made July show −60%. Second, 35 sale lines (34 from the 2025 import) carry a product *code* belonging to a different product than their name; for example, "Qese per WD3" (cheap bags) was stamped with SC 3's code. The costing therefore trusts an exact name over a stored id or code, and uses a batch cost only when it is within 0.4–2.5× the product's own cost. SC 3's stock was **not** affected: the 14 Sep correction had skipped it (it would have gone to −18).
- **2025 history is per product line, not per invoice.** 1,191 imported records form only 495 invoices, so the 2025 "sales per month" are inflated about 2.4×.
- **Addresses:** 106 of the ~141 customer profiles had receipt lines glued onto the address by the OCR bridge (for example "…Korce, ALB, Qese per T11/1, 10 cope X 2.00 20.00"). Five PDF sales and five profiles had Danfos's own address as the customer's.
- **Debts** are stored as sub-records: `debtors/{id}/invoices` holds 8 invoices across 6 debtors. The proposal's first draft had said "names only", which was wrong and has been corrected.
- **Instagram:** chatbot "orders" carry no price, like the 21 Jul order with item `"00"` and €0. Orders leave the Online Orders page only through its Delete button, which asks for confirmation, or by deleting a whole customer. None has been saved since 21 July, and the owner was asked whether Instagram sales happened in Aug–Sep.

**Applied with the owner's approval** (script `phase0-apply`, preview first):
1. **415 sale lines in 254 sales costed** from the matched product. A cost that already existed was never overwritten. Each line stores `cost` (VAT-inclusive, the same convention as till sales), `netCost`, `costSource` and `costProductId`, and that last field now links older EasyPOS lines, which had made-up ids, to the real product.
2. **106 addresses cleaned**, with all 106 before/after pairs reviewed and none left for manual review.
3. **VCH 4 batch fixed:** cost 900 → 75, with `costWas: 900` kept on the batch.
4. **Danfos's address cleared** from 5 sales and 5 profiles. The real addresses cannot be recovered.
- 367 documents updated in total. Every original value is backed up in `docs/records/phase0-backup-2026-09-21.json` (local only), and the audit and re-run guard is `dataFixes/phase0-2026-09-21`; a second run was tested and refused.

**Verified:** sales with no cost in the last 90 days fell from **71 (92%) to 2 (3%)**, covering little revenue. Real gross margin is **38–53% every month and 49% over the last 90 days**, where the app had shown 100% or "healthy" with no basis. Spot checks: the VCH 4 receipts now carry their net cost; a company customer's BD 50/50 shows its cost against its price; a customer's address no longer ends in item text.

**Code fixes so new data stays right:**
- **Invoice scanner** (`manual-pdf-processor.js`) now saves each linked product's cost and `netCost`, and an unlinked line stays at 0 rather than being guessed. This was tested by running the real `saveToDatabase` against an in-memory fake Firestore: 4/4 checks passed.
- **OCR bridge** now stops the address at the country code, any quantity/price line, or a section heading, and cuts anything after ", ALB". Tested on the real `extractCustomerInfo` with 4 receipt layouts, 4/4 passing. The watchdog loads the new code on its own.
- **Dashboard** (`index.html`): the hardcoded `+0%`, `Avg wait: 14m`, `+12`, the decorative customer bars and the `JD` avatar are removed. They are replaced with real figures: the 30-day average day, how long the oldest unpaid order has waited, and customers as spelling-normalised named buyers across store sales and online orders (685, with 6 new in 30 days). Before, only online-order names were counted, which gave 237. "LOW STOCK 211" became **REORDER**: a product is flagged when it would run out within 42 days, counting only products with 2+ sold in 90 days (currently none). A new **UNSOLD 90 DAYS** ticker shows the stock across 211 products that hasn't moved. The "Instagram Orders · Today" card really counted *all* open chatbot orders, so it now says "open". Products now carry `_docId` so sales can be linked to them.

**Biggest business finding:** **65% of the stock at net cost has not sold a single unit in 90 days**. The largest amounts are BD 35/15C (8 units), a Blancus 85 ride-on and Star SC5100B. No product that sells regularly is about to run out.

**Still open:** entering cost prices for the products that have none (the largest are STAR STREET SWEEPER, KM 85/50 R Bp Pack 2 SB, HD 9/25 G Classic and Star C43), and 7 lookalike customer names (mostly OCR reading "ç" as "g") for the owner to review in the future Customers workspace.

---

#### **24. DANFOSAL APP LOGO — REPLACES THE DEFAULT ELECTRON ICON** — ✅ **DONE (September 21, 2026)**

**Before:** the app had no icon of its own. `package.json` pointed `win.icon` at `build/icon.ico`, but that file had never existed, so every build logged `default Electron icon is used — application icon is not set`. `main.js` pointed the window icon at the same missing file. That path could never have worked in an installed app anyway, because `build/` is not packaged.

**Design (owner chose concept A of three):** a violet-to-indigo **monogram D** with three rising sales bars in its counter, the tallest in the app's orange accent. It sits on the same rounded dark tile, outline and halo as the Danfos Garanci shield logo, so the two apps read as a pair on the taskbar, but it uses Danfosal's own palette taken from `index.html` (`#8b5cf6`, `#6366f1`, `#f97316` on slate). Kärcher yellow was avoided on purpose so the app never looks like it's using the supplier's branding. The concepts were compared at 16, 32 and 48 px, since that is where an icon actually lives.

**Files and how it is produced** (mirrors `WarrantyApp/build/make-icon.cjs`):
- Source: `www/assets/danfosal-logo.svg`. Run `node build/make-icon.cjs` whenever it changes.
- That script writes `www/assets/danfosal-logo.png` (512 px), which is the window/taskbar icon. `main.js` now loads it from `www/`, which ships in the installer.
- It also writes `build/icon.ico`, holding 7 sizes (16, 24, 32, 48, 64, 128, 256) each rendered from the vector rather than scaled from one bitmap. electron-builder embeds that file as the program, shortcut, installer and uninstaller icon (`installerIcon`/`uninstallerIcon` added to the `nsis` block).

---

#### **19. DANFOS GARANCI 1.1.0 — DARK/3D WORKSPACE, CUSTOM LOGO & SERVICE FEATURES** — ✅ **IMPLEMENTED, VERIFIED & REINSTALLED (September 13, 2026)**

**Scope and source of truth.** The owner approved the interactive concept, requested additional 3D effects, then authorized implementation and reinstallation, including a new logo replacing Electron's. The production source is `E:\DanfosalApp\WarrantyApp\`; the installed product is **Danfos Garanci 1.1.0**, separate from **Danfosal App 1.4.1**. The main app, protected OCR/Instagram integrations, and hosted print template were not changed by this release. Both apps still use the same `danfosal-app` Firebase project and anonymous authentication.

The original `WarrantyApp/docs/design-handoff/GOLDEN_MANIFEST.md` and `Garanci Nate.dc.html` are historical design references. Their PHP/WooCommerce integration assumptions are not the implemented architecture. The approved September concept is `C:\Users\User\.codex\visualizations\2026\09\09\01a08651-75ac-75a2-b0f2-be96ace8fc90\danfos-garanci-concept.html` (single **f** in `danfos`; the earlier `danffos` link was invalid). Production behavior is defined by this section and the current `WarrantyApp/www/` files, not the concept's sample records.

**a) Visual system and logo**

- Charcoal surfaces, violet/cyan/gold accents, fixed desktop workspace sidebar, responsive layouts, and Albanian labels. Long date/day labels explicitly remain Albanian when Electron's locale data falls back to English.
- Animated layered warranty card on the dashboard; pointer tilt/reflections and raised details on summary cards, repair cards and machine passports; floating miniature passports and coverage decorations where applicable. Editable forms remain stable while typing.
- **Pamja** controls persist accent color and motion level (`subtle`, `cinematic`, `off`) in local storage under `danfos-garanci-appearance-v1`. A pause control and system reduced-motion support stop continuous animations; coarse-pointer interaction avoids pointer tilt, and background animations pause when the page is hidden.
- Space Grotesk and Plus Jakarta Sans are bundled locally in `www/assets/fonts/`, with their SIL Open Font License files. The visual design does not require Google Fonts requests.
- New identity: **gold protection shield/check over a warranty card**. Editable vector: `www/assets/garanci-logo.svg`; window PNG: `www/assets/garanci-logo.png`; Windows icon: `build/icon.ico`. `build/make-icon.cjs` uses Sharp to generate the PNG and seven ICO sizes (16–256 px). The app header, executable, installer/uninstaller, desktop shortcut, Start menu shortcut and application window use this identity.
- Shared implementation: `www/css/modern.css`, `www/js/garanci-shared.js`, `www/js/garanci-ui.js`; service form styling: `www/css/service.css`. Existing shared helper exports remain available. `confirmAction()` uses a plaintext, accessible confirmation dialog.

**b) Shipped screens and behavior**

| Production page | Current behavior |
|---|---|
| `index.html` | Live open/urgent claim counts, tickets waiting for parts, warranties expiring within 30 days, active warranty count, average sale-to-issue delay, today's appointments, and a ranked attention list for overdue parts/deadlines, missing technicians, urgency or stale updates. |
| `issue.html` | Five most recent invoices; per-machine inclusion checkboxes; product autocomplete; manual extra machines; source/profile correction review; multi-machine certificate generation and hosted print link. |
| `claim.html` + `js/claim.js` | Customer search by name/phone/NIPT/city; source and manual-certificate machine selection; item-specific coverage; editable profile/serial details with a choice to use changes only for the claim or save reviewed corrections; confirmed claim creation. |
| `pending.html` + `js/pending.js` | Repair board with received/in-progress/waiting-parts columns, urgent/unassigned/parts filters, closed-ticket view, and customer/machine/serial/claim/technician search. |
| `pending-detail.html` + `js/pending-detail.js` | Defect, customer, coverage and timeline; all six statuses; technician, appointment, promised date, priority, treatment mode, notes, parts, intake condition/accessories/photos, repair costs, supplier claims/receipts, and editable customer-message draft. |
| `machines.html` + `js/machines.js` | Searchable, paginated directory built from sale items and unmatched/manual certificate items. Each passport links purchase details, matching certificates, item-specific claims/repair history, intake records, on-demand photos, new claims and certificate printing. |
| `schedule.html` + `js/schedule.js` | Date/week view, technician filter, optional closed tickets, appointments, promised deadlines, unscheduled open tickets, expected parts and overdue parts. Changes are made through the linked service detail form. |
| `analytics.html` | Existing reliability report and 30-day renewal outreach retained; added repair cost totals, costs by normalized product name, supplier amounts still to receive, and count of tickets with costs. Monetary summaries use EUR. |

Customer messages are editable drafts for the user to copy and send manually. **No automatic email, SMS or WhatsApp delivery is implemented.** Marking a customer contacted explicitly records that action; it does not send the draft.

**c) Additive shared schema**

Existing documents remain readable; the redesign does not require a bulk migration or a separate claims collection.

| Location | Additions / contract |
|---|---|
| `warrantyCards/{id}` | `purchaseDate` (Timestamp/null), plus the existing `certNo`, `invoiceNumber`, `partsMonths`, `labourMonths`, `warrantyUntil`, `createdAt`, customer/sale fields. Each issued item stores `sourceItemIndex` (integer for its source invoice row, null for a manual extra). |
| `serviceTickets/{id}` identity | Existing `linkedSaleId`/`linkedSaleType`, plus `linkedItemIndex`, `warrantyCardId`, `warrantyCardItemIndex`. Claim-time customer details also include `customerCity` and `customerNipt`. |
| `serviceTickets/{id}` planning | `scheduledAt` (Timestamp/null), `promisedBy` (local `YYYY-MM-DD`), `updatedAt`, and `completedAt` on completion. Technician remains free text in `tech`. |
| `serviceTickets/{id}.parts` | Array of `{name, quantity, status, expectedOn}`; quantity is a positive integer; status is `needed`, `ordered` or `received`; expected date is local `YYYY-MM-DD` or empty. |
| `serviceTickets/{id}.repairCosts` | `{parts, labour, supplierClaim, supplierReceived, currency:'EUR'}`. Nonnegative amounts, rounded to cents. Outstanding supplier amount is `max(0, supplierClaim - supplierReceived)`. |
| `serviceTickets/{id}` intake/contact | `intake:{condition, accessories}`, `photoCount`, `lastCustomerContactAt`; the existing `timeline:[{title, when, who}]` remains shared with the main app. |
| `serviceTickets/{id}/photos/{photoId}` | `{name, dataUrl, createdAt}`. Up to 8 photos per ticket. Accepts JPEG/PNG/WebP inputs up to 8 MB each, compresses to JPEG in-browser with longest side at most 1200 px and data URL at most 280,000 characters. Stored in Firestore, not Firebase Storage. |
| `warrantyCards/{id}.repairs` | New completion entries include `ticketId`, `createdAt` Timestamp, display `date` in `DD/MM/YYYY`, `description`, `serialNumber`, `productName`. Repeat completion from Garanci does not duplicate an entry with the same `ticketId`. Legacy `DD/MM/YYYY` dates are parsed for correct history ordering. |
| `customers/{id}` | Reviewed profile corrections may populate `phone`, `nipt`, and explicit `city`; claim lookup prefers explicit city over the legacy address guess. The issue/profile flows can create a missing customer profile after confirmation. |

Statuses remain `received`, `in_progress`, `waiting_parts`, `completed`, `rejected`, `cancelled`. Counter documents remain `counters/warrantyCertNo` and `counters/claimNo`, generating `GAR-YYYY-NNNN` and `KRK-YYYY-NNNN`.

**d) Coverage, writes and compatibility rules**

- Preserve the existing issue policy: **24 months parts / 12 months labour from the date of issue**. Saving purchase date does not change the expiry policy. Do not infer issued coverage from a repair-history-only record with no `warrantyUntil`.
- Coverage is matched per machine, not by invoice alone. `garanci-workspace.js` uses sale boundaries, source row indices, serials and cautious name matching. Ambiguous identical model names are not sufficient evidence of coverage.
- Manual machines without serials retain the exact certificate item through `warrantyCardId` + `warrantyCardItemIndex`; older single-item certificate links have a guarded fallback. This prevents a claim from losing its existing coverage or creating an unnecessary second card when completed.
- Source/profile corrections show the exact changes first. Transactions read fresh documents, preserve unrelated source item fields and reject conflicts. An issue transaction saves the certificate and its associated source/profile corrections together. Sequence allocation is a separate transaction, so a later failed submission can leave a numbering gap. Duplicate-submit guards apply within the current screen; no persistent cross-session or cross-app duplicate constraint is implemented.
- Service saves check conflicts only for fields being changed, append to the latest timeline and preserve unrelated edits. Completion and repair-history update occur in the same transaction. A record created solely to hold repair history has no invented warranty expiry. These protections describe **Garanci's writers**; they do not retrofit every legacy writer in the main app. Renewal contact marking is a confirmed direct `updateDoc`, rather than a conflict-checked transaction.
- Photo upload previews and confirmation precede an atomic photo-document/count/timeline write. Photos are fetched on the service detail page and on demand from a machine passport, not as part of board/home queries. A photo deletion interface is not implemented.
- Print integration still opens `https://danfosal-app.web.app/warranty-card.html?product=&serial=&buyer=&date=&location=&id=`. Keep the descriptive URL parameters: `id` alone does not populate the certificate. No Hosting deployment was needed for this Garanci-only release; redeploy Hosting when the main hosted print/profile pages themselves change.

**e) Build, installation and verification**

- Package version: **1.1.0**; `appId: com.danfosal.warranty`; x64 Electron **37.10.3** resolved by the existing lockfile; electron-builder **24.13.3**; NSIS per-user installer with the existing `nsProcess` running-app check.
- Build from `E:\DanfosalApp\WarrantyApp\` with `npm run dist`. No separate CSS/JS compilation step. Generate icon assets with `node build/make-icon.cjs` when the SVG changes (requires Sharp in the development runtime).
- Installer: `E:\DanfosalApp\WarrantyApp\dist\Danfos Garanci Setup 1.1.0.exe` (334,914,763 bytes). SHA-256: `4ED0808105E45EA1864DC03CFA1CA6B66CB6175B1C46861DBEDBC4CE029CFDAA`.
- Reinstalled September 13 with `/S /currentuser`; installer exit code **0**. Installed executable: `C:\Users\User\AppData\Local\Programs\Danfos Garanci\Danfos Garanci.exe`; verified file version **1.1.0**. Desktop and Start menu shortcuts target this executable and its icon. The updated app was opened after verification.
- Source backup `before-modern-ui-20260910-133459`, pre-install local profile backup `profile-before-1.1.0-20260913`, and the previous `Danfos Garanci Setup 1.0.0.exe` were all moved to `E:\DanfosalApp_QUARANTINE_2026-09-14\WarrantyApp\` in the Finding #22 cleanup. The source itself is now in git. These release backups do not resolve the separate automated Firestore backup scheduling finding (#4).
- Passed: `tests/models.cjs`, `tests/ui-smoke.cjs`, `tests/issue-claim-flow.cjs`, `tests/manual-warranty-flow.cjs`. Coverage includes multi-item/manual-without-serial identity, review/cancel, duplicate prevention, fresh source fields, conflicts, atomic photo count/compression, repeat completion, compact layouts, appearance persistence, pointer tilt, pause and reduced motion. Browser mutation tests use an in-memory Firebase SDK fixture and block external requests.
- `tests/live-smoke.cjs` verified all seven main navigation views against real records; `--installed` verified the installed home and machine views. Those checks were read-only, with Firestore commit endpoints blocked. No production business records were created or edited during release verification.
- `tests/package-check.cjs` verified all **36 web assets** and `main.js` byte-for-byte against the installed archive, and confirmed QA fixtures/artifacts/backups were excluded. The icon extracted from the executable was visually checked. The September 13 test evidence and screenshots were moved to the quarantine folder in the Finding #22 cleanup. Re-running the tests regenerates `WarrantyApp/artifacts/qa/`.

**Current limits:** no automatic updater; data loading requires the existing Firebase connection; technician names are free text rather than staff accounts; scheduling/parts are entered manually through service detail; customer drafts are not delivered automatically; older ambiguous records cannot have missing identity/history reconstructed. The machine directory includes source sale items, including accessories/consumables, rather than an independently classified equipment registry. Existing product-name normalization limits in the reliability report remain.

Release reference: [WarrantyApp/RELEASE_NOTES.md](WarrantyApp/RELEASE_NOTES.md). Implementation guide: [WarrantyApp/README.md](WarrantyApp/README.md).

---

## 🚀 OPERATIONAL GUIDE

### Instagram messages: the two Meta webhooks (where they point, how to change them)

Changed on **19 November 2026** with the owner, to bring Instagram orders back (they had stopped on
17 Oct 2026). Customer DMs now go to the **Instagram bot** (Python, on Render). It keeps each chat in
`instagramBotChats` and writes orders to `onlineOrders`; Danfosal reads both (Sell › Online orders,
Sell › Instagram). Two Meta apps send Instagram messages, and **both now point at the bot**.

**The bot's address is deliberately not written in this repository.** The repository is public, and
the bot accepts whatever is posted to it without checking Meta's signature. Find the address in
Render:
- dashboard.render.com › web service **instagram-chatbot** › the `…onrender.com` address at the top.
- The callback URL is that address + `/webhook`.
- The **verify token** is the service's `VERIFY_TOKEN` (Render › the service › Environment; the same
  value is in `E:\instagram-chatbot\.env`). Copy it from there. Never paste it into a chat or into
  this repository.
- About the service: Python, Free plan, private repo `DanfosAl/instagram-chatbot`, deploys itself on
  every push to main.

#### Place 1: Meta app **Danfosal Orders** (App ID ends …9734). This is the one that matters
- **Why it matters:** the app is in Development mode, but the Facebook Page (Danfos Albania /
  Instagram @danfosalbania) is connected to it. **Meta delivers customers' DMs through this app.**
- **Where:** developers.facebook.com › My Apps › **Danfosal Orders** › **Instagram › API setup with
  Instagram login › Configure webhooks**.
- **Before:** Danfosal's own Cloud Function `instagramWebhook` (its `…run.app` address + `/webhook`).
  That function ignores DMs, so no orders were made from them.
- **Now:** the bot + `/webhook`. Switched about 15:50 on 19 Nov; the first message reached the bot at
  15:54.
- **Subscribed fields:** `messages`, `messaging_handover`, `messaging_postbacks`. `messages` must
  stay on.
- **Not changed:** the same app's **Messenger** callback (Facebook Page Messenger chats). It still
  goes to Danfosal's function. Leave it.

#### Place 2: Meta app **DM AI** (App ID ends …2496)
- **Where:** developers.facebook.com › My Apps › **DM AI** › **Instagram › API setup with Instagram
  login › Configure webhooks**. If the menu looks different, try Use cases › Manage messaging &
  content on Instagram › Customize › Configure webhooks, or Webhooks › Instagram › Edit subscription.
- **Before:** the old Node bot **danfos-ig-chatbot** on Render (+ `/webhook`). The owner had suspended
  that service, so from 17 Oct 2026 Render answered 503 and the messages were lost.
- **Now:** the bot + `/webhook` (verified about 12:45 on 19 Nov), with `messages` subscribed.
- **Limit:** DM AI has only *Standard* access to Instagram messages, so Meta delivers through it only
  messages from people with a role on the app, not from customers. It points at the bot anyway: this
  is harmless, and it will carry customer messages if DM AI ever passes App Review (Advanced access).
  A message that arrives through both apps is counted once: the bot drops repeats by message id, and
  order ids are create-only.

#### To change it (new bot address, new token, the bot moved)
1. Copy the current Callback URL into a note first. That is your way back.
2. In **place 1** (and in place 2, to keep them the same): set the Callback URL to the new address +
   `/webhook`, paste the bot's `VERIFY_TOKEN`, then press **Verify and save**.
   - On the Free plan the bot may be asleep. If verifying fails, open the bot's address in a browser,
     wait a minute, and press Verify and save again.
3. Keep `messages` subscribed. Leave the Messenger callback alone.
4. Check it works: send a DM to @danfosalbania from another account. Within a couple of minutes the
   chat should appear in Sell › Instagram, and the bot's heartbeat
   (`settings/instagramBot.lastWebhookAt`) should update. Today warns when that heartbeat is old.

Whatever receives the callback must answer Meta's `GET /webhook` check (`hub.verify_token`). The
Python bot does. The old Node danfos-ig-chatbot does **not** (it has no GET route), so Meta can't be
pointed back at it.

**To switch back** (only if the bot is retired): in place 1, set the callback to Danfosal's function
(Firebase console › Functions › `instagramWebhook` › its address) + `/webhook`, with the function's
verify token (`resources/app/functions/index.js`, `VERIFY_TOKEN`). DMs then stop becoming orders,
because the function doesn't read them.

**On Render, also 19 Nov 2026:**
- The bot (instagram-chatbot) moved from Starter to the **Free** plan. It sleeps when idle, so a
  message can arrive a minute late.
- Its environment (names only): `VERIFY_TOKEN`, `ACCESS_TOKEN` (Graph API, used for @username
  lookups), `GEMINI_API_KEY` (replaced by the owner on 19 Nov; model gemini-3.5-flash-lite),
  `FIREBASE_CREDENTIALS_JSON`, plus settings.
- The old Node service **danfos-ig-chatbot** and its scheduled-job twin are suspended. Leave them that
  way.

The whole story is in Findings #81-#86 and in the bot's own repository.

---

### Daily Backups (Recommended)

Create `backup-firestore.ps1`:
```powershell
# backup-firestore.ps1
$DATE = Get-Date -Format "yyyy-MM-dd"
firebase firestore:export gs://danfosal-app.appspot.com/backups/$DATE --project danfosal-app
```

Schedule in Windows Task Scheduler:
- **Trigger:** Daily at 2:00 AM
- **Action:** `powershell.exe -File "E:\DanfosalApp\resources\app\backup-firestore.ps1"`

---

### How to Deploy Updates

**Desktop (Windows):**
```powershell
cd resources/app
npm run dist
# Upload to GitHub Releases manually
```

**Android:**
```bash
cd android
./gradlew assembleRelease
# Upload APK to Firebase Storage via smart-deploy.ps1
```

**Web:**
```bash
firebase deploy --only hosting
```

---

## 📈 FUTURE ROADMAP

### **Phase 1: CRITICAL SECURITY (1 day)**
1. ✅ Fix Firestore security rules (5 minutes)
2. ✅ Clean repository bloat (10 minutes)
3. Set up automated backups (30 minutes)

### **Phase 2: OPTIONAL IMPROVEMENTS (Low Priority)**
- Standardize Firebase SDK versions
- Add error logging (Sentry/Firebase Crashlytics)
- Implement CI/CD for automated deployments

### **NOT RECOMMENDED:**
- ❌ Refactor OCR system (working as designed)
- ❌ Add validation to auto-save (would slow workflow)
- ❌ Migrate to integer math for currency (unnecessary for estimates)
- ❌ Framework migration (adds complexity without value)

---

## 🔧 MAINTENANCE COMMANDS

### 1. Fix Firestore Security Rules

```bash
# Navigate to project root
cd e:\DanfosalApp\resources\app

# Edit firestore.rules (Line 6)
# Change: allow read, write: if true;
# To:     allow read, write: if request.auth != null;

# Deploy updated rules
firebase deploy --only firestore:rules --project danfosal-app
```

**Expected Output:**
```
✔  Deploy complete!

Project Console: https://console.firebase.google.com/project/danfosal-app/overview
```

---

### 2. Clean Repository Bloat

```powershell
# Navigate to project root
cd e:\DanfosalApp\resources\app

# Remove unused JDK folders (2GB+)
Remove-Item -Recurse -Force java\jdk-11.0.2
Remove-Item -Recurse -Force java\jdk-17
Remove-Item -Recurse -Force "java\jdk-17.0.8+7"

# Remove unused zip files
Remove-Item -Force openjdk.zip -ErrorAction SilentlyContinue
Remove-Item -Force openjdk17.zip -ErrorAction SilentlyContinue
Remove-Item -Force microsoft-jdk17.zip -ErrorAction SilentlyContinue
Remove-Item -Force cmdline-tools.zip -ErrorAction SilentlyContinue

# Update .gitignore to prevent future accidents
Add-Content .gitignore "`njava/`n*.zip`nandroid-sdk/`n*.keystore`n*.log"

# Commit cleanup
git add .
git commit -m "Remove 2GB+ of unused build artifacts"
git push origin main
```

**Expected Result:**
- Repository size reduced by ~2GB
- Future builds won't include these files
- Faster git clone times

---

### 3. Verify Security & Authentication

```javascript
// Test in browser console (should fail - external access blocked)
// Visit: https://danfosal-app.web.app
// Open DevTools Console

const db = firebase.firestore();
await db.collection('products').get();
// Expected error: "Missing or insufficient permissions"

// Now test from authenticated app (should work)
// Open the actual Danfosal App
// Check console logs for: "✅ User authenticated: [uid]"
// Data should load successfully
```

**Status:** ✅ **COMPLETED** (January 8, 2026)
- Firestore rules: `if request.auth != null`
- All 26 files updated with proper authentication patterns
- Anonymous auth implemented across all pages

---

## 🆕 RECENT FIXES & OPTIMIZATIONS (January 8, 2026)

### Authentication & Security
- ✅ **Firebase Authentication:** Implemented `onAuthStateChanged` pattern across 23+ HTML files
- ✅ **Security Rules Deployed:** `if request.auth != null` - external access blocked
- ✅ **API Key Corrections:** Fixed 10+ files using wrong Firebase configs
- ✅ **Global Scope Issues:** Resolved ES6 module scope problems (87+ variable references)

### Performance Optimizations
- ✅ **Smart Dashboard:** Eliminated 300+ redundant Firestore queries in forecast calculation
- ✅ **Index Ticker:** Implemented event-driven updates instead of polling
- ✅ **Race Condition Fixes:** Smart Dashboard script loading synchronized with authentication

### Bug Fixes
- ✅ **Business Intelligence:** Invalid date handling in cash flow forecast
- ✅ **Ticker Bar:** Fixed data population issues in index.html
- ✅ **Smart Dashboard:** Resolved "Analyzing business data..." infinite loading

**Impact:** 
- Database secured without disrupting workflow
- Performance improved (faster page loads, fewer queries)
- All permission errors eliminated
- No visible changes to user experience

---

## 📊 SUMMARY SCORECARD

| Category | Score | Grade | Reasoning |
|----------|-------|-------|-----------|
| **Security** | 8/10 | 🟢 **A-** | Authenticated access, anonymous users only, external access blocked |
| **Reliability** | 8/10 | 🟢 **A-** | Works consistently, race conditions resolved |
| **Performance** | 9/10 | 🟢 **A** | Fast, optimized queries, event-driven updates |
| **Workflow Fit** | 9/10 | 🟢 **A-** | OCR auto-save matches operational needs |
| **Maintainability** | 7/10 | 🟢 **B** | Monolithic but well-documented, proper patterns |
| **Code Quality** | 7/10 | 🟢 **B** | Functional, industry-standard patterns |
| **Documentation** | 9/10 | 🟢 **A-** | Comprehensive README/guides, fix documentation |

**Overall Grade:** 🟢 **A- (Production-Ready for Internal Use)**

---

## 🎯 FINAL VERDICT

### Should This Code Go to Production?

**Current State:** ✅ **YES - Ready for Internal Business Use**

**For Internal/Single-Org Use:** ✅ **APPROVED - All Critical Issues Resolved**

**For Public/Multi-Tenant Use:** ❌ **NO - Not Designed for External Users**

---

### Estimated Effort to "Production Ready"

| Task | Status | Time | Priority |
|------|--------|------|----------|
| Fix Firestore security | ✅ COMPLETED | 5 min | 🔴 CRITICAL |
| Fix authentication patterns | ✅ COMPLETED | 2 hours | 🔴 CRITICAL |
| Fix API key discrepancies | ✅ COMPLETED | 30 min | 🔴 CRITICAL |
| Optimize performance | ✅ COMPLETED | 1 hour | 🟠 HIGH |
| Clean repository bloat | ✅ COMPLETED | 15 min | 🟠 HIGH |
| Set up daily backups | ❌ **NOT ACTUALLY SCHEDULED** (corrected Aug 24, 2026 — script exists, no Task Scheduler entry found) | 10 min | 🟠 HIGH |
| Remove admin key from installer | ✅ COMPLETED (Aug 24, 2026) | 10 min | 🔴 CRITICAL |
| Sync version numbers | ✅ COMPLETED (Aug 24, 2026) | 10 min | 🟡 MEDIUM |
| **Total (Completed)** | **~95%** | **~4.25 hours** | - |

**Additional Costs:**
- Firebase Blaze plan: ~$50-100/month (depending on usage)
- Code signing certificates: $200/year (optional)

**January 8, 2026 Update:** All critical security and performance issues resolved. Application is production-ready for internal use.

---

## 📚 RELATED DOCUMENTATION

- [Danfos Garanci implementation guide](WarrantyApp/README.md) — current standalone warranty/service app and additive shared schema (Finding #19).
- [Danfos Garanci 1.1.0 release notes](WarrantyApp/RELEASE_NOTES.md) — installed release, test evidence, installer hash and rollback copies.
- [CHANGELOG.md](docs/CHANGELOG.md) - Version history and updates
- [AUTHENTICATION_FIX_SUMMARY.md](docs/archive/AUTHENTICATION_FIX_SUMMARY.md) - Complete authentication implementation details
- [README.md](README.md) - repository layout, how the EasyPOS pipeline fits together, and what each kind of change requires
- [January 2026 cleanup plan](docs/archive/REPOSITORY_CLEANUP_PLAN_2026-01.md) - superseded by Finding #22
- [Active Guides](docs/guides/) - 34 user and deployment guides
- [Historical Archive](docs/archive/) - archived fix logs, superseded manifest snapshots ([v1](docs/archive/GOLDEN_MANIFEST_v1.md), [v3.0 update summary](docs/archive/GOLDEN_MANIFEST_v3.0_UPDATE_SUMMARY.txt)), and completed one-time implementation specs for the EasyPOS print-capture service ([IMPLEMENTATION_MANIFEST_CODE.md](docs/archive/IMPLEMENTATION_MANIFEST_CODE.md), [VS_AGENT_EXECUTION_MANIFEST.md](docs/archive/VS_AGENT_EXECUTION_MANIFEST.md)) — that tool (`tools/easypos-print-capture/`) is already built; these two docs are the historical build plan, not living documentation

---

## 🔧 EASYPOS OCR BRIDGE SYSTEM (February 2026)

### Overview
The EasyPOS OCR Bridge creates a **seamless integration** between EasyPOS (external invoicing system) and Danfosal App without modifying EasyPOS software or changing user workflows.

**Architecture:**
```
EasyPOS → PS80 Printer → PrintService Event Log → C# Windows Service
                                                    ↓
                          C:\Danfosal\Inbox\EasyPOS\*.png
                                                    ↓
                          Node.js OCR Bridge (easypos-ocr-bridge.js)
                                                    ↓
                          Tesseract.js OCR Processing
                                                    ↓
                          Firebase Firestore (storeSales collection)
                                                    ↓
                          Danfosal App Dashboard (Real-time display)
```

### Component 1: Print Capture Service (C# Windows Service)

**Location:** `E:\DanfosalApp\tools\easypos-print-capture\`

**Purpose:** Monitors Windows PrintService event log and captures print jobs from PS80 printer as PNG images.

**Key Configuration:**
```json
{
  "PrinterName": "PS80_REAL",
  "SpoolDir": "C:\\Windows\\System32\\spool\\PRINTERS",
  "OutputDir": "C:\\Danfosal\\Inbox\\EasyPOS",
  "EnableOCR": false
}
```

**Critical Printer Settings:**
- **Print Processor:** Must be set to **"winprint"** (not "HPZPPW71")
- **Location:** Printer Properties → Advanced → Print Processor
- **Reason:** Only winprint generates compatible spool files (EMF format)

**Enable PrintService Operational Log:**
1. Open Event Viewer
2. Navigate to: Applications and Services Logs → Microsoft → Windows → PrintService → Operational
3. Right-click → Enable Log
4. Verify Event ID 307 appears when printing

**How It Works:**
```csharp
// Service monitors PrintService event log for Event ID 307
EventLogWatcher watcher = new EventLogWatcher(
    new EventLogQuery("Microsoft-Windows-PrintService/Operational", PathType.LogName, 
    "*[System[EventID=307]]")
);

// On print event:
1. Extract spool file path from event data
2. Convert EMF spool file → PNG using PrintDocument
3. Save PNG to C:\Danfosal\Inbox\EasyPOS\invoice-YYYYMMDD-HHMMSS.png
4. Save metadata JSON with timestamp, filename, printer name
```

**Installation:**
```powershell
# Run as Administrator in tools\easypos-print-capture\
.\install-service.ps1
```

**Service Name:** `DanfosEasyPOSCapture`  
**Startup Type:** Automatic (starts with Windows)  
**Logs:** `C:\Danfosal\Logs\service.log`

---

### Component 2: OCR Bridge (Node.js File Watcher)

**Location:** `E:\DanfosalApp\resources\app\easypos-ocr-bridge.js`

**Purpose:** Watches for captured PNG files, performs OCR, and stores structured data in Firebase.

**Complete Code Structure:**
```javascript
/**
 * EasyPOS OCR Bridge - Core Architecture
 */

const CONFIG = {
    watchDir: 'C:\\Danfosal\\Inbox\\EasyPOS',
    processedDir: 'C:\\Danfosal\\Inbox\\EasyPOS\\Processed',
    failedDir: 'C:\\Danfosal\\Inbox\\EasyPOS\\Failed',
    logFile: 'C:\\Danfosal\\Logs\\easypos-ocr-bridge.log',
};

class EasyPOSOCRProcessor {
    async processReceipt(jsonPath) {
        // 1. Load JSON metadata
        const metadata = JSON.parse(fs.readFileSync(jsonPath));
        
        // 2. Perform OCR on PNG
        const ocrResult = await Tesseract.recognize(metadata.imagePath, 'eng');
        
        // 3. Parse invoice data
        const invoiceData = this.parseEasyPOSInvoice(ocrResult.data.text);
        
        // 4. Save to Firebase
        await this.saveToFirebase(invoiceData);
        
        // 5. Move to processed folder
        fs.moveSync(metadata.imagePath, processedDir);
    }
    
    parseEasyPOSInvoice(text) {
        // Extract invoice number (e.g., "12/2026/ab123cd456")
        const invoiceMatch = text.match(/Fature\s+Nr\.\s*(\d+\/\d+\/[a-z0-9]+)/i);
        
        // Extract date (e.g., "08/02/2026")
        const dateMatch = text.match(/Data:\s*(\d{2}\/\d{2}\/\d{4})/);
        
        // Extract client name
        const clientMatch = text.match(/Klient:\s*([^\n]+)/);
        
        // Extract items table
        const items = this.parseItemsTable(text);
        
        // Calculate total
        const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        
        return {
            invoiceNumber: invoiceMatch[1],
            invoiceDate: dateMatch[1],
            clientName: clientMatch[1].trim(),
            items: items,
            total: total,
            type: 'easypos',
            easypos: {
                invoiceNumber: invoiceMatch[1],
                invoiceDate: dateMatch[1],
                importedAt: new Date().toISOString()
            }
        };
    }
    
    parseItemsTable(text) {
        const items = [];
        // Parse table structure:
        // "T 11/1 Classic *EU    1    200.00    200.00"
        const itemRegex = /^(.+?)\s+(\d+)\s+(\d+\.?\d*)\s+(\d+\.?\d*)$/gm;
        
        let match;
        while ((match = itemRegex.exec(text)) !== null) {
            items.push({
                name: match[1].trim(),
                quantity: parseInt(match[2]),
                price: parseFloat(match[3]),
                cost: 0 // Cost not on EasyPOS receipts
            });
        }
        
        return items;
    }
    
    async saveToFirebase(invoiceData) {
        const db = getFirestore();
        
        // Save to storeSales collection
        await db.collection('storeSales').add({
            ...invoiceData,
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            paymentMethod: 'unknown',
            notes: `EasyPOS Import - Invoice: ${invoiceData.invoiceNumber}`
        });
        
        // Update customer record
        const customerQuery = await db.collection('customers')
            .where('name', '==', invoiceData.clientName)
            .limit(1)
            .get();
        
        if (!customerQuery.empty) {
            const customerDoc = customerQuery.docs[0];
            await customerDoc.ref.update({
                invoiceHistory: admin.firestore.FieldValue.arrayUnion(invoiceData.invoiceNumber),
                lastInvoiceDate: new Date().toISOString()
            });
        } else {
            // Create new customer
            await db.collection('customers').add({
                name: invoiceData.clientName,
                email: '',
                phone: '',
                address: '',
                status: 'Active',
                source: 'easypos-import',
                createdAt: new Date().toISOString(),
                invoiceHistory: [invoiceData.invoiceNumber],
                lastInvoiceDate: new Date().toISOString()
            });
        }
    }
}

// File watcher setup
const watcher = chokidar.watch(CONFIG.watchDir, {
    ignored: /(^|[\/\\])\../, // Ignore dotfiles
    persistent: true,
    ignoreInitial: true,
    awaitWriteFinish: {
        stabilityThreshold: 2000,
        pollInterval: 100
    }
});

watcher.on('add', async (filePath) => {
    if (path.extname(filePath) === '.json') {
        await processor.processReceipt(filePath);
    }
});
```

**Data Fields Collected from EasyPOS Invoices:**
- `invoiceNumber` - Format: "12/2026/ab123cd456"
- `invoiceDate` - Format: "08/02/2026"
- `clientName` - Customer name (links to customers collection via this field)
- `items[]` - Array of:
  - `name` - Product name
  - `quantity` - Quantity sold
  - `price` - Unit price
  - `cost` - Set to 0 (not on EasyPOS receipts)
- `total` - Invoice total amount
- `type` - Always "easypos"
- `paymentMethod` - "unknown" (not captured from receipt)
- `timestamp` - Server timestamp when imported
- `notes` - "EasyPOS Import - Invoice: [number]"

---

### Component 4: Online Order Matching Logic (CRITICAL)

**Purpose:** When an EasyPOS invoice is printed for a customer who has a pending online order, the OCR Bridge automatically links the invoice to that order instead of creating a duplicate walk-in sale.

**Location:** `easypos-ocr-bridge.js` - `findMatchingOnlineOrder()` function (line 756)

**How It Works:**

1. **After OCR Completes:**
   - Extracted customer name: "Customer A"
   - Extracted items: WD 3 V-15/4/20 (YYY) *EU x 1
   - Extracted total: €99

2. **Query Online Orders:**
   ```javascript
   const ordersSnapshot = await db.collection('onlineOrders')
       .where('clientName', '==', customerName)  // ⚠️ MUST be clientName (not customerName)
       .where('status', 'in', ['pending', 'confirmed', 'Pending', 'Confirmed', 'Ordered', 'ordered'])
       .get();
   ```

3. **Match Items & Total:**
   - Compare invoice items with order items (90% match threshold)
   - Verify total amount matches (within €0.01 tolerance)

4. **If Match Found:**
   ```javascript
   // Update online order
   await orderDoc.ref.update({
       status: 'Processing',
       processedAt: new Date().toISOString(),
       linkedInvoiceNumber: invoiceData.invoiceNumber,
       linkedInvoiceDate: invoiceData.invoiceDate
   });
   
   // Store in storeSales with order link
   await db.collection('storeSales').add({
       ...invoiceData,
       linkedOrderId: orderDoc.id,
       wasOnlineOrder: true
   });
   ```

5. **If No Match:**
   - Create regular walk-in sale in storeSales collection
   - Log: "→ No pending online orders for [customer]"

**Critical Field Name (Feb 9, 2026 Fix):**

❌ **INCORRECT (caused bug):**
```javascript
.where('customerName', '==', customerName)  // Field doesn't exist!
```

✅ **CORRECT:**
```javascript
.where('clientName', '==', customerName)    // Matches onlineOrders.clientName field
```

**Why This Matters:**
- **Prevents duplicate sales:** Without matching, system creates walk-in sale + leaves online order unfulfilled
- **Inventory accuracy:** Same sale counted twice = incorrect stock levels
- **Customer records:** Order history shows duplicate transactions
- **Status tracking:** Online orders remain in "Ordered" status instead of "Processing"

**Statuses Matched:**
- `pending`, `Pending` - Order placed, awaiting confirmation
- `confirmed`, `Confirmed` - Order confirmed by staff
- `ordered`, `Ordered` - Order ready for fulfillment (added Feb 9, 2026)

**Example Scenario:**

1. Customer "Customer A" places Instagram order for WD vacuum (€99)
2. Order stored in `onlineOrders` collection with status: "Ordered"
3. Staff prints invoice from EasyPOS for same customer/product
4. OCR Bridge:
   - Extracts: Customer A, WD vacuum, €99
   - Queries: `onlineOrders.where('clientName', '==', 'Customer A')`
   - Finds: Matching order (X6AEBy7JVoUfNOxM4SJE)
   - Compares: Items match ✅, Total matches ✅
   - Updates: Order status → "Processing", links invoice "14/2026/ab123cd456"
   - Result: ✅ Single sale record, order properly fulfilled

**Bug History:**
- **Feb 8, 2026:** Same field name issue found in Customer Loyalty Dashboard (customerName → clientName)
- **Feb 9, 2026:** Same issue discovered in easypos-ocr-bridge.js line 768 when Customer A order created duplicate sale
- **Root Cause:** Copy-paste error from older code that used incorrect field name
- **Pattern:** ALL Firebase queries linking customers MUST use `clientName` field

**See Also:** `ONLINE_ORDER_MATCHING_FIX.md` for complete bug report and fix details.

---

### Component 5: Return & Cancellation Detection (February 9, 2026)

**Purpose:** Automatically detect credit notes (Albanian: "Note Krediti" / "Fature Korrigjuese"), mark original transactions as returned, and return items to inventory - works for BOTH online orders AND in-store sales.

**Location:** `easypos-ocr-bridge.js` - Multiple functions (lines 665-870)

**Albanian EasyPOS Credit Note Format:**
```
FATURE TATIMORE Korrigjuese - Note Krediti
Data: 09/02/2026

TOTAL EUR -99.00
-1 cope X 99.00 -99.00

Klient: Customer B
```

**How It Works:**

**Step 1: Detection (detectReturnOrCancellation)**

Triggers on any of these conditions:
```javascript
// Check 1: Negative total amount
if (grandTotal < 0) {
    return { isReturn: true, returnType: 'return', reason: 'Negative total amount' };
}

// Check 2: Albanian credit note keywords
const creditNoteKeywords = ['NOTE KREDITI', 'NOTA KREDITI', 'KORRIGJUESE', 'KREDITORE'];
if (creditNoteKeywords.some(keyword => text.includes(keyword))) {
    return { isReturn: true, returnType: 'return', reason: 'Albanian credit note detected' };
}

// Check 3: Return keywords (English/Albanian)
const returnKeywords = ['RETURN', 'REFUND', 'STORNO', 'ANULIM', 'KTHIM'];

// Check 4: Cancellation keywords
const cancelKeywords = ['CANCEL', 'VOID', 'ANULLO', 'ANULLUAR'];

// Check 5: Invoice number patterns
if (invoiceNumber.startsWith('R-') || invoiceNumber.includes('RET-') || 
    invoiceNumber.includes('RETURN-')) {
    return { isReturn: true, returnType: 'return', reason: 'Return invoice pattern' };
}
```

**Step 2: Negative Value Extraction**

Credit notes show negative quantities and amounts:
```javascript
// Extract total (handles negative sign)
const totalMatch = text.match(/TOTAL\s+EUR\s+(-?[0-9,]+\.?\d*)/);
// Result: -99.00 (not 99.00)

// Extract items (handles negative quantities/amounts)
const itemMatch = line.match(/^(-?\d+)\s+cope\s+X\s+([0-9.]+)\s+(-?[0-9.]+)/);
// Result: quantity=-1, pricePerUnit=99, lineTotal=-99
```

⚠️ **Critical:** Regex patterns MUST include `-?` to capture negative signs. Without this, "-99" becomes "99" and return detection fails.

**Step 3: Find Original Transaction (findOriginalTransaction)**

Uses 3-strategy fallback to match credit note to original sale/order:

**Strategy 1: Search storeSales by invoice number**
```javascript
const salesSnapshot = await db.collection('storeSales')
    .where('easypos.invoiceNumber', '==', invoiceNumber)
    .limit(1).get();

if (!salesSnapshot.empty) {
    const saleDoc = salesSnapshot.docs[0];
    const saleData = saleDoc.data();
    
    // Check if this was an online order
    if (saleData.linkedOrderId) {
        return { type: 'onlineOrder', orderId: saleData.linkedOrderId };
    }
    
    // Otherwise it's an in-store sale (walk-in customer)
    return { type: 'storeSale', saleId: saleDoc.id };
}
```

**Strategy 2: Search onlineOrders by linkedInvoiceNumber**
```javascript
const ordersSnapshot = await db.collection('onlineOrders')
    .where('linkedInvoiceNumber', '==', invoiceNumber)
    .limit(1).get();

if (!ordersSnapshot.empty) {
    return { type: 'onlineOrder', orderId: ordersSnapshot.docs[0].id };
}
```

**Strategy 3: FALLBACK - Search by customer name + amount matching**

Handles OCR errors in invoice number extraction (e.g., "te" instead of "13/2026/ab123cd456"):

```javascript
// Skip walk-in customers (no online order link possible)
if (customerName && customerName !== 'Walk-in Customer' && total > 0) {
    // Find all orders for this customer
    const customerOrdersSnapshot = await db.collection('onlineOrders')
        .where('clientName', '==', customerName)
        .get();
    
    for (const orderDoc of customerOrdersSnapshot.docs) {
        const order = orderDoc.data();
        const orderTotal = order.total || order.price || 0;
        const orderStatus = (order.status || '').toLowerCase();
        
        // Match if: amount within €0.01 tolerance AND fulfilled status
        if (Math.abs(orderTotal - total) < 0.01 && 
            (orderStatus === 'processing' || orderStatus === 'paid' || 
             orderStatus === 'shipped')) {
            log(`→ Found via customer+amount match: ${orderDoc.id}`);
            return { type: 'onlineOrder', orderId: orderDoc.id };
        }
    }
}
```

**Why Fallback Strategy Matters:**
- Invoice number OCR can fail ("te" vs "13/2026/ab123cd456")
- Customer name usually OCR-readable
- Amount is reliable (large font)
- Prevents manual intervention for linking returns to orders

**Step 4: Mark as Returned (processReturn)**

```javascript
// Handle online order return
if (originalTransaction.type === 'onlineOrder') {
    await db.collection('onlineOrders').doc(originalTransaction.orderId).update({
        status: 'returned',
        returnedAt: new Date().toISOString(),
        returnReason: returnInfo.reason,
        returnType: returnInfo.returnType,
        cancelledInvoiceNumber: invoiceData.invoiceNumber
    });
}

// Handle in-store sale return
if (originalTransaction.type === 'storeSale') {
    await db.collection('storeSales').doc(originalTransaction.saleId).update({
        status: 'returned',
        returnedAt: new Date().toISOString(),
        returnReason: returnInfo.reason,
        returnType: returnInfo.returnType,
        cancelledInvoiceNumber: invoiceData.invoiceNumber
    });
}
```

**Step 5: Record Return Transaction**

```javascript
const returnData = {
    type: returnInfo.returnType,
    reason: returnInfo.reason,
    invoiceNumber: invoiceData.invoiceNumber,
    invoiceDate: invoiceData.invoiceDate,
    customerName: invoiceData.customerName,
    total: Math.abs(invoiceData.grandTotal || 0),
    currency: invoiceData.currency,
    items: invoiceData.items,
    timestamp: admin.firestore.Timestamp.now(),
    linkedOrderId: originalTransaction && originalTransaction.type === 'onlineOrder' ? originalTransaction.orderId : null,
    linkedSaleId: originalTransaction && originalTransaction.type === 'storeSale' ? originalTransaction.saleId : null,
    wasOnlineOrder: originalTransaction && originalTransaction.type === 'onlineOrder',
    wasStoreSale: originalTransaction && originalTransaction.type === 'storeSale'
};

await db.collection('returns').add(returnData);
```

**Step 6: Return Items to Stock (updateStockForReturn)**

```javascript
async updateStockForReturn(db, admin, items) {
    for (const item of items) {
        const itemName = item.itemName || item.name;
        const quantity = Math.abs(item.quantity || 0);  // ✅ Convert -1 → 1
        
        if (!itemName || quantity <= 0) continue;
        
        // Search products collection by name (fuzzy matching)
        const normalizedName = itemName.toLowerCase().trim();
        const productsSnapshot = await db.collection('products').get();
        
        for (const productDoc of productsSnapshot.docs) {
            const product = productDoc.data();
            const productName = (product.name || '').toLowerCase().trim();
            
            // Fuzzy match: exact or partial name overlap
            if (productName === normalizedName || 
                productName.includes(normalizedName) || 
                normalizedName.includes(productName)) {
                
                const currentStock = product.stock || 0;
                
                // Atomic stock increment
                await productDoc.ref.update({
                    stock: admin.firestore.FieldValue.increment(quantity)
                });
                
                const newStock = currentStock + quantity;
                log(`✓ ${product.name}: ${currentStock} + ${quantity} = ${newStock}`);
                break;
            }
        }
    }
}
```

**Critical: Math.abs() for Negative Quantities**

Credit notes have negative quantities (-1 cope). Stock return needs positive increment (+1):

❌ **WITHOUT Math.abs():**
```javascript
const quantity = item.quantity || 0;  // quantity = -1
if (quantity <= 0) {
    log('⚠️ Skipping invalid item');  // SKIPPED!
    continue;
}
```

✅ **WITH Math.abs():**
```javascript
const quantity = Math.abs(item.quantity || 0);  // quantity = 1
if (quantity <= 0) continue;  // Passes check
// Stock updated: 10 + 1 = 11 ✅
```

**Filtering Out "Veprim Arke" Daily Start Markers**

EasyPOS prints a non-invoice "Veprim Arke" document at day start. This must be ignored:

```javascript
// After OCR completes, before processing
if (ocrResult.text.includes('Veprim Arke') || ocrResult.text.includes('VEPRIM ARKE')) {
    log('⏭️  Skipping "Veprim Arke" daily start marker (not a real invoice)');
    await this.moveToProcessed(jsonPath, pngPath, baseName);
    return;  // Exit without database registration
}
```

**Example Scenarios:**

**Scenario A: Online Order Return**
```
1. Customer: Customer B
2. Order: €99 WD vacuum (status: "Paid")
3. Credit note printed: -€99, -1 unit, "NOTE KREDITI"
4. System:
   - Detects return (negative total + Albanian keywords)
   - Searches storeSales → finds linkedOrderId
   - Updates order: status = "returned"
   - Records in returns collection
   - Returns 1 unit to WD vacuum stock
```

**Scenario B: Walk-in Customer Return**
```
1. Customer: Walk-in Customer
2. Sale: €50 product (stored in storeSales)
3. Credit note printed: -€50, -1 unit
4. System:
   - Detects return (negative total)
   - Searches storeSales by invoice number
   - Finds original sale (in-store, no linkedOrderId)
   - Updates sale: status = "returned"
   - Records in returns collection
   - Returns 1 unit to stock
```

**Scenario C: OCR Invoice Number Failure (Fallback Matching)**
```
1. Customer: Customer B
2. Order: €99 (status: "Paid")
3. Credit note OCR: Invoice "te" (should be "13/2026/ab123cd456")
4. System:
   - Strategy 1 fails (invoice number too short)
   - Strategy 3 fallback:
     * Search orders by clientName="Customer B"
     * Find order with €99 total (matches within €0.01)
     * Order status="Paid" (fulfilled)
     * MATCH FOUND ✅
   - Updates order: status = "returned"
   - Automatic linking without manual intervention
```

**Scenario D: Veprim Arke Daily Start**
```
1. Morning routine: Print "Veprim Arke" document
2. System:
   - OCR detects "Veprim Arke" text
   - Skips all processing
   - Moves to processed folder
   - No database records created ✅
```

**Data Structure: returns Collection**
```javascript
{
  type: "return",
  reason: "Albanian credit note detected: NOTE KREDITI",
  invoiceNumber: "13/2026/ab123cd456",
  invoiceDate: "09/02/2026",
  customerName: "Customer B",
  total: 99,  // Absolute value
  currency: "EUR",
  items: [{
    itemName: "WD 3 V-15/4/20 (YYY) *EU",
    quantity: -1,  // Original negative preserved
    pricePerUnit: 99,
    lineTotal: -99
  }],
  linkedOrderId: "TcTCyedIPXDZdazyUGXW",  // If online order
  linkedSaleId: null,  // If in-store sale (storeSales doc ID)
  wasOnlineOrder: true,
  wasStoreSale: false,
  timestamp: Timestamp
}
```

**Status Flow:**
- **Online Orders:** `Paid / Shipped / Processing` → `returned`
- **Store Sales:** `completed` → `returned`
- **Works from ANY status** - no restrictions on previous state

**Bug History:**

**Feb 9, 2026 - Customer B Test Case:**
1. **Initial Issue:** Credit note not detected as return
   - Root Cause: Negative total extracted as positive (99 instead of -99)
   - Regex pattern: `/TOTAL\s+EUR\s+([0-9,]+\.?\d*)` (missing `-?`)
   
2. **Fix Applied:** Added `-?` to all number extraction patterns
   - Total regex: `/TOTAL\s+EUR\s+(-?[0-9,]+\.?\d*)/`
   - Quantity regex: `/^(-?\d+)\s+cope/`
   - Line total regex: `/\s+(-?[0-9.]+)$/`

3. **Second Issue:** Albanian keywords not recognized
   - Credit note header: "FATURE TATIMORE Korrigjuese - Note Krediti"
   - Added keywords: NOTE KREDITI, KORRIGJUESE, KREDITORE

4. **Third Issue:** Stock return failed
   - `if (quantity <= 0)` rejected negative quantities
   - Added: `const quantity = Math.abs(item.quantity || 0)`

5. **Fourth Issue:** Order not automatically linked
   - Invoice number OCR: "te" (actual: "13/2026/ab123cd456")
   - Implemented Strategy 3: customer name + amount fallback
   - Manual update: Order TcTCyedIPXDZdazyUGXW marked "returned"

**Test Results:**
- ✅ Negative value extraction (test-negative-extraction.js passed all tests)
- ✅ Albanian keyword detection
- ✅ Stock return logic (Math.abs conversion)
- ✅ Fallback matching (customer + amount)
- ✅ Return recorded in returns collection
- ✅ Order marked as "returned"
- ✅ Bidirectional linking (order ↔ return)

**Critical Patterns:**
- **ALWAYS** use `-?` in regex for any numeric field that might be negative
- **ALWAYS** use `Math.abs()` when converting return quantities to stock increments
- **ALWAYS** implement fallback strategies for OCR (invoice numbers can fail)
- **ALWAYS** check for Albanian keywords in multi-language environments

---

### Component 3: Startup Automation

**Location:** `E:\DanfosalApp\DanfosalStartup.bat`

**Purpose:** Automatically starts Print Capture Service and OCR Bridge on Windows startup.

**Complete Startup Script:**
```bat
@echo off
REM Danfosal EasyPOS Auto-Startup Script

set SERVICE_NAME=DanfosEasyPOSCapture
set APP_DIR=E:\DanfosalApp\resources\app
set LOG_DIR=C:\Danfosal\Logs

REM Step 1: Start Print Capture Service
net start "%SERVICE_NAME%" > nul 2>&1

REM Step 2: Start OCR Bridge (hidden mode)
cd /d "%APP_DIR%"
cscript //nologo "%APP_DIR%\start-bridge-hidden.vbs"

REM Step 3: Start Weekly Report Scheduler
cscript //nologo "%APP_DIR%\start-scheduler-hidden.vbs"

echo All services started successfully!
```

**Hidden VBScript Launcher (start-bridge-hidden.vbs):**
```vbscript
' Start Node.js process completely hidden (no console window)
Set WshShell = CreateObject("WScript.Shell")
WshShell.Run "node easypos-ocr-bridge.js", 0, False
Set WshShell = Nothing
```

**Installation Steps:**
1. **Open Windows Startup Folder:**
   - Press `Win + R`
   - Type: `shell:startup`
   - Press Enter

2. **Create Shortcut:**
   - Right-click in Startup folder → New → Shortcut
   - Browse to: `E:\DanfosalApp\DanfosalStartup.bat`
   - Name: "Danfosal EasyPOS"

3. **Verify on Next Boot:**
   ```powershell
   # Check if services are running
   Get-Process node | Where-Object {$_.CommandLine -like "*easypos-ocr-bridge*"}
   
   # View logs
   Get-Content C:\Danfosal\Logs\startup.log -Tail 20
   Get-Content C:\Danfosal\Logs\easypos-ocr-bridge.log -Tail 20
   ```

**Shortcut Location After Setup:**
```
C:\Users\[Username]\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Startup\Danfosal EasyPOS.lnk
```

---

### Data Flow & Storage Logic

**Differentiating Transaction Types:**

1. **Walk-in Customer (EasyPOS):**
   ```javascript
   // Stored in: storeSales collection
   {
     clientName: "Customer C",           // Field name: clientName
     type: "easypos",
     paymentMethod: "unknown",
     notes: "EasyPOS Import - Invoice: 12/2026/ab123cd456",
     easypos: {
       invoiceNumber: "12/2026/ab123cd456",
       invoiceDate: "08/02/2026"
     }
   }
   ```

2. **Online Sale (Instagram/WhatsApp):**
   ```javascript
   // Stored in: onlineOrders collection
   {
     clientName: "Customer D",       // Field name: clientName
     source: "Instagram Chatbot",
     status: "Paid",
     telephone: "0697007230",
     address: "Rr. Tefta Tashko",
     shippingFee: 3.4,
     price: 200,                       // Field name: price (not total)
     items: [...]
   }
   ```

3. **Return Transaction:**
   ```javascript
   // Stored in: returns collection (NEW - Feb 9, 2026)
   {
     type: "return",
     reason: "Albanian credit note detected: NOTE KREDITI",
     invoiceNumber: "13/2026/ab123cd456",
     invoiceDate: "09/02/2026",
     customerName: "Customer B",
     total: 99,                        // Absolute value
     currency: "EUR",
     items: [{
       itemName: "WD 3 V-15/4/20 (YYY) *EU",
       quantity: -1,                   // Negative quantity preserved
       pricePerUnit: 99,
       lineTotal: -99
     }],
     linkedOrderId: "TcTCyedIPXDZdazyUGXW",  // If online order
     linkedSaleId: null,                      // If in-store sale
     wasOnlineOrder: true,
     wasStoreSale: false,
     timestamp: Timestamp
   }
   
   // Original transaction also updated:
   // onlineOrders or storeSales collection
   {
     status: "returned",
     returnedAt: "2026-02-09T11:13:32.842Z",
     returnReason: "Albanian credit note detected",
     returnType: "return",
     cancelledInvoiceNumber: "13/2026/ab123cd456"
   }
   ```

**Critical Field Naming Convention:**
- **storeSales:** Uses `clientName` (not customerName)
- **onlineOrders:** Uses `clientName` AND may use `price` instead of `total`
- **customers:** Uses `name` field

---

## 🏆 CUSTOMER LOYALTY DASHBOARD (February 2026)

### Overview
The Customer Loyalty Dashboard analyzes customer purchase data and displays top customers and products by revenue.

**Location:** `E:\DanfosalApp\resources\app\www\loyalty-dashboard.html`

**Features:**
- Top 10 customers by total revenue
- Top 5 best-selling products (from top 10 customers)
- Revenue summaries (Total, Top 10 contribution, share %)
- Executive PDF report generation

### Data Collection Logic

**Critical Fix (February 8, 2026):**  
The dashboard was querying with `where('customerName', '==', ...)` but sales data uses the field **`clientName`**. This caused zero revenue display.

**Corrected Query Implementation:**
```javascript
async function loadCustomersWithSales() {
    const customersSnapshot = await getDocs(collection(db, 'customers'));
    const customerData = [];

    for (const doc of customersSnapshot.docs) {
        const customer = doc.data();
        const customerName = customer.name; // From customers.name
        
        // CORRECT: Query storeSales using clientName
        const storeSalesQuery = query(
            collection(db, 'storeSales'),
            where('clientName', '==', customerName)  // ✅ clientName
        );
        const storeSalesSnapshot = await getDocs(storeSalesQuery);
        
        let storeSalesTotal = 0;
        const allItems = [];
        
        storeSalesSnapshot.forEach(saleDoc => {
            const sale = saleDoc.data();
            storeSalesTotal += (sale.total || 0);
            if (sale.items) allItems.push(...sale.items);
        });
        
        // CORRECT: Query onlineOrders using clientName
        const onlineOrdersQuery = query(
            collection(db, 'onlineOrders'),
            where('clientName', '==', customerName)  // ✅ clientName
        );
        const onlineOrdersSnapshot = await getDocs(onlineOrdersQuery);
        
        let onlineOrdersTotal = 0;
        
        onlineOrdersSnapshot.forEach(orderDoc => {
            const order = orderDoc.data();
            // CORRECT: Check both 'total' and 'price' fields
            onlineOrdersTotal += (order.total || order.price || 0);  // ✅
            if (order.items) allItems.push(...order.items);
        });
        
        const totalSpend = storeSalesTotal + onlineOrdersTotal;
        const totalTransactions = storeSalesSnapshot.size + onlineOrdersSnapshot.size;
        
        customerData.push({
            id: customerId,
            name: customerName,
            invoiceCount: (customer.invoiceHistory || []).length,
            totalSpend,
            storeSalesTotal,
            onlineOrdersTotal,
            totalTransactions,
            allItems
        });
    }

    return customerData;
}
```

**Top Customers Identification:**
```javascript
function identifyTopCustomers(customers) {
    // Sort by total spend (descending)
    return customers
        .filter(c => c.totalSpend > 0)
        .sort((a, b) => b.totalSpend - a.totalSpend)
        .slice(0, 10); // Top 10
}
```

**Top Products Analysis:**
```javascript
function analyzeTopProducts(topCustomers) {
    const productRevenue = new Map();
    
    topCustomers.forEach(customer => {
        customer.allItems.forEach(item => {
            const productName = item.name || item.product;
            const revenue = (item.price || 0) * (item.quantity || 0);
            
            if (productRevenue.has(productName)) {
                const existing = productRevenue.get(productName);
                existing.revenue += revenue;
                existing.quantity += (item.quantity || 0);
            } else {
                productRevenue.set(productName, {
                    name: productName,
                    revenue: revenue,
                    quantity: item.quantity || 0
                });
            }
        });
    });
    
    return Array.from(productRevenue.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5); // Top 5 products
}
```

**PDF Report Generation:**
Uses Puppeteer (server-side) via `export-pdf.js`:
```javascript
// Trigger from dashboard
document.getElementById('exportPdfBtn').onclick = async () => {
    const response = await fetch('http://localhost:3000/export-report', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            topCustomers: topCustomers,
            topProducts: topProducts,
            totalRevenue: totalRevenue
        })
    });
    
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    window.open(url);
};
```

**PDF Export Location:** `E:\DanfosalApp\resources\app\exports\`

---

## 🔨 BUILD & DEPLOYMENT PROCESSES

### Android APK Build (Complete Process)

**Prerequisites:**
- Android SDK Build Tools 34.0.0
- Capacitor 6.1.2
- Gradle 8.x
- Java JDK 17 (Microsoft Build)
- Keystore: `my-release-key.keystore`

**Step-by-Step Build:**

```powershell
# 1. Navigate to app directory
cd E:\DanfosalApp\resources\app

# 2. Sync Capacitor (copy www/ files to Android project)
npx cap sync android --inline

# Output should show:
# ✔ Copying web assets from www to android\app\src\main\assets\public
# ✔ copy android
# ✔ update android
# [info] Sync finished in X.XXs

# 3. Build unsigned APK
cd android
.\gradlew.bat assembleRelease

# Output should show:
# BUILD SUCCESSFUL in XXs
# APK location: app\build\outputs\apk\release\app-release-unsigned.apk

# 4. Set Java environment
cd ..
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-17.0.17.10-hotspot"

# 5. Align APK (optimize for faster loading)
$UnsignedApk = "android\app\build\outputs\apk\release\app-release-unsigned.apk"
$AlignedApk = "android\app\build\outputs\apk\release\app-release-aligned.apk"
$SignedApk = "android\app\build\outputs\apk\release\app-release-signed.apk"

& "android-sdk\build-tools\34.0.0\zipalign.exe" -v -p 4 $UnsignedApk $AlignedApk

# Output should show:
# Verification succesful

# 6. Sign APK with keystore
& "android-sdk\build-tools\34.0.0\apksigner.bat" sign `
    --ks my-release-key.keystore `
    --ks-key-alias "my-key-alias" `
    --ks-pass env:DANFOSAL_KEYSTORE_PASS `   # the password is never written down here (Finding #88)
    --key-pass env:DANFOSAL_KEYSTORE_PASS `
    --out $SignedApk `
    $AlignedApk

# 7. Verify signature
& "android-sdk\build-tools\34.0.0\apksigner.bat" verify --verbose $SignedApk

# Output should show:
# Verified using v1 scheme (JAR signing): true
# Verified using v2 scheme (APK Signature Scheme v2): true
# Verified using v3 scheme (APK Signature Scheme v3): true

# 8. Copy to deployment location with timestamp
$timestamp = Get-Date -Format "yyyy-MM-dd_HHmm"
$FinalApk = "E:\DanfosalApp\Danfosal-App-v1.4.0-$timestamp.apk"
Copy-Item $SignedApk $FinalApk

# Final APK: E:\DanfosalApp\Danfosal-App-v1.4.0-2026-02-08_1921.apk
# Size: ~3.33 MB
```

**Version Configuration (android/app/build.gradle):**
```gradle
android {
    namespace = "com.danfosal.app"
    compileSdk = 34
    
    defaultConfig {
        applicationId = "com.danfosal.app"
        minSdk = 22
        targetSdk = 34
        versionCode = 14              // Increment for each release
        versionName = "1.4.0"         // Semantic version
    }
}
```

**Critical Notes:**
- `versionCode` MUST increment for each update (or installation fails)
- `versionName` is display version (e.g., "1.4.0")
- APK must be signed with same keystore for updates to work
- Keystore password: not written in this repository (it is public). The owner keeps it; `scripts/android/sign-android-app.ps1` asks for it (Finding #88).

---

### Windows Desktop Installer Build

**Prerequisites:**
- Electron 37.10.3
- Electron Builder 24.13.3
- Node.js 18+

**Build Process:**

```powershell
# 1. Navigate to app directory
cd E:\DanfosalApp\resources\app

# 2. Build Windows installer
npm run dist

# This runs: electron-builder --win

# Output:
# • electron-builder  version=24.13.3
# • loaded configuration  file=package.json ("build" field)
# • rebuilding native dependencies (better-sqlite3, canvas, classic-level)
# • packaging platform=win32 arch=x64 electron=37.10.3
# • building target=nsis file=dist\Danfosal App Setup 1.4.0.exe
#
# Build time: ~2-3 minutes
# Output: dist\Danfosal App Setup 1.4.0.exe
# Size: ~522 MB

# 3. Installer is ready at:
E:\DanfosalApp\resources\app\dist\Danfosal App Setup 1.4.0.exe
```

**Package.json Configuration:**
```json
{
  "name": "danfosal-app",
  "version": "1.4.0",
  "main": "main.js",
  "build": {
    "appId": "com.danfosal.app",
    "productName": "Danfosal App",
    "win": {
      "target": "nsis",
      "icon": "assets/icon.ico"
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true,
      "createDesktopShortcut": true,
      "createStartMenuShortcut": true
    },
    "files": [
      "**/*",
      "!android/**",
      "!android-sdk/**",
      "!downloads/**"
    ]
  }
}
```

**Installation & Update:**
```powershell
# 1. Uninstall old version (if exists)
$uninstaller = "C:\Users\User\AppData\Local\Programs\Danfosal App\Uninstall Danfosal App.exe"
if (Test-Path $uninstaller) {
    Start-Process -FilePath $uninstaller -ArgumentList "/S" -Wait
}

# 2. Install new version (silent install)
Start-Process -FilePath "E:\DanfosalApp\resources\app\dist\Danfosal App Setup 1.4.0.exe" `
              -ArgumentList "/S" -Wait

# 3. Installed location:
# C:\Users\User\AppData\Local\Programs\Danfosal App\Danfosal App.exe

# 4. Start Menu shortcut:
# C:\Users\User\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Danfosal App.lnk
```

**Cache Clearing (when testing updates):**
```powershell
# Clear Electron cache before testing
Remove-Item -Path "$env:APPDATA\danfosal-app" -Recurse -Force -ErrorAction SilentlyContinue

# Kill any running processes
Get-Process | Where-Object {$_.ProcessName -match "Danfosal"} | Stop-Process -Force
```

---

## 📊 DATA COLLECTION SUMMARY

### Collections Overview

| Collection | Purpose | Key Fields | Source |
|------------|---------|------------|--------|
| **storeSales** | In-store & EasyPOS sales | clientName, total, items[], type, easypos.invoiceNumber | EasyPOS Bridge, Manual entry |
| **onlineOrders** | Instagram/WhatsApp orders | clientName, price/total, source, status, telephone | External Instagram app |
| **customers** | Customer master data | name, invoiceHistory[], lastInvoiceDate | Auto-created from sales |
| **products** | Product catalog | name, price, cost, stock | Manual entry |
| **instore_sales** | Newer invoice format | customer.name, total_eur, items[], invoice_no | Manual entry (newer) |
| **warrantyCards** | Shared issued certificates and repair-history records | saleId, saleType, customerName, items[].sourceItemIndex, certNo, warrantyUntil, purchaseDate, repairs[] | Main app + Danfos Garanci |
| **serviceTickets** | Shared warranty/service requests | linkedSaleId, linkedItemIndex, warrantyCardId, warrantyCardItemIndex, status, timeline[], scheduledAt, promisedBy, parts[], repairCosts, intake | Main app + Danfos Garanci; additions in Finding #19 |
| **serviceTickets/{id}/photos** | Intake photos loaded on demand | name, dataUrl (compressed JPEG), createdAt | Danfos Garanci |
| **counters** | Yearly certificate/claim sequences | year, seq | Danfos Garanci transactions |

### Field Name Mapping (CRITICAL)

**Sales Data → Customer Linking:**
- `storeSales.clientName` → `customers.name`
- `onlineOrders.clientName` → `customers.name`
- `instore_sales.customer.name` → `customers.name`

**Revenue Fields:**
- `storeSales.total` - Always use this field
- `onlineOrders.total` OR `onlineOrders.price` - Must check both
- `instore_sales.total_eur` - Newer invoices

**Transaction Type Identification:**
```javascript
// Walk-in (EasyPOS)
if (doc.type === 'easypos' && doc.easypos) {
    return 'EasyPOS Invoice';
}

// Online Order
if (doc.source === 'Instagram Chatbot' || doc.telephone) {
    return 'Online Order';
}

// Return
if (doc.isReturn === true || doc.total < 0) {
    return 'Return Transaction';
}

// Manual Store Sale
return 'Store Sale';
```

---

## 🏁 CONCLUSION

Danfosal App is a **well-designed internal workflow tool** that successfully automates data entry and provides business intelligence for a retail operation. The architecture (unified codebase, multi-platform, OCR integration) is appropriate for its intended use case.

**Key Strengths:**
- ✅ Speed-optimized workflows (OCR auto-save, AI features)
- ✅ Multi-platform accessibility (Desktop/Mobile/Web)
- ✅ Instagram integration for external order ingestion
- ✅ Functional business intelligence dashboard

**Previous Critical Issues - MOSTLY RESOLVED:**
- ✅ Public database secured with authentication
- ✅ Repository bloat cleaned (~3.25GB freed)
- ❌ Daily backups: script exists but is **not actually scheduled** (corrected Aug 24, 2026 — see Finding #4)
- ✅ Documentation organized (43 files structured)
- ✅ Admin credential no longer bundled into Windows installer (Aug 24, 2026 — see Finding #5)
- ✅ Version numbers synced across build files (Aug 24, 2026 — see Finding #6)

**Current Status:**
1. ✅ **Security fix deployed** - Authentication required for all data access
2. ✅ **Repository cleanup completed** - 3.25GB removed, 43 docs organized
3. ⚠️ **Backups NOT automated** - script exists, register the scheduled task (Finding #4) before relying on it
4. ✅ **Production-ready for its actual scope** - confirmed Aug 24, 2026: personal, single-user, internal business-intelligence tool, not fiscal software (see banner at top of this file)

This app does NOT need:
- Integer math refactoring (estimates are fine — confirmed not fiscal, Aug 24, 2026)
- OCR validation layers (workflow speed is priority)
- Framework migration (adds complexity without benefit)
- Multi-tenant architecture / RBAC (confirmed single-operator use, Aug 24, 2026)

**Final Assessment:** A pragmatic, functional tool that serves its business purpose well. Security, performance, and organizational issues have been resolved except for the backup scheduling gap above. **Grade: A-** (would be A once Finding #4 is actually registered in Task Scheduler)

---

**Manifest Version:** 4.4 (EasyPOS Capture Quality — Reprints, Names, Serials, Stock)  
**Last Updated:** September 14, 2026  
**Status:** ✅ Reprints no longer double-count; customer names no longer carry the "Emri" label; SHËNIME serial numbers captured and attached to the machine; EasyPOS sales now link to real products and deduct stock — ⚠️ EasyPOS itself issues duplicate invoice numbers (vendor-side), stock deduction is not retroactive, Finding #4 backups still unscheduled  
**Next Review:** Whenever the next work session touches either app.  

**Major Updates in v4.4 (September 14, 2026):**
- 🔧 **Reprint guard rewritten** — the old one only checked `customers.invoiceHistory`, which walk-in sales never populate, so every walk-in reprint created a second sale (all 7 production duplicates were walk-ins). Now matches on invoice number **plus** date, total and items — deliberately *not* number alone, because EasyPOS genuinely reuses invoice numbers for different sales and a number-only guard would discard real ones. Full details in **Finding #21a**.
- 🔧 **OCR capture fixes**: the Albanian label no longer leaks into customer names ("Emr <name>"), and hand-written `S/N` serials are now read from the SHËNIME box (OCR renders them as `SIN:`) and attached to the machine rather than the accessories — feeding the warranty records.
- 🔧 **Sales now touch inventory**: items are matched to the real product catalogue (real `productId`, `code`, `cost`) and stock is deducted. Previously stock only ever moved on returns.
- 🧹 **2 genuine duplicate sales deleted**; the 5 EasyPOS number-collisions left intact as real sales.
- ✅ **Historical stock drift corrected**: 103 products / 573 units deducted, with a full backup and a re-run guard. 8 products were deliberately skipped because the correction would drive them negative — those need a physical count. Product matching also made typo-tolerant (unmatched receipt names 37 → 13), with a digit guard so `SC2` can never be matched to `SC 3`. Full details in **Finding #21**.

**Manifest Version:** 4.3 (EasyPOS Pipeline Recovery)  
**Last Updated:** September 14, 2026  
**Status:** ✅ EasyPOS OCR bridge restored after a silent 4-day outage; a silent 30-minute watchdog task now self-heals it; weekly reports removed; Startup shortcuts pruned to one — ⚠️ Finding #4 backups still unscheduled  
**Next Review:** Whenever the next work session touches either app.  

**Major Updates in v4.3 (September 14, 2026):**
- 🔧 **Root-caused why EasyPOS invoices stopped reaching the app**: the OCR bridge had been dead since Sept 10 and `DanfosalStartup.bat`'s "already running" guard matched *any* `node.exe`, so every startup skipped restarting it. Fixed the detection (bridge and scheduler), the redirection-unsafe `timeout` waits, and a parse-time `%ERRORLEVEL%` bug that made the log contradict itself. Full details in **Finding #20**.
- ✅ **Backlog recovered**: two invoices imported; one receipt correctly skipped as a cash-drawer marker; invoice numbering verified contiguous, so nothing was lost during the outage.
- ✅ **Silent 30-minute watchdog** (`Danfosal EasyPOS Watchdog` scheduled task → `run-startup-hidden.vbs`) — verified by killing the bridge and watching the task bring it back, with no window shown, no duplicates and no lingering processes.
- ✅ **Weekly reports removed** at the owner's request (processes stopped, startup step deleted; scripts left on disk unused).
- ✅ **Startup shortcuts pruned 3 → 1** and the survivor made silent; the removed `start-easypos-pipeline.ps1` shortcut was found to spawn a never-closing PowerShell window *and* an unguarded second bridge.

**Manifest Version:** 4.2 (Danfos Garanci 1.1.0 — Dark/3D Service Workspace)  
**Last Updated:** September 14, 2026 (documentation; release installed September 13)  
**Status:** ✅ Approved redesign and custom logo implemented; service features tested; installer rebuilt, reinstalled and opened. Main Danfosal app remains at 1.4.1.  
**Next Review:** Whenever the next work session touches either app. Finding #4 was not re-audited or resolved by this release.  

**Major Updates in v4.2 (September 13, 2026):**
- Dark workspace with persistent appearance settings, layered 3D effects, reduced-motion support, bundled fonts and custom shield icon across the installed app and Windows shortcuts.
- Live attention dashboard, repair board, machine passports, date/technician scheduling, parts tracking, intake photos and repair-cost/supplier summaries; existing issue/claim/reliability/renewal flows retained.
- Exact machine/certificate item links, including manual machines without serial numbers; reviewed transactional corrections, conflict checks and deduplicated completion history.
- Garanci **1.1.0** rebuilt and reinstalled successfully; packaged source verified byte for byte; mock-data writes and read-only live checks passed. See **Finding #19** for source paths, schema, operational limits, test commands, installer hash and backups.

**Manifest Version:** 4.1 (Shared Ticket Timeline Fix)  
**Last Updated:** August 26, 2026  
**Status:** ✅ `service-tickets.html` now writes to the same `timeline` field Garanci reads — status changes and technician notes made from this app finally show up in Garanci's "Ecuria e kërkesës" — ⚠️ backups still need scheduling (Finding #4)  
**Next Review:** Whenever the next work session touches this app  

**Major Updates in v4.1 (Aug 26, 2026):**
- ✅ **Fixed a real cross-app gap the owner hit and reported with screenshots**: editing a ticket's status/notes from this app never wrote to `serviceTickets.timeline`, so Garanci's claim-detail timeline stayed permanently empty no matter how much activity actually happened. Full details in Finding #18 — confirmed via direct Firestore read that a real in-use ticket had no `timeline` field at all before the fix, confirmed after the fix that both a status change and a note now log as separate timestamped entries visible in both apps.

**Manifest Version:** 4.0 (Customer Warranty View + Rising Supplier Costs)  
**Last Updated:** August 25, 2026  
**Status:** ✅ Warranty/claims now visible on a customer's profile in this app; new Rising Supplier Costs report in Advanced Analytics — ⚠️ backups still need scheduling (Finding #4)  
**Next Review:** Whenever the next work session touches this app  

**Major Updates in v4.0 (Aug 25, 2026):**
- ✅ **`customer-portal.html` now shows a customer's warranty cards and service claims** directly on their profile — previously only visible in the separate Garanci app. Full details in Finding #17a.
- ✅ **New "Rising Supplier Costs" report in `advanced-analytics.html`**, using each product's existing restock (`batches`) history. Caught and fixed a real bug before it shipped: opening-balance placeholder entries (`cost: 0`) were producing fake "+100%" flags on 7 products; excluding non-purchase batches dropped that to one genuine signal. Full details in Finding #17b — also surfaced what looks like an unrelated, pre-existing OCR duplicate-scan data-quality issue worth the owner's own look.

**Manifest Version:** 3.9 (Garanci Analytics: Reliability, Renewals, Similar Claims)  
**Last Updated:** August 25, 2026  
**Status:** ✅ Product reliability report, renewal outreach queue, and similar-claim matching built and verified live in Danfos Garanci — ⚠️ backups still need scheduling (Finding #4)  
**Next Review:** Whenever the next work session touches this app  

**Major Updates in v3.9 (Aug 25, 2026):**
- ✅ **New `WarrantyApp/www/analytics.html`** — product defect-rate report (cross-references sales volume against claim counts, flags products with an above-average claim rate) and a renewal outreach queue (customers whose warranty expires within 30 days, with a "contacted" tracking button). Full details in Finding #16.
- ✅ **Similar-past-claims matching** — dependency-free text-similarity scorer surfaces past claims with overlapping defect descriptions, live while filing a new claim and statically on a claim's detail page. Caught and fixed a real false-positive during testing (a too-common word inflating unrelated matches) before it shipped. Full details in Finding #16c.
- ✅ **Fixed two home-screen KPI tiles that were never actually clickable** despite the original design intent — "Kërkesa në pritje" and "Skadojnë këtë muaj" now link out.

**Manifest Version:** 3.8 (Dead-Page Cleanup)  
**Last Updated:** August 25, 2026  
**Status:** ✅ `orders_online.html`/`index-simple.html` deleted, 3 live references repointed to the real `online-orders.html` first — ⚠️ backups still need scheduling (Finding #4)  
**Next Review:** Whenever the next work session touches this app  

**Major Updates in v3.8 (Aug 25, 2026):**
- ✅ **Deleted the two confirmed-dead pages** flagged since Finding #10. Turned out the earlier "dead, unreferenced" call on `orders_online.html` was itself wrong — it was live behind three real code paths (`index.html`'s Alt+O shortcut, `ai-chatbot.js`'s warranty-navigation flow, `ai-agent.js`'s intent router). Fixed all three to point to `online-orders.html` (and ported over a `pendingWarrantyOrder` handler `online-orders.html` was missing) before deleting anything. `index-simple.html` really was fully unreferenced. See Finding #12a's correction note for the full story.

**Manifest Version:** 3.7 (Danfos Garanci — Standalone Warranty App)  
**Last Updated:** August 25, 2026  
**Status:** ✅ New sibling app for warranty issuing/claims built and verified live, sharing `warrantyCards`/`serviceTickets` with this app; Firebase Hosting redeployed and confirmed current — ⚠️ backups still need scheduling (Finding #4)  
**Next Review:** Whenever the next work session touches this app  

**Major Updates in v3.7 (Aug 25, 2026):**
- ✅ **New standalone app, `WarrantyApp/` (Danfos Garanci)**, for sales staff to issue warranty certificates and register/track claims — own installer, same Firebase backend. `serviceTickets` and `warrantyCards` are genuinely shared between the two apps (a claim filed in Garanci shows up in this app's Service & Repair Tickets page and vice versa). Full details in Finding #15. Verified live end-to-end: issue → print-page render → claim → cross-app visibility → approve, using disposable test data throughout.
- ✅ **Firebase Hosting redeployed** (`firebase deploy --only hosting`) — was stale (missing Finding #14c's repair-history feature), now confirmed serving current `www/`. Owner's cached CLI login had also silently expired (`firebase login` claimed success while token refresh 401'd); fixed with `firebase login --reauth`. This should become a standing step alongside "rebuild installer" whenever `www/` changes, since the new Garanci app depends on the hosted copy for its print/profile links.
- ✅ [service-tickets.html](www/service-tickets.html) patched (additive) to show priority/mode/claim-number pills and recognize the new `rejected` status.

**Major Updates in v3.6 (Aug 25, 2026):**
- ✅ **"Update Profile" buttons on the service ticket form** — typing a phone or serial number that differs from what's on file now shows an inline button to save it back to the customer profile / original order (and syncs the warranty card for serials). Covers the common case the owner flagged: most historical machines have no serial or phone on record. Full details in Finding #14e. Verified live with two fake customers (existing profile + brand-new profile), all test data cleaned up afterward.
- ✅ **Installer rebuilt** to include this on top of Finding #14.

**Major Updates in v3.5 (Aug 24, 2026):**
- ✅ **Edit Order → serial number → auto warranty card.** `customer-portal.html`'s order edit modal now captures a serial number per item and upserts a matching `warrantyCards` record — the missing piece for handling warranty claims on any of the (many) orders that predate today's warranty-card feature. Full details in Finding #13a. Verified with a full live create → edit → save → verify → re-save (no dupe) → search → delete cycle.
- ✅ **NSIS "app cannot be closed" root cause found and fixed** (not just worked around). Traced to a fragile `cmd.exe | find` process check in electron-builder's stock template; replaced with the more reliable `nsProcess` check via the documented `customCheckAppRunning` override. Full details in Finding #13b. Compiles clean; behavior itself unverifiable without an actual install run.
- ✅ **Installer rebuilt twice this session** to pick up first the three new features, then this order-edit warranty sync on top — final `dist/Danfosal App Setup 1.4.1.exe` includes everything through Finding #13.
- 📝 Confirmed with the owner: `orders_online.html` and `index-simple.html` are to be deleted — noted for next session, not yet actioned.

**Major Updates in v3.4 (Aug 24, 2026):**
- ✅ **Warranty cards now persist**, with serial numbers, instead of only ever being printed once and forgotten. New `warrantyCards` collection, new `warranty-cards-list.html` history/reprint page. Full details in Finding #12a. Found and noted in passing: `orders_online.html` is dead/unreferenced (real page is `online-orders.html`).
- ✅ **Global search added (Ctrl+K / Cmd+K)** — the `⌘K` hint that was already visible in the UI was fake; it now does something. Searches pages, live products, live customers, and deep-links to debtors/creditors. Full details in Finding #12b. Required adding the Material Symbols font to 9 more pages that never had it.
- ✅ **New service & repair ticket tracker** (`service-tickets.html`, `serviceTickets` collection) — track equipment sent in for repair with status workflow (Received → In Progress → Waiting for Parts → Completed/Cancelled). Full details in Finding #12c.
- ✅ **Zero regressions to protected components** — scanners, black-box OCR files, and the AI Chatbot were not modified by any of the above; verified via live testing after each change.

**Major Updates in v3.3 (Aug 24, 2026):**
- ✅ **Full UI/UX audit conducted**, findings and fixes logged as Finding #10 above. Highlights: Tailwind CDN replaced with 7 locally-compiled builds (one per distinct page theme, since 6 pages turned out to have conflicting color palettes under identical class names — merging them into one config would have silently repainted most pages wrong); Material icon fonts unified from 4 fragmented systems down to consistent use of Material Symbols Outlined across ~150 converted instances; Products/Customer Portal back-button bug fixed; low-stock badge now honors per-product `minStock`; new "Recently Visited" dashboard widget added.
- ✅ **Verified zero regression to protected components**, as explicitly instructed: `invoice-ocr.js`, `fiscal-invoice-scanner.js`, `store-invoice-scanner.js`, all four scanner-flavored pages, the barcode-scan feature in `notes.html`, and the AI Chatbot (confirmed FontAwesome dependency is real and load-bearing, not dead code — almost removed it before checking).
- ✅ **New Windows installer built and verified live**: `dist/Danfosal App Setup 1.4.1.exe` (rebuilt Aug 24, 2026 — same version number as before since these were fixes, not features; distinguish by file date). Confirmed working via the actual installed app's DevTools console: no Tailwind CDN warning, icons render correctly, AI Chatbot and Fiscal Scanner both initialize successfully.
- 📝 **New Finding #11**: electron-builder's NSIS installer showed a false-positive "app cannot be closed" error during upgrade-in-place, even with zero related processes running and the target file confirmed unlocked by direct test. Workaround: uninstall the old version first, then do a clean install. Also surfaced (unrelated, not fixed): `weekly-report-scheduler.js` was found running as two duplicate instances.

**Major Updates in v3.2 (Aug 24, 2026):**
- ✅ **Confirmed app scope with owner:** personal, single-user, internal business-intelligence tool, on the owner's own PC and phone only — not distributed, not connected to Albania's e-Fiscalization/tax system (that's a separate app linked to EasyPOS). This locks in the framing already used by v3.0/3.1 and formally supersedes `docs/archive/GOLDEN_MANIFEST_v1.md`'s fiscal-compliance risk framing for float-money and OCR validation.
- ✅ **Removed `serviceAccountKey.json` from the Windows installer** (`package.json` → `build.extraResources`). Verified via code search that the packaged Electron app never reads this file — only the standalone OCR bridge and maintenance scripts need it, straight off disk. See Finding #5.
- ✅ **Synced version numbers** across `package.json`, `android/app/build.gradle` (`versionName`), and the unused `desktop-package.json` — all now `1.4.1`. `versionCode` (14) left alone for the next real Android build. See Finding #6.
- ⚠️ **Corrected a false "COMPLETED" claim:** daily Firestore backups were marked resolved in earlier revisions of this manifest because the script existed — but `schtasks /query` on Aug 24, 2026 found no scheduled task registered anywhere. The script has likely never run automatically. See Finding #4 (now reopened) — do not mark backup findings "done" based on a script's existence again; verify the scheduled task itself.
- 🧹 **Archived completed/superseded planning docs** to `docs/archive/`: `GOLDEN_MANIFEST_v3.0_UPDATE_SUMMARY.txt`, `IMPLEMENTATION_MANIFEST_CODE.md`, `VS_AGENT_EXECUTION_MANIFEST.md` (the EasyPOS print-capture tool they spec'd is already built at `tools/easypos-print-capture/`).
- 🧹 Cleaned up stale diagram/table content left over from earlier revisions (architecture diagram still showed deleted `java/jdk-*` folders and a "NO SECURITY" edge on Firestore despite the text elsewhere saying both were fixed; the backend services tech-stack table still said "Public read/write").
- 📝 Logged a new open, low-priority finding (#9) for repo clutter: one-off customer-named scripts, a stray duplicate APK in the repo root, and a hardcoded keystore password. Not fixed — not worth the risk/effort tradeoff right now, but worth knowing about.

**Major Updates in v3.1 (Apr 16, 2026):**
- ✅ Created missing `receipt-listener.js` (IPC bridge listener for EasyPOS events)
- ✅ Added PDF.js library to `index.html` (fixes AI Chatbot PDF processing)
- ✅ Removed `openDevTools()` from `main.js` (production cleanup)

**Major Updates in v3.0 (Feb 8-9, 2026):**
- ✅ EasyPOS OCR Bridge System fully documented (architecture, code, setup)
- ✅ Online Order Matching Logic fully documented (prevents duplicate sales)
- ✅ Customer Loyalty Dashboard implementation detailed
- ✅ Build processes (APK + Windows) with complete commands
- ✅ Startup automation configuration documented
- ✅ Data collection & storage logic clarified (walk-in vs online vs returns)
- ✅ Critical field naming fixes documented (customerName → clientName in loyalty-dashboard.html Feb 8, easypos-ocr-bridge.js Feb 9)
- ✅ Online order statuses expanded ('Ordered' added to matching criteria Feb 9)

**END OF GOLDEN MANIFEST**
