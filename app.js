{
const $ = id => document.getElementById(id);
const VIEW = cloud.viewing; // opened with a view-only link: nothing that adds, edits or deletes is shown, and the database refuses it too
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const TABS = {
  dashboard: ['Dashboard', '<path d="M224,64V208H32V48H208A16,16,0,0,1,224,64Z" opacity="0.2"/><path d="M232,208a8,8,0,0,1-8,8H32a8,8,0,0,1-8-8V48a8,8,0,0,1,16,0V156.69l50.34-50.35a8,8,0,0,1,11.32,0L128,132.69,180.69,80H160a8,8,0,0,1,0-16h40a8,8,0,0,1,8,8v40a8,8,0,0,1-16,0V91.31l-58.34,58.35a8,8,0,0,1-11.32,0L96,123.31l-56,56V200H224A8,8,0,0,1,232,208Z"/>'],
  calendar: ['Calendar', '<path d="M216,48V88H40V48a8,8,0,0,1,8-8H208A8,8,0,0,1,216,48Z" opacity="0.2"/><path d="M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Zm-68-76a12,12,0,1,1-12-12A12,12,0,0,1,140,132Zm44,0a12,12,0,1,1-12-12A12,12,0,0,1,184,132ZM96,172a12,12,0,1,1-12-12A12,12,0,0,1,96,172Zm44,0a12,12,0,1,1-12-12A12,12,0,0,1,140,172Zm44,0a12,12,0,1,1-12-12A12,12,0,0,1,184,172Z"/>'],
  trades: ['Trades', '<path d="M80,40V216H48a8,8,0,0,1-8-8V48a8,8,0,0,1,8-8Z" opacity="0.2"/><path d="M184,112a8,8,0,0,1-8,8H112a8,8,0,0,1,0-16h64A8,8,0,0,1,184,112Zm-8,24H112a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16Zm48-88V208a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V48A16,16,0,0,1,48,32H208A16,16,0,0,1,224,48ZM48,208H72V48H48Zm160,0V48H88V208H208Z"/>'],
  accounts: ['Accounts', '<path d="M224,80V192a8,8,0,0,1-8,8H56a16,16,0,0,1-16-16V56A16,16,0,0,0,56,72H216A8,8,0,0,1,224,80Z" opacity="0.2"/><path d="M216,64H56a8,8,0,0,1,0-16H192a8,8,0,0,0,0-16H56A24,24,0,0,0,32,56V184a24,24,0,0,0,24,24H216a16,16,0,0,0,16-16V80A16,16,0,0,0,216,64Zm0,128H56a8,8,0,0,1-8-8V78.63A23.84,23.84,0,0,0,56,80H216Zm-48-60a12,12,0,1,1,12,12A12,12,0,0,1,168,132Z"/>'],
  news: ['News', '<path d="M224,64V184a16,16,0,0,1-16,16H32a16,16,0,0,0,16-16V64a8,8,0,0,1,8-8H216A8,8,0,0,1,224,64Z" opacity="0.2"/><path d="M88,112a8,8,0,0,1,8-8h80a8,8,0,0,1,0,16H96A8,8,0,0,1,88,112Zm8,40h80a8,8,0,0,0,0-16H96a8,8,0,0,0,0,16ZM232,64V184a24,24,0,0,1-24,24H32A24,24,0,0,1,8,184.11V88a8,8,0,0,1,16,0v96a8,8,0,0,0,16,0V64A16,16,0,0,1,56,48H216A16,16,0,0,1,232,64Zm-16,0H56V184a23.84,23.84,0,0,1-1.37,8H208a8,8,0,0,0,8-8Z"/>']
};
const PLUS = '<svg class="ph" viewBox="0 0 256 256" aria-hidden="true"><path d="M224,128a96,96,0,1,1-96-96A96,96,0,0,1,224,128Z" opacity="0.2"/><path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm48-88a8,8,0,0,1-8,8H136v32a8,8,0,0,1-16,0V136H88a8,8,0,0,1,0-16h32V88a8,8,0,0,1,16,0v32h32A8,8,0,0,1,176,128Z"/></svg>';
// Limits used until Tom changes them under Rules and settings. A trade within `limit` of zero is Stop Flat.
const RULES = {early: '15:45', risk: 250, stop: 600, size: 5, limit: 15};
const S = {rules: RULES, at: 0, err: null, busy: false, sample: false,
  acct: '', firm: '', log: true, by: 'setup', typeBy: 'week', typeBack: 0, filter: '', month: null, day: null, period: null, // period: the month on the Accounts tab, '' for all time, null for this month
   max: 60};

// ---- formats and dates (local, never UTC)
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) };
const fmt = (s, o) => day(s).toLocaleDateString('en-GB', o);
const money = (n, cents) => (Math.round(n * 100) < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US',
  cents && Math.round(n * 100) % 100 ? {minimumFractionDigits: 2, maximumFractionDigits: 2} : {maximumFractionDigits: 0});
const short = n => { const a = Math.abs(n), s = n <= -.5 ? '-$' : '$';
  return a < 999.5 ? s + Math.round(a) : a < 9950 ? s + (a / 1000).toFixed(1) + 'k' : s + Math.round(a / 1000) + 'k' };
const tone = n => n > 0 ? 'pos' : n < 0 ? 'neg' : '';
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const dash = (v, f) => v === null ? '–' : f(v);

// ---- numbers, worked out the same way as the journal's own formulas
const sum = a => a.reduce((t, x) => t + x, 0);
const outcome = (n, lim) => Math.abs(Math.round(n * 100) / 100) <= lim ? 'Stop Flat' : n > 0 ? 'Win' : 'Loss';
function stats(ts, lim) {
  const win = ts.filter(t => t.out === 'Win'), loss = ts.filter(t => t.out === 'Loss');
  const W = win.length, L = loss.length, sw = sum(win.map(t => t.pnl)), sl = -sum(loss.map(t => t.pnl));
  const map = new Map();
  for (const t of ts) if (t.date) map.has(t.date) ? map.get(t.date).push(t) : map.set(t.date, [t]);
  let cum = 0, peak = 0, dd = 0;
  const days = [...map].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([date, list]) => {
    const pnl = sum(list.map(t => t.pnl));
    cum += pnl; peak = Math.max(peak, cum); dd = Math.max(dd, peak - cum);
    return {date, list, pnl, cum, out: list.every(t => t.out === 'Stop Flat') ? 'Stop Flat' : outcome(pnl, lim)};
  });
  const net = sum(ts.map(t => t.pnl)), rate = W + L ? W / (W + L) : null, pf = L ? sw / sl : null;
  const aw = W ? sw / W : null, al = L ? sl / L : null, ratio = W && L ? aw / al : null;
  const gd = days.filter(d => d.out === 'Win').length, rd = days.filter(d => d.out === 'Loss').length;
  const parts = [['Win rate', rate === null ? 0 : Math.min(100, rate / .6 * 100)],
    ['Profit factor', L ? Math.min(100, pf / 2.5 * 100) : W ? 100 : 0],
    ['Win size', !W ? 0 : !L ? 100 : Math.min(100, ratio / 2 * 100)],
    ['Drawdown', net <= 0 ? 0 : net / (net + dd) * 100],
    ['Rules', ts.length ? ts.filter(t => t.check === 'OK').length / ts.length * 100 : 0]];
  return {n: ts.length, W, L, F: ts.length - W - L, net, rate, pf, aw, al, ratio, days, map: new Map(days.map(d => [d.date, d])),
    gd, rd, dayRate: gd + rd ? gd / (gd + rd) : null, dd, parts, score: ts.length ? sum(parts.map(p => p[1])) / 5 : null};
}

// ---- reading the journal
const why = e => ({link_off: 'This link has been switched off or replaced. Ask for a new one.', no_table: 'The database is not set up yet. Run setup.sql in Supabase, then try again.'}[e.code] || 'No connection to your journal right now.');
async function load() {
  if (tab() === 'news') loadPrices();
  if (S.busy) return;
  S.busy = true; head();
  try { await cloud.refresh(); S.at = Date.now(); S.err = null }
  catch (e) { S.err = e?.code ? e : {code: 'offline'}; if (S.err.code === 'signed_out') { S.busy = false; return signedOut() } if (S.err.code === 'link_off') { const off = S.err; if ($('sheet').open) $('sheet').close(); clear(); S.err = off; return redraw() } }
  S.busy = false; redraw();
  loadNews();
}
// The morning brief is separate from the journal, so a problem with it never gets in the way of the rest.
// Bitcoin and Ethereum now, from Coinbase, or from Kraken when Coinbase doesn't answer. Public prices: no key, and nothing about Tom is sent.
let pricing = null;
function loadPrices() {
  return pricing ||= (async () => {
    const get = async u => { const r = await fetch(u, {credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: AbortSignal.timeout(6000)}); if (!r.ok) throw 0; return r.json() };
    const num = v => { const n = Number(v); if (!(n > 0 && n < 1e9)) throw 0; return n };
    const coinbase = async c => { const x = await get(`https://api.exchange.coinbase.com/products/${c}-USD/stats`), now = num(x.last); return {now, move: (now / num(x.open) - 1) * 100} };
    const kraken = async () => { const {result: x} = await get('https://api.kraken.com/0/public/Ticker?pair=XBTUSD,ETHUSD'); return [x.XXBTZUSD, x.XETHZUSD].map(p => ({now: num(p.c[0])})) };
    try { const [btc, eth] = await Promise.all([coinbase('BTC'), coinbase('ETH')]).catch(kraken); S.px = {btc, eth, at: Date.now()}; S.pxBad = false }
    catch { S.pxBad = true }
    pricing = null;
    if (ins && tab() === 'news') redraw();
  })();
}
function pricesView() {
  const p = S.px, one = (name, x) => `<div><span class="mute">${name}</span><b>${x ? money(x.now) : '–'}</b>${Number.isFinite(x?.move) ? `<small class="${tone(Math.round(x.move * 10))}">${x.move >= .05 ? '+' : ''}${(Math.round(x.move * 10) / 10 || 0).toFixed(1)}% in 24 h</small>` : ''}</div>`;
  const note = S.pxBad ? p ? `Can't update right now. Prices from ${clock(p.at)}.` : 'Live prices are not available right now.' : p ? `Updated at ${clock(p.at)}` : 'Getting the prices';
  return `<section class="card px"><div class="duo">${one('Bitcoin', p?.btc)}${one('Ethereum', p?.eth)}</div><p class="mute">${note}</p></section>`;
}
async function loadNews() {
  try { S.news = await cloud.news(); S.newsBad = false } catch { S.newsBad = true; S.news ||= cloud.oldNews() }
  if (ins && tab() === 'news') redraw();
}
const redraw = () => { const y = $('main').scrollTop; draw(); $('main').scrollTop = y };

// ---- made-up trades, only shown when asked for
function sample() {
  const P = [120, 240, -60, -8, 310, -200, 90, 185, 0, 420, -145, 260, -95, 12, 350, 75, -180, 1250, -60, 205];
  const out = [], d = new Date();
  for (let i = P.length - 1; i >= 0; i--) {
    while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() - 1);
    out.unshift({row: i + 2, date: iso(d), time: ['15:52', '16:20', '17:05'][i % 3], end: ['16:04', '16:47', '17:31'][i % 3], points: Math.round(P[i] / (1 + i % 4) * 2) / 4, setup: ['OB', 'FVG', 'OB + FVG'][i % 3], side: i % 4 ? 'Long' : 'Short', entry: 25400 + i * 7.25, exit: 25400 + i * 7.25 + (i % 4 ? 1 : -1) * Math.round(P[i] / (1 + i % 4) * 2) / 4,
      pnl: P[i], risk: 150, micros: 1 + i % 4, plan: i % 6 ? 'Yes' : 'No', mood: ['Patient', 'Patient', 'Impatient', 'FOMO'][i % 4], account: i % 3 ? 'Cash 1' : 'Cash 2', firm: 'Apex',
      notes: i % 5 ? '' : 'Waited for the retest before entering.', check: i % 6 ? 'OK' : 'Weak process', out: outcome(P[i], 15), type: typeOf(i % 6 ? 'Yes' : 'No', outcome(P[i], 15))});
    if (i % 3) d.setDate(d.getDate() - 1);
  }
  return out;
}

