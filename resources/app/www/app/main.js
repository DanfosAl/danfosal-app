// Entry point of the new app shell (index.html).
import { mountShell, setPipelineStatus, setSearchData, setNavCounts, navCountsFor } from './shell.js';
import { loadAll, analyze, saleTime, orderTime, orderTotal } from './data.js';
import { withCourier } from './courier.js';
import { linkNewReceipts } from './receiptlink.js';
import { linkWarrantySales } from './warrantylink.js';
import { planAttention } from './planmodel.js';
import { renderToday, renderLoading, renderError } from './today.js';
import { db } from './firebase.js';
import { loadExtras } from './dashboard-data.js';
import { deliveryDates, arrivingSoon } from './purchasing.js';
import { followUps } from './followups.js';
import { allAsks, backInStock, botHealth } from './iginsights.js';

const content = mountShell({ active: 'today' });
let model = null;
let purchaseDocs = [];   // for Kärcher's confirmed delivery dates
let igChats = [];        // the Instagram bot's chats, for the follow-up item
let igStatus = null;     // the Instagram bot's heartbeat
let loading = false;

function paint() {
    const a = analyze(model);
    a.plan = planAttention(model, a.now);   // products off this year's purchase plan
    a.arriving = arrivingSoon(model.orderLines, deliveryDates(purchaseDocs), a.now);   // Kärcher lines due this week
    a.igFollow = followUps(igChats, a.now);   // Instagram customers waiting for an answer / to follow up
    a.courier = withCourier(model.orders, a.now, { orderTime, orderTotal });   // cash the courier still holds
    a.igHealth = botHealth(igStatus, a.now);
    a.receiptMaybe = (model.receiptPairs || {}).suggestions || [];
    a.warrantyMaybe = (model.warrantyPairs || {}).suggestions || [];   // receipts that may belong to a sale made with a warranty card   // online orders that may also have a receipt   // the bot gone quiet, or unable to read orders
    a.igBackIn = backInStock(allAsks({ chats: igChats, products: model.products }), model.products, igChats, a.now);   // asked while out of stock, back now
    if (a.lastSale) a.lastSale._t = saleTime(a.lastSale);
    renderToday(content, a, { onGoalChange: paint });
    setPipelineStatus(a.lastEasypos, a.now);
    setNavCounts('today', navCountsFor(a));
}

async function refresh({ quiet = false } = {}) {
    if (loading) return;
    loading = true;
    if (!quiet || !model) renderLoading(content);
    try {
        const [m, x] = await Promise.all([loadAll(), loadExtras(['purchaseDocs', 'igChats', 'igStatus']).catch(() => ({}))]);
        model = m;
        // An easyPOS receipt for an online order: link them, count once, move the order to Processing.
        await linkNewReceipts(model).catch(e => console.warn('Receipt links', e));
        // A sale recorded with a warranty card in Garanci, and its EasyPOS receipt printed since: join them.
        await linkWarrantySales(model).catch(e => console.warn('Warranty sale links', e));
        purchaseDocs = x.purchaseDocs || purchaseDocs;
        igChats = x.igChats || igChats;
        igStatus = x.igStatus || igStatus;
        setSearchData(model);
        paint();
    } catch (error) {
        console.error('Today failed to load', error);
        if (!model) renderError(content, error, () => refresh());
    } finally {
        loading = false;
    }
}

refresh();

// Keep Today current without a manual reload: every 5 minutes, when the window regains focus
// after 2+ minutes, and immediately when Electron reports a new receipt (receipt-listener.js).
setInterval(() => refresh({ quiet: true }), 5 * 60 * 1000);
window.addEventListener('focus', () => { if (model && Date.now() - model.loadedAt > 2 * 60 * 1000) refresh({ quiet: true }); });
window.addEventListener('new-sale', () => refresh({ quiet: true }));

// New-order notifications, exactly as the classic dashboard started them (notifications.js).
if (typeof window.NotificationManager !== 'undefined') {
    let enabled = true;
    try { enabled = localStorage.getItem('notificationsEnabled') !== 'false'; } catch { /* default on */ }
    if (enabled) {
        window.notificationManager = new window.NotificationManager(db);
        window.notificationManager.requestPermission();
        window.notificationManager.startMonitoring();
    }
}
