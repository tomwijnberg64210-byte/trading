// Reads a trade out of dictated words, in English or French. It runs on the phone: nothing is sent anywhere.
// It only returns what was clearly said. Anything that can be read two ways goes in `unsure` and stays out of the form.
(() => {
const EN = {zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000};
const FR = {un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16,
  vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100, cents: 100, mille: 1000};
const NUM = {...EN, ...FR}, WORD = Object.keys(NUM).sort((a, b) => b.length - a.length).join('|');
const UNIT = '(?:dollars?|bucks|usd|\\$|micros?|mnq|points?)';

// The value of number words such as "twenty thousand and fifty". null when they don't make one number, as in "twenty twenty".
function value(words) {
  let total = 0, cur = 0, started = false;
  for (const w of words) {
    const n = /^\d/.test(w) ? +w : NUM[w], low = cur % 100;
    if (n === 1000) { if (total) return null; total = (started ? cur : 1) * 1000; cur = 0 }
    else if (n === 100) { if (cur > 9) return null; cur = (cur || 1) * 100 }
    else if (/^\d/.test(w)) { if (n > 999 || cur) return null; cur = n }
    else if (n === 20 && low === 4) cur += 76; // quatre-vingt
    else if (n >= 10 && n < 20 && (low === 60 || low === 80)) cur += n; // soixante-dix, quatre-vingt-dix
    else if (n < 10 && low >= 20 && low % 10 === 0 || !low) cur += n;
    else if (n < 10 && low === 10 && n > 6) cur += n; // dix-sept
    else return null;
    started = true;
  }
  return total + cur;
}
function tidy(text) {
  let s = ' ' + text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u00a0\u202f\n]/g, ' ').replace(/n[\u2019']t\b/g, 'nt').replace(/[\u2019']/g, ' ').replace(/\u2212/g, '-').replace(/([a-z])-(?=[a-z])/g, '$1 ') + ' ';
  s = s.replace(/([ap])\. ?m\b\.?/g, '$1m');
  s = s.replace(/(^|[^\d.,:])(\d{1,3}(?:[ ,.]\d{3})+)(?![\d:])/g, (_, a, n) => a + n.replace(/\D/g, '')); // 20,050  20 050  20.050
  s = s.replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2').replace(/\b(\d{1,3}(?:\.\d+)?) ?k\b/g, (_, n) => String(+n * 1000));
  const one = `(?:${WORD}|\\d{1,3}(?![\\d.:]))`;
  s = s.replace(new RegExp(`\\b${one}(?: (?:and |et )?${one})*\\b(?:( (?:point|virgule|comma))((?: (?:${WORD}|\\d{1,2}))+)\\b)?(?= ?(${UNIT})?)`, 'g'), (all, dot, tail, unit) => {
    const words = (dot ? all.slice(0, all.length - dot.length - tail.length) : all).split(' ').filter(w => w !== 'and' && w !== 'et');
    if (words.every(w => /^\d/.test(w)) && !dot) return all;
    let n = value(words); if (n === null || n < 1000 && !unit) return all;
    if (dot) { const t = tail.trim().split(' '), d = t.map(w => /^\d/.test(w) ? w : NUM[w]), f = d.length > 1 && d.every(x => +x < 10) ? d.join('') : t.length === 1 ? d[0] : value(t); if (f === null || +f > 99) return all; n += '.' + f }
    return String(n);
  });
  s = s.replace(new RegExp(`\\b(\\d+)000 (?:and|et) (\\d{1,3}(?:\\.\\d+)?)(?![\\d:.]\\d| ?${UNIT})\\b`, 'g'), (_, a, b) => String(a * 1000 + +b)); // 20,000 and 50
  return s.replace(/\b(\d{4,5}) (?:and|et) (?:(a|one|un) (quarter|quart|half|demi)|(three|trois|3) (?:quarters|quarts))\b/g, (_, n, a, q) => n + (!q ? '.75' : /^qu/.test(q) ? '.25' : '.5'));
}
const NOT = /\b(?:no|not|without|never|isnt|wasnt|dont|didnt|sans|pas|aucun|aucune)(?: \w+){0,2} $/;
// Every place where the words were said and not denied, as in "no order block".
const said = (s, re) => [...s.matchAll(new RegExp(`\\b(?:${re})\\b`, 'g'))].filter(m => !NOT.test(s.slice(0, m.index)));