// ---- prop firm accounts and the money in and out of them.
// Entered here and kept in Supabase, one row per account and per entry. Never mixed into P&L.
// P&L is what one account made on one day. It alone feeds the calendar, the dashboard and every P&L total.
// Trades are a separate log: a copied trade is entered once, and it never counts in the P&L.
const FIRMS = ['My Funded Futures', 'Topstep', 'Apex']; // offered only until the first account is added, then just the firms in use and Another firm
const COPIES = ['My Funded Futures', 'Topstep']; // firms whose accounts Tom copy trades together, only within the firm
const STATUS = ['Evaluation', 'Funded', 'Closed'];
const WHAT = {spent: ['Evaluation', 'Activation', 'Reset', 'Monthly fee', 'Total so far', 'Other'], out: ['Payout', 'Refund', 'Total so far', 'Other']};
// A trade can have several setups, saved as one text in this order, such as 'OB + FVG'. OB is an order block, FVG a fair value gap.
const PICK = {setup: ['OB', 'FVG', 'Pullback', 'Breakout', 'Reversal', 'Other'], side: ['Long', 'Short'], mood: ['Patient', 'Confident', 'Tired', 'Impatient', 'FOMO', 'Scared', 'Angry']};
const B = {accounts: null, money: null, pnl: null, trades: null};
let open = null; // what the bottom sheet shows: {kind: 'trade' | 'account' | 'editTrade' | 'editAccount' | 'editMoney', ...}
const totals = list => { const t = k => Math.round(sum(list.filter(m => m.type === k).map(m => m.amount)) * 100) / 100, spent = t('spent'), out = t('out');
  return {spent, out, net: Math.round((out - spent) * 100) / 100} };
const moneyOf = id => B.money.filter(m => m.account === id);
const byName = (a, b) => (a.status === 'Closed') - (b.status === 'Closed') || a.label.localeCompare(b.label, 'en', {numeric: true});
// Accounts may share a name. Each keeps its own number (no), shown only while another account at the firm has the same name.
const twins = (firm, name) => B.accounts.filter(a => a.firm === firm && a.name.toLowerCase() === name.toLowerCase());
function number() {
  for (const a of B.accounts) {
    const same = twins(a.firm, a.name).sort((x, y) => x.no - y.no || x.id.localeCompare(y.id)); let n = 0;
    for (const x of same) { n = Math.max(n + 1, x.no); if (x === a) a.label = same.length > 1 ? `${a.name} #${n}` : a.name }
  }
}
function amount(v, zero) {
  v = v.replace(/[\s$\u00a0\u202f]/g, '');
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(v)) v = v.replace(/,/g, '');
  else if (/^\d+([.,]\d{1,2})?$/.test(v)) v = v.replace(',', '.');
  else return null;
  return (+v > 0 || zero) && +v < 1e8 ? +v : null;
}
function openBook(rows) {
  const str = v => typeof v === 'string' ? v : '', num = v => typeof v === 'number' && isFinite(v) ? v : null;
  const all = (kind, clean) => Object.entries(rows[kind]).map(([id, d]) => clean({...d, id}));
  B.trades = all('trades', t => ({id: t.id, row: num(t.at) || 0, date: /^\d{4}-\d\d-\d\d$/.test(t.date) ? t.date : '', time: /^\d\d:\d\d$/.test(t.time) ? t.time : '', end: /^\d\d:\d\d$/.test(t.end) ? t.end : '',
    points: num(t.points), shot: /^[\w-]{8,64}$/.test(t.shot) ? t.shot : '', setup: str(t.setup), side: str(t.side), entry: num(t.entry), exit: num(t.exit),
    pnl: num(t.pnl), /* null while the trade is open */ risk: num(t.risk), micros: num(t.micros), plan: str(t.plan), mood: str(t.mood), accountId: str(t.accountId), accountName: str(t.account), notes: str(t.notes)}));
  B.pnl = all('pnl', x => ({id: x.id, of: str(x.account), name: str(x.name), date: /^\d{4}-\d\d-\d\d$/.test(x.date) ? x.date : '', pnl: num(x.pnl) || 0}));
  B.accounts = all('accounts', a => ({id: a.id, firm: str(a.firm) || 'Other', name: str(a.name) || 'Account', no: Number.isInteger(a.no) && a.no > 0 ? a.no : 1, status: STATUS.includes(a.status) ? a.status : 'Funded'}));
  B.money = all('money', m => ({id: m.id, account: str(m.account), type: m.type === 'out' ? 'out' : 'spent', what: str(m.what), amount: +m.amount || 0, date: /^\d{4}-\d\d-\d\d$/.test(m.date) ? m.date : '', note: str(m.note)}));
  number();
  S.rules = {...RULES, ...rows.settings.rules};
  if (!S.sample || tab() === 'accounts') redraw();
  if (open?.kind === 'account' && $('sheet').open) accountSheet(open.id);
}
const fullLabel = a => B.accounts.some(x => x !== a && x.label === a.label) ? `${a.label} (${a.firm})` : a.label;
// Trades checked against the rules.
function appTrades() {
  const list = (B.trades || []).map(t => ({...t, out: t.pnl === null ? 'Open' : outcome(t.pnl, S.rules.limit)})), every = list, q = S.rules, over = (v, max) => typeof max === 'number' && (v || 0) > max;
  for (const t of list) t.check = t.time && q.early && t.time < q.early ? 'Too early' : over(t.micros, q.size) ? 'Size too big' : over(t.risk, q.risk) ? 'Risk too big'
    : t.time && typeof q.stop === 'number' && sum(every.filter(x => x.date === t.date && x.time && x.time < t.time).map(x => x.pnl)) <= -q.stop ? 'After daily stop'
    : t.plan === 'No' ? 'Weak process' : 'OK', t.type = typeOf(t.plan, t.out);
  return list;
}
// P&L entries with the account's current name. Slippage only matters for a trade, so any profit is green here.
const real = () => (B.pnl || []).map(x => { const a = B.accounts.find(y => y.id === x.of); return {...x, account: a ? fullLabel(a) : x.name || 'Deleted account', firm: a?.firm || '', of: a?.id || '', out: outcome(x.pnl, 0)} });
const cents = n => Math.round(n * 100) / 100;
const pnlOf = ts => cents(sum(ts.map(t => t.pnl)));
const thisMonth = () => iso(new Date()).slice(0, 7);
const monthName = m => day(m + '-01').toLocaleDateString('en-GB', {month: 'long', year: 'numeric'});
const LUMP = 'Total so far'; // typed when an account is added: covers an unknown stretch of time, so it belongs to no month
const inMonth = (m, x) => !m || x.date.startsWith(m) && x.what !== LUMP;
const retry = '<button data-a="retry">Try again</button>';
const warning = () => S.err ? `<div class="note"><p>${esc(why(S.err))} Showing the last copy.</p>${retry}</div>` : '';
const waiting = () => S.err ? `<section class="card empty"><h2>Can't open your journal</h2><p>${esc(why(S.err))}</p>${retry.replace('<button', '<button class="act"')}</section>`
  : '<section class="card empty"><h2>Opening your journal</h2></section>';
