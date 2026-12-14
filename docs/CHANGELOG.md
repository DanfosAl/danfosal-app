#  CHANGELOG - Danfosal App

**Project:** Danfosal Business Intelligence App  
**Version:** 1.4.26  
**Last Updated:** December 14, 2026

---

## [Released] - 2026-12-14 - Online orders show their margin and count in profit; a warranty card's buyer names the sale (version 1.4.26)

Full details are in GOLDEN_MANIFEST.md, Findings #102 and #103. The till sale of 14 Dec 15:32 was given its card's buyer the same day (record in dataFixes/warranty-card-name-0041-2026-12-14).

### Fixed
- Online orders that never went through the till have a margin (on their goods, the delivery fee left out) in All sales and the order panel, and count in gross profit and margin everywhere: Insights, Today, the dashboard pages
- A warranty card written for a sale with no name puts the buyer's name on the sale, and the buyer becomes a customer if they weren't one

## [Released] - 2026-12-14 - Courier fee: what delivery costs, by town and weight (version 1.4.25, Danfosal + Danfos HQ)

Full details are in GOLDEN_MANIFEST.md, Finding #101. The courier's price list and 55 Kärcher packed weights were saved the same day (record in dataFixes/courier-fee-setup-2026-12-14).

### Added
- Sell › Courier fee: choose what goes in the parcel and where it goes; the fee in Lek and euros, how it was reached, and "Copy for the customer". Places are found the way people write them (Durrësi, Shkodra, Korça)
- The online order form works out the courier fee for its items and address, with "Use as shipping fee"
- A product's packed weight and courier box size (Stock › a product, or typed once in the calculator, and kept)
- Danfos HQ: a "Courier fee" button in the top bar opens the calculator in a side panel

## [Released] - 2026-12-14 - A warranty card made in Danfosal prints its catalogue number (version 1.4.24)

Full details are in GOLDEN_MANIFEST.md, Finding #100.

## [Released] - 2026-12-14 - Customs of the November Kärcher delivery added to its cost; Purchases shares duty by customs code

Full details are in GOLDEN_MANIFEST.md, Finding #99. The data was fixed the same day (backup in dataFixes); the Purchases screen change is in version 1.4.23.

## [Released] - 2026-12-14 - A machine sold with a warranty card before its EasyPOS receipt is recorded as a sale (version 1.4.22, Garanci 1.3.0)

Full details are in GOLDEN_MANIFEST.md, Finding #98. The old cards were linked or recorded the same day (backup in dataFixes/warranty-sales-2026-12-14).

### Added
- Danfos Garanci: issuing a card without a receipt from the list records the sale too. Each machine gets a price box, filled in with the shop price (in Lek for products priced in Lek). The machines leave stock, and the sale waits for its EasyPOS receipt. If the receipt number typed on the card is already in Danfosal, the card goes with that sale instead. Untick "Regjistro shitjen në Danfosal" for the card alone
- Danfosal App: when that receipt is printed, it becomes the same sale by itself: serials, certificate, the day it was sold, and stock taken twice given back once. When more than one receipt could be it, or the receipt is in someone else's name, Sales and Today ask ("Same sale" / "Not the same")

---

## [Live] - 2026-12-14 - The morning website sync waits for the internet after the PC wakes (no app release)

Full details are in GOLDEN_MANIFEST.md, Finding #97.

### Fixed
- On 11 Dec the website sync started before the internet was back after the PC woke, failed, and nothing tried again that day. The scheduled run now waits up to 20 minutes for the internet, and if the internet drops during the run it tries again (at most 3 tries)

---

## [Live] - 2026-12-05 - Till receipts in Lek are counted at the day's rate (EasyPOS bridge, no app release)

Full details are in GOLDEN_MANIFEST.md, Finding #96.

### Fixed
- A till receipt written in Lek was counted in euros at a fixed 95.5 instead of the day's Bank of Albania rate, so the sale showed about 6% too few euros. The bridge now uses the rate the app keeps in settings/exchangeRate and stores the Lek amount, the rate and where it came from on the sale

---

## [Released] - 2026-12-04 - Update test: no changes to the app (version 1.4.21)