const SETUPS = {OB: 'order ?(?:blocks?|blocked|blogs?|blocs?|blacks?)|o ?\\.? ?b\\.?s?|blocs? d ?ordres?', FVG: 'fair ?(?:value|valley|values) ?(?:gaps?|caps?|gabs?)|f ?\\.? ?v ?\\.? ?g\\.?s?',
  Pullback: 'pull ?backs?', Breakout: 'break ?outs?', Reversal: 'reversals?|retournement'};
const MOODS = {Patient: 'patient|patiente|patiently|patience', Confident: 'confident|confidently|confiant|confiante', Tired: 'tired|exhausted|fatiguee?', Impatient: 'impatient|impatiente|impatiently',
  FOMO: 'fomo|fomoe?d|fomo ing|f ?\\.? ?o ?\\.? ?m ?\\.? ?o|firmer|foamo|phomo|fear of missing out', Scared: 'scared|afraid|frightened|peur', Angry: 'angry|angrily|mad|enervee?|en colere'}; // iPhone dictation writes "firmer" for FOMO
const BUY = 'bought|buy|buying|achete|achetee?|achat', SELL = 'sold|sell|selling|vendu|vends|vente';
const NOTSIDE = /^ ?(?:side|stops?|off|pressure|time|term|terme|way|enough|run|story|as|while|lived|(?:\w+ ){0,2}(?:wick|wicks|candle|candles|meche|bougie))\b/;

function sideOf(s) {
  const find = re => said(s, re).filter(m => !NOTSIDE.test(s.slice(m.index + m[0].length)) && !/\b(?:as|too|so|how|before|le|wanted to|want to|thinking(?: of)?|thought(?: about)?|almost) $/.test(s.slice(0, m.index)));
  const long = find('long|longed|longing'), short = find('short|shorted|shorting');
  if (long.length && short.length) {
    const sure = l => l.some(m => /ed$/.test(m[0]) || /\b(?:went|go|going|took(?: a)?|taking(?: a)?|entered(?: a)?|entering(?: a)?|i m|i am|je suis|pris un) $/.test(s.slice(0, m.index)));
    return sure(long) === sure(short) ? 'unsure' : sure(long) ? 'Long' : 'Short';
  }
  if (long.length || short.length) return long.length ? 'Long' : 'Short';
  const buy = find(BUY)[0], sell = find(SELL)[0];
  if (buy && sell) return /\b(?:after|before|apres|avant)\b/.test(s) ? 'unsure' : buy.index < sell.index ? 'Long' : 'Short';
  return buy ? 'Long' : sell ? 'Short' : '';
}

