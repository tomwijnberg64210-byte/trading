{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const TABS = {
  dashboard: ['Dashboard', '<path d="M4 20V11M10 20V4M16 20v-6M22 20H2"/>'],
  calendar: ['Calendar', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'],
  trades: ['Trades', '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'],
  accounts: ['Accounts', '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2M7 3h10"/>']
};
// Limits used until Tom changes them under Rules and settings. A trade within `limit` of zero is Stop Flat.
const RULES = {early: '15:45', risk: 250, stop: 600, size: 5, limit: 15};
const S = {rules: RULES, at: 0, err: null, busy: false, sample: false,
  acct: '', by: 'setup', filter: '', month: null, day: null, period: null, // period: the month on the Accounts tab, '' for all time, null for this month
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
const why = e => ({no_table: 'The database is not set up yet. Run setup.sql in Supabase, then try again.'}[e.code] || 'No connection to your journal right now.');
async function load() {
  if (S.busy) return;
  S.busy = true; head();
  try { await cloud.refresh(); S.at = Date.now(); S.err = null }
  catch (e) { S.err = e?.code ? e : {code: 'offline'}; if (S.err.code === 'signed_out') { S.busy = false; return signedOut() } }
  S.busy = false; redraw();
}
const redraw = () => { const y = $('main').scrollTop; draw(); $('main').scrollTop = y };

// ---- made-up trades, only shown when asked for
function sample() {
  const P = [120, 240, -60, -8, 310, -200, 90, 185, 0, 420, -145, 260, -95, 12, 350, 75, -180, 1250, -60, 205];
  const out = [], d = new Date();
  for (let i = P.length - 1; i >= 0; i--) {
    while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() - 1);
    out.unshift({row: i + 2, date: iso(d), time: ['15:52', '16:20', '17:05'][i % 3], end: ['16:04', '16:47', '17:31'][i % 3], points: Math.round(P[i] / (1 + i % 4) * 2) / 4, setup: ['Pullback', 'Breakout', 'Reversal'][i % 3], side: i % 4 ? 'Long' : 'Short',
      pnl: P[i], risk: 150, micros: 1 + i % 4, plan: i % 6 ? 'Yes' : 'No', mood: ['Calm', 'Calm', 'Impatient', 'FOMO'][i % 4], account: i % 3 ? '50K #1' : 'Express 1', firm: i % 3 ? 'My Funded Futures' : 'Topstep',
      notes: i % 5 ? '' : 'Waited for the retest before entering.', check: i % 6 ? 'OK' : 'Not in plan', out: outcome(P[i], 15)});
    if (i % 3) d.setDate(d.getDate() - 1);
  }
  return out;
}

// ---- prop firm accounts and the money in and out of them.
// Entered here and kept in Supabase, one row per account and per entry. Never mixed into trading P&L.
const FIRMS = ['My Funded Futures', 'Topstep', 'Apex'];
const COPIES = ['My Funded Futures', 'Topstep']; // firms whose accounts Tom copy trades together, only within the firm
const STATUS = ['Evaluation', 'Funded', 'Closed'];
const WHAT = {spent: ['Evaluation', 'Activation', 'Reset', 'Monthly fee', 'Total so far', 'Other'], out: ['Payout', 'Refund', 'Total so far', 'Other']};
const PICK = {setup: ['Pullback', 'Breakout', 'Reversal', 'Other'], side: ['Long', 'Short'], plan: ['Yes', 'No'], mood: ['Calm', 'Impatient', 'FOMO', 'Frustrated', 'Protecting gains', 'Tired']};
const B = {accounts: null, money: null, trades: null};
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
    points: num(t.points), shot: /^[\w-]{8,64}$/.test(t.shot) ? t.shot : '', setup: str(t.setup), side: str(t.side),
    pnl: num(t.pnl) || 0, risk: num(t.risk), micros: num(t.micros), plan: str(t.plan), mood: str(t.mood), accountId: str(t.accountId), accountName: str(t.account), notes: str(t.notes)}));
  B.accounts = all('accounts', a => ({id: a.id, firm: str(a.firm) || 'Other', name: str(a.name) || 'Account', no: Number.isInteger(a.no) && a.no > 0 ? a.no : 1, status: STATUS.includes(a.status) ? a.status : 'Funded'}));
  B.money = all('money', m => ({id: m.id, account: str(m.account), type: m.type === 'out' ? 'out' : 'spent', what: str(m.what), amount: +m.amount || 0, date: /^\d{4}-\d\d-\d\d$/.test(m.date) ? m.date : '', note: str(m.note)}));
  number();
  S.rules = {...RULES, ...rows.settings.rules};
  if (!S.sample || tab() === 'accounts') redraw();
  if (open?.kind === 'account' && $('sheet').open) accountSheet(open.id);
}
// Trades with the account's current name, checked against the rules.
const fullLabel = a => B.accounts.some(x => x !== a && x.label === a.label) ? `${a.label} (${a.firm})` : a.label;
function appTrades() {
  const label = t => { const a = B.accounts?.find(x => x.id === t.accountId); return a ? fullLabel(a) : t.accountName };
  const list = (B.trades || []).map(t => ({...t, account: label(t), out: outcome(t.pnl, S.rules.limit)})), every = list, q = S.rules, over = (v, max) => typeof max === 'number' && (v || 0) > max;
  for (const t of list) t.check = t.time && q.early && t.time < q.early ? 'Too early' : over(t.micros, q.size) ? 'Size too big' : over(t.risk, q.risk) ? 'Risk too big'
    : t.time && typeof q.stop === 'number' && sum(every.filter(x => x.date === t.date && x.account === t.account && x.time && x.time < t.time).map(x => x.pnl)) <= -q.stop ? 'After daily stop'
    : t.plan === 'No' ? 'Not in plan' : 'OK';
  return list;
}
// The account a trade belongs to.
const accountOf = t => B.accounts?.find(a => a.id === t.accountId) || (t.accountId ? null : B.accounts?.find(a => t.account && a.label === t.account)) || null;
const real = () => appTrades().map(t => { const a = accountOf(t); return {...t, firm: a?.firm || '', of: a?.id || ''} });
const cents = n => Math.round(n * 100) / 100;
const pnlOf = ts => cents(sum(ts.map(t => t.pnl)));
const thisMonth = () => iso(new Date()).slice(0, 7);
const monthName = m => day(m + '-01').toLocaleDateString('en-GB', {month: 'long', year: 'numeric'});
const LUMP = 'Total so far'; // typed when an account is added: covers an unknown stretch of time, so it belongs to no month
const inMonth = (m, x) => !m || x.date.startsWith(m) && x.what !== LUMP;
const figures = (pnl, t, all) => `<div class="tri"><div><span class="mute">${all || 'PNL'}</span><b class="${tone(pnl)}">${money(pnl, 1)}</b></div><div><span class="mute">Spent</span><b>${money(t.spent, 1)}</b></div><div><span class="mute">Payouts</span><b>${money(t.out, 1)}</b></div></div>`;
const retry = '<button data-a="retry">Try again</button>';
const warning = () => S.err ? `<div class="note"><p>${esc(why(S.err))} Showing the last copy.</p>${retry}</div>` : '';
const waiting = () => S.err ? `<section class="card empty"><h2>Can't open your journal</h2><p>${esc(why(S.err))}</p>${retry.replace('<button', '<button class="act"')}</section>`
  : '<section class="card empty"><h2>Opening your journal</h2></section>';