A release with nothing changed, to see the PC and the phone on 1.4.20 update themselves (GOLDEN_MANIFEST.md, Finding #95). Not installed on the shop PC by the release script (--skip-install), so its app has to fetch it on its own.

---

## [Released] - 2026-12-04 - Desktop and phone updates install again, and every device reports them (version 1.4.20)

Full details are in GOLDEN_MANIFEST.md, Finding #95.

### Fixed
- Desktop app: updates were downloaded and then refused because the installer isn't code-signed, so no PC ever updated itself; they install now. Each PC installs this version once by hand, then it updates itself. What the updater does is kept in update-log.txt in the app's data folder
- Settings › Check for updates on a phone: a failed check says why

### Added
- Every phone and PC writes its update status (version running, newest version, status, any error) to Firestore appDevices, so a device that stops updating shows up

---

## [Released] - 2026-12-04 - An order line follows its product after a rename (version 1.4.19)

Full details are in GOLDEN_MANIFEST.md, Finding #94.

### Fixed
- Stock › Order list and Receive delivery: an order line is matched to the product it was ordered for (then by Kärcher code, then by name), so a product renamed after ordering no longer leaves its line "waiting" after the delivery is booked

---

## [Released] - 2026-12-04 - Scanned delivery papers are read; a part payment against an order counts once

Full details are in GOLDEN_MANIFEST.md, Finding #93.

### Fixed
- Check Downloads now / the weekly sweep: scans saved in layers (text as a sharp black-and-white layer over a faint grey picture, as the customs agency's scanner does) were "not recognisable" and stayed in Downloads; they are read and filed now (Kärcher papers, customs and export papers, including Croatian export declarations)
- Stock › Purchases: a part payment against an order that Kärcher invoiced in two or more parts made every invoice look paid; the payment is now used up once across the order's invoices, oldest first, and what is still open shows on the right invoice and in the Kärcher account
- Receive delivery from Purchases: a part-paid invoice adds only what is still open to You owe (it added the whole invoice), due on the date the invoice's own terms give ("30 days netto") instead of today

---

## [Released] - 2026-12-04 - Service › Leases: daily machine rental with a printed A4 agreement (version 1.4.17)

Full details are in GOLDEN_MANIFEST.md, Finding #92. The same screens are in Danfos Garanci 1.2.0 (Qiraja).

### Added
- Service › Leases: rental machines (fleet list with serial number, daily price, deposit, replacement value, accessories); a lease for a private person or a company (NIPT, with the signer's own name, personal number and ID, and the signer as personal guarantor); machine, condition, accessories, days, rent paid now and a deposit that goes back on return; ID card and machine photos, taken with the phone's camera on the phone app
- The agreement in Albanian on A4 with the Danfos logo: parties, machine, period and money (amounts also in words), 17 articles under the Civil Code, signatures and initials on every page, separate approval of the heavy clauses, the guarantor's declaration for companies, the handover and return protocols with photos. Printed from the app; on the PC also saved as a PDF in Danfos Papers\Reports\Leases
- Hand over, one more day, payments, machine returned (late days counted per started day after 1 h grace, unused full days refunded, missing accessories, damage, cleaning), settle with the deposit, and the signed pages photographed back into the lease. ID photos are deleted by themselves 6 months after a lease is settled (kept while it is disputed)

---

## [Released] - 2026-11-30 - Service › Find the sale; prices in Lek; the website's stock status and Lek prices set from the shop (version 1.4.14)

Full details are in GOLDEN_MANIFEST.md, Findings #89 and #90.

### Added
- Service › Find the sale: when a machine comes back, one search by receipt number, phone, model ("sc3"), serial number, name or date finds the sale - who, when, which receipt, in warranty until when (the card's date, else 12 months from the sale), its card and repairs. A serial from a Kärcher invoice shows that product's sales from its delivery on. "Start repair" opens New repair filled in and linked to that sale. Machines only by default (bags, filters and detergents with Everything)
- Prices in Lek: a product's price can be typed in Lek (€ / L in the product); the app counts it in euros at the day's official rate (Bank of Albania), recounted every morning; the catalogue and the EasyPOS price list show the Lek price; Stock › Prices, a delivery and a website price keep a Lek product in Lek
- The website (with AI Commerce 4.12): linked products say In stock / Out of stock as the shop's stock does (status only, no quantity); a Lek product shows its euro price and "Çmimi: 25.000 Lekë". Every morning, and from the PC right after a delivery is booked or a Lek price is saved

---

## [Released] - 2026-11-20 - Instagram questions recognise "BD 35/15" and taught words; the bot warning names OpenAI (version 1.4.13)

### Fixed
- Sell › Instagram › Asked about a product: a question showed "not recognised" when the catalogue glues a variant letter to the size ("BD 35/15" vs "BD 35/15C"), and words taught with "This means…" were not used in that table (they were in Asked for)
- Today's Instagram bot warning said "Google AI Studio"; the bot reads with OpenAI since 20 Nov 2026, so it now names the provider of the failing key, and a key that stopped working says where to put a new one (Render › Environment)

---

## [Released] - 2026-11-19 - An online order and its easyPOS receipt count once; printing the receipt moves the order to Processing (version 1.4.12)

Full details are in GOLDEN_MANIFEST.md, Finding #87.

### Fixed
- An online order rung through easyPOS was counted twice (revenue, units sold, customers, the plan); now the receipt counts once, as an online sale
### Added
- When the easyPOS receipt of an open online order arrives, the order is linked to it and moves to Processing
- Online orders: the receipt inside each order, a "Counted twice?" list to confirm unclear pairs of the last 30 days, a receipt mark in the list; Sell › All sales marks such receipts "online order"

---

## [Released] - 2026-11-19 - Customers › Phone numbers (version 1.4.11)

Full details are in GOLDEN_MANIFEST.md, Finding #86.

### Added
- Customers › Phone numbers: customers without a phone, and the number they typed in an Instagram chat - Add in one click, or Not them

---

## [Released] - 2026-11-19 - Cash with the courier, Instagram on the customer's page, the bot's report card, same time last year (version 1.4.10)

Full details are in GOLDEN_MANIFEST.md, Finding #85.

### Added
- Sell › Online orders: Cash with the courier - shipped or delivered orders not yet paid, with a Paid button; Today shows the total
- Customers: a customer's Instagram chats, with Open chat
- Sell › Instagram › Bot report card: per week, the bot's orders kept as written, corrected (which field) or deleted
- Stock › Next order: what people asked about at this time last year

---

## [Released] - 2026-11-19 - A smarter Instagram bot: agreed prices, learned words, checks, health, demand rising, post ideas (version 1.4.9)

Full details are in GOLDEN_MANIFEST.md, Finding #84.

### Added
- Bot orders carry the price you agreed in the chat (and the courier fee you told the customer); the order shows the catalogue price beside it
- Sell › Instagram › Asked for: "This means…" teaches the bot a customer's word for a product; correcting a bot order teaches it too
- Online orders: a Check label on bot orders worth a second look (one name, no town, Kosovo, odd phone, product to fill in, a second order today)
- Today: a warning when the Instagram bot can't read orders (e.g. AI credit used up) or hasn't received a message for 3 days
- Stock › Next order and Asked for: products asked about more than usual lately
- Sell › Instagram › Post ideas: what to post this week, with a caption to copy

---

## [Released] - 2026-11-19 - Instagram: bought before, the chat behind a bot order, how follow-ups ended (version 1.4.8)

Full details are in GOLDEN_MANIFEST.md, Finding #83.

### Added
- Sell › Instagram › Follow up: "Bought before as …" when the person writing is already a customer - purchases, the last one, warranties still running
- Online orders: a bot order shows the Instagram messages it came from, to check the name, phone and address
- Follow up: Done asks how it ended (sold, too expensive, bought elsewhere, no stock, no reply, other), and the panel shows the totals for 90 days

---

## [Released] - 2026-11-19 - Instagram: back in stock, idle stock offers, asked for, where chats come from, answer speed (version 1.4.7)

Full details are in GOLDEN_MANIFEST.md, Finding #82.

### Added
- Sell › Instagram › Back in stock: people who asked for something while it was out of stock, now that it's back - with a ready message and Open chat; Today counts them
- Sell › Instagram › Offer idle stock: stock that hasn't sold in 90 days and the people who asked about it
- Sell › Instagram › Asked for: every product question per product - in stock, out of stock, not in your catalogue
- Sell › Instagram › Where chats come from (ads, story replies, shared posts, links) and Answer speed against orders
- Stock › Next order: Instagram questions count for every product, and a list of what people ask for that isn't in the catalogue

---

## [Released] - 2026-11-19 - Sell › Instagram: Private accounts (version 1.4.6)

Full details are in GOLDEN_MANIFEST.md, Finding #81.

### Added
- Sell › Instagram: Private on a Follow up row or on anyone in the People list - the bot then ignores that account (stores, reads and logs nothing) until you press Not private
- A Private chats panel: every account the bot ignores, whether you or the bot decided, and Not private to undo

---

## [Released] - 2026-11-19 - Sell › Instagram: Follow up (version 1.4.5)

Full details are in GOLDEN_MANIFEST.md, Finding #81.

### Added
- Sell › Instagram: a Follow up panel from the Instagram bot's reading of each chat - customers waiting for your answer, and customers who went quiet after you answered a product question - with the summary, the next step, the products with price and stock, Open chat, Add as order and Done
- Instagram usernames instead of "visitor 12345" where the bot knows them
- Today: an item when Instagram customers are waiting for your answer

---

## [Released] - 2026-11-18 - The phone app updates itself for real (version 1.4.4)

Full details are in GOLDEN_MANIFEST.md, Finding #80.

### Fixed
- Android: the live update never ran on a real phone (it looked for registerPlugin, which the Android runtime doesn't provide); it now calls the plugin through the runtime's own bridge. Each phone installs the 1.4.4 APK once.
- Settings: Check for updates no longer says "You have the latest version" when it doesn't know

---

## [Released] - 2026-11-18 - Stock › Next order: one proposal for the next Kärcher order, Excel for the order page (version 1.4.3)

Full details are in GOLDEN_MANIFEST.md, Finding #79.

### Added
- Stock › Next order (replaces Reorder, same address): one proposal from what runs out within the 6-week restock, what is out of stock but sold or asked for, and the yearly plan at its real pace, less what is on the shelf and the order list; quantities to change, lines to untick, products to add; the total at Kärcher's prices and the cash it takes with customs
- One click puts the proposal on the order list; those lines download as an Excel file (Name, SKU, Quantity) to type into Kärcher's order page, and can be marked as placed
- Kärcher's order confirmation: the delivery date per line is read and shown on the order list ("due 19 Nov", "was due", "not confirmed yet") and on Today ("lines from Kärcher due this week")

### Changed
- Paper Autopilot: a filed Kärcher order gives its number to the lines already planned for those products instead of adding a second line; `--reread-orders` re-reads the order papers already filed

---

## [Released] - 2026-11-18 - Every device updates itself (version 1.4.2)

Full details are in GOLDEN_MANIFEST.md, Finding #78.

### Added
- Desktop app: updates itself from GitHub Releases (checks at start and every 4 hours, downloads only what changed, installs on close or Restart now)
- Phone app: new screens download in the background and are used from the next start; a release that needs a new APK shows an Install bar
- Settings: the version, and Check for updates on desktop and phone
- tools/release/release.mjs: one command builds and publishes a release to every device

### Changed
- Every release now has its own version (1.4.2 is the first); the installer is named Danfosal-App-Setup-<version>.exe
- Android: compiled against SDK 35; needs Android 6.0 or newer

---

## [Released] - 2026-11-18 - easyPOS e-invoices into Sales; Kärcher order confirmations and part payments (desktop 1.4.1 rebuild, web, Android)

Full details are in GOLDEN_MANIFEST.md, Findings #76 and #77.

### Added
- Check Downloads now: e-invoices made in easyPOS ("Faturë Elektronike") go into Sales like the Platforma's; one in lek at easyPOS's own rate from the latest till receipt
- Check Downloads now: Kärcher Zagreb's "Order Confirmation" is filed under Kärcher/Orders, read into Purchases and put on the order list
- EasyPOS bridge: keeps the till's lek rate on every till sale

### Fixed
- Sell › Import invoice: the reader no longer crashes on an invoice whose buyer block has no "Emri:" line
- Purchases: a part payment against an order ("Pagesë pjesëshme ...") leaves the rest of the invoice open instead of counting it as paid
- easyPOS e-invoices are filed with their total in the name

---

## [Released] - 2026-10-24 - Suggested selling prices and the EasyPOS price list (desktop 1.4.1 rebuild, web, Android)

Full details are in GOLDEN_MANIFEST.md, Finding #75.

### Added
- Stock › Prices: a suggested price for every product from its cost, the running costs, its sales and how often it is asked for, with why; Use, Keep, filters and the price changes made so far with sales before and since
- Receive delivery: a Selling price column - the price follows a higher cost (ticked by itself), new products get a suggestion instead of a flat +40%
- Product drawer: the suggested price for the cost typed
- Settings › General: the profit a sale should leave after running costs
- Every price change in the app is kept in the product's price history (the website's Use too)
- Stock › Prices › EasyPOS price list: the changed prices to type into EasyPOS, or every product's price, as a PDF (desktop) or print (web); "They're in EasyPOS" starts the next list

### Changed
- Website sync: a new shop price no longer asks "use the website price?" when the website price hasn't changed
- PDFs are offered in E:\Danfos Papers\Reports instead of Documents (OneDrive)

---

## [Released] - 2026-10-24 - Insights: the dashboard pages (desktop 1.4.1 rebuild, web, Android)

Full details are in GOLDEN_MANIFEST.md, Finding #74.

### Added
- Insights › Money, Stock, Customers, Instagram, Purchasing and Your apps: the "Danfosal overview" dashboard as live pages, read from the database when Insights opens (read-only, Refresh to read again)
- Insights › Overview: 12-month summary line, this month vs the same days last month, pace to the monthly target, owed to you, and the target on the monthly chart
- Settings › General: monthly revenue target (net of VAT), shared by every device
- Stock › Reorder: "Out of stock, still wanted" - best sellers that ran out and models people ask the chatbot for

### Fixed
- Insights' Average sale counted refunds as sales; refunds now leave the total and the count

### Changed
- One list of sales and refunds (`salesLedger()` in data.js) for Insights and the new pages; chart helpers shared in charts.js

---

## [Maintenance] - 2026-09-14 - Repository cleanup

Full details are in GOLDEN_MANIFEST.md, Finding #22.

### Quarantined (reversible: `E:\DanfosalApp_QUARANTINE_2026-09-14\`)
- 3.1 GB and 26,535 files: old installers and `win-unpacked/`, the unused in-repo Android SDK (619 MB), the Electron runtime unpacked into the repo root, an empty Python venv, 13 one-off fix scripts, the retired weekly-report scheduler and its SMTP config, and accidental `start`/`stop`/`query` files

### Reorganized
- All docs are now in `docs/guides/`, `docs/archive/` and `docs/records/` (the last is local only)
- `resources/app` scripts are now in `scripts/{data,deploy,android,maintenance}/`, with require paths and `package.json` updated and a working-directory guard in every PowerShell script
- The Garanci design handoff moved to `WarrantyApp/docs/design-handoff/`

### Security
- Removed a customer sales spreadsheet (names and phone numbers) that Firebase Hosting was serving publicly from `www/`
- Hosting now ignores `*.md`, `*.xlsx`, `*.xls` and `*.csv`
- `.gitignore` now blocks keystores, SMTP credentials and business data, since the GitHub remote is public

---

## [1.3.1] - 2026-01-08

### ?? Security & Authentication
- **CRITICAL FIX:** Implemented Firebase Authentication across all 26 files
- Deployed Firestore security rules: `if request.auth != null`
- Added `onAuthStateChanged` listeners to prevent race conditions
- Anonymous authentication working across all platforms

###  Bug Fixes
- Fixed ReferenceError issues with global variables
- Fixed ES6 module scope problems (87+ references updated)
- Fixed invalid date handling in business intelligence
- Fixed ticker bar data population
- Fixed Smart Dashboard loading race condition

### ? Performance Optimizations
- Eliminated 300+ redundant Firestore queries in Smart Dashboard
- Implemented event-driven ticker updates
- Synchronized authentication with data loading

###  Configuration
- Corrected API keys across 10+ files
- Standardized Firebase SDK to version 11.6.1

###  Repository Maintenance
- **COMPLETED:** Removed ~2.4GB unused JDK folders (jdk-11.0.2, jdk-17, jdk-17.0.8+7)
- **COMPLETED:** Removed ~640MB zip files (openjdk*.zip, cmdline-tools.zip)
- **COMPLETED:** Deleted 4 junk files (Comands.txt, New Text Document.txt, etc.)
- **COMPLETED:** Organized 43 documentation files into structured docs/ hierarchy
  - 21 active guides and 22 archived files, which the 2026-09-14 cleanup consolidated into `docs/guides/` and `docs/archive/`
- **COMPLETED:** Created professional CHANGELOG.md for version tracking
- **COMPLETED:** Created automated daily Firestore backups (scheduled 2:00 AM)
- **COMPLETED:** Updated .gitignore with build artifact exclusions
- **Total Space Saved:** ~3.25GB

---

## [1.3.0] - 2025-11-XX

###  Features
- AI-powered demand forecasting
- Smart inventory scanner with OCR
- Business intelligence dashboard
- Instagram order synchronization

---

**For detailed documentation, see:**
- [GOLDEN_MANIFEST.md](../GOLDEN_MANIFEST.md) - Master reference
- [January 2026 cleanup plan](archive/REPOSITORY_CLEANUP_PLAN_2026-01.md) - Superseded by Finding #22
- [guides/](guides/) - User guides
- [archive/](archive/) - Historical documentation

**END OF CHANGELOG**