function rulesForm() {
  const q = S.rules, n = (id, name, k) => `<label for="${id}">${name}<input id="${id}" inputmode="decimal" autocomplete="off" value="${esc(q[k] ?? '')}"></label>`;
  sheet({kind: 'editRules'}, `<form novalidate><h2>Rules and settings</h2><p class="mute" style="margin:0">Trades that break a rule are marked. Leave a rule empty to turn it off.</p>
    <label for="f-early">No entry before<input id="f-early" type="time" value="${esc(q.early)}"></label>
    <div class="duo">${n('f-risk', 'Max risk per trade ($)', 'risk')}${n('f-stop', 'Daily stop ($)', 'stop')}${n('f-size', 'Max size (micros)', 'size')}${n('f-limit', 'Stop Flat within ($)', 'limit')}</div>${formEnd(true)}
    <button class="link neg" data-a="logout">Log out</button>`);
}
// How an account's P&L added up, day by day, as a small line that starts from zero.
function curve(ts) {
  const by = {}; for (const t of ts) if (t.date) by[t.date] = (by[t.date] || 0) + t.pnl;
  let sofar = 0; const l = [0, ...Object.keys(by).sort().map(k => sofar += by[k])]; if (l.length < 2) return '';
  const lo = Math.min(...l), hi = Math.max(...l), y = v => (27 - (v - lo) / (hi - lo || 1) * 24).toFixed(1), x = i => (1 + i / (l.length - 1) * 88).toFixed(1), line = l.map((v, i) => x(i) + ' ' + y(v)).join('L');
  return `<svg class="spark" viewBox="0 0 90 30" aria-hidden="true"><path d="M1 ${y(0)}L${line}L89 ${y(0)}Z" fill="currentColor" fill-opacity=".16"/><path d="M${line}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
const SETTINGS = '<div class="duo"><button class="link" style="text-align:center" data-a="share">Share your journal</button><button class="link" style="text-align:center" data-a="rules">Rules and settings</button></div>';
// A line that opens a form when tapped, or just a line for someone who can only look.
const line = (attr, inner) => VIEW ? `<div class="row">${inner}</div>` : `<button class="row" ${attr}>${inner}</button>`;
// One card per account, green when it is up and red when it is down, with the totals of the chosen firm and month above. Everything is added with the + button.
const myFirms = () => [...new Set((B.accounts || []).map(a => a.firm))].sort((a, b) => a.localeCompare(b));
function accountsView() {
  if (!B.pnl) return waiting();
  if (!B.accounts.length && VIEW) return `${warning()}<section class="card empty"><h2>No accounts yet</h2></section>`;
  if (!B.accounts.length) return `${warning()}<section class="card empty"><h2>No accounts yet</h2><p>Add your first account to track its P&amp;L, costs and payouts.</p><button class="act" data-a="firms">Add account</button></section>
    ${SETTINGS}`;
  const m = S.period ?? thisMonth(), f = S.firm, list = B.accounts.filter(a => !f || a.firm === f).sort((a, b) => (a.status === 'Closed') - (b.status === 'Closed') || a.firm.localeCompare(b.firm) || byName(a, b));
  const ids = new Set(list.map(a => a.id)), book = B.money.filter(x => ids.has(x.account)), cash = book.filter(x => inMonth(m, x)), t = totals(cash);
  const ts = real().filter(x => (!m || x.date.startsWith(m)) && (!f || ids.has(x.of))), loose = ts.filter(x => !x.of), pnl = pnlOf(ts), lump = m ? totals(book.filter(x => x.what === LUMP)) : null;
  const active = list.filter(a => a.status !== 'Closed').length;
  const since = totals(book), dash0 = v => v ? money(v, 1) : '<i>–</i>';
  const arrow = (step, name, path) => `<button data-pm="${step}" aria-label="${name}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`;
  return `${warning()}
  <section class="card total"><div class="bar">${m ? `${arrow(-1, 'Previous month', 'M15 5l-7 7 7 7')}<h2>${monthName(m).replace(/ (\d+)$/, ' <span>$1</span>')}</h2>${arrow(1, 'Next month', 'M9 5l7 7-7 7')}` : '<h2 class="all">All time</h2>'}<button class="link" data-period="${m ? 'all' : 'month'}">${m ? 'All time' : 'By month'}</button></div>
    <div class="mute">P&amp;L</div><div class="hero ${tone(pnl)}">${money(pnl, 1)}</div>
    <div class="tri"><div><span class="mute">Spent</span><b>${money(t.spent, 1)}</b></div><div><span class="mute">Payouts</span><b>${money(t.out, 1)}</b></div><div><span class="mute">In pocket</span><b class="${tone(t.net)}">${money(t.net, 1)}</b></div></div>
    ${lump && lump.spent + lump.out ? `<button class="since" data-period="all"><span>Since the start</span><span>Spent <em>${money(since.spent, 1)}</em></span><span>In pocket <em class="${tone(since.net)}">${money(since.net, 1)}</em></span></button>` : ''}</section>
  <div class="list">${list.map(a => { const x = totals(cash.filter(c => c.account === a.id)), mine = ts.filter(c => c.of === a.id), n = pnlOf(mine);
    return `<button class="card acc${n > 0 ? ' up' : n < 0 ? ' down' : ''}${a.status === 'Closed' ? ' closed' : ''}" data-account="${esc(a.id)}"><div class="l1"><div><strong>${esc(a.label)}</strong><small>${esc(f ? a.status : a.firm + ' · ' + a.status)}</small></div>${curve(mine)}<b class="${tone(n)}">${money(n, 1)}</b></div>
      <div class="l2"><span>Spent<em>${dash0(x.spent)}</em></span><span>Payouts<em>${dash0(x.out)}</em></span><span>In pocket<em class="${tone(x.net)}">${x.spent || x.out ? money(x.net, 1) : dash0(0)}</em></span></div></button>` }).join('')}
    ${loose.length ? `<div class="card acc"><div class="l1"><div><strong>Deleted accounts</strong><small>Still counted in your totals</small></div><b class="${tone(pnlOf(loose))}">${money(pnlOf(loose), 1)}</b></div></div>` : ''}</div>
  ${COPIES.includes(f) && active > 1 ? `<p class="mute" style="margin:0;text-align:center">Copy group: ${active} accounts traded together</p>` : ''}
  ${VIEW ? '' : SETTINGS + `<button class="plus" data-a="add" aria-label="Add"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>`}`;
}
// The view-only link. Whoever has it sees the whole journal, so the sheet says so before there is one.
const shareUrl = code => location.origin + location.pathname + '#view=' + code;
async function shareSheet() {
  shareView('<p class="mute">Checking your link</p>'); const mine = open;
  try { const code = await cloud.link.get(); if (open === mine) shareState(code) }
  catch { if (open === mine) shareView('<p class="bad">Can\'t check your link right now. Check your connection and try again.</p><button class="act" data-a="share">Try again</button>') }
}
const shareView = body => sheet({kind: 'share'}, `<h2 style="font-size:20px;margin:0 0 8px">Share your journal</h2>${body}<p class="bad" id="f-bad" role="alert" hidden></p>${closeLink}`);
function shareState(code) {
  const sees = '<p style="margin:0 0 8px">The person sees all of it, with your real numbers: P&amp;L, trades with your notes and screenshots, accounts, costs and payouts. They can\'t change anything.</p>';
  shareView(code ? `<p style="margin:0 0 8px"><b class="pos">Your link is on.</b> Anyone who has it can open your journal.</p>${sees}<button class="act" data-link="send">Send the link</button><div class="duo" style="margin-top:12px"><button class="act alt" data-link="copy">Copy link</button><button class="act alt" data-link="open">Preview it</button></div>
    <div class="duo"><button class="link" data-link="new">Make a new link</button><button class="link neg" style="text-align:right" data-link="off">Switch off</button></div>`
    : `${sees}<p class="mute" style="margin:0">Anyone who gets the link can open it, so send it only to someone you trust. You can switch it off here at any time.</p><button class="act" data-link="make">Make my link</button>`);
  open.code = code;
}
async function linkTap(b) {
  const does = b.dataset.link, mine = open, url = shareUrl(mine.code), here = () => open === mine;
  if (does === 'open') return window.open(url, '_blank', 'noopener');
  if (does === 'copy') return navigator.clipboard.writeText(url).then(() => { b.textContent = 'Copied' }, () => complain('Could not copy the link. Try Send the link.'));
  if (does === 'send') return navigator.share ? navigator.share({url}).catch(e => { if (e.name !== 'AbortError') complain('Could not open the share menu. Try Copy link.') }) : complain('This browser has no share menu. Use Copy link.');
  if (does !== 'make' && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to confirm'; return complain('The link you sent stops working right away.') }
  const all = $('sheet').querySelectorAll('button'); all.forEach(x => x.disabled = true);
  try {
    if (does !== 'make') await cloud.link.off();
    const code = does === 'off' ? '' : await cloud.link.make();
    if (here()) shareState(code);
  } catch { if (here()) { await shareSheet(); complain('That did not work. Check your connection, then look here if your link is on or off.') } }
}
const choice = (attr, name, hint) => `<button class="row" ${attr}><div><strong>${name}</strong>${hint ? `<small>${hint}</small>` : ''}</div></button>`;
const closeLink = '<button class="link" style="width:100%;text-align:center;margin-top:8px" data-a="close">Close</button>';
function addMenu() {
  const f = S.firm;
  sheet({kind: 'menu'}, `<h2 style="font-size:20px;margin:0 0 8px">Add${f ? ' to ' + esc(f) : ''}</h2><div>${choice(`data-a="pnl" data-firm-only="${esc(f)}"`, 'P&amp;L', 'What each account made on a day')}${choice('data-add="spent"', 'Cost', 'Evaluation, activation, reset or fee')}${choice('data-add="out"', 'Payout', 'Money taken out')}${choice(f ? `data-new="${esc(f)}"` : 'data-a="firms"', 'Account', f ? '' : 'At a firm you use, or a new one')}</div>${closeLink}`);
}
function firmMenu() {
  const list = myFirms().length ? myFirms() : FIRMS;
  sheet({kind: 'menu'}, `<h2 style="font-size:20px;margin:0 0 8px">Which firm?</h2><div>${list.map(f => choice(`data-new="${esc(f)}"`, esc(f), '')).join('')}${choice('data-new=""', 'Another firm', '')}</div>${closeLink}`);
}
// The morning brief, written in French by a scheduled task and read here. Every text is escaped and only https links are shown.
const newsView = () => pricesView() + briefView();
function briefView() {
  const all = S.news ||= cloud.oldNews(), card = (t, body) => body ? `<section class="card"><h2 class="nh">${t}</h2>${body}</section>` : '', str = v => typeof v === 'string' ? v.trim() : '', list = v => Array.isArray(v) ? v.filter(Boolean) : [];
  const blank = (t, x) => `<section class="card empty"><h2>${t}</h2><p>${x}</p></section>`;
  if (!all?.length) return S.newsBad ? `<section class="card empty"><h2>Can't open the news</h2><p>Check your connection and try again.</p>${retry.replace('<button', '<button class="act"')}</section>` : all ? blank('No news yet', 'Your first brief arrives on the next weekday morning, around 7:00 Paris time.') : blank('Opening the news', '');
  const i = S.newsDay = Math.min(Math.max(0, S.newsDay || 0), all.length - 1), {date, slot, data: n, updated_at: at} = all[i], pm = slot === 'afternoon', today = iso(new Date());
  const arrow = (step, name, path, off) => `<button data-news="${step}" aria-label="${name}"${off ? ' disabled' : ''}><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`;
  const item = (t, x) => `<div class="ni">${t ? `<strong>${esc(t)}</strong>` : ''}${x ? `<p>${esc(x)}</p>` : ''}</div>`, tone = str(n.mood?.tone).toLowerCase(), c = n.crypto || {};
  const macro = list(n.macro).map(m => `<div class="row"><b class="nt">${esc(str(m.time) || '–')}</b><div>${esc(str(m.name))}${str(m.expected) ? `<small>Attendu : ${esc(str(m.expected))}</small>` : ''}</div>${m.careful === true ? '<b class="tag">Prudence</b>' : ''}</div>`).join('');
  const links = list(n.sources).filter(s => /^https:\/\/[^\s"'<>]+$/.test(str(s.url))).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(str(s.title) || new URL(s.url).hostname)}</a>`).join('');
  return `${S.newsBad ? `<div class="note"><p>No connection right now. Showing the last copy.</p>${retry}</div>` : ''}
  <div class="nd">${arrow(1, 'Earlier brief', 'M15 5l-7 7 7 7', i === all.length - 1)}<div><h2>${date === today ? 'Today' : fmt(date, {weekday: 'long'})}, ${pm ? 'before the US open' : 'morning'}</h2><span class="mute">${fmt(date, {day: 'numeric', month: 'long', year: 'numeric'})}, written at ${clock(at)}</span></div>${arrow(-1, 'Later brief', 'M9 5l7 7-7 7', !i)}</div>
  ${!i && date < today && !weekend(today) ? `<p class="mute" style="margin:0;text-align:center">Today's brief arrives around 7:00 Paris time.</p>` : ''}
  <div class="nb" lang="fr"><section class="card"><div class="head"><h2>Ambiance générale</h2>${tone ? `<b class="mood ${tone === 'risk-on' ? 'pos' : tone === 'risk-off' ? 'neg' : ''}">${esc(tone[0].toUpperCase() + tone.slice(1))}</b>` : ''}</div><p>${esc(str(n.mood?.text))}</p></section>
  ${card('À surveiller', str(n.watch) && `<p>${esc(str(n.watch))}</p>`)}
  ${card('Annonces US du jour', macro || '<p class="mute">Aucune annonce à fort impact.</p>')}
  ${card('News marquantes', list(n.headlines).map(h => item(str(h.title), str(h.text))).join(''))}
  ${card('Résultats d’entreprises', list(n.earnings).map(h => item(str(h.name), str(h.text))).join(''))}
  ${card('Crypto', (str(c.btc) || str(c.eth) ? `<p class="mute" style="margin-bottom:6px">Prix à ${clock(at)}, au moment du brief</p><div class="duo"><div><span class="mute">Bitcoin</span><b>${esc(str(c.btc) || '–')}</b></div><div><span class="mute">Ethereum</span><b>${esc(str(c.eth) || '–')}</b></div></div>` : '') + (str(c.text) ? `<p style="margin-top:8px">${esc(str(c.text))}</p>` : '') + list(c.news).map(x => item('', str(x))).join(''))}
  ${links ? `<div class="src"><span class="mute">Sources</span>${links}</div>` : ''}</div>`;
}
// Dashboard card: this month's total, then one line per firm when all accounts are shown.
function firmCard(ts) {
  const m = thisMonth(), inM = ts.filter(t => t.date.startsWith(m)), cash = S.sample ? [] : (B.money || []).filter(x => inMonth(m, x));
  const firmOf = x => B.accounts?.find(a => a.id === x.account)?.firm, firms = [...new Set([...ts.map(t => t.firm), ...cash.map(firmOf)].filter(Boolean))];
  const rows = firms.map(f => ({f, p: pnlOf(inM.filter(t => t.firm === f)), c: totals(cash.filter(x => firmOf(x) === f))})).sort((a, b) => b.p - a.p);
  const loose = inM.filter(t => !t.firm); if (loose.length) rows.push({f: 'Deleted accounts', p: pnlOf(loose), c: null});
  const total = pnlOf(inM), top = `<div class="mute">${monthName(m)}, ${esc(S.acct.slice(5) || 'all accounts together')}</div><div class="hero ${tone(total)}">${money(total, 1)}</div><div class="mute">${plural(new Set(inM.map(t => t.date)).size, 'trading day')} this month</div>`;
  const sea = '<canvas id="waves" aria-hidden="true"></canvas>';
  if (S.acct || !firms.length) return `<section class="card sea">${sea}${top}</section>`;
  return `<section class="card sea">${sea}${top}<div style="margin-top:10px;border-top:1px solid var(--line)"></div>${rows.map(({f, p, c}) =>
    `<button class="row" data-tab="accounts"><div>${esc(f)}${c && !S.sample ? `<small>Spent ${money(c.spent, 1)}, payouts ${money(c.out, 1)}</small>` : ''}</div><b class="${tone(p)}">${money(p, 1)}</b></button>`).join('')}</section>`;
}
function sheet(o, html) { open = o; $('sheet').setAttribute('aria-label', {trade: 'Trade details', account: 'Account details'}[o.kind] || 'Entry form');
  $('sheet').innerHTML = html; if (!$('sheet').open) $('sheet').showModal() }
function accountSheet(id) {
  const a = B.accounts.find(x => x.id === id); if (!a) return $('sheet').close();
  const list = moneyOf(id).sort((x, y) => y.date.localeCompare(x.date)), t = totals(list), ts = real().filter(x => x.of === id).sort((x, y) => y.date.localeCompare(x.date)), m = S.period || thisMonth(), p = pnlOf(ts), pm = pnlOf(ts.filter(x => x.date.startsWith(m)));
  sheet({kind: 'account', id}, `<div class="mute">${esc(a.firm)} · ${a.status}</div><h2 style="font-size:22px;margin:0 0 10px">${esc(a.label)}</h2>
    <div class="duo" style="margin-bottom:12px"><div><span class="mute">PNL ${monthName(m)}</span><b class="${tone(pm)}">${money(pm, 1)}</b></div><div><span class="mute">PNL all time</span><b class="${tone(p)}">${money(p, 1)}</b></div></div>
    <div class="tri"><div><span class="mute">Spent</span><b>${money(t.spent, 1)}</b></div><div><span class="mute">Payouts</span><b>${money(t.out, 1)}</b></div><div><span class="mute">In pocket</span><b class="${tone(t.net)}">${money(t.net, 1)}</b></div></div>
    <p class="mute" style="margin:4px 0 0">Spent, payouts and in pocket are for all time.</p>
    ${VIEW ? '' : `<button class="act" data-a="pnl" data-for="${esc(id)}">Add P&amp;L</button>
    <div class="duo" style="margin:12px 0 8px"><button class="act alt" data-add="spent" data-for="${esc(id)}">Add cost</button><button class="act alt" data-add="out" data-for="${esc(id)}">Add payout</button></div>`}
    ${ts.length ? `<h3>P&amp;L by day</h3>${ts.slice(0, 10).map(x => line(`data-a="pnl" data-for="${esc(id)}" data-date="${x.date}"`, `<div>${x.date ? fmt(x.date, {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'}) : 'No date'}</div><b class="${tone(x.pnl)}">${money(x.pnl, 1)}</b>`)).join('')}${ts.length > 10 ? '<p class="mute">Older days are in the calendar.</p>' : ''}` : ''}
    <h3>Costs and payouts</h3>${list.map(m => line(`data-money="${esc(m.id)}"`, `<div>${esc(m.what || 'Entry')}<small>${esc([m.date && fmt(m.date, {day: 'numeric', month: 'short', year: 'numeric'}), m.note].filter(Boolean).join(' · '))}</small></div><b class="${m.type === 'out' ? 'pos' : 'neg'}">${money(m.type === 'out' ? m.amount : -m.amount, 1)}</b>`)).join('') || '<p class="mute">No money entered yet.</p>'}
    ${VIEW ? closeLink : `<button class="link" data-more="${esc(id)}">Add more accounts like this</button>
    <div class="duo"><button class="link" data-edit="${esc(id)}">Edit account</button><button class="link" style="text-align:right" data-a="close">Close</button></div>`}`);
}
const opts = (list, v) => list.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
const formEnd = (isNew, del) => `<p class="bad" id="f-bad" role="alert" hidden></p><button class="act" id="f-save">Save</button>
  <div class="duo"><button type="button" class="link" data-a="cancel">Cancel</button>${isNew ? '' : `<button type="button" class="link neg" style="text-align:right" data-a="delete">${del}</button>`}</div></form>`;
function accountForm(o) {
  const a = B.accounts.find(x => x.id === o.id) || {firm: o.firm, name: o.name || '', status: o.status || 'Evaluation'};
  sheet({...o, kind: 'editAccount'}, `<form novalidate><h2>${o.isNew ? 'Add account' : 'Edit account'}</h2>
    <label for="f-firm">Firm<input id="f-firm" maxlength="60" autocomplete="off" placeholder="Name of the firm" value="${esc(a.firm)}"></label>
    <label for="f-name">Account name<input id="f-name" maxlength="60" autocomplete="off" placeholder="Such as 50K Express Funded" value="${esc(a.name)}"></label>
    <label for="f-status">Status<select id="f-status">${opts(STATUS, a.status)}</select></label>
    ${o.isNew ? `<label for="f-count">How many of these?<select id="f-count">${opts([...Array(10)].map((_, i) => String(i + 1)), '1')}</select></label>
    <div class="duo"><label for="f-spent">Spent so far, each ($)<input id="f-spent" inputmode="decimal" autocomplete="off" placeholder="Optional"></label>
    <label for="f-out">Paid out so far, each ($)<input id="f-out" inputmode="decimal" autocomplete="off" placeholder="Optional"></label></div><p class="mute" style="margin:12px 0 0">Accounts with the same name are numbered for you.</p>` : ''}${formEnd(o.isNew, 'Delete account')}`);
}
function moneyForm(o) {
  const m = B.money.find(x => x.id === o.id) || {type: o.type, what: WHAT[o.type][0], amount: '', date: iso(new Date()), note: '', account: o.account || ''};
  const firms = [...new Set(B.accounts.map(a => a.firm))].sort();
  sheet({...o, kind: 'editMoney', type: m.type}, `<form novalidate><h2>${m.type === 'out' ? 'Money taken out' : 'Money spent'}</h2>
    <label for="f-amount">Amount ($)<input id="f-amount" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${esc(m.amount)}"></label>
    <label for="f-account">Account<select id="f-account">${m.account ? '' : '<option value="">Choose an account</option>'}${firms.map(f => `<optgroup label="${esc(f)}">${B.accounts.filter(a => a.firm === f).sort(byName).map(a => `<option value="${esc(a.id)}"${a.id === m.account ? ' selected' : ''}>${esc(a.label)}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <label for="f-what">For<select id="f-what">${opts(WHAT[m.type].includes(m.what) ? WHAT[m.type] : [...WHAT[m.type], m.what], m.what)}</select></label>
    <label for="f-date">Date<input id="f-date" type="date" value="${esc(m.date)}"></label>
    <label for="f-note">Note<input id="f-note" maxlength="200" autocomplete="off" placeholder="Optional" value="${esc(m.note)}"></label>${formEnd(o.isNew, 'Delete entry')}`);
}
// One day's P&L, with a line for each account. Each account has one figure per day, so typing a day again corrects it.
const pnlId = (account, date) => account + '-' + date;
function pnlForm(o) {
  const has = a => B.pnl.some(x => x.of === a.id && x.date === (o.date || iso(new Date())));
  const list = B.accounts.filter(a => o.account ? a.id === o.account : (!o.firm || a.firm === o.firm) && (a.status !== 'Closed' || o.date && has(a))).sort((a, b) => a.firm.localeCompare(b.firm) || byName(a, b));
  sheet({...o, kind: 'editPnl', lines: list.map(a => a.id)}, `<form novalidate><h2>Add P&amp;L</h2><p class="mute" style="margin:0">${list.length ? 'What each account made that day. Tap + to change it to a loss. Leave an account empty to skip it.' : 'Add an account first, under Accounts.'}</p>
    <label for="f-date">Date<input id="f-date" type="date" value="${esc(o.date || iso(new Date()))}"></label>
    ${list.map((a, i) => `<div class="line"><label for="p-${i}">${esc(a.label)}<small>${esc(a.firm)}</small><small id="p-${i}-now"></small></label><button type="button" class="sign" id="s-${i}" data-sign="1"></button><input id="p-${i}" data-line="${i}" inputmode="decimal" autocomplete="off" placeholder="0.00"></div>`).join('')}${formEnd(true)}`);
  fillLines();
}
const savedPnl = i => B.pnl.find(x => x.id === pnlId(open.lines[i], $('f-date').value));
function setSign(i, n) { const b = $('s-' + i); b.dataset.sign = n; b.textContent = n < 0 ? '\u2212' : '+'; b.setAttribute('aria-label', n < 0 ? 'Loss. Tap for profit' : 'Profit. Tap for loss') }
// Shows what is saved for the chosen date. A line already typed in is kept when the date changes.
function fillLines() {
  open.lines.forEach((_, i) => { const x = savedPnl(i), f = $('p-' + i);
    if (!f.dataset.typed) { f.value = x ? Math.abs(x.pnl) : ''; setSign(i, x?.pnl < 0 ? -1 : 1) }
    $('p-' + i + '-now').textContent = x ? 'Saved: ' + money(x.pnl, 1) : '' });
}
function savePnl() {
  const date = $('f-date').value, jobs = []; if (!open.lines.length) return complain('Add an account first, under Accounts.');
  if (!date) return complain('Choose the date.');
  for (let i = 0; i < open.lines.length; i++) {
    const account = open.lines[i], old = savedPnl(i), f = $('p-' + i), raw = f.value.trim(), id = pnlId(account, date), a = B.accounts.find(x => x.id === account);
    if (!raw) { if (old && f.dataset.typed) jobs.push(() => cloud.collection('pnl').doc(id).delete()); continue }
    const less = /^[-\u2212]/.test(raw), n = amount(raw.replace(/^[-+\u2212]/, ''), true); if (n === null) return complain('Enter amounts as numbers, such as 300 or 325.50.');
    const pnl = n ? n * (less ? -1 : +$('s-' + i).dataset.sign) : 0;
    if (!old || old.pnl !== pnl) jobs.push(() => cloud.collection('pnl').doc(id).set({account, name: a?.label || '', date, pnl}));
  }
  if (!jobs.length && !open.lines.some((_, i) => savedPnl(i))) return complain('Enter what at least one account made.');
  write(jobs, back);
}
// Tom's four kinds of trade: how it was traded against how it ended. `plan` holds the process: 'Yes' is good, 'No' is weak.
// 0 while a trade is open, stop flat or has no process filled in, because it then neither won nor lost, or can't be judged.
const TYPES = ['', 'Good process, made money', 'Good process, lost money', 'Weak process, lost money', 'Weak process, made money'];
// Good trades are 1 and 2, also when 2 loses. 4 is the worst: the money rewards the wrong habit.
const TYPENOTE = ['', '', ' You did the right thing.', '', ' The one to avoid: it rewards the wrong habit.'];
const PROCESS = {Yes: 'Good', No: 'Weak'};
const typeOf = (plan, out) => !PROCESS[plan] || out !== 'Win' && out !== 'Loss' ? 0 : plan === 'Yes' ? (out === 'Win' ? 1 : 2) : out === 'Loss' ? 3 : 4;
function showType() {
  const plan = $('f-plan').value, n = amount($('f-amount').value.trim(), true), out = n === null ? 'Open' : outcome(n * $('f-sign').value, S.rules.limit), type = typeOf(plan, out);
  for (const b of $('sheet').querySelectorAll('[data-process]')) b.setAttribute('aria-pressed', b.dataset.process === plan);
  $('f-type').textContent = type ? `Type ${type}: ${TYPES[type].toLowerCase()}.${TYPENOTE[type]}` : !plan ? 'Good: right entry, right size, stop not moved. Weak: FOMO, revenge, or no proper setup.' : out === 'Open' ? 'The type is added with the result.' : 'Stop flat, so this trade has no type.';
}
const NAMES = {OB: 'OB, order block', FVG: 'FVG, fair value gap'};
const price = n => String(n); // plain, as Tom types it: 20000 or 20000.25, never 20,000.00
function tradeForm(o) {
  const t = B.trades.find(x => x.id === o.id) || {date: iso(new Date()), time: '', setup: '', entry: null, exit: null, points: null, pnl: null, risk: null, micros: null}, had = t.setup ? t.setup.split(' + ') : [];
  const pick = (id, name, list, v) => `<label for="${id}">${name}<select id="${id}"><option value="">Not set</option>${opts(v && !list.includes(v) ? [...list, v] : list, v)}</select></label>`;
  sheet({...o, kind: 'editTrade', at: t.row || Date.now()}, `<form novalidate><h2>${o.isNew ? 'Add trade' : t.pnl === null ? 'Add result' : 'Edit trade'}</h2><p class="mute" style="margin:0">Enter a copied trade once. Trades don't count in your P&amp;L or calendar.</p>
    ${o.isNew || t.pnl === null ? `<label for="f-said">${o.isNew ? 'Speak your trade' : 'Speak the result'}<textarea id="f-said" rows="3" maxlength="3000" autocomplete="off" placeholder="${o.isNew ? 'Long at 20000, order block, feeling patient' : 'Out at 20050, made 200 dollars'}"></textarea></label>
    <p class="mute heard" id="f-heard" aria-live="polite">${SAYIT}</p>` : ''}
    <div class="duo">${pick('f-side', 'Side', PICK.side, t.side)}
    <label for="f-entry">Entry price<input id="f-entry" inputmode="decimal" autocomplete="off" placeholder="Optional" value="${esc(t.entry)}"></label></div>
    <div class="picks" role="group" aria-label="Setup"><span>Setup, tap all that apply</span>${[...new Set([...PICK.setup, ...had])].map(x => `<button type="button" data-setup="${esc(x)}" aria-pressed="${had.includes(x)}"${NAMES[x] ? ` aria-label="${NAMES[x]}"` : ''}>${esc(x)}</button>`).join('')}</div>
    <div class="duo"><label for="f-date">Date<input id="f-date" type="date" value="${esc(t.date)}"></label>
    <label for="f-time">Start time<input id="f-time" type="time" value="${esc(t.time)}"></label></div>
    <h3>Result</h3><p class="mute" style="margin:0">Still in the trade? Leave this empty, save, and add it later.</p>
    <div class="duo"><label for="f-exit">Exit price<input id="f-exit" inputmode="decimal" autocomplete="off" placeholder="Optional" value="${esc(t.exit)}"></label>
    <label for="f-end">End time<input id="f-end" type="time" value="${esc(t.end)}"></label></div>
    <div class="sumline"><span>Points</span><output id="f-points" for="f-side f-entry f-exit"></output></div>
    <div class="duo"><label for="f-sign">Profit or loss<select id="f-sign"><option value="1">Profit</option><option value="-1"${t.pnl < 0 ? ' selected' : ''}>Loss</option></select></label>
    <label for="f-amount">Amount ($)<input id="f-amount" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${t.pnl === null ? '' : esc(Math.abs(t.pnl))}"></label></div>
    <div class="picks" role="group" aria-label="Process"><span>Process</span>${Object.entries(PROCESS).map(([k, n]) => `<button type="button" data-process="${k}" aria-pressed="false">${n}</button>`).join('')}<input type="hidden" id="f-plan" value="${esc(t.plan)}"></div>
    <p class="mute" id="f-type" aria-live="polite" style="margin:8px 0 0"></p>
    <label class="pick" for="f-shot"><span id="f-picktext"></span><input id="f-shot" type="file" accept="image/*"></label><div id="f-shotbox"></div>
    <div class="duo"><label for="f-risk">Risk ($)<input id="f-risk" inputmode="decimal" autocomplete="off" placeholder="Optional" value="${esc(t.risk)}"></label><label for="f-micros">Micros<input id="f-micros" inputmode="numeric" autocomplete="off" placeholder="Optional" value="${esc(t.micros)}"></label>
    </div>${pick('f-mood', 'Mood', PICK.mood, t.mood)}
    <label for="f-note">Notes<textarea id="f-note" rows="2" autocomplete="off" placeholder="Optional">${esc(t.notes)}</textarea></label>${formEnd(o.isNew, 'Delete trade')}`);
  shot = t.shot ? {id: t.shot} : null; drawShot(); showPoints();
  if ($('f-said')) { open.was = Object.fromEntries(SPOKEN.map(id => [id, $(id).value])); open.was.setup = t.setup || ''; open.byHand = new Set(); $('f-said').focus() }
}
// What Tom dictates with the keyboard's microphone fills the form. It only ever touches fields that were empty and that weren't changed by hand,
// and starts over from the whole text each time, because dictation corrects itself while it runs. The words are added to the notes on Save.
const SAYIT = 'Tap the microphone on your keyboard and talk. Your words fill the form below and are kept in the notes.';
const SPOKEN = ['f-side', 'f-entry', 'f-exit', 'f-time', 'f-end', 'f-amount', 'f-sign', 'f-risk', 'f-micros', 'f-plan', 'f-mood'];
function hear() {
  const text = $('f-said').value, was = open.was, free = id => !open.byHand.has(id) && (id === 'f-sign' ? !was['f-amount'] : !was[id]);
  const r = readTrade(text, {side: was['f-side'] || open.byHand.has('f-side') && $('f-side').value || '', closing: !open.isNew}), got = [];
  const put = (id, v, words) => { if (!free(id)) return; const on = v !== undefined; $(id).value = on ? v : was[id]; $(id).classList.toggle('told', on); if (on && words) got.push(words) };
  put('f-side', r.side, r.side); put('f-entry', r.entry, 'entry ' + r.entry);
  if (free('setup')) { for (const b of $('sheet').querySelectorAll('[data-setup]')) b.setAttribute('aria-pressed', !!r.setups?.includes(b.dataset.setup)); if (r.setups) got.push(r.setups.join(' + ')) }
  put('f-time', r.time, 'start ' + r.time); put('f-exit', r.exit, 'exit ' + r.exit); put('f-end', r.end, 'end ' + r.end);
  const n = pricePoints();
  put('f-amount', r.amount, (r.sign < 0 ? 'loss of $' : 'profit of $') + r.amount); put('f-sign', r.sign ? String(r.sign) : n ? (n < 0 ? '-1' : '1') : undefined);
  put('f-risk', r.risk, 'risk $' + r.risk); put('f-micros', r.micros, plural(r.micros, 'micro')); put('f-plan', r.plan, r.plan === 'Yes' ? 'good process' : 'weak process'); put('f-mood', r.mood, r.mood);
  showPoints();
  $('f-heard').textContent = !text.trim() ? SAYIT : [got.length ? 'Filled in: ' + got.join(', ') + '.' : 'Nothing to fill in yet.', r.unsure.length ? 'Not sure about ' + r.unsure.join(', ') + ', so I left that for you.' : '', got.length ? 'Check it, then save.' : ''].filter(Boolean).join(' ');
}
// Points come from the prices: exit minus entry for a long, entry minus exit for a short. null until all three are filled in.
function pricePoints() {
  const a = amount($('f-entry').value.trim()), b = amount($('f-exit').value.trim()), side = $('f-side').value;
  return a && b && side ? Math.round((side === 'Short' ? a - b : b - a) * 100) / 100 || 0 : null;
}
// Points typed before the app worked them out stay with their trade until it gets both prices.
const typedPoints = t => t && t.points != null && (t.entry == null || t.exit == null) ? Math.abs(t.points) * $('f-sign').value || 0 : null;
function showPoints(typing) {
  const n = pricePoints(), p = n ?? typedPoints(B.trades.find(t => t.id === open.id)), out = $('f-points');
  if (typing && n) $('f-sign').value = n < 0 ? '-1' : '1';
  out.className = p === null ? 'mute' : tone(p);
  out.textContent = p !== null ? pts(p) : $('f-entry').value && $('f-exit').value && !$('f-side').value ? 'Choose Long or Short' : 'Worked out from the prices';
  showType();
}
// The screenshot of the open trade form: {id} is saved, {blob, url} is picked but not yet uploaded, null is none.
let shot = null;
const shotBox = s => `<div class="shot"><img ${s.url ? `src="${esc(s.url)}"` : `data-shot="${esc(s.id)}"`} alt="Screenshot of the trade"></div>`;
// Screenshots are private, so each is downloaded with the sign-in and shown from memory. The last few stay ready.
const seen = new Map();
function loadShots() {
  for (const img of document.querySelectorAll('img[data-shot]')) { const id = img.dataset.shot; delete img.dataset.shot;
    if (!seen.has(id)) { seen.set(id, cloud.shots.open(id)); seen.get(id).catch(() => seen.delete(id)); if (seen.size > 8) { const [k, p] = seen.entries().next().value; seen.delete(k); p.then(URL.revokeObjectURL, () => {}) } }
    seen.get(id).then(u => img.src = u, () => { if (img.parentNode) img.parentNode.innerHTML = '<p>The screenshot could not be loaded. Check your connection and open the trade again.</p>' }) }
}
function drawShot() {
  if (!$('f-shotbox')) return;
  $('f-shotbox').innerHTML = shot ? shotBox(shot) + '<button type="button" class="link neg" data-a="noshot">Remove screenshot</button>' : '';
  $('f-picktext').textContent = shot ? 'Replace screenshot' : 'Add screenshot'; loadShots();
}
async function pickShot(file) {
  const mine = open; $('f-picktext').textContent = 'Opening';
  const url = URL.createObjectURL(file), img = new Image();
  try {
    img.src = url; await img.decode();
    // Redrawn as a JPEG: small enough to upload on mobile data, and without the photo's location.
    const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .88)); if (!blob) throw 0;
    if (open !== mine) return;
    shot = {blob, url: URL.createObjectURL(blob)}; $('f-bad').hidden = true;
  } catch { if (open === mine) complain('That picture could not be opened. Try another one.') }
  URL.revokeObjectURL(url);
  if (open === mine) drawShot();
}
const minutes = (a, b) => { const m = t => t.slice(0, 2) * 60 + +t.slice(3); return (m(b) - m(a) + 1440) % 1440 }; // a trade may run past midnight
const lasted = t => { if (!t.time || !t.end) return ''; const m = minutes(t.time, t.end); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min' };
const pts = n => (n > 0 ? '+' : n < 0 ? '-' : '') + Math.abs(n).toLocaleString('en-US', {maximumFractionDigits: 5}) + (Math.abs(n) === 1 ? ' point' : ' points');
const back = () => open?.back && B.accounts.some(a => a.id === open.back) ? accountSheet(open.back) : $('sheet').close();
const complain = t => { const b = $('f-bad'); if (b) { b.textContent = t; b.hidden = false } };
// Runs the writes one after another. Ids are fixed when a form opens, so trying again never makes a second copy.
async function write(jobs, done, wait = 15000) {
  const mine = open, btns = [...$('sheet').querySelectorAll('button')], lock = on => btns.forEach(b => b.disabled = on);
  const say = t => { if ($('f-save')) $('f-save').textContent = t };
  lock(true); say('Saving'); let timer;
  try {
    await Promise.race([(async () => { for (const j of jobs) await j() })(), new Promise((_, no) => timer = setTimeout(() => no({code: 'slow'}), wait))]);
    if (open === mine) done();
  } catch (e) {
    if (open !== mine) return;
    lock(false); say('Save');
    complain(e?.code === 'signed_out' ? 'Not saved: you are logged out. Close the app, open it again and log in.' : 'Not saved yet. Check your connection and try again.');
  } finally { clearTimeout(timer) }
}
const dropShot = id => cloud.shots.delete(id).catch(() => {}); // the trade no longer points at it, so a failure only leaves a spare file
function save() {
  const v = id => $(id).value.trim(), col = n => cloud.collection(n);
  if (open.kind === 'editRules') {
    const body = {early: v('f-early').slice(0, 5)};
    for (const k of ['risk', 'stop', 'size', 'limit']) { body[k] = v('f-' + k) ? amount(v('f-' + k), true) : null; if (v('f-' + k) && body[k] === null) return complain('Enter numbers, such as 250.') }
    body.limit ??= 0;
    return write([() => col('settings').doc('rules').set(body)], back);
  }
  if (open.kind === 'editAccount') {
    const typed = v('f-firm'), name = v('f-name');
    const firm = [...FIRMS, ...B.accounts.map(a => a.firm)].find(f => f.toLowerCase() === typed.toLowerCase()) || typed;
    if (!firm) return complain('Enter the name of the firm.');
    if (!name) return complain('Enter a name for the account.');
    const status = v('f-status'), ids = Array.from({length: open.isNew ? +v('f-count') : 1}, (_, i) => i ? open.id + '-' + (i + 1) : open.id), jobs = [];
    const same = twins(firm, name).filter(a => !ids.includes(a.id)), mine = B.accounts.find(a => a.id === open.id), next = Math.max(0, ...same.map(a => a.no)) + 1;
    const keep = !open.isNew && mine && !same.some(a => a.no === mine.no); // an edited account keeps its number unless it is taken
    ids.forEach((id, i) => jobs.push(() => col('accounts').doc(id).set({firm, name, status, no: keep ? mine.no : next + i})));
    if (open.isNew) for (const type of ['spent', 'out']) {
      const raw = v('f-' + type); if (!raw || /^0+([.,]0*)?$/.test(raw)) continue;
      const n = amount(raw); if (n === null) return complain('Enter amounts as numbers, such as 149 or 149.50.');
      for (const id of ids) jobs.push(() => col('money').doc(id + '-' + type).set({account: id, type, what: LUMP, amount: n, date: iso(new Date()), note: ''}));
    }
    return write(jobs, back, 60000);
  }
  if (open.kind === 'editPnl') return savePnl();
  if (open.kind === 'editTrade') {
    const n = v('f-amount') ? amount(v('f-amount'), true) : '', entry = v('f-entry') && amount(v('f-entry')), exit = v('f-exit') && amount(v('f-exit')), risk = v('f-risk') && amount(v('f-risk'), true), micros = v('f-micros'), old = B.trades.find(t => t.id === open.id);
    const setup = [...$('sheet').querySelectorAll('[data-setup][aria-pressed=true]')].map(b => b.dataset.setup).join(' + ');
    if (entry === null || exit === null) return complain('Enter prices as numbers, such as 25431.25.');
    if (entry && exit && !v('f-side')) return complain('Choose Long or Short, so the points can be worked out.');
    if (n === null || risk === null) return complain('Enter amounts as numbers, such as 149 or 149.50.');
    if (micros && !/^\d{1,5}$/.test(micros)) return complain('Enter micros as a whole number.');
    if (n === '' && (exit || v('f-end'))) return complain('Enter the amount too, or leave the whole result empty while the trade is open.');
    if (n === '' && !entry && !v('f-side') && !setup) return complain('Enter the entry price, or the amount if the trade is closed.');
    if (!v('f-date')) return complain('Choose the date.');
    const pic = shot, was = old?.shot || '';
    const id = open.id, body = {date: v('f-date'), time: v('f-time').slice(0, 5), end: v('f-end').slice(0, 5), points: pricePoints() ?? typedPoints(old), setup, side: v('f-side'), entry: entry || null, exit: exit || null, pnl: n === '' ? null : n ? n * v('f-sign') : 0, risk: risk === '' ? null : risk, micros: micros === '' ? null : +micros,
      plan: v('f-plan'), mood: v('f-mood'), accountId: old?.accountId || '', account: old?.accountName || '', notes: [v('f-note'), $('f-said') ? v('f-said') : ''].filter(Boolean).join('\n'), at: open.at};
    const jobs = [() => col('trades').doc(id).set({...body, shot: pic?.id || ''})];
    if (pic?.blob && !pic.id) jobs.unshift(async () => { // one upload per picture, also when Save is tapped again
      pic.up ||= cloud.shots.upload(pic.blob).catch(e => { pic.up = null; throw e });
      pic.id = (await pic.up).id;
    });
    if (was && was !== pic?.id) jobs.push(() => dropShot(was));
    return write(jobs, () => $('sheet').close(), pic?.blob ? 60000 : 15000);
  }
  const n = amount(v('f-amount')), account = v('f-account'), date = v('f-date');
  if (n === null) return complain('Enter the amount as a number, such as 149 or 149.50.');
  if (!account) return complain('Choose the account.');
  if (!date) return complain('Choose the date.');
  const id = open.id, body = {account, type: open.type, what: v('f-what'), amount: n, date, note: v('f-note')};
  write([() => col('money').doc(id).set(body)], back);
}
function remove(b) {
  const id = open.id, isAccount = open.kind === 'editAccount', isTrade = open.kind === 'editTrade' || open.kind === 'trade', list = isAccount ? moneyOf(id) : [], made = isAccount ? B.pnl.filter(x => x.of === id) : [];
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to delete';
    return complain(isTrade ? 'This trade will be gone for good.' : !isAccount ? 'This entry will be gone for good.' : list.length + made.length ? `This also deletes its ${[list.length && (list.length === 1 ? '1 money entry' : list.length + ' money entries'), made.length && plural(made.length, 'day') + ' of P&L'].filter(Boolean).join(' and ')} for good. To keep the history, set the status to Closed.` : 'This account will be gone for good.') }
  const del = (c, k) => () => cloud.collection(c).doc(k).delete();
  const pic = isTrade && B.trades.find(t => t.id === id)?.shot;
  write([...list.map(m => del('money', m.id)), ...made.map(x => del('pnl', x.id)), del(isAccount ? 'accounts' : isTrade ? 'trades' : 'money', id), ...(pic ? [() => dropShot(pic)] : [])], isAccount || isTrade ? () => $('sheet').close() : back);
}
const editing = () => !!open?.kind.startsWith('edit');
const fresh = () => cloud.newId();

// ---- views
const all = () => S.sample ? sample().map(t => ({...t, of: '', out: outcome(t.pnl, 0)})) : real();
const log = () => S.sample ? sample() : appTrades();
const lim = () => S.sample ? 15 : S.rules.limit;
const newest = ts => [...ts].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) || b.row - a.row);
let shown = [];
const row = (t, dated) => { shown.push(t); return `<button class="row" data-t="${shown.length - 1}"><div>${esc([t.side, t.setup].filter(Boolean).join(', ') || 'Trade')}
  <small>${esc([dated && t.date && fmt(t.date, {day: 'numeric', month: 'short'}), t.time && t.end ? t.time + ' to ' + t.end : t.time, t.entry != null && 'in at ' + price(t.entry), ].filter(Boolean).join(' · '))}${t.type ? `${t.time || t.entry != null || dated ? ' · ' : ''}<i class="dot y${t.type}"></i>Type ${t.type}` : ''}${t.check && t.check !== 'OK' && !(t.type && t.check === 'Weak process') ? ` <span class="tag">${esc(t.check)}</span>` : ''}</small></div>
  <b class="${t.out === 'Stop Flat' ? '' : tone(t.pnl)}">${t.out === 'Open' ? '<span class="tag">Open</span>' : money(t.pnl, 1)}${t.points == null ? '' : `<small>${pts(t.points)}</small>`}</b></button>` };
const split = (a, b) => a + b ? `<div class="split">${a ? `<i style="flex:${a}"></i>` : '<i hidden></i>'}${b ? `<i style="flex:${b}"></i>` : ''}</div>` : '';
const pct = v => dash(v, x => Math.round(x * 100) + '%');

function radar(parts) {
  const cx = 160, cy = 112, R = 74, pt = (i, r) => { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] };
  const ring = f => parts.map((_, i) => pt(i, R * f(i)).map(n => n.toFixed(1)).join()).join(' ');
  return `<svg viewBox="0 0 320 220" style="display:block;width:100%;max-width:400px;margin:auto" role="img" aria-label="${parts.map(p => p[0] + ' ' + Math.round(p[1])).join(', ')}">
  ${[.25, .5, .75, 1].map(k => `<polygon points="${ring(() => k)}" fill="none" stroke="var(--line)"/>`).join('')}
  <polygon points="${ring(i => parts[i][1] / 100)}" fill="var(--area)" fill-opacity=".2" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>
  ${parts.map((p, i) => { const [x, y] = pt(i, R + 12), an = ['middle', 'start', 'start', 'end', 'end'][i], dy = [-14, -4, 10, 10, -4][i];
    return `<text x="${x}" y="${y + dy}" text-anchor="${an}">${p[0]}<tspan x="${x}" dy="15" style="font-weight:600;fill:var(--ink)">${Math.round(p[1])}</tspan></text>` }).join('')}</svg>`;
}
function nice(lo, hi) {
  if (lo === hi) hi = lo + 1;
  const raw = (hi - lo) / 3, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= raw);
  const t = []; for (let v = Math.floor(lo / step) * step; v < hi + step * .999; v += step) t.push(v);
  return t;
}
function chart(id, days, key) {
  const svg = $(id); if (!svg || !days.length) return;
  const w = svg.clientWidth, h = 190, vals = days.map(d => d[key]), ticks = nice(Math.min(0, ...vals), Math.max(0, ...vals));
  const lo = ticks[0], hi = ticks.at(-1), l = 48, r = 8, y = v => 10 + (hi - v) / (hi - lo) * 150, band = (w - l - r) / days.length, x = i => l + band * (i + .5);
  let s = ticks.map(v => `<line x1="${l}" x2="${w - r}" y1="${y(v)}" y2="${y(v)}" stroke="${Math.abs(v) < 1e-9 ? '#6b6250' : 'var(--line)'}"/><text x="${l - 8}" y="${y(v) + 4}" text-anchor="end">${short(v)}</text>`).join('');
  if (key === 'cum') {
    const pts = vals.map((v, i) => x(i) + ' ' + y(v)).join('L');
    s += `<path d="M${x(0)} ${y(0)}L${pts}L${x(vals.length - 1)} ${y(0)}Z" fill="var(--area)" fill-opacity=".14"/><path d="M${pts}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/><circle cx="${x(vals.length - 1)}" cy="${y(vals.at(-1))}" r="4" fill="var(--accent)"/>`;
  } else {
    const bw = Math.max(1, Math.min(22, band - 2));
    s += vals.map((v, i) => `<rect x="${x(i) - bw / 2}" y="${Math.min(y(0), y(v))}" width="${bw}" height="${Math.max(1, Math.abs(y(v) - y(0)))}" rx="${Math.min(3, bw / 3)}" fill="${days[i].out === 'Stop Flat' ? 'var(--flat)' : v > 0 ? 'var(--winm)' : 'var(--lossm)'}"/>`).join('');
  }
  const lab = d => fmt(d, {day: 'numeric', month: 'short'});
  s += days.length > 1 ? `<text x="${l}" y="184">${lab(days[0].date)}</text><text x="${w - r}" y="184" text-anchor="end">${lab(days.at(-1).date)}</text>` : `<text x="${x(0)}" y="184" text-anchor="middle">${lab(days[0].date)}</text>`;
  svg.innerHTML = s + '<line class="cur" y1="10" y2="160" stroke="var(--ink)" stroke-dasharray="3 3" visibility="hidden"/>';
  const out = $(id + '-v'), cur = svg.querySelector('.cur'), rest = out.dataset.rest;
  svg.onpointermove = svg.onpointerdown = e => {
    const i = Math.max(0, Math.min(days.length - 1, Math.floor((e.clientX - svg.getBoundingClientRect().left - l) / band)));
    cur.setAttribute('x1', x(i)); cur.setAttribute('x2', x(i)); cur.setAttribute('visibility', 'visible');
    out.textContent = lab(days[i].date) + ': ' + money(vals[i]);
  };
  svg.onpointerleave = svg.onpointercancel = () => { cur.setAttribute('visibility', 'hidden'); out.textContent = rest };
}

const addPnl = () => B.pnl && !VIEW ? '<button class="act" style="margin:0" data-a="pnl">' + PLUS + 'Add P&amp;L</button>' : '';
const addTrade = () => B.trades && !VIEW ? '<button class="act" style="margin:0" data-a="trade">' + PLUS + 'Add trade</button>' : '';
// US market days off. Stock market: NYSE's 2026 to 2028 calendar. NASDAQ futures: CME Globex hours as listed by Topstep (2026) and by CrossTrade and FinanceCalendar (2027).
// A third value is when NASDAQ futures stop that day, in UTC. Without one they are closed all day. A fourth means the stock market also trades a short day.
const OFF = {
  '2026-01-01': ["New Year's Day"], '2026-01-19': ['Martin Luther King Day', '18:00'], '2026-02-16': ["Presidents' Day", '18:00'], '2026-04-03': ['Good Friday', '13:15'], '2026-05-25': ['Memorial Day', '17:00'],
  '2026-06-19': ['Juneteenth', '17:00'], '2026-07-03': ['Independence Day (observed)', '17:00'], '2026-09-07': ['Labor Day', '17:00'], '2026-11-26': ['Thanksgiving', '18:00'], '2026-11-27': ['Day after Thanksgiving', '18:15', 1],
  '2026-12-24': ['Christmas Eve', '18:15', 1], '2026-12-25': ['Christmas Day'],
  '2027-01-01': ["New Year's Day"], '2027-01-18': ['Martin Luther King Day', '18:00'], '2027-02-15': ["Presidents' Day", '18:00'], '2027-03-26': ['Good Friday'], '2027-05-31': ['Memorial Day', '17:00'],
  '2027-06-18': ['Juneteenth (observed)', '17:00'], '2027-07-05': ['Independence Day (observed)', '17:00'], '2027-09-06': ['Labor Day', '17:00'], '2027-11-25': ['Thanksgiving', '18:00'], '2027-11-26': ['Day after Thanksgiving', '18:15', 1],
  '2027-12-24': ['Christmas Day (observed)']
};
// Full trading days before a closed one: NASDAQ futures close at the usual time, but don't open again that evening. Then the close and the next opening, in UTC.
const LAST = {
  '2026-12-31': ["New Year's Eve", '2026-12-31T22:00Z', '2027-01-03T23:00Z'],
  '2027-03-25': ['Day before Good Friday', '2027-03-25T21:00Z', '2027-03-28T22:00Z'],
  '2027-12-23': ['Day before the Christmas closure', '2027-12-23T22:00Z', '2027-12-26T23:00Z']
};
const clock = t => new Date(t).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'});
const OFF_FROM = '2026-01', OFF_TO = '2027-12';
const stopsAt = k => new Date(k + 'T' + OFF[k][1] + ':00Z').toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}); // in the phone's own time zone
const weekend = k => [0, 6].includes(day(k).getDay());
function marketCard(m, n) {
  if (m < OFF_FROM) return '';
  if (m > OFF_TO) return `<section class="card"><h2>Market days off</h2><p class="mute" style="margin:6px 0 0">Not in the app yet for ${m.slice(0, 4)}.</p></section>`;
  const list = [...Object.keys(OFF), ...Object.keys(LAST)].filter(k => k.startsWith(m)).sort(), days = Array.from({length: n}, (_, i) => m + '-' + String(i + 1).padStart(2, '0')).filter(k => !weekend(k) && !(OFF[k] && !OFF[k][1]));
  return `<section class="card"><div class="head" style="margin-bottom:4px"><h2>Market hours to know</h2><span>${plural(days.length, 'trading day')}</span></div>${list.map(k => { if (LAST[k]) { const [name, end, again] = LAST[k];
      return `<div class="row"><div>${esc(name)}<small>${fmt(k, {weekday: 'long', day: 'numeric', month: 'long'})}. NASDAQ futures close at ${clock(end)} as usual and don't reopen that evening. They open again on ${new Date(again).toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'})} at ${clock(again)}</small></div><b class="tag">Full day</b></div>` }
    const [name, stop, short] = OFF[k];
    return `<div class="row"><div>${esc(name)}<small>${fmt(k, {weekday: 'long', day: 'numeric', month: 'long'})}${stop ? `. ${short ? 'Stock market closes early' : 'Stock market closed'}, NASDAQ futures stop at ${stopsAt(k)}` : ''}</small></div><b class="tag">${stop ? 'Short' : 'Closed'}</b></div>` }).join('') || '<p class="mute" style="margin:0">None this month.</p>'}</section>`;
}
// What the trade log says about the trading itself. None of it feeds the P&L.
// The little bar on the Trades tab: how many trades of each type in one week (Monday to Sunday) or month. S.typeBack counts back from the current one.
function typeCard(ts) {
  const now = new Date(), week = S.typeBy === 'week', back = S.typeBack, d = week ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7 - 7 * back) : new Date(now.getFullYear(), now.getMonth() - back, 1);
  const end = week ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 6) : new Date(d.getFullYear(), d.getMonth() + 1, 0), from = iso(d), to = iso(end), short = {day: 'numeric', month: 'short'};
  const list = ts.filter(t => t.type && t.date >= from && t.date <= to), n = [1, 2, 3, 4].map(k => list.filter(t => t.type === k).length), good = n[0] + n[1];
  const name = week ? (back ? fmt(from, short) + ' to ' + fmt(to, short) : 'This week') : back ? monthName(from.slice(0, 7)) : 'This month';
  return `<section class="card types"><div class="head"><h2>Trade types</h2>${list.length ? `<span>${Math.round(good / list.length * 100)}% good process</span>` : ''}</div>
    <div class="seg">${[['week', 'Week'], ['month', 'Month']].map(([k, l]) => `<button data-typeby="${k}" aria-pressed="${S.typeBy === k}">${l}</button>`).join('')}</div>
    <div class="month"><button data-typeback="1" aria-label="Earlier">‹</button><h2>${name}</h2><button data-typeback="-1" aria-label="Later"${back ? '' : ' disabled'}>›</button></div>
    <div class="tbar" aria-hidden="true">${list.length ? n.map((c, i) => c ? `<i class="y${i + 1}" style="flex:${c}">${i + 1}</i>` : '').join('') : '<i></i>'}</div>
    <div class="tnum">${n.map((c, i) => `<div><b>${c}</b><span><i class="dot y${i + 1}"></i>Type ${i + 1}</span><small>${['Good, won', 'Good, lost', 'Weak, lost', 'Weak, won'][i]}</small></div>`).join('')}</div>
    <p class="mute">${list.length ? (good === list.length ? 'Only types 1 and 2. That is the goal.' : 'The goal: only types 1 and 2.') : VIEW ? 'No trades with a type here.' : 'No types here yet. Choose Good or Weak process on a trade.'}</p></section>`;
}
function tradeStats(ts, st) {
  const groups = {};
  for (const t of ts) (groups[t[S.by] || 'Not filled in'] ||= []).push(t);
  const judged = ts.filter(t => PROCESS[t.plan]), typed = ts.filter(t => t.type), rest = ts.length - typed.length;
  const types = `<section class="card"><div class="head"><h2>Trade types</h2>${judged.length ? `<span>${Math.round(judged.filter(t => t.plan === 'Yes').length / judged.length * 100)}% good process</span>` : ''}</div>
      ${[1, 2, 3, 4].map(n => { const g = typed.filter(t => t.type === n), p = sum(g.map(t => t.pnl));
        return `<div class="row"><div><i class="dot y${n}"></i>${n}. ${TYPES[n]}<small>${plural(g.length, 'trade')}${g.length ? ', ' + Math.round(g.length / typed.length * 100) + '%' : ''}</small></div><b>${money(p)}</b></div>` }).join('')}
      ${rest ? `<p class="mute" style="margin:8px 0 0">${plural(rest, 'trade')} without a type: stop flat, or no process chosen.</p>` : ''}</section>`;
  return `<div class="kpis">
      <section class="card"><span class="mute">Trade win %</span><b>${pct(st.rate)}</b>${split(st.W, st.L)}</section>
      <section class="card"><span class="mute">Trades</span><b>${st.n}</b><span class="mute">${st.W} won, ${st.L} lost, ${st.F} stop flat</span></section>
      <section class="card"><span class="mute">Profit factor</span><b>${dash(st.pf, x => x.toFixed(2))}</b><span class="mute">Won per $1 lost</span></section>
      <section class="card"><span class="mute">Avg win / loss</span><b>${dash(st.ratio, x => x.toFixed(2))}</b><span class="mute">${dash(st.aw, money)} / ${dash(st.al, x => money(-x))}</span></section>
    </div>
    ${ts.some(t => t.points != null) ? `<section class="card"><div class="head" style="margin:0"><h2>Points</h2><b>${pts(Math.round(sum(ts.map(t => t.points || 0)) * 1e5) / 1e5)}</b></div></section>` : ''}
    ${types}
    <section class="card"><div class="head"><h2>Score</h2><b style="font-size:24px;color:var(--accent)">${dash(st.score, Math.round)}</b></div>${radar(st.parts)}</section>
    <section class="card"><div class="seg">${[['setup', 'Setup'], ['mood', 'Mood'], ['check', 'Rules']].map(([k, n]) => `<button data-by="${k}" aria-pressed="${S.by === k}">${n}</button>`).join('')}</div>
      ${Object.entries(groups).map(([k, g]) => [k, g, sum(g.map(t => t.pnl))]).sort((a, b) => b[2] - a[2]).map(([k, g, n]) => { const w = g.filter(t => t.out === 'Win').length, l = g.filter(t => t.out === 'Loss').length;
        return `<div class="row"><div>${esc(k)}<small>${plural(g.length, 'trade')}${w + l ? ', ' + Math.round(w / (w + l) * 100) + '% won' : ''}</small></div><b class="${tone(n)}">${money(n)}</b></div>` }).join('')}</section>`;
}
// The day with the most profit in a month. A month without profit has none, nor does one whose best day is dated on a weekend, which has no square.
function bestDay(st, m) {
  const d = st.days.filter(d => d.date.startsWith(m) && d.pnl > 0).reduce((a, b) => a && a.pnl >= b.pnl ? a : b, null);
  return d && !weekend(d.date) ? d : null;
}
const showBest = d => motion.best(d && {id: 'd' + d.date, num: +d.date.slice(8), short: short(d.pnl), amount: money(d.pnl), date: fmt(d.date, {weekday: 'long', day: 'numeric', month: 'long'})});
// The last five weeks, Monday to Friday, for the 3D bars. A day without P&L is an empty tile.
function fiveWeeks(st) {
  const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7 - 28);
  return Array.from({length: 25}, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + Math.floor(i / 5) * 7 + i % 5); const k = iso(x); return {date: k, pnl: st?.map.get(k)?.pnl ?? null} });
}
const daysCard = days => { const n = days.filter(d => d.pnl != null).length;
  return `<section class="card"><div class="head" style="margin:0"><h2>${VIEW ? 'Days' : 'Your days'} in 3D</h2><span id="days3d-v">Last 5 weeks</span></div><canvas id="days3d"${n ? "" : ' class="low"'} role="img" aria-label="${n ? `P&amp;L of ${plural(n, 'day')} in the last five weeks, as 3D bars` : 'No days yet'}"></canvas>
    <p class="mute" style="margin:0;text-align:center">${n ? 'Tap a bar to see the day, drag to turn' : VIEW ? 'Each day with P&amp;L becomes a bar here' : 'Each day you enter becomes a bar here'}</p></section>` };