function rulesForm() {
  const q = S.rules, n = (id, name, k) => `<label for="${id}">${name}<input id="${id}" inputmode="decimal" autocomplete="off" value="${esc(q[k] ?? '')}"></label>`;
  sheet({kind: 'editRules'}, `<form novalidate><h2>Rules and settings</h2><p class="mute" style="margin:0">Trades that break a rule are marked. Leave a rule empty to turn it off.</p>
    <label for="f-early">No entry before<input id="f-early" type="time" value="${esc(q.early)}"></label>
    <div class="duo">${n('f-risk', 'Max risk per trade ($)', 'risk')}${n('f-stop', 'Daily stop per account ($)', 'stop')}${n('f-size', 'Max size (micros)', 'size')}${n('f-limit', 'Stop Flat within ($)', 'limit')}</div>${formEnd(true)}
    <button class="link neg" data-a="logout">Log out</button>`);
}
function accountsView() {
  if (!B.trades) return waiting();
  const m = S.period ?? thisMonth(), known = new Set(B.accounts.map(a => a.id)), book = B.money.filter(x => known.has(x.account));
  const cash = book.filter(x => inMonth(m, x)), ts = real().filter(t => !m || t.date.startsWith(m)), t = totals(cash), pnl = pnlOf(ts), lump = m ? totals(book.filter(x => x.what === LUMP)) : null;
  const firms = [...FIRMS, ...[...new Set(B.accounts.map(a => a.firm))].filter(f => !FIRMS.includes(f)).sort()], loose = ts.filter(x => !x.of);
  return `${warning()}
  <div class="seg"><button data-period="month" aria-pressed="${!!m}">By month</button><button data-period="all" aria-pressed="${!m}">All time</button></div>
  <section class="card">${m ? `<div class="month"><button data-pm="-1" aria-label="Previous month">‹</button><h2>${monthName(m)}</h2><button data-pm="1" aria-label="Next month">›</button></div>` : ''}
    <div class="mute">Trading PNL</div><div class="hero ${tone(pnl)}" style="margin-bottom:12px">${money(pnl, 1)}</div>
    <div class="tri"><div><span class="mute">Spent</span><b>${money(t.spent, 1)}</b></div><div><span class="mute">Payouts</span><b>${money(t.out, 1)}</b></div><div><span class="mute">In pocket</span><b class="${tone(t.net)}">${money(t.net, 1)}</b></div></div>
    <p class="mute" style="margin:10px 0 0">In pocket is payouts minus what you spent.${lump && lump.spent + lump.out ? ` Your "Total so far" amounts (${[lump.spent && money(lump.spent, 1) + ' spent', lump.out && money(lump.out, 1) + ' payouts'].filter(Boolean).join(', ')}) have no month, so they only count in All time.` : ''}</p></section>
  ${B.accounts.length ? '<button class="act" style="margin:0" data-a="trade">Add P&amp;L</button><div class="duo"><button class="act alt" data-add="spent">Add cost</button><button class="act alt" data-add="out">Add payout</button></div>' : ''}
  ${firms.map(f => { const list = B.accounts.filter(a => a.firm === f).sort(byName), n = list.filter(a => a.status !== 'Closed').length;
    const fc = totals(cash.filter(x => list.some(a => a.id === x.account))), ft = ts.filter(x => x.firm === f);
    const kinds = STATUS.map(k => [k, list.filter(a => a.status === k).map(a => a.id)]).filter(k => k[1].length);
    return `<section class="card firm"><div class="head"><h2>${esc(f)}</h2>${list.length ? `<span>In pocket <b class="${tone(fc.net)}">${money(fc.net, 1)}</b></span>` : ''}</div>
    ${list.length ? figures(pnlOf(ft), fc) : ''}
    <p class="mute" style="margin:0 0 6px">${[list.length ? '' : 'No accounts yet', kinds.length > 1 ? 'PNL: ' + kinds.map(([k, ids]) => k.toLowerCase() + ' ' + money(pnlOf(ft.filter(x => ids.includes(x.of))), 1)).join(', ') : '',
      COPIES.includes(f) ? n > 1 ? `Copy group: ${n} accounts traded together` : 'Copy group: only with other accounts here' : ''].filter(Boolean).join('<br>')}</p>
    ${list.map(a => { const x = totals(cash.filter(c => c.account === a.id)), p = pnlOf(ts.filter(c => c.of === a.id)); return `<button class="row${a.status === 'Closed' ? ' closed' : ''}" data-account="${esc(a.id)}"><div>${esc(a.label)}<small>${a.status} · spent ${money(x.spent, 1)}, payouts ${money(x.out, 1)}</small></div><b class="${tone(p)}">${money(p, 1)}<small class="mute">PNL</small></b></button>` }).join('')}
    <button class="link" data-new="${esc(f)}">Add account</button></section>` }).join('')}
  ${loose.length ? `<section class="card"><div class="head" style="margin:0"><h2>No account chosen</h2><b class="${tone(pnlOf(loose))}">${money(pnlOf(loose), 1)}</b></div><p class="mute" style="margin:0">${plural(loose.length, 'trade')}. Edit ${loose.length === 1 ? 'it' : 'them'} in Trades and pick the account.</p></section>` : ''}
  <button class="act alt" style="margin:0" data-new="">Add another firm</button>
  <button class="link" style="text-align:center" data-a="rules">Rules and settings</button>`;
}
// Dashboard card: this month's total, then one line per firm when all accounts are shown.
function firmCard(ts) {
  const m = thisMonth(), inM = ts.filter(t => t.date.startsWith(m)), cash = S.sample ? [] : (B.money || []).filter(x => inMonth(m, x));
  const firmOf = x => B.accounts?.find(a => a.id === x.account)?.firm, firms = [...new Set([...ts.map(t => t.firm), ...cash.map(firmOf)].filter(Boolean))];
  const rows = firms.map(f => ({f, p: pnlOf(inM.filter(t => t.firm === f)), c: totals(cash.filter(x => firmOf(x) === f))})).sort((a, b) => b.p - a.p);
  const loose = inM.filter(t => !t.firm); if (loose.length) rows.push({f: 'No account chosen', p: pnlOf(loose), c: null});
  const total = pnlOf(inM), top = `<div class="mute">${monthName(m)}, ${esc(S.acct.slice(5) || 'all accounts together')}</div><div class="hero ${tone(total)}">${money(total, 1)}</div><div class="mute">${plural(inM.length, 'trade')} this month</div>`;
  if (S.acct || !firms.length) return `<section class="card">${top}</section>`;
  return `<section class="card">${top}<div style="margin-top:10px;border-top:1px solid var(--line)"></div>${rows.map(({f, p, c}) =>
    `<button class="row" data-tab="accounts"><div>${esc(f)}${c && !S.sample ? `<small>Spent ${money(c.spent, 1)}, payouts ${money(c.out, 1)}</small>` : ''}</div><b class="${tone(p)}">${money(p, 1)}</b></button>`).join('')}</section>`;
}
function sheet(o, html) { open = o; $('sheet').setAttribute('aria-label', {trade: 'Trade details', account: 'Account details'}[o.kind] || 'Entry form');
  $('sheet').innerHTML = html; if (!$('sheet').open) $('sheet').showModal() }