// ctx: {side, closing}. closing means the trade is already open, so a price on its own is the exit.
function readTrade(text, ctx = {}) {
  let s = tidy(text); const out = {unsure: []}, unsure = x => { if (!out.unsure.includes(x)) out.unsure.push(x) };
  const side = sideOf(s); if (side === 'unsure') unsure('long or short'); else if (side) out.side = side;
  const dir = ctx.side || out.side || '';

  // Times come out first, so that they are never taken for prices.
  const OUT = 'exit\\w*|out|closed?|closing|until|sortie?s?|sors|ferme\\w*|jusqu a|coupe';
  let prev = null;
  s = s.replace(/\b(\d{1,2})(?:(?:[:h]| h | heures? )([0-5]\d)(?: ?([ap]m))?| ?([ap]m)| ?(?:h|heures?))\b/g, (all, h, m, a, b, at) => {
    const half = a || b, before = s.slice(Math.max(0, at - 30), at); let n = +h; if (n > 23 || half && (n > 12 || !n)) return all;
    if (half) n = n % 12 + (half === 'pm' ? 12 : 0); else if (n && n < 8 && h.length < 2) { unsure(all.trim() + ' (morning or afternoon)'); return ' ~ ' }
    const time = String(n).padStart(2, '0') + ':' + (m || '00'), near = [...before.matchAll(new RegExp(`\\b(?:(${OUT})|in|entered|entry|entree?|rentre|from|de)\\b`, 'g'))].pop();
    const key = near?.[1] || prev !== null && /^ ?(?:to|a|-|until) ?$/.test(s.slice(prev, at)) || !near && ctx.closing ? 'end' : 'time';
    prev = at + all.length;
    if (/\b(?:at|by|until|before|after|news|open|opens)\b(?: \w+)? $/.test(before) && /\b(?:news|cpi|fomc|nfp|before|after|avant|apres)\b/.test(before)) return ' ~ ';
    if (out[key] && out[key] !== time) unsure(time); else out[key] = time;
    return ' ~ ';
  });

  // Money: only with a word that says what it is.
  const cash = (re, set) => { s = s.replace(new RegExp(re, 'g'), (all, ...g) => { const n = g.slice(0, -2).find(x => /^\d/.test(x || '')); return set(+n, all) === false ? all : ' ~ ' }) };
  const N = '(\\d+(?:\\.\\d+)?)', CUR = '(?:dollars?|bucks|usd|\\$)', FILL = '(?: (?:of|about|around|a|me|with|by|de|environ|was|is|for|like|total))*';
  cash(`\\b(?:risk\\w*|risque\\w*)${FILL} ?\\$? ?${N}(?! ?(?:points?|%|percent|micros?|ticks?)|[\\d.]*\\d)(?: ?${CUR})?`, n => { out.risk = n });
  const result = (n, sign) => { if (out.amount !== undefined && (out.amount !== n || out.sign !== sign)) { delete out.amount; delete out.sign; unsure('the amount') } else { out.amount = n; out.sign = sign } };
  const WON = 'made|won|gained|up|profit|gain|gagnee?|plus', LOST = 'lost|loss|losing|down|minus|perdue?|perte|moins', PLAN = /\b(?:if|want|would|could|target|risk\w*|max|daily|usually|yesterday|hier)\b[^.,~]*$/;
  s = s.replace(new RegExp(`\\b(?:(${WON})|(${LOST}))${FILL} ?-?\\$? ?${N}(?! ?(?:points?|pts?|%|percent|micros?|ticks?|contracts?|trades?|times)|[\\d.]*\\d)( ?${CUR})?`, 'g'), (all, w, l, n, cur, at) => {
    if (!cur && !/\$/.test(all) && (+n >= 5000 || /^(?:up|down|plus|minus|moins)/.test(all))) return all; // "up to 20050" is a price
    if (PLAN.test(s.slice(0, at))) return ' ~ ';
    result(+n, w ? 1 : -1); return ' ~ ';
  });
  s = s.replace(new RegExp(`(-)?(?:\\$ ?${N}|${N} ?${CUR})(?: (?:in |of |de )?(?:(profit|gain|win|gains)|(loss|perte))\\b)?`, 'g'), (all, minus, a, b, w, l) => { if (w || l || minus) result(+(a || b), w && !minus ? 1 : -1); else unsure('$' + (a || b)); return ' ~ ' });
  s = s.replace(/\b(\d{1,5}) ?(?:micros?|mnq)\b/g, (_, n) => { if (+n) out.micros = +n; return ' ~ ' }).replace(/\b(?:one|a|un) micro\b/g, () => { out.micros = 1; return ' ~ ' });
  s = s.replace(/\d+(?:\.\d+)? ?(?:points?|pts?|ticks?|%|percent|pour cent)/g, ' ~ ');

  // Prices, each named by the nearest word before it, or else right after it.
  const ROLE = new RegExp('\\b(?:' + [
    '(?<plan>(?:will|want to|wanna|plan to|going to|would|if|should) (?:\\w+ ){0,2}(?:exit|get out|close|sell|buy|enter|go long|go short))',
    '(?<exit>(?:exit\\w*|clos(?:e|ed|ing)|out of|sorti\\w*|ferme\\w*)(?: (?:my|the|this|that|mon|ma|le|du|de))* (?:long|short|trade|position)|stopped(?: out)?|stoppee?|took (?:my )?profits?|exit\\w*|got out|out|closed|covered|sortie?s?|sors|ferme\\w*|coupe)',
    '(?<skip>stop(?: loss)?|sl|targets?|objectifs?|tp|take profits?|above|below|under|over|near|around|high|low|highs|lows|levels?|vwap|support|resistance|range|sweep|swept|broke|(?:went|goes|going|go|came|come|back|up|down)(?: \\w+)? to|dessus|dessous|risk\\w*)',
    '(?<entry>enter\\w*|entry|entree?s?|rentree?|got in|get in|in at|in from|long|longed|short|shorted|opened|filled|from|depuis)',
    `(?<buy>${BUY})`, `(?<sell>${SELL})`].join('|') + ')\\b', 'g');
  const roleIn = (t, last) => { const all = [...t.matchAll(ROLE)], m = last ? all.pop() : all[0]; if (!m) return '';
    const k = Object.keys(m.groups).find(x => m.groups[x]); if (k === 'buy' || k === 'sell') return dir ? (dir === 'Long') === (k === 'buy') ? 'entry' : 'exit' : ''; return k === 'plan' ? 'skip' : k };
  const found = [...s.matchAll(/(?<![\d.])(\d{4,5}(?:\.\d{1,2})?)(?![\d]|\.\d)/g)].map(m => ({n: +m[1], at: m.index, to: m.index + m[0].length})).filter(p => p.n >= 5000), loose = [];
  found.forEach((p, i) => {
    const gap = s.slice(i ? found[i - 1].to : Math.max(0, p.at - 80), p.at), next = s.slice(p.to, found[i + 1]?.at ?? p.to + 24).split(/[.,;~]/)[0].slice(0, 24);
    p.fix = i > 0 && /\b(?:sorry|i mean|i meant|no|wait|actually|correction|pardon|non|plutot)\b/.test(gap);
    const tag = /^ (?:(?:was|is|for|as) )?(?:(?:the|my) )?(entry|exit) ?(?:[.,;]|$)/.exec(s.slice(p.to)); // "20000 entry, 20025 exit"
    p.role = tag ? tag[1] : i && /^ ?(?:to|a|until|jusqu a|-) ?$/.test(gap) ? found[i - 1].role === 'entry' ? 'exit' : found[i - 1].role : roleIn(gap, true) || (p.fix ? found[i - 1].role : '') || (found[i + 1] && /\b(?:to|and)\b|,/.test(next) ? '' : roleIn(next, false));
    if (p.role === 'skip') return;
    if (!p.role) return loose.push(p);
    if (out[p.role] !== undefined && out[p.role] !== p.n && !p.fix) { (out.clash ||= {})[p.role] = 1; unsure(`the ${p.role} price`) } else out[p.role] = p.n;
  });
  const alone = ctx.closing ? 'exit' : 'entry';
  if (loose.length === 1 && out[alone] === undefined) out[alone] = loose[0].n; else loose.forEach(p => { if (p.n !== out.entry && p.n !== out.exit) unsure(String(p.n)) });
  for (const k in out.clash) delete out[k]; delete out.clash;

  const setups = Object.keys(SETUPS).filter(k => said(s, SETUPS[k]).length); if (setups.length) out.setups = setups;
  const moods = Object.keys(MOODS).filter(k => said(s, MOODS[k]).length); if (moods.length === 1) out.mood = moods[0]; else if (moods.length) unsure('the mood');
// The process: good or weak. Said as a process, or as being in the plan or not.
  const P = '(?:plan|process|processus)', MY = '(?: (?:my|the|a|mon|le|un|de))*';
  if (new RegExp(`\\b(?:not|wasnt|isnt|no|pas) (?:\\w+ ){0,2}${P}\\b|\\b(?:off|against|out of|outside|hors|broke|didnt follow|didnt respect|ignored)${MY} ${P}\\b|\\b(?:weak|week|bad|poor|terrible|mauvais|faible) ${P}\\b|\\bprocess (?:was|is) (?:\\w+ )?(?:weak|week|bad|poor|terrible)\\b`).test(s) || said(s, 'revenge').length) out.plan = 'No';
  else if (new RegExp(`\\b(?:in|on|to|with|dans)(?: (?:my|the|mon|le))? plan\\b|\\b(?:followed|following|respected|trusted|suivi|respecte)${MY} ${P}\\b|\\b(?:good|great|solid|strong|proper|bon) ${P}\\b|\\bprocess (?:was|is) (?:\\w+ )?(?:good|great|solid|strong|perfect)\\b`).test(s)) out.plan = 'Yes';
  return out;
}
if (typeof module === 'object') module.exports = {readTrade, tidy}; else window.readTrade = readTrade;
})();