const show3d = st => motion.mount(fiveWeeks(st), d => { $('days3d-v').textContent = d ? fmt(d.date, {weekday: 'short', day: 'numeric', month: 'short'}) + ': ' + money(d.pnl) : 'Last 5 weeks' });
const V = {
  dashboard(ts, st) {
    const cap = `${plural(st.days.length, 'trading day')}`;
    return `${addPnl()}${firmCard(ts)}<div class="kpis">
      <section class="card"><span class="mute">All time</span><b class="${tone(st.net)}">${money(st.net, 1)}</b><span class="mute">${cap}</span></section>
      <section class="card"><span class="mute">Day win %</span><b>${pct(st.dayRate)}</b>${split(st.gd, st.rd)}</section>
    </div>
    ${daysCard(fiveWeeks(st))}
    ${st.days.length ? `<section class="card"><div class="head"><h2>Cumulative P&amp;L</h2><span id="cum-v" data-rest="${cap}">${cap}</span></div><svg class="chart" id="cum" role="img" aria-label="Cumulative P&amp;L by day, now ${money(st.days.at(-1).cum)}"></svg></section>
    <section class="card"><div class="head"><h2>Daily P&amp;L</h2><span id="pnl-v" data-rest="Worst drop ${money(-st.dd)}">Worst drop ${money(-st.dd)}</span></div><svg class="chart" id="pnl" role="img" aria-label="P&amp;L of each trading day"></svg></section>` : ''}`;
  },
  calendar(ts, st) {
    const now = new Date(), m = S.month ||= iso(now).slice(0, 7), first = day(m + '-01'), n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const lead = (first.getDay() + 6) % 7, wkend = st.days.filter(d => d.date.startsWith(m) && weekend(d.date)), inM = st.days.filter(d => d.date.startsWith(m)), total = sum(inM.map(d => d.pnl)), c = o => inM.filter(d => d.out === o).length;
    const weeks = {}, today = iso(now);
    for (const d of inM) (weeks[Math.floor((+d.date.slice(8) - 1 + lead) / 7)] ||= []).push(d);
    const sel = S.day && st.map.get(S.day);
    const best = bestDay(st, m);
    const kinds = [['Win', 'green'], ['Loss', 'red'], ['Stop Flat', 'flat']].filter(([o]) => c(o)).map(([o, name], i) => `${c(o)} ${name}${i ? '' : c(o) === 1 ? ' day' : ' days'}`);
    const arrow = (step, name, path) => `<button data-m="${step}" aria-label="${name}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`;
    const cell = i => { const k = m + '-' + String(i).padStart(2, '0'), d = st.map.get(k), off = OFF[k], full = !d && LAST[k];
      return `<button id="d${k}" data-d="${k}" class="${d ? {Win: 'w', Loss: 'l', 'Stop Flat': 'f'}[d.out] : off ? off[1] ? 'cut' : 'off' : ''}${k === today ? ' today' : ''}${k === S.day ? ' sel' : ''}${best && k === best.date ? ' best' : ''}" ${d ? `aria-label="${fmt(k, {day: 'numeric', month: 'long'})}, ${money(d.pnl)}${best && k === best.date ? ', best day of the month' : ''}"` : `${k > today || off && !off[1] ? 'disabled' : ''}${off ? ` aria-label="${fmt(k, {day: 'numeric', month: 'long'})}, ${esc(off[0])}"` : full ? ` aria-label="${fmt(k, {day: 'numeric', month: 'long'})}, ${esc(full[0])}, full day, no evening reopen"` : ''}`}>${i}${d ? `<b>${short(d.pnl)}</b>` : off ? `<small>${off[1] ? stopsAt(k) : 'Closed'}</small>` : full ? '<small class="full">Full day</small>' : ''}</button>` };
    // One line per week, Monday to Friday, then what that week made. A weekend entry counts in its week.
    const rows = Array.from({length: Math.ceil((n + lead) / 7)}, (_, w) => w).filter(w => w * 7 - lead + 5 >= 1 && w * 7 - lead + 1 <= n).map(w => { const ds = weeks[w] || [], p = sum(ds.map(d => d.pnl));
      return Array.from({length: 5}, (_, i) => w * 7 - lead + 1 + i).map(i => i < 1 || i > n ? '<i></i>' : cell(i)).join('') + `<div class="wk ${ds.length ? tone(p) : ''}">${ds.length ? `<b>${short(p)}</b><small>${plural(ds.length, 'day')}</small>` : '<small>–</small>'}</div>` }).join('');
    return `<section class="card month1"><div class="bar">${arrow(-1, 'Previous month', 'M15 5l-7 7 7 7')}<h2>${first.toLocaleDateString('en-GB', {month: 'long'})} <span>${first.getFullYear()}</span></h2>${arrow(1, 'Next month', 'M9 5l7 7-7 7')}<b class="${tone(total)}">${money(total)}</b></div>
      <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Week'].map(d => `<span>${d}</span>`).join('')}${rows}</div>
      <p class="mute">${inM.length ? kinds.join(' · ') : 'No P&amp;L this month.' + (VIEW ? '' : ' Tap a day to add it.')}</p></section>
    ${wkend.length ? `<section class="card"><div class="head" style="margin-bottom:4px"><h2>Dated on a weekend</h2></div>${wkend.map(d => `<button class="row" data-d="${d.date}"><div>${fmt(d.date, {weekday: 'long', day: 'numeric', month: 'long'})}<small>Counted in the month</small></div><b class="${tone(d.pnl)}">${money(d.pnl)}</b></button>`).join('')}</section>` : ''}
    ${S.day?.startsWith(m) ? `<section class="card" id="daycard"><div class="head"><h2>${fmt(S.day, {weekday: 'long', day: 'numeric', month: 'long'})}</h2>${sel ? `<b class="${tone(sel.pnl)}">${money(sel.pnl, 1)}</b>` : ''}</div>${sel ? [...sel.list].sort((a, b) => a.account.localeCompare(b.account, 'en', {numeric: true})).map(x => `<div class="row"><div>${esc(x.account)}<small>${esc(x.firm)}</small></div><b class="${tone(x.pnl)}">${money(x.pnl, 1)}</b></div>`).join('') : '<p class="mute" style="margin:0">No P&amp;L for this day yet.</p>'}
      ${S.sample || VIEW ? '' : `<button class="act alt" data-a="pnl" data-date="${S.day}">${sel ? 'Edit this day' : 'Add P&amp;L for this day'}</button>`}</section>` : addPnl()}
    ${marketCard(m, n)}`;
  },
  trades(ts, st) {
    const seg = `<div class="seg"><button data-log="log" aria-pressed="${S.log}">Trades</button><button data-log="stats" aria-pressed="${!S.log}">Statistics</button></div>`;
    if (!S.log) return seg + tradeStats(ts.filter(t => t.out !== 'Open'), st);
    const list = newest(S.filter ? ts.filter(t => t.out === S.filter) : ts), byDay = new Map();
    for (const t of list.slice(0, S.max)) byDay.has(t.date) ? byDay.get(t.date).push(t) : byDay.set(t.date, [t]);
    return `${addTrade()}${seg}${typeCard(ts)}<div class="chips">${[['', 'All'], ['Win', 'Wins'], ['Loss', 'Losses'], ['Stop Flat', 'Stop flat']].map(([k, n]) => `<button data-f="${k}" aria-pressed="${S.filter === k}">${n}</button>`).join('')}</div>
    ${[...byDay].map(([d, l]) => `<section class="card"><div class="head"><h2>${d ? fmt(d, {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'}) : 'No date'}</h2></div>${l.map(t => row(t)).join('')}</section>`).join('') || '<section class="card">No trades of this kind.</section>'}
    ${list.length > S.max ? '<button class="act" data-a="more">Show older trades</button>' : ''}`;
  }
};
const tab = () => { const t = location.hash.slice(1 + cloud.base.length); return TABS[t] ? t : 'dashboard' };

function head() {
  $('title').innerHTML = TABS[tab()][0] + (VIEW ? '<small>View only</small>' : '');
  $('refresh').classList.toggle('busy', S.busy);
  $('when').textContent = S.busy ? 'Updating' : S.at ? (iso(new Date(S.at)) === iso(new Date()) ? '' : fmt(iso(new Date(S.at)), {day: 'numeric', month: 'short'}) + ' ')
    + new Date(S.at).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}) : 'Refresh';
}
function draw() {
  shown = []; head(); motion.mount(); // nothing moves unless the page below asks for it
  const cur = tab(), plain = cur !== 'dashboard' && cur !== 'calendar', ts0 = plain || !S.sample && !B.pnl ? [] : all(), own = plain || S.sample ? [] : (B.accounts || []).filter(a => a.status !== 'Closed'); // open accounts can be picked before they have any P&L
  // One button per firm, once Tom has accounts at two firms. What each account made is in the day itself and on the account's page.
  const firms0 = [...new Set([...ts0, ...own].map(t => t.firm).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  if (!plain && B.accounts && S.acct && (firms0.length < 2 || !firms0.includes(S.acct.slice(5)))) S.acct = '';
  $('accounts').hidden = firms0.length < 2;
  $('accounts').innerHTML = firms0.length > 1 ? ['', ...firms0].map(f => `<button data-acct="${esc(f && 'firm:' + f)}" aria-pressed="${f === S.acct.slice(5)}">${esc(f || 'All accounts')}</button>`).join('') : '';
  $('tabs').innerHTML = Object.entries(TABS).map(([k, [n, p]]) => `<button data-tab="${k}" ${k === cur ? 'aria-current="page"' : ''}><svg class="ph" viewBox="0 0 256 256" aria-hidden="true">${p}</svg>${n}</button>`).join('');
  if (cur === 'accounts') {
    const firms = myFirms(); if (!firms.includes(S.firm)) S.firm = '';
    $('accounts').hidden = firms.length < 2;
    $('accounts').innerHTML = firms.length < 2 ? '' : ['', ...firms].map(f => `<button data-firm="${esc(f)}" aria-pressed="${f === S.firm}">${esc(f || 'All')}</button>`).join('');
    last = null; $('view').innerHTML = accountsView(); return
  }
  if (cur === 'news') { last = null; $('view').innerHTML = newsView(); return }
  const ts = S.acct ? ts0.filter(t => S.acct === 'firm:' + t.firm) : ts0;
  let h = '';
  if (S.sample) h += '<div class="note"><p>These are made-up numbers.</p><button data-a="real">Remove them</button></div>';
  else if (!B.pnl) { $('view').innerHTML = waiting(); last = null; return }
  else h += warning();
  last = null;
  const seeSample = '<button class="act alt" data-a="sample">See it with sample numbers</button>', empty = (t, p, b) => `<section class="card empty"><h2>${t}</h2><p>${p}</p>${b}</section>`;
  if (cur === 'trades') { const list = log(); $('view').innerHTML = h + (list.length ? V.trades(list, stats(list.filter(t => t.out !== 'Open'), lim())) : VIEW ? empty('No trades yet', '', '') : empty('No trades yet', "Enter a copied trade once. Trades don't count in your P&amp;L or calendar.", '<button class="act" data-a="trade">Add trade</button>')); return }
  if (cur === 'calendar') { const st = stats(ts, 0); $('view').innerHTML = h + V.calendar(ts, st); showBest(bestDay(st, S.month)); return }
  if (ts.length) { const st = stats(ts, 0); $('view').innerHTML = h + V.dashboard(ts, st); show3d(st); return charts(st) }
  $('view').innerHTML = h + (VIEW ? empty('No P&amp;L yet', '', '') + daysCard(fiveWeeks()) : !S.sample && !B.accounts.length ? empty('Add your accounts first', 'Then enter what each one makes, day by day.', '<button class="act" data-tab="accounts">Go to Accounts</button> ' + seeSample)
    : empty('No P&amp;L yet', S.acct ? `Nothing entered for ${esc(S.acct.slice(5))}.` : 'Enter what each account made today, and your dashboard and calendar fill in.', '<button class="act" data-a="pnl">Add P&amp;L</button> ' + (S.acct ? '' : seeSample)) + daysCard(fiveWeeks()));
  show3d();
}
let last = null;
function charts(st) { last = st; chart('cum', st.days, 'cum'); chart('pnl', st.days, 'pnl') }
let width = 0;
const sizes = new ResizeObserver(() => { const w = $('view').clientWidth; if (w !== width) { width = w; if (last && tab() === 'dashboard') charts(last) } });
sizes.observe($('view'));

function detail(t) {
  const f = [['Date', t.date && fmt(t.date, {weekday: 'short', day: 'numeric', month: 'long', year: 'numeric'})], ['Entry price', t.entry == null ? '' : price(t.entry)], ['Exit price', t.exit == null ? '' : price(t.exit)], ['Points', t.points == null ? '' : pts(t.points)], ['Start time', t.time], ['End time', t.end], ['Lasted', lasted(t)], ['Result', t.out === 'Open' ? '' : t.out],
    ['Rule check', t.check], ['Risk', t.risk === null ? '' : money(t.risk, 1)], ['Result in R', t.risk > 0 && t.out !== 'Open' ? (t.pnl / t.risk).toFixed(2) : ''], ['Micros', t.micros ?? ''], ['Process', PROCESS[t.plan] || ''], ['Type', t.type ? t.type + '. ' + TYPES[t.type] : ''], ['Mood', t.mood], ['Notes', t.notes]];
  sheet({kind: 'trade', id: t.id}, `<div class="mute">${esc([t.side, t.setup].filter(Boolean).join(', ') || 'Trade')}</div><div class="hero ${t.out === 'Stop Flat' ? '' : tone(t.pnl)}">${t.out === 'Open' ? 'Open' : money(t.pnl, 1)}</div>
    <dl>${f.filter(x => x[1] !== '' && x[1] != null).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${t.shot ? shotBox({id: t.shot}) : ''}${VIEW ? '' : t.id ? '<p class="bad" id="f-bad" role="alert" hidden></p><div class="duo"><button class="act alt" data-a="delete">Delete</button><button class="act" data-a="edit">' + (t.out === 'Open' ? 'Add result' : 'Edit trade') + '</button></div>'
    : S.sample ? '<p class="mute">This is a made-up trade, so it can\'t be edited.</p><button class="act" data-a="real">Remove the sample trades</button>'
    : ''}<button class="link" style="width:100%;text-align:center;margin-top:8px" data-a="close">Close</button>`); loadShots();
}
document.addEventListener('click', e => {
  if (e.target === $('sheet')) return editing() ? null : $('sheet').close(); // a stray tap never loses a half-filled form
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (VIEW && (/^(trade|pnl|add|firms|edit|delete|rules|logout|noshot|share)$/.test(d.a) || ['link', 'new', 'more', 'edit', 'add', 'money', 'setup', 'sign'].some(k => k in d))) return;
  if (d.a === 'share') return shareSheet();
  if (d.link) return linkTap(b);
  if (b.id === 'refresh' || d.a === 'retry') return S.sample ? (S.sample = false, draw(), load()) : load();
  if (d.a === 'close') return $('sheet').close();
  if (d.a === 'trade') { S.sample = false; draw(); return tradeForm({id: fresh(), isNew: true}) }
  if (d.a === 'pnl') { S.sample = false; draw(); return pnlForm({account: d.for || '', back: d.for || '', date: d.date || '', firm: d.firmOnly || ''}) }
  if (d.a === 'add') return addMenu();
  if (d.a === 'firms') return firmMenu();
  if (d.sign) { const i = b.id.slice(2); setSign(i, -d.sign); $('p-' + i).dataset.typed = 1; return }
  if (d.typeby) { S.typeBy = d.typeby; S.typeBack = 0; return redraw() }
  if (d.typeback) { S.typeBack = Math.max(0, S.typeBack + +d.typeback); return redraw() }
  if (d.log) { S.log = d.log === 'log'; return redraw() }
  if (d.a === 'noshot') { shot = null; return drawShot() }
  if (d.a === 'edit') { tradeForm({id: open.id}); return }
  if (d.process) { open.byHand?.add('f-plan'); $('f-plan').value = $('f-plan').value === d.process ? '' : d.process; return showType() }
  if (d.setup) open.byHand?.add('setup');
  if (d.setup) return b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
  if (d.a === 'cancel') return back();
  if (d.a === 'delete') return remove(b);
  if (d.a === 'rules') return rulesForm();
  if (d.a === 'logout') return cloud.signOut().then(signedOut);
  if (d.account) return accountSheet(d.account);
  if ('new' in d) return accountForm({id: fresh('accounts'), isNew: true, firm: d.new});
  if (d.more) { const a = B.accounts.find(x => x.id === d.more); return accountForm({id: fresh('accounts'), isNew: true, firm: a.firm, name: a.name, status: a.status}) }
  if (d.edit) return accountForm({id: d.edit, back: d.edit});
  if (d.add) return moneyForm({id: fresh('money'), isNew: true, type: d.add, account: d.for || '', back: d.for || ''});
  if (d.money) return moneyForm({id: d.money, back: open.id});
  if (d.t) return detail(shown[d.t]);
  if (d.tab) { if (d.tab === tab()) $('main').scrollTo({top: 0}); else location.hash = cloud.base + d.tab; return }
  if ('acct' in d) { S.acct = d.acct; S.day = null }
  else if (d.news) S.newsDay += +d.news;
  else if ('firm' in d) S.firm = d.firm;
  else if (d.period) S.period = d.period === 'all' ? '' : null;
  else if (d.pm) { const m = day((S.period || thisMonth()) + '-01'); m.setMonth(m.getMonth() + +d.pm); S.period = iso(m).slice(0, 7) }
  else if (d.by) S.by = d.by;
  else if ('f' in d) { S.filter = d.f; S.max = 60 }
  else if (d.m) { const m = day(S.month + '-01'); m.setMonth(m.getMonth() + +d.m); S.month = iso(m).slice(0, 7); S.day = null }
  else if (d.d) S.day = S.day === d.d ? null : d.d;
  else if (d.a === 'more') S.max += 60;
  else if (d.a === 'sample' || d.a === 'real') { if ($('sheet').open) $('sheet').close(); S.sample = d.a === 'sample'; S.acct = ''; S.day = null }
  else return;
  const y = $('main').scrollTop; draw(); $('main').scrollTop = d.a === 'sample' ? 0 : y;
  if (d.d && S.day) $('daycard')?.scrollIntoView({block: 'nearest'});
});
document.addEventListener('input', e => { if (e.target.id === 'f-said') return hear(); if (open?.byHand) { open.byHand.add(e.target.id); e.target.classList.remove('told') } if (open?.kind === 'editTrade' && /^f-(entry|exit|side|sign|amount)$/.test(e.target.id)) showPoints(!/^f-(sign|amount)$/.test(e.target.id)); if (e.target.dataset.line) e.target.dataset.typed = 1 });
document.addEventListener('change', e => { if (e.target.id === 'f-date' && open?.kind === 'editPnl') return fillLines(); if (e.target.id === 'f-shot') { const f = e.target.files[0]; e.target.value = ''; if (f) pickShot(f) } });
$('sheet').addEventListener('click', e => { if (e.target.matches('.shot img')) e.target.classList.toggle('big') });
document.addEventListener('submit', e => { e.preventDefault(); if (!$('f-save').disabled) save() });
$('sheet').addEventListener('close', () => { if (!$('sheet').open) open = null });
addEventListener('hashchange', () => { if (location.hash.startsWith('#view=') !== VIEW || VIEW && !location.hash.startsWith('#' + cloud.base)) return location.reload(); if (ins && tab() === 'news') loadPrices(); draw(); $('main').scrollTop = 0 });
document.addEventListener('visibilitychange', () => { if (!document.hidden && ins && !editing() && Date.now() - S.at > 60000) load() });

// ---- signing in
let ins = false; // signed in on this phone
const screen = on => { ins = on; $('login').hidden = on; for (const id of ['top', 'main', 'nav']) $(id).hidden = !on };
function signedOut() {
  if ($('sheet').open) $('sheet').close();
  clear();
  $('view').innerHTML = ''; $('accounts').innerHTML = ''; screen(false);
}
function clear() {
  for (const p of seen.values()) p.then(URL.revokeObjectURL, () => {});
  seen.clear(); Object.assign(B, {accounts: null, money: null, pnl: null, trades: null}); Object.assign(S, {rules: RULES, at: 0, err: null, sample: false, acct: '', firm: '', day: null, busy: false, news: null, newsDay: 0});
}
$('login').addEventListener('submit', async e => {
  e.preventDefault(); e.stopPropagation(); // not one of the sheet's forms
  const b = $('l-go'), bad = t => { $('l-bad').textContent = t; $('l-bad').hidden = !t };
  if (b.disabled) return;
  if (!cloud.ready) return bad('This app is not connected to Supabase yet.');
  if (!$('l-email').value.trim() || !$('l-pass').value) return bad('Enter your email and password.');
  bad(''); b.disabled = true; b.textContent = 'Logging in';
  try { await cloud.signIn($('l-email').value.trim(), $('l-pass').value); $('l-pass').value = ''; screen(true); draw(); load() }
  catch (e) { bad(e?.code === 'invalid_credentials' ? 'Wrong email or password.' : e?.code === 'email_not_confirmed' ? 'Confirm this email in Supabase first.' : e?.status === 429 ? 'Too many tries. Wait a minute.' : 'Could not log in. Check your connection and try again.') }
  b.disabled = false; b.textContent = 'Log in';
});
async function start() {
  cloud.listen(openBook);
  if (!cloud.ready) return signedOut();
  if (cloud.peek()) { screen(true); cloud.listen(openBook) } // the last copy first, then the newest
  const s = await cloud.session().catch(() => 'cached');
  if (s === 'out') return signedOut();
  if (!ins) { screen(true); draw() }
  load();
}
if (VIEW) document.querySelector('link[rel=manifest]')?.remove(); // so that a home screen icon opens this link, not the login
start();
navigator.serviceWorker?.register('sw.js').catch(() => {});
}