function accountSheet(id) {
  const a = B.accounts.find(x => x.id === id); if (!a) return $('sheet').close();
  const list = moneyOf(id).sort((x, y) => y.date.localeCompare(x.date)), t = totals(list), ts = real().filter(x => x.of === id), m = S.period || thisMonth(), p = pnlOf(ts), pm = pnlOf(ts.filter(x => x.date.startsWith(m)));
  sheet({kind: 'account', id}, `<div class="mute">${esc(a.firm)} · ${a.status}</div><h2 style="font-size:22px;margin:0 0 10px">${esc(a.label)}</h2>
    <div class="duo" style="margin-bottom:12px"><div><span class="mute">PNL ${monthName(m)}</span><b class="${tone(pm)}">${money(pm, 1)}</b></div><div><span class="mute">PNL all time</span><b class="${tone(p)}">${money(p, 1)}</b></div></div>
    <div class="tri"><div><span class="mute">Spent</span><b>${money(t.spent, 1)}</b></div><div><span class="mute">Payouts</span><b>${money(t.out, 1)}</b></div><div><span class="mute">In pocket</span><b class="${tone(t.net)}">${money(t.net, 1)}</b></div></div>
    <p class="mute" style="margin:4px 0 0">Spent, payouts and in pocket are for all time.</p>
    <button class="act" data-a="trade" data-for="${esc(id)}">Add P&amp;L</button>
    <div class="duo" style="margin:12px 0 8px"><button class="act alt" data-add="spent" data-for="${esc(id)}">Add cost</button><button class="act alt" data-add="out" data-for="${esc(id)}">Add payout</button></div>
    ${list.map(m => `<button class="row" data-money="${esc(m.id)}"><div>${esc(m.what || 'Entry')}<small>${esc([m.date && fmt(m.date, {day: 'numeric', month: 'short', year: 'numeric'}), m.note].filter(Boolean).join(' · '))}</small></div><b class="${m.type === 'out' ? 'pos' : 'neg'}">${money(m.type === 'out' ? m.amount : -m.amount, 1)}</b></button>`).join('') || '<p class="mute">No money entered yet.</p>'}
    <button class="link" data-more="${esc(id)}">Add more accounts like this</button>
    <div class="duo"><button class="link" data-edit="${esc(id)}">Edit account</button><button class="link" style="text-align:right" data-a="close">Close</button></div>`);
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
function tradeForm(o) {
  const t = B.trades.find(x => x.id === o.id) || {date: iso(new Date()), time: '', pnl: '', risk: null, micros: null, accountId: o.account || (tab() !== 'accounts' && B.accounts.find(a => 'acct:' + fullLabel(a) === S.acct)?.id) || (B.accounts.length === 1 ? B.accounts[0].id : [...B.trades].sort((a, b) => b.row - a.row)[0]?.accountId || '')};
  const pick = (id, name, list, v) => `<label for="${id}">${name}<select id="${id}"><option value="">Not set</option>${opts(v && !list.includes(v) ? [...list, v] : list, v)}</select></label>`;
  const firms = [...new Set(B.accounts.map(a => a.firm))].sort(), gone = t.accountName && !B.accounts.some(a => a.id === t.accountId);
  sheet({...o, kind: 'editTrade', at: t.row || Date.now()}, `<form novalidate><h2>${o.isNew ? 'Add P&amp;L' : 'Edit trade'}</h2>
    <div class="duo"><label for="f-sign">Result<select id="f-sign"><option value="1">Profit</option><option value="-1"${t.pnl < 0 ? ' selected' : ''}>Loss</option></select></label>
    <label for="f-amount">Net P&amp;L ($)<input id="f-amount" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${t.pnl === '' ? '' : esc(Math.abs(t.pnl))}"></label>
    <label for="f-points">Points<input id="f-points" inputmode="decimal" autocomplete="off" placeholder="Optional" value="${t.points == null ? '' : esc(Math.abs(t.points))}"></label>
    <label for="f-date">Date<input id="f-date" type="date" value="${esc(t.date)}"></label>
    <label for="f-time">Start time<input id="f-time" type="time" value="${esc(t.time)}"></label><label for="f-end">End time<input id="f-end" type="time" value="${esc(t.end)}"></label></div>
    <label for="f-account">Account<select id="f-account"><option value="">${gone ? esc(t.accountName) : 'Not set'}</option>${firms.map(f => `<optgroup label="${esc(f)}">${B.accounts.filter(a => a.firm === f).sort(byName).map(a => `<option value="${esc(a.id)}"${a.id === t.accountId ? ' selected' : ''}>${esc(a.label)}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <label class="pick" for="f-shot"><span id="f-picktext"></span><input id="f-shot" type="file" accept="image/*"></label><div id="f-shotbox"></div>
    <div class="duo">${pick('f-side', 'Side', PICK.side, t.side)}${pick('f-setup', 'Setup', PICK.setup, t.setup)}
    <label for="f-risk">Risk ($)<input id="f-risk" inputmode="decimal" autocomplete="off" placeholder="Optional" value="${esc(t.risk)}"></label><label for="f-micros">Micros<input id="f-micros" inputmode="numeric" autocomplete="off" placeholder="Optional" value="${esc(t.micros)}"></label>
    ${pick('f-plan', 'In plan?', PICK.plan, t.plan)}${pick('f-mood', 'Mood', PICK.mood, t.mood)}</div>
    <label for="f-note">Notes<input id="f-note" maxlength="1000" autocomplete="off" placeholder="Optional" value="${esc(t.notes)}"></label>${formEnd(o.isNew, 'Delete trade')}`);
  shot = t.shot ? {id: t.shot} : null; drawShot();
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
  if (open.kind === 'editTrade') {
    const n = amount(v('f-amount'), true), risk = v('f-risk') && amount(v('f-risk'), true), micros = v('f-micros'), a = B.accounts.find(x => x.id === v('f-account')), old = B.trades.find(t => t.id === open.id);
    if (n === null || risk === null) return complain('Enter amounts as numbers, such as 149 or 149.50.');
    if (micros && !/^\d{1,5}$/.test(micros)) return complain('Enter micros as a whole number.');
    const p = v('f-points').replace(',', '.'); if (p && !/^\d{1,6}(\.\d{1,5})?$/.test(p)) return complain('Enter points as a number, such as 12 or 12.25.');
    if (!v('f-date')) return complain('Choose the date.');
    const pic = shot, was = old?.shot || '';
    const id = open.id, body = {date: v('f-date'), time: v('f-time').slice(0, 5), end: v('f-end').slice(0, 5), points: p ? p * v('f-sign') || 0 : null, setup: v('f-setup'), side: v('f-side'), pnl: n ? n * v('f-sign') : 0, risk: risk === '' ? null : risk, micros: micros === '' ? null : +micros,
      plan: v('f-plan'), mood: v('f-mood'), accountId: a ? a.id : '', account: a ? a.label : old && !B.accounts.some(x => x.id === old.accountId) ? old.accountName : '', notes: v('f-note'), at: open.at};
    const jobs = [() => col('trades').doc(id).set({...body, shot: pic?.id || ''})];
    if (pic?.blob && !pic.id) jobs.unshift(async () => { // one upload per picture, also when Save is tapped again
      pic.up ||= cloud.shots.upload(pic.blob).catch(e => { pic.up = null; throw e });
      pic.id = (await pic.up).id;
    });
    if (was && was !== pic?.id) jobs.push(() => dropShot(was));
    return write(jobs, back, pic?.blob ? 60000 : 15000);
  }
  const n = amount(v('f-amount')), account = v('f-account'), date = v('f-date');
  if (n === null) return complain('Enter the amount as a number, such as 149 or 149.50.');
  if (!account) return complain('Choose the account.');
  if (!date) return complain('Choose the date.');
  const id = open.id, body = {account, type: open.type, what: v('f-what'), amount: n, date, note: v('f-note')};
  write([() => col('money').doc(id).set(body)], back);
}
function remove(b) {
  const id = open.id, isAccount = open.kind === 'editAccount', isTrade = open.kind === 'editTrade' || open.kind === 'trade', list = isAccount ? moneyOf(id) : [];
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to delete';
    return complain(isTrade ? 'This trade will be gone for good.' : !isAccount ? 'This entry will be gone for good.' : list.length ? `This also deletes its ${list.length === 1 ? 'money entry' : list.length + ' money entries'} for good. To keep the history, set the status to Closed.` : 'This account will be gone for good.') }
  const del = (c, k) => () => cloud.collection(c).doc(k).delete();
  const pic = isTrade && B.trades.find(t => t.id === id)?.shot;
  write([...list.map(m => del('money', m.id)), del(isAccount ? 'accounts' : isTrade ? 'trades' : 'money', id), ...(pic ? [() => dropShot(pic)] : [])], isAccount || isTrade ? () => $('sheet').close() : back);
}
const editing = () => !!open?.kind.startsWith('edit');
const fresh = () => cloud.newId();

// ---- views
const all = () => S.sample ? sample() : real();
const lim = () => S.sample ? 15 : S.rules.limit;
const newest = ts => [...ts].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) || b.row - a.row);
let shown = [];
const row = (t, dated) => { shown.push(t); return `<button class="row" data-t="${shown.length - 1}"><div>${esc([t.side, t.setup].filter(Boolean).join(', ') || 'Trade')}
  <small>${esc([dated && t.date && fmt(t.date, {day: 'numeric', month: 'short'}), t.time && t.end ? t.time + ' to ' + t.end : t.time, t.account].filter(Boolean).join(' · '))}${t.check && t.check !== 'OK' ? ` <span class="tag">${esc(t.check)}</span>` : ''}</small></div>
  <b class="${t.out === 'Stop Flat' ? '' : tone(t.pnl)}">${money(t.pnl, 1)}${t.points == null ? '' : `<small>${pts(t.points)}</small>`}</b></button>` };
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
// The month's running total, drawn small beside the figure. It starts at zero.
function spark(list) {
  if (!list.length) return '';
  let t = 0; const v = [0, ...list.map(n => t += n)], lo = Math.min(...v), hi = Math.max(...v), y = n => (hi === lo ? 30 : 58 - (n - lo) / (hi - lo) * 52).toFixed(1);
  const p = v.map((n, i) => (i / (v.length - 1) * 200).toFixed(1) + ' ' + y(n)).join('L');
  return `<svg viewBox="0 0 200 64" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${y(0)}L${p}L200 ${y(0)}Z" fill="var(--area)" fill-opacity=".12"/><path d="M${p}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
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
  let s = ticks.map(v => `<line x1="${l}" x2="${w - r}" y1="${y(v)}" y2="${y(v)}" stroke="${Math.abs(v) < 1e-9 ? '#74787f' : 'var(--line)'}"/><text x="${l - 8}" y="${y(v) + 4}" text-anchor="end">${short(v)}</text>`).join('');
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

const addTrade = () => B.trades ? '<button class="act" style="margin:0" data-a="trade">Add P&amp;L</button>' : '';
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
const OFF_FROM = '2026-01', OFF_TO = '2027-12';
const stopsAt = k => new Date(k + 'T' + OFF[k][1] + ':00Z').toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}); // in the phone's own time zone
const weekend = k => [0, 6].includes(day(k).getDay());
function marketCard(m, n) {
  if (m < OFF_FROM) return '';
  if (m > OFF_TO) return `<section class="card"><h2>Market days off</h2><p class="mute" style="margin:6px 0 0">Not in the app yet for ${m.slice(0, 4)}.</p></section>`;
  const list = Object.keys(OFF).filter(k => k.startsWith(m)), days = Array.from({length: n}, (_, i) => m + '-' + String(i + 1).padStart(2, '0')).filter(k => !weekend(k) && !(OFF[k] && !OFF[k][1]));
  return `<section class="card"><div class="head" style="margin-bottom:4px"><h2>Market days off</h2><span>${plural(days.length, 'trading day')}</span></div>${list.map(k => { const [name, stop, short] = OFF[k];
    return `<div class="row"><div>${esc(name)}<small>${fmt(k, {weekday: 'long', day: 'numeric', month: 'long'})}${stop ? `. ${short ? 'Stock market closes early' : 'Stock market closed'}, NASDAQ futures stop at ${stopsAt(k)}` : ''}</small></div><b class="tag">${stop ? 'Short' : 'Closed'}</b></div>` }).join('') || '<p class="mute" style="margin:0">None this month.</p>'}</section>`;
}
const V = {
  dashboard(ts, st) {
    const groups = {};
    for (const t of ts) (groups[t[S.by] || 'Not filled in'] ||= []).push(t);
    const cap = `${plural(st.days.length, 'trading day')}`;
    return `${firmCard(ts)}<section class="card"><div class="mute">All time</div><div class="hero ${tone(st.net)}" style="font-size:30px">${money(st.net, 1)}</div>
      <div class="mute">${plural(st.n, 'trade')}: ${st.W} won, ${st.L} lost, ${st.F} stop flat</div>${ts.some(t => t.points != null) ? `<div class="mute">${pts(Math.round(sum(ts.map(t => t.points || 0)) * 1e5) / 1e5)}</div>` : ''}</section>
    <div class="kpis">
      <section class="card"><span class="mute">Trade win %</span><b>${pct(st.rate)}</b>${split(st.W, st.L)}</section>
      <section class="card"><span class="mute">Day win %</span><b>${pct(st.dayRate)}</b>${split(st.gd, st.rd)}</section>
      <section class="card"><span class="mute">Profit factor</span><b>${dash(st.pf, x => x.toFixed(2))}</b><span class="mute">Won per $1 lost</span></section>
      <section class="card"><span class="mute">Avg win / loss</span><b>${dash(st.ratio, x => x.toFixed(2))}</b><span class="mute">${dash(st.aw, money)} / ${dash(st.al, x => money(-x))}</span></section>
    </div>
    ${st.days.length ? `<section class="card"><div class="head"><h2>Cumulative P&amp;L</h2><span id="cum-v" data-rest="${cap}">${cap}</span></div><svg class="chart" id="cum" role="img" aria-label="Cumulative P&amp;L by day, now ${money(st.days.at(-1).cum)}"></svg></section>
    <section class="card"><div class="head"><h2>Daily P&amp;L</h2><span id="pnl-v" data-rest="Worst drop ${money(-st.dd)}">Worst drop ${money(-st.dd)}</span></div><svg class="chart" id="pnl" role="img" aria-label="P&amp;L of each trading day"></svg></section>` : ''}
    <section class="card"><div class="head"><h2>Score</h2><b style="font-size:24px;color:var(--accent)">${dash(st.score, Math.round)}</b></div>${radar(st.parts)}</section>
    <section class="card"><div class="seg">${[['setup', 'Setup'], ['mood', 'Mood'], ['check', 'Rules']].map(([k, n]) => `<button data-by="${k}" aria-pressed="${S.by === k}">${n}</button>`).join('')}</div>
      ${Object.entries(groups).map(([k, g]) => [k, g, sum(g.map(t => t.pnl))]).sort((a, b) => b[2] - a[2]).map(([k, g, n]) => { const w = g.filter(t => t.out === 'Win').length, l = g.filter(t => t.out === 'Loss').length;
        return `<div class="row"><div>${esc(k)}<small>${plural(g.length, 'trade')}${w + l ? ', ' + Math.round(w / (w + l) * 100) + '% won' : ''}</small></div><b class="${tone(n)}">${money(n)}</b></div>` }).join('')}</section>
    <section class="card"><div class="head"><h2>Recent trades</h2></div>${newest(ts).slice(0, 5).map(t => row(t, 1)).join('')}</section>`;
  },
  calendar(ts, st) {
    const now = new Date(), m = S.month ||= iso(now).slice(0, 7), first = day(m + '-01'), n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const lead = (first.getDay() + 6) % 7, wkend = st.days.filter(d => d.date.startsWith(m) && weekend(d.date)), inM = st.days.filter(d => d.date.startsWith(m)), total = sum(inM.map(d => d.pnl)), c = o => inM.filter(d => d.out === o).length;
    const weeks = {}, count = ds => sum(ds.map(d => d.list.length));
    for (const d of inM) (weeks[Math.floor((+d.date.slice(8) - 1 + lead) / 7)] ||= []).push(d);
    const sel = S.day && st.map.get(S.day);
    const kinds = [['Win', 'g', 'Green days'], ['Loss', 'r', 'Red days'], ['Stop Flat', 'fl', 'Flat days']].map(([o, k, name]) => [c(o), k, name]);
    const arrow = (step, name, path) => `<button data-m="${step}" aria-label="${name}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`;
    return `<section class="card"><div class="ms"><div class="bar"><h2>${first.toLocaleDateString('en-GB', {month: 'long'})} <span>${first.getFullYear()}</span></h2>${arrow(-1, 'Previous month', 'M15 5l-7 7 7 7')}${arrow(1, 'Next month', 'M9 5l7 7-7 7')}</div>
      <div class="sum"><div><span class="mute">${esc(S.acct.slice(5) || 'All accounts together')}</span><div class="hero ${tone(total)}">${money(total)}</div><span class="mute">${inM.length ? plural(count(inM), 'trade') + ' on ' + plural(inM.length, 'day') : 'No trades this month'}</span></div>${spark(inM.map(d => d.pnl))}</div>
      <div class="days" aria-hidden="true">${[0, 2, 1].map(i => kinds[i]).filter(k => k[0]).map(([v, k]) => `<i class="${k}" style="flex:${v}"></i>`).join('')}</div>
      <ul>${kinds.map(([v, k, name]) => `<li${v ? '' : ' class="no"'}><b>${v}</b><span><i class="${k}"></i>${name}</span></li>`).join('')}</ul></div>
      <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(d => `<span>${d}</span>`).join('')}${'<i></i>'.repeat(lead > 4 ? 0 : lead)}
      ${Array.from({length: n}, (_, i) => { const k = m + '-' + String(i + 1).padStart(2, '0'), d = st.map.get(k), off = OFF[k]; if (weekend(k)) return '';
        return `<button id="d${k}" data-d="${k}" class="${d ? {Win: 'w', Loss: 'l', 'Stop Flat': 'f'}[d.out] : off ? off[1] ? 'cut' : 'off' : ''}${k === iso(now) ? ' today' : ''}${k === S.day ? ' sel' : ''}" ${d ? `aria-label="${fmt(k, {day: 'numeric', month: 'long'})}, ${money(d.pnl)}, ${plural(d.list.length, 'trade')}"` : `disabled${off ? ` aria-label="${fmt(k, {day: 'numeric', month: 'long'})}, ${esc(off[0])}"` : ''}`}>${i + 1}${d ? `<b>${short(d.pnl)}</b><small>${d.list.length} ${d.list.length === 1 ? 'trade' : 'trades'}</small>` : off ? `<small>${off[1] ? 'to ' + stopsAt(k) : 'Closed'}</small>` : ''}</button>` }).join('')}</div></section>
    ${wkend.length ? `<section class="card"><div class="head" style="margin-bottom:4px"><h2>Dated on a weekend</h2></div>${wkend.map(d => `<button class="row" data-d="${d.date}"><div>${fmt(d.date, {weekday: 'long', day: 'numeric', month: 'long'})}<small>${plural(d.list.length, 'trade')}, counted in the month</small></div><b class="${tone(d.pnl)}">${money(d.pnl)}</b></button>`).join('')}</section>` : ''}
    ${sel && S.day.startsWith(m) ? `<section class="card" id="daycard"><div class="head"><h2>${fmt(S.day, {weekday: 'long', day: 'numeric', month: 'long'})}<small class="mute" style="display:block;font-weight:400">${plural(sel.list.length, 'trade')}</small></h2><b class="${tone(sel.pnl)}">${money(sel.pnl, 1)}</b></div>${newest(sel.list).map(t => row(t)).join('')}</section>` : ''}
    ${inM.length ? `<section class="card"><div class="head"><h2>Weeks</h2></div>${Object.entries(weeks).map(([w, ds]) => { const mon = w * 7 - lead + 1, only = mon + 4 < 1, a = Math.max(1, mon), b = Math.min(n, only ? mon + 6 : mon + 4), p = sum(ds.map(d => d.pnl));
      return `<div class="row"><div>${a === b ? a : a + ' to ' + b} ${first.toLocaleDateString('en-GB', {month: 'short'})}<small>${plural(count(ds), 'trade')} on ${plural(ds.length, 'day')}</small></div><b class="${tone(p)}">${money(p)}</b></div>` }).join('')}</section>` : ''}${marketCard(m, n)}`;
  },
  trades(ts) {
    const list = newest(S.filter ? ts.filter(t => t.out === S.filter) : ts), byDay = new Map();
    for (const t of list.slice(0, S.max)) byDay.has(t.date) ? byDay.get(t.date).push(t) : byDay.set(t.date, [t]);
    return `${addTrade()}<div class="chips">${[['', 'All'], ['Win', 'Wins'], ['Loss', 'Losses'], ['Stop Flat', 'Stop flat']].map(([k, n]) => `<button data-f="${k}" aria-pressed="${S.filter === k}">${n}</button>`).join('')}</div>
    ${[...byDay].map(([d, l]) => `<section class="card"><div class="head"><h2>${d ? fmt(d, {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'}) : 'No date'}</h2></div>${l.map(t => row(t)).join('')}</section>`).join('') || '<section class="card">No trades of this kind.</section>'}
    ${list.length > S.max ? '<button class="act" data-a="more">Show older trades</button>' : ''}`;
  }
};
const tab = () => TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard';

function head() {
  $('title').textContent = TABS[tab()][0];
  $('refresh').classList.toggle('busy', S.busy);
  $('when').textContent = S.busy ? 'Updating' : S.at ? (iso(new Date(S.at)) === iso(new Date()) ? '' : fmt(iso(new Date(S.at)), {day: 'numeric', month: 'short'}) + ' ')
    + new Date(S.at).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}) : 'Refresh';
}
function draw() {
  shown = []; head();
  const cur = tab(), ts0 = cur === 'accounts' ? [] : all(), own = cur === 'accounts' || S.sample ? [] : (B.accounts || []).filter(a => a.status !== 'Closed'); // open accounts can be picked before they have a trade
  const accts = [...new Set([...ts0.map(t => t.account), ...own.map(fullLabel)].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en', {numeric: true}));
  const keys = [...[...new Set([...ts0, ...own].map(t => t.firm).filter(Boolean))].sort().map(f => 'firm:' + f), ...accts.map(a => 'acct:' + a)];
  if (cur !== 'accounts' && S.acct && !keys.includes(S.acct)) S.acct = '';
  $('accounts').hidden = accts.length < 2;
  $('accounts').innerHTML = accts.length < 2 ? '' : ['', ...keys].map(a => `<button data-acct="${esc(a)}" aria-pressed="${a === S.acct}">${esc(a.slice(5) || 'All accounts')}</button>`).join('');
  $('tabs').innerHTML = Object.entries(TABS).map(([k, [n, p]]) => `<button data-tab="${k}" ${k === cur ? 'aria-current="page"' : ''}><svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${n}</button>`).join('');
  
  if (cur === 'accounts') { last = null; $('view').innerHTML = accountsView(); return }
  const ts = S.acct ? ts0.filter(t => S.acct === 'firm:' + t.firm || S.acct === 'acct:' + t.account) : ts0;
  let h = '';
  if (S.sample) h += '<div class="note"><p>These are made-up trades.</p><button data-a="real">Remove them</button></div>';
  else if (!B.trades) { $('view').innerHTML = waiting(); last = null; return }
  else h += warning();
  if (S.acct && !ts.length && cur !== 'calendar') { $('view').innerHTML = h + `<section class="card empty"><h2>No trades yet</h2><p>Nothing logged for ${esc(S.acct.slice(5))}.</p><button class="act" data-a="trade">Add P&amp;L</button></section>`; last = null; return }
  if (ts.length || S.acct) { const st = stats(ts, lim()); h += V[cur](ts, st); $('view').innerHTML = h; if (cur === 'dashboard') charts(st) }
  else {
    const seeSample = '<button class="act" data-a="sample">See it with sample trades</button>';
    h += `<section class="card empty"><h2>No trades yet</h2><p>Add your first one and your dashboard and calendar fill in.</p><button class="act" data-a="trade">Add P&amp;L</button> ${seeSample.replace('class="act"', 'class="act alt"')}</section>${cur === 'calendar' ? V.calendar([], stats([], 15)) : ''}`;
    $('view').innerHTML = h; last = null;
  }
}
let last = null;
function charts(st) { last = st; chart('cum', st.days, 'cum'); chart('pnl', st.days, 'pnl') }
let width = 0;
const sizes = new ResizeObserver(() => { const w = $('view').clientWidth; if (w !== width) { width = w; if (last && tab() === 'dashboard') charts(last) } });
sizes.observe($('view'));

function detail(t) {
  const f = [['Date', t.date && fmt(t.date, {weekday: 'short', day: 'numeric', month: 'long', year: 'numeric'})], ['Points', t.points == null ? '' : pts(t.points)], ['Start time', t.time], ['End time', t.end], ['Lasted', lasted(t)], ['Account', t.account], ['Result', t.out],
    ['Rule check', t.check], ['Risk', t.risk === null ? '' : money(t.risk, 1)], ['Result in R', t.risk > 0 ? (t.pnl / t.risk).toFixed(2) : ''], ['Micros', t.micros ?? ''], ['In plan?', t.plan], ['Mood', t.mood], ['Notes', t.notes]];
  sheet({kind: 'trade', id: t.id}, `<div class="mute">${esc([t.side, t.setup].filter(Boolean).join(', ') || 'Trade')}</div><div class="hero ${t.out === 'Stop Flat' ? '' : tone(t.pnl)}">${money(t.pnl, 1)}</div>
    <dl>${f.filter(x => x[1] !== '' && x[1] != null).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${t.shot ? shotBox({id: t.shot}) : ''}${t.id ? '<p class="bad" id="f-bad" role="alert" hidden></p><div class="duo"><button class="act alt" data-a="delete">Delete</button><button class="act" data-a="edit">Edit trade</button></div>'
    : S.sample ? '<p class="mute">This is a made-up trade, so it can\'t be edited.</p><button class="act" data-a="real">Remove the sample trades</button>'
    : ''}<button class="link" style="width:100%;text-align:center;margin-top:8px" data-a="close">Close</button>`); loadShots();
}
document.addEventListener('click', e => {
  if (e.target === $('sheet')) return editing() ? null : $('sheet').close(); // a stray tap never loses a half-filled form
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (b.id === 'refresh' || d.a === 'retry') return S.sample ? (S.sample = false, draw(), load()) : load();
  if (d.a === 'close') return $('sheet').close();
  if (d.a === 'trade') { S.sample = false; draw(); return tradeForm({id: fresh('trades'), isNew: true, account: d.for || '', back: d.for || ''}) }
  if (d.a === 'noshot') { shot = null; return drawShot() }
  if (d.a === 'edit') return tradeForm({id: open.id});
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
  if (d.tab) { if (d.tab === tab()) $('main').scrollTo({top: 0}); else location.hash = d.tab; return }
  if ('acct' in d) { S.acct = d.acct; S.day = null }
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
document.addEventListener('change', e => { if (e.target.id === 'f-shot') { const f = e.target.files[0]; e.target.value = ''; if (f) pickShot(f) } });
$('sheet').addEventListener('click', e => { if (e.target.matches('.shot img')) e.target.classList.toggle('big') });
document.addEventListener('submit', e => { e.preventDefault(); if (!$('f-save').disabled) save() });
$('sheet').addEventListener('close', () => { if (!$('sheet').open) open = null });
addEventListener('hashchange', () => { draw(); $('main').scrollTop = 0 });
document.addEventListener('visibilitychange', () => { if (!document.hidden && ins && !editing() && Date.now() - S.at > 60000) load() });

// ---- signing in
let ins = false; // signed in on this phone
const screen = on => { ins = on; $('login').hidden = on; for (const id of ['top', 'main', 'nav']) $(id).hidden = !on };
function signedOut() {
  if ($('sheet').open) $('sheet').close();
  for (const p of seen.values()) p.then(URL.revokeObjectURL, () => {});
  seen.clear(); Object.assign(B, {accounts: null, money: null, trades: null}); Object.assign(S, {rules: RULES, at: 0, err: null, sample: false, acct: '', day: null, busy: false});
  $('view').innerHTML = ''; $('accounts').innerHTML = ''; screen(false);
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
start();
navigator.serviceWorker?.register('sw.js').catch(() => {});
}
