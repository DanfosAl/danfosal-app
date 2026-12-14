// Today: the one home screen. It answers "what needs me now" before showing any totals, and every
// figure on it is computed - nothing is decoration (the old dashboard had four hardcoded values).
import { esc, eur, int, pct, icon, plural, ago, clock, sparkline, day, money2 } from './ui.js';
import { RESTOCK_DAYS, SALES_WINDOW_DAYS, WALKIN, toMs
} from './data.js';
import { lekText } from './lek.js';

// A website order's amount: what the customer pays in Lek when the website took it in Lek (3 Dec 2026).
const webAmount = x => (Number(x.order.lekTotal) > 0 ? lekText(x.order.lekTotal) : `€${money2(x.total)}`);

const GOAL_KEY = 'dailyRevenueGoal';   // same setting the retired Smart Dashboard used, so the goal carries over

export function readGoal() {
    try { return Number(localStorage.getItem(GOAL_KEY)) || 500; } catch { return 500; }
}
function writeGoal(value) {
    try { localStorage.setItem(GOAL_KEY, String(value)); } catch { /* storage unavailable: goal just won't persist */ }
}

function greeting(now) {
    const h = new Date(now).getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

// Each item: severity, headline, one line of why, and at most one action. Exported for Danfos HQ's
// morning briefing, which shows the same "Now" items.
export function needsYou(a) {
    const items = [];
    if (a.reorder.length) {
        const names = a.reorder.slice(0, 3).map(r => r.product.name).join(', ');
        items.push({ sev: 'crit', title: `${plural(a.reorder.length, 'product runs', 'products run')} out before a restock could arrive`,
            why: `Based on the last ${SALES_WINDOW_DAYS} days of sales and a ${RESTOCK_DAYS / 7}-week restock: ${names}${a.reorder.length > 3 ? '…' : ''}.`,
            action: ['Next order', 'stock.html#reorder'] });
    }
    const quietHours = a.lastEasypos ? (a.now - a.lastEasypos) / 3600000 : Infinity;
    if (quietHours >= 96) {
        items.push({ sev: 'crit', title: `No EasyPOS receipt for ${ago(a.lastEasypos, a.now).replace(' ago', '')}`,
            why: 'If you have sold in the shop since then, the receipt pipeline has stopped. The watchdog restarts it every 30 minutes, so if this stays, the print-capture service needs a look.' });
    }
    if (a.needsCount.length) {
        items.push({ sev: 'warn', title: `${plural(a.needsCount.length, 'product needs', 'products need')} a physical count`,
            why: `More were sold than the system ever held, so the stock figure is wrong: ${a.needsCount.slice(0, 3).map(n => n.name).join(', ')}${a.needsCount.length > 3 ? '…' : ''}.`,
            action: ['Count them', 'stock.html?filter=count#catalogue'] });
    }
    if (a.soldWithoutCost.length) {
        items.push({ sev: 'warn', title: `${plural(a.soldWithoutCost.length, 'product you sold has', 'products you sold have')} no cost price`,
            why: `Profit on those sales can't be worked out until a cost is entered: ${a.soldWithoutCost.slice(0, 3).map(s => s.product.name).join(', ')}${a.soldWithoutCost.length > 3 ? '…' : ''}.`,
            action: ['Enter costs', 'stock.html?filter=nocost#catalogue'] });
    }
    if (a.unmatched.length) {
        const units = a.unmatched.reduce((s, [, q]) => s + q, 0);
        items.push({ sev: 'warn', title: `${plural(a.unmatched.length, 'receipt item isn’t', 'receipt items aren’t')} linked to a product`,
            why: `${plural(units, 'unit', 'units')} sold in the last ${SALES_WINDOW_DAYS} days didn't reduce stock or count toward profit. Link each name once and future receipts match by themselves.`,
            action: ['Link', 'stock.html#link'] });
    }
    if (a.websitePrices && a.websitePrices.length) {
        const top = a.websitePrices[0];
        items.push({ sev: 'warn', title: `${plural(a.websitePrices.length, 'price changed', 'prices changed')} on the website`,
            why: `${esc(top.name)}: €${money2(top.websitePrice)} on danfosal.com${top.onSale ? ' (offer)' : ''}, €${money2(top.shopPrice)} here${a.websitePrices.length > 1 ? `, and ${a.websitePrices.length - 1} more` : ''}. Use the website price here too, or keep yours.`,
            action: ['Review', 'stock.html#website'] });
    }
    const ws = a.websiteSync;
    if (ws && (ws.error || (a.now - toMs(ws.lastRunAt)) > 36 * 3600000)) {
        items.push({ sev: 'info', title: ws.error ? 'The website sync failed' : 'The website sync hasn’t run for a while',
            why: ws.error ? `Last try ${day(toMs(ws.lastRunAt))}: ${esc(ws.error)}` : `Last run ${day(toMs(ws.lastRunAt))}. It runs every morning on the shop PC; check that the PC was on.`,
            action: ['Details', 'stock.html#website'] });
    }
    if (a.openTickets.length) {
        const oldest = a.openTickets[0];
        const status = String(oldest.ticket.status || '').replace(/_/g, ' ');
        items.push({ sev: 'info', title: `${plural(a.openTickets.length, 'repair ticket', 'repair tickets')} open`,
            why: `Oldest is ${plural(oldest.ageDays, 'day', 'days')} old (${status}${oldest.ticket.promisedBy ? `, promised ${oldest.ticket.promisedBy}` : ', no promised date'}).`,
            action: ['Open', 'service.html#tickets'] });
    }
    if (a.plan && a.plan.attention.length) {
        const att = a.plan.attention, faster = att.filter(r => r.status === 'faster'), slower = att.filter(r => r.status === 'slower'), short = att.filter(r => ['out', 'low'].includes(r.status));
        const top = att.slice().sort((x, y) => Math.abs(y.diff * y.unitCost) - Math.abs(x.diff * x.unitCost))[0];
        items.push({ sev: short.length ? 'crit' : 'warn', title: `${plural(att.length, 'product is', 'products are')} off your ${a.plan.plan.year} purchase plan`,
            why: [short.length ? `${short.length} short of stock` : '', faster.length ? `${faster.length} selling faster (order more)` : '', slower.length ? `${slower.length} selling slower (order less)` : ''].filter(Boolean).join(', ')
                + (top ? `. Biggest: ${top.name}, ${top.pace === null ? 'no sales yet' : Math.round(top.pace * 100) + '% of plan'}.` : '.'),
            action: ['Review plan', 'stock.html#plan'] });
    }
    if (a.warrantyToFix && a.warrantyToFix.length) {
        const top = a.warrantyToFix[0];
        const machine = (top.cards[0].items || [])[0];
        items.push({ sev: 'crit', title: `${plural(a.warrantyToFix.length, 'cancelled invoice still has', 'cancelled invoices still have')} a warranty certificate`,
            why: `${esc(top.refund.customerName || 'A customer')} was refunded €${money2(Math.abs(Number(top.refund.total) || 0))} on ${day(toMs(top.refund.timestamp))}, and ${top.cards[0].certNo || 'their certificate'} still covers ${esc(machine ? machine.name : 'the machine')}. Take the machine that came back off it – the rest of the certificate keeps its original date.`,
            action: ['Warranty cards', 'service.html#warranties'] });
    }
    if (a.botMissing && a.botMissing.length) {
        const top = a.botMissing[0];
        items.push({ sev: 'crit', title: `${plural(a.botMissing.length, 'Instagram order', 'Instagram orders')} the chatbot took ${a.botMissing.length === 1 ? 'is' : 'are'} not in the app`,
            why: `The bot recorded ${a.botMissing.length === 1 ? 'one' : a.botMissing.length} with money on ${a.botMissing.length === 1 ? 'it' : 'them'} – the latest ${day(top.t)}, €${money2(top.revenue)}, ${plural(top.items, 'item', 'items')} – and no order was ever created here. Add it from the chat, or mark it as nothing to do.`,
            action: ['Open Instagram', 'sell.html#leads'] });
    }
    // A website order came in by itself (2 Dec 2026): it's in Online orders, stock taken; until opened.
    if (a.newWebOrders && a.newWebOrders.length) {
        const list = a.newWebOrders, first = list[0], o = first.order;
        const what = (o.items || []).map(i => `${Number(i.quantity) > 1 ? i.quantity + ' × ' : ''}${i.name}`).join(', ');
        items.push({ sev: 'warn',
            title: list.length === 1 ? `New website order: ${o.clientName || 'order #' + (o.wooNumber || '')}, ${webAmount(first)}` : `${list.length} new website orders`,
            why: list.length === 1
                ? `${what || 'No items'}${o.city ? ' · ' + o.city : ''}${o.paymentMethod ? ' · ' + o.paymentMethod : ''}${Number(o.lekTotal) > 0 ? ` · priced in Lek (€${money2(first.total)})` : ''}. It’s in Online orders with everything filled in and the stock taken.`
                : `${list.slice(0, 3).map(x => `${x.order.clientName || '#' + x.order.wooNumber} ${webAmount(x)}`).join(' · ')}${list.length > 3 ? ` and ${list.length - 3} more` : ''}. They’re in Online orders with the stock taken.`,
            action: ['Open', list.length === 1 ? `sell.html?id=${encodeURIComponent(o._id)}#online` : 'sell.html#online'] });
    }
    // Online orders that may also have an easyPOS receipt (Finding #87).
    if (a.receiptMaybe && a.receiptMaybe.length) items.push({ sev: 'info', title: `${plural(a.receiptMaybe.length, 'online order may', 'online orders may')} also have an easyPOS receipt`,
        why: 'Same products and money a day or two apart. If it’s the same sale, say so in Online orders and it counts once.', action: ['Check them', 'sell.html#online'] });
    // Sales recorded with a warranty card before their receipt, and receipts printed since that may be
    // theirs but could also be someone else's (Finding #98).
    if (a.warrantyMaybe && a.warrantyMaybe.length) {
        const sales = new Set(a.warrantyMaybe.map(x => x.w._id));
        items.push({ sev: 'info', title: `${plural(sales.size, 'sale', 'sales')} made with a warranty card may have ${sales.size === 1 ? 'its' : 'their'} EasyPOS receipt now`,
            why: 'Same machine, printed after it. If it’s the same sale, say so and it counts once, with the serial and the certificate on the receipt.', action: ['Check', 'sell.html?ws=1#sales'] });
    }
    // Cash the courier still holds: shipped or delivered, not marked paid (Finding #85).
    if (a.courier && a.courier.list.length && a.courier.list[0].days >= 3) {
        const c = a.courier, oldest = c.list[0];
        items.push({ sev: c.late ? 'warn' : 'info', title: `€${money2(c.total)} still with the courier`,
            why: `${plural(c.list.length, 'order is', 'orders are')} shipped or delivered and not marked paid${c.late ? `, ${c.late} for over a week` : ''}. The oldest: ${esc(oldest.o.clientName || 'an order')}, ${plural(oldest.days, 'day', 'days')} ago.`,
            action: ['Cash with courier', 'sell.html#online'] });
    }
    // The Instagram bot itself: quiet for days, or unable to read orders (Finding #84). On 19 Nov 2026
    // it turned out it had received nothing since 17 Oct - this is so that can't go unseen again.
    if (a.igHealth) items.push({ sev: a.igHealth.sev, title: a.igHealth.title, why: esc(a.igHealth.why), action: ['Instagram', 'sell.html#leads'] });
    // The Instagram bot reads every chat; these customers wrote last and got no answer yet (Finding #81).
    if (a.igFollow && a.igFollow.waiting.length) {
        const w = a.igFollow.waiting;
        const name = c => c.username ? '@' + c.username : 'a visitor';
        items.push({ sev: w.some(c => a.now - c.since > 4 * 3600000) ? 'warn' : 'info',
            title: `${plural(w.length, 'customer is', 'customers are')} waiting for your answer on Instagram`,
            why: w.slice(0, 3).map(c => `${esc(name(c))}, ${ago(c.since, a.now)}${c.card.summary ? ': ' + esc(c.card.summary) : ''}`).join(' · ')
                + (w.length > 3 ? ` · and ${w.length - 3} more` : '')
                + (a.igFollow.quiet.length ? `. Also ${plural(a.igFollow.quiet.length, 'customer', 'customers')} to follow up after your answer.` : '.'),
            action: ['Follow up', 'sell.html#leads'] });
    }
    // People asked the Instagram bot for something while it was out of stock; it is back (Finding #81).
    if (a.igBackIn && a.igBackIn.length) {
        const people = a.igBackIn.reduce((n, g) => n + g.people.length, 0);
        items.push({ sev: 'warn', title: `${plural(people, 'person', 'people')} asked for something that is back in stock`,
            why: a.igBackIn.slice(0, 3).map(g => `${esc(g.product.name)} (${plural(g.people.length, 'person', 'people')})`).join(', ')
                + (a.igBackIn.length > 3 ? ` and ${a.igBackIn.length - 3} more` : '') + '. A short message often turns that into a sale.',
            action: ['Back in stock', 'sell.html#leads'] });
    }
    // Kärcher's confirmation says when each ordered line arrives (Stock › Next order, Finding #79).
    if (a.arriving && a.arriving.length) {
        const byDay = new Map();
        a.arriving.forEach(x => { if (!byDay.has(x.date)) byDay.set(x.date, []); byDay.get(x.date).push(x); });
        const late = a.arriving.filter(x => x.late).length;
        const when = iso => day(new Date(iso + 'T12:00').getTime());
        items.push({ sev: late ? 'warn' : 'info', title: `${plural(a.arriving.length, 'line', 'lines')} from Kärcher due ${late === a.arriving.length ? 'already' : 'this week'}${late && late < a.arriving.length ? `, ${late} overdue` : ''}`,
            why: [...byDay].map(([d, list]) => `${list[0].late ? 'was due ' : ''}${when(d)}: ${list.slice(0, 3).map(x => `${x.name} ×${x.qty}`).join(', ')}${list.length > 3 ? ` and ${list.length - 3} more` : ''}`).join(' · ') + '.',
            action: ['Order list', 'stock.html#orders'] });
    }
    if (a.openOrders.length) {
        const oldest = a.openOrders[0];
        const who = oldest.order.clientName || oldest.order.customerName || 'unnamed';
        items.push({ sev: 'info', title: `${plural(a.openOrders.length, 'online order', 'online orders')} not marked paid`,
            why: `Oldest: ${who}, ${plural(oldest.ageDays, 'day', 'days')} waiting.`,
            action: ['Online orders', 'sell.html#online'] });
    }
    // Most urgent first: an item added late (like the purchase plan) mustn't sink below FYIs.
    const rank = { crit: 0, warn: 1, info: 2 };
    return items.sort((x, y) => rank[x.sev] - rank[y.sev]);
}

function renderNeeds(items) {
    if (!items.length) {
        return `<div class="all-clear">${icon('check_circle')}<div><b>Nothing needs you right now.</b><br><span>Stock, receipts, repairs and orders are all in order.</span></div></div>`;
    }
    const word = { crit: 'Now', warn: 'Soon', info: 'FYI' };
    return `<div class="todo">${items.map((it, i) => `
        <div class="todo-item ${it.sev}"><i></i>
            <div><b><span class="sev">${word[it.sev]}</span>${esc(it.title)}</b><p>${esc(it.why)}</p></div>
            ${it.action ? `<a class="btn small" href="${esc(it.action[1])}">${esc(it.action[0])}</a>`
              : it.more ? `<button class="btn small" type="button" data-toggle="more-${i}" aria-expanded="false">Show</button>` : '<span></span>'}
            ${it.more ? `<div class="todo-more" id="more-${i}" hidden>${it.more.map(m => `<span class="chip">${esc(m)}</span>`).join('')}</div>` : ''}
        </div>`).join('')}</div>`;
}

function renderActivity(a) {
    if (!a.activity.length) {
        const last = a.lastSale;
        const lastLine = last ? ` The last sale was <b>${esc(ago(Number(last._t), a.now))}</b>.` : '';
        return `<p class="empty">No sales yet today. Receipts from EasyPOS appear here by themselves.${lastLine}</p>`;
    }
    return `<div class="feed">${a.activity.slice(0, 8).map(ev => `
        <div class="feed-row"><span class="t">${clock(ev.t)}</span>
            <span class="what">${esc(ev.what)}<span class="chip">${esc(ev.chip)}</span></span>
            <span class="amt">${ev.amount === null ? '–' : eur(ev.amount, 2)}</span></div>`).join('')}</div>`;
}

function renderHealth(a) {
    const quiet = a.lastEasypos ? (a.now - a.lastEasypos) / 3600000 : Infinity;
    const pipeDot = quiet < 48 ? 'ok' : quiet < 96 ? 'warn' : 'bad';
    const costShare = a.count30 ? a.costedCount30 / a.count30 : 1;
    return `
        <div class="status-row"><span class="dot ${pipeDot}"></span>Last EasyPOS receipt<b>${esc(ago(a.lastEasypos, a.now))}</b></div>
        <div class="status-row"><span class="dot ${costShare >= .95 ? 'ok' : 'warn'}"></span>Sales with a cost (30 days)<b>${pct(a.costedCount30, a.count30)}</b></div>
        <div class="status-row"><span class="dot ${a.polluted ? 'warn' : 'ok'}"></span>Customer addresses to clean<b>${int(a.polluted)}</b></div>`;
}

function renderStock(a) {
    const share = a.stockValue > 0 ? a.unsoldValue / a.stockValue : 0;
    const top = a.unsold.slice(0, 3).map(u => `${u.product.name} (${eur(u.value)})`).join(', ');
    return `
        <div class="stat-grid">
            <div><small>Stock at cost</small><b>${eur(a.stockValue)}</b></div>
            <div><small>Not sold in ${SALES_WINDOW_DAYS} days</small><b>${eur(a.unsoldValue)}</b></div>
            <div><small>Products selling</small><b>${int(a.productsSold)}</b></div>
        </div>
        <p class="empty" style="margin-top:10px">${pct(share, 1)} of your stock hasn't moved in ${SALES_WINDOW_DAYS} days. Biggest: ${esc(top)}.</p>`;
}

function renderKpis(a) {
    const goal = readGoal();
    const goalShare = Math.min(1, a.todayRevenue / goal);
    const vsLast = a.prevMonthToDate > 0 ? (a.monthRevenue - a.prevMonthToDate) / a.prevMonthToDate : null;
    const marginNote = a.margin30 === null ? '<span class="d miss">No costed sales yet</span>'
        : `<span class="d">${eur(a.costedNet30 - a.cost30)} profit on ${eur(a.costedNet30)} net · ${pct(a.costedCount30, a.count30)} of sales costed</span>`;
    return `
        <div class="kpi"><small>Today</small><span class="v"${a.todayRevenue < 0 ? ' style="color:var(--bad)"' : ''}>${eur(a.todayRevenue)}</span>
            ${/* A day that gave more back than it took has no sensible share of a sales goal, so it
                  says what actually happened instead of "-1300% of your goal". */ ''}
            <span class="d ${a.todayRevenue < 0 ? '' : goalShare >= 1 ? 'up' : ''}">${a.todayRevenue < 0
                ? `${eur(a.refundedToday)} refunded today${a.soldToday ? ` · ${eur(a.soldToday)} sold` : ', nothing sold yet'}`
                : `${goalShare >= 1 ? `${eur(goal)} goal reached` : `${pct(a.todayRevenue, goal)} of your ${eur(goal)} goal`}`} · <button class="link" type="button" id="edit-goal">change goal</button></span>
            <div class="goal" role="img" aria-label="${a.todayRevenue < 0 ? 'a day of refunds' : pct(a.todayRevenue, goal) + ' of daily goal'}"><i class="${goalShare >= 1 ? 'done' : ''}" style="width:${(Math.max(0, goalShare) * 100).toFixed(1)}%"></i></div></div>
        <div class="kpi"><small>This month</small><span class="v">${eur(a.monthRevenue)}</span>
            <span class="d ${vsLast === null ? '' : vsLast >= 0 ? 'up' : 'down'}">${plural(a.monthSalesCount, 'sale', 'sales')}${vsLast === null ? '' : ` · ${vsLast >= 0 ? '+' : ''}${Math.round(vsLast * 100)}% vs same days last month`}</span>
            ${sparkline(a.dailySeries)}</div>
        <div class="kpi"><small>Profit this month</small>
            <span class="v" style="${a.monthProfit === null ? '' : a.monthProfit < 0 ? 'color:var(--bad)' : 'color:var(--ok)'}">${a.monthProfit === null ? '–' : eur(a.monthProfit)}</span>
            <span class="d">${a.monthProfit === null
                ? `${eur(a.monthGross)} gross · <a href="money.html#expenses" style="color:var(--violet-2)">add what the shop costs to run</a>`
                : `${eur(a.monthGross)} gross − ${eur(a.monthRunning.total)} to run${a.breakEven ? ` · break even at ${eur(a.breakEven)} of sales` : ''}`}</span></div>
        <div class="kpi"><small>Gross margin · 30 days</small><span class="v">${a.margin30 === null ? '–' : Math.round(a.margin30 * 100) + '%'}</span>${marginNote}</div>
        <div class="kpi"><small>Owed to you</small><span class="v">${eur(a.owedTotal)}</span>
            <span class="d">${plural(a.owed.length, 'unpaid invoice', 'unpaid invoices')} · <a href="money.html#owed" style="color:var(--violet-2)">Money</a></span></div>`;
}

export function renderToday(el, a, { onGoalChange } = {}) {
    const needs = needsYou(a);
    const urgent = needs.filter(n => n.sev !== 'info').length;
    el.innerHTML = `
        <div class="page-head">
            <div><h1>${greeting(a.now)}, Kushtrim</h1>
                <p>${needs.length ? `${plural(needs.length, 'thing needs', 'things need')} you${urgent ? `, ${int(urgent)} soon` : ''}.` : 'All clear today.'}</p></div>
            <a class="btn primary" href="sell.html#new">${icon('add')}New sale</a>
        </div>
        <div class="kpis">${renderKpis(a)}</div>
        <div class="cols">
            <section class="panel" aria-labelledby="needs-h"><h2 class="panel-title" id="needs-h">Needs you<span>${int(needs.length)}</span></h2>${renderNeeds(needs)}</section>
            <div class="stack">
                <section class="panel" aria-labelledby="act-h"><h2 class="panel-title" id="act-h">Today's activity</h2>${renderActivity(a)}</section>
                <section class="panel" aria-labelledby="stock-h"><h2 class="panel-title" id="stock-h">Stock</h2>${renderStock(a)}</section>
                <section class="panel" aria-labelledby="health-h"><h2 class="panel-title" id="health-h">Data health</h2>${renderHealth(a)}</section>
            </div>
        </div>`;

    el.querySelectorAll('[data-toggle]').forEach(btn => btn.addEventListener('click', () => {
        const target = el.querySelector('#' + btn.dataset.toggle);
        const open = target.hidden;
        target.hidden = !open;
        btn.setAttribute('aria-expanded', String(open));
        btn.textContent = open ? 'Hide' : 'Show';
    }));
    const goalBtn = el.querySelector('#edit-goal');
    if (goalBtn) goalBtn.addEventListener('click', () => {
        const input = window.prompt('Daily sales goal in euro', String(readGoal()));
        if (input === null) return;
        const value = Math.round(Number(String(input).replace(/[^\d.]/g, '')));
        if (value > 0) { writeGoal(value); if (onGoalChange) onGoalChange(); }
    });
}

export function renderLoading(el) {
    el.innerHTML = `
        <div class="page-head"><div><h1>Loading…</h1><p>Reading sales, stock and customers.</p></div></div>
        <div class="kpis">${'<div class="kpi skeleton" style="height:112px"></div>'.repeat(4)}</div>
        <div class="cols"><div class="skeleton" style="height:320px"></div><div class="skeleton" style="height:320px"></div></div>`;
}

export function renderError(el, error, retry) {
    el.innerHTML = `<div class="error-box">${icon('error')}<div><b>Couldn't load your data.</b><br><span>${esc(error && error.message || error)}. Check the internet connection, then try again.</span></div>
        <button class="btn small" type="button" id="retry" style="margin-left:auto">Try again</button></div>`;
    el.querySelector('#retry').addEventListener('click', retry);
}

export function walkinLabel(name) { return !name || WALKIN.test(name) ? 'walk-in' : name; }
