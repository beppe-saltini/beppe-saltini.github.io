{
const $ = id => document.getElementById(id), KEY = 'blacksheep.v1', DAILY = 20, LIMIT = 90, BET = 300, FINE = 3; // LIMIT: seconds to play one set. BET: points for a bet that comes off. FINE: points off for each invented word. 20 daily sets, then 10 for practice
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const dayNo = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) - 20813; // 27 Dec 2026 is day 1
// Tiers match build.py: how often the word is used, on a scale where 300 is once in a million words and 100 more is ten times as often.
const TIERS = [{ max: 230, pts: 100, name: 'Black sheep', wool: '#24262d', lo: '#111216' }, { max: 270, pts: 60, name: 'Dark', wool: '#7a7f8a', lo: '#5d626d' }, { max: 330, pts: 30, name: 'Grey', wool: '#c3c8cf', lo: '#a2a9b2' }, { max: 1e9, pts: 10, name: 'White', wool: '#ffffff', lo: '#dfe6ea' }];
const use = v => Array.isArray(v) ? v[0] : v, tier = v => TIERS.find(t => use(v) < t.max), all7 = w => new Set(w).size === 7;
function sheep(t = TIERS[3], bet) {
  const dark = t.wool === '#24262d', f = dark ? '#4a4d57' : '#2b2d34', e = '#fff';
  return `<svg viewBox="0 0 120 96" aria-hidden="true"><ellipse cx="60" cy="91" rx="38" ry="4" fill="#000" opacity=".16"/><path d="M38 70v19M50 73v17M72 73v17M84 70v19" stroke="${f}" stroke-width="7" stroke-linecap="round"/>
  <g class="fl" fill="${t.wool}" stroke="${dark ? '#000' : '#9aa5ab'}" stroke-width="1.500"><path d="M28 72c-13 1-20-13-11-22-8-11 3-25 15-21 3-13 20-17 28-7 8-9 24-6 27 6 13-3 22 11 14 22 8 10 0 23-13 22-7 9-20 8-25 2-7 7-19 7-25 0-3 1-7 1-10-2z"/></g><path class="fl" d="M28 72c-9 0-15-7-14-14 8 7 20 5 25-1 7 8 19 8 26 0 8 7 20 6 26-2 4 3 9 4 13 2-1 9-8 15-16 14-7 9-20 8-25 2-7 7-19 7-25 0-3 1-7 1-10-1z" fill="${t.lo}"/>
  <path d="M82 37c-8-6-15-4-17 0 4 5 12 6 17 4zM106 37c8-6 14-4 16 0-4 5-11 6-16 4z" fill="${f}"/><path d="M94 27c11 0 15 9 14 20-1 13-6 21-14 21s-13-8-14-21c-1-11 3-20 14-20z" fill="${f}"/><circle cx="88.500" cy="44" r="4.300" fill="${e}"/><circle cx="100" cy="44" r="4.300" fill="${e}"/><circle cx="89.300" cy="44.600" r="2" fill="#111"/><circle cx="99.200" cy="44.600" r="2" fill="#111"/>
  <path class="fl" d="M80 31c-3-7 4-12 9-9 3-5 12-4 13 1 6 0 8 7 3 10-4 4-9 3-12 1-4 3-10 2-13-3z" fill="${t.wool}"/>${bet ? '<path d="M50 52l-6 20 7-4 4 7 3-20zM62 52l6 20-7-4-4 7-3-20z" fill="#b01551"/><circle cx="56" cy="46" r="13" fill="#e6256f"/><circle cx="56" cy="46" r="8" fill="#fff"/><path d="M56 40.500l1.700 3.500 3.800.5-2.800 2.600.7 3.800-3.400-1.800-3.400 1.800.7-3.800-2.800-2.600 3.800-.5z" fill="#e6256f"/>' : ''}</svg>`;
}

/* ---------- saved ----------
   days: { n: {f: five words, b: bet word, x: how many invented words, s: score} }, game: {n, pen, flock, bet, bad: invented words tried, end: when the clock runs out}, duels: { n: [{name, f, b, x}] }, tally: { name: {w,l,d,last} } */
let save = { v: 1, name: '', days: {}, streak: 0, last: 0, extra: 0, seen: false, game: null, duels: {}, tally: {} };
// In the iPhone and iPad app: native share sheet, taps you can feel, and a second copy of the save. In a browser all of this is absent.
const app = window.webkit?.messageHandlers?.sheep, tell = (kind, value = '') => app?.postMessage({ kind, value });
if (app) document.documentElement.classList.add('app');
const store = () => { tell('save', JSON.stringify(save)); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
let P, G, beat = 0, typed = '', order = '', popped = '', timer = 0;
const setOf = n => typeof n === 'number' ? PUZZLES[(n - 1) % DAILY] : PUZZLES[DAILY + +n.slice(1) % (PUZZLES.length - DAILY)];
const view = id => { clearTimeout(timer); for (const v of ['home', 'play', 'show']) $(v).hidden = v !== id; scrollTo(0, 0); };
// Score of one word: its tier, or all or nothing if it is the bet, plus 50 for using all seven letters.
function worth(p, w, bet) { const t = tier(p.w[w]), gold = all7(w) ? 50 : 0; return bet ? (t === TIERS[0] ? BET + gold : 0) : t.pts + gold; }
const once = v => use(v) < 100 ? 'hardly ever used' : `once in ${often(v)} words`, cap = s => s[0].toUpperCase() + s.slice(1);
const often = v => { const n = 10 ** (9 - use(v) / 100), k = n >= 1e6 ? 1e5 : 10 ** (Math.floor(Math.log10(n)) - 1), x = Math.round(n / k) * k; return x >= 1e6 ? `${+(x / 1e6).toFixed(1)} million` : x.toLocaleString('en-GB'); };
// The most this set can score: the best word for each first letter, the best five of those, and the bet on a black one.
// The highest-scoring flock. Where words tie, it takes one people may know (p.m), then the most used. Its rarest word is the day's black sheep, the one to bet on.
function best(p) {
  const b = {}, known = new Set(p.m); for (const w in p.w) { const o = { w, s: worth(p, w), k: known.has(w), u: use(p.w[w]) }, c = b[w[0]]; if (!c || o.s > c.s || (o.s === c.s && (o.k > c.k || (o.k === c.k && o.u > c.u)))) b[w[0]] = o; }
  const f = Object.values(b).sort((x, y) => y.s - x.s || y.k - x.k || y.u - x.u).slice(0, 5), star = f.filter(x => tier(p.w[x.w]) === TIERS[0]).sort((x, y) => x.u - y.u)[0]?.w || '';
  return { f: f.map(x => x.w), b: star, s: f.reduce((t, x) => t + worth(p, x.w, x.w === star), 0) };
}
// A flock's score, less the fine for invented words. It never goes below 0.
const fine = r => FINE * (r.x || 0), total = (p, r, skip = []) => Math.max(0, r.f.reduce((s, w) => s + (skip.includes(w) ? 0 : worth(p, w, w === r.b)), 0) - fine(r));

/* ---------- home ---------- */
function home() {
  view('home'); const n = dayNo(), d = save.days[n], mon = n - (new Date().getDay() + 6) % 7, st = save.last >= n - 1 ? save.streak : 0;
  $('hT').textContent = `Flock ${n}`; $('hS').textContent = d ? `${d.s} points today. ${st} day streak.` : st ? `${st} day streak. Keep it going.` : 'Seven letters, five words, 90 seconds. One go a day.';
  $('go').textContent = d ? "See today's result" : save.game?.n === n ? `Carry on, ${mmss()} left` : 'Play today';
  $('extra').disabled = typeof save.game?.n === 'number'; // a practice round would wipe today's flock and its clock
  $('week').innerHTML = [...'MTWTFSS'].map((c, i) => { const r = save.days[mon + i], best = r && r.f.map(w => tier(setOf(mon + i).w[w])).sort((a, b) => a.max - b.max)[0]; return `<span class="${r ? '' : 'no'}${mon + i === n ? ' now' : ''}">${sheep(best || TIERS[3])}${c}</span>`; }).join('');
  const names = Object.entries(save.tally), wait = (save.duels[n] || []).filter(() => !d);
  $('fNote').textContent = wait.length ? `${wait.map(x => x.name).join(' and ')} already picked. You'll see how you compare once you send your flock.` : 'Send a friend your challenge after you play. If you both pick the same word, it scores nothing for either of you.';
  $('friends').innerHTML = names.map(([k, t]) => `<div class="fr"><span>${esc(k)}</span><span>You ${t.w}, ${esc(k)} ${t.l}</span></div>`).join('');
}
$('go').onclick = () => { const n = dayNo(); if (save.days[n]) return reveal(n, save.days[n], true); save.seen ? begin(n) : how(() => begin(n)); };
$('extra').onclick = () => begin('x' + save.extra); $('how').onclick = () => how(); $('back').onclick = $('back2').onclick = home;

/* ---------- the clock ----------
   It runs on the time of day, so leaving or closing the game doesn't stop it. When it runs out the flock is fixed: all that's left is the bet.
   The game stays saved until the bet is answered, so closing the app then asks again. */
const left = () => save.game?.end ? Math.min(LIMIT, Math.max(0, Math.ceil((save.game.end - Date.now()) / 1000))) : 0;
const mmss = (s = left()) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function tick() {
  if (!save.game?.end) return clearInterval(beat);
  const s = left(), c = $('clock'); if (c.textContent !== mmss(s)) { c.textContent = mmss(s); c.classList.toggle('low', s <= 30); if (s === 30 && !$('play').hidden) say('30 seconds left.'); if (s <= 5 && s) tell('buzz', 'sheep'); }
  if (!$('home').hidden && save.game.n === dayNo()) $('go').textContent = `Carry on, ${mmss(s)} left`;
  if (!s) timeUp();
}
function run() { clearInterval(beat); beat = setInterval(tick, 250); tick(); }
function timeUp() {
  clearInterval(beat); G = save.game; P = setOf(G.n); const w = typed.toLowerCase(); // a whole word still being typed counts
  if (w.length > 3 && Object.hasOwn(P.w, w) && !G.pen.includes(w)) { G.pen.push(w); if (G.flock.length < 5 && !G.flock.some(x => x[0] === w[0])) G.flock.push(w); }
  typed = ''; tell('buzz', 'black'); if (G.flock.length) { store(); view('play'); draw(); return ask(true); }
  after = null; if ($('dlg').open) close(); finish(true);
}

/* ---------- picking ---------- */
function begin(n) {
  if (typeof save.game?.n === 'number' && save.game.n !== n) bank(); // yesterday's flock, left open past midnight, still counts
  P = setOf(n); if (save.game?.n !== n) save.game = { n, pen: [], flock: [], bet: '', bad: [] }; G = save.game; G.bad ||= []; G.end ||= Date.now() + LIMIT * 1000; typed = ''; order = P.l; popped = ''; store(); view('play');
  $('pT').textContent = typeof n === 'number' ? `Flock ${n}` : 'Practice'; say('Letters can be used more than once.'); draw(); run();
}
// First letters no sheep has yet, the ones with the most words to find first.
const openStarts = () => { const n = {}; for (const w in P.w) n[w[0]] = (n[w[0]] || 0) + 1; return Object.keys(n).filter(c => !G.flock.some(w => w[0] === c)).sort((a, b) => n[b] - n[a] || (a < b ? -1 : 1)); };
const say = (s, bad) => { $('say').textContent = s; $('say').className = 'say' + (bad ? ' bad' : ''); if (bad) { tell('buzz', 'bad'); const t = $('type'); t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); } };
// The letter buttons are made once and then only relabelled, so a redraw never takes one away from under a finger.
function letters() { const box = $('ltrs'); while (box.children.length < order.length) box.insertAdjacentHTML('beforeend', '<button class="ltr"></button>'); while (box.children.length > order.length) box.lastChild.remove(); [...order].forEach((c, i) => { const b = box.children[i]; if (b.dataset.c !== c) b.dataset.c = b.textContent = c; }); }
function draw() {
  $('type').textContent = typed; letters();
  const open = openStarts(), gaps = 5 - G.flock.length;
  $('flock').innerHTML = [0, 1, 2, 3, 4].map(i => { const w = G.flock[i]; return w ? `<button class="${w.length > 7 ? 'long' : ''}${w === popped ? ' pop' : ''}" data-w="${w}" aria-label="${w}${w === G.bet ? ', your bet' : ', tap to bet on it'}">${sheep(TIERS[3], w === G.bet)}<span>${w}</span></button>` : `<button class="none" data-try="${open[i - G.flock.length] || ''}" aria-label="Empty place, try a word starting with ${open[i - G.flock.length] || ''}">${sheep()}<span>${(open[i - G.flock.length] || '').toUpperCase()}…</span></button>`; }).join('');
  $('tip').textContent = !G.flock.length ? 'Your five best words go here.' : G.bet ? `Betting on ${G.bet}: ${BET} or nothing. Tap to undo.` : `Optional: tap a sheep to bet it's black, for ${BET}.`;
  $('found').textContent = `${pl(G.pen.length, 'word')} found${G.bad.length ? `, −${FINE * G.bad.length}` : ''}`;
  $('open').innerHTML = gaps ? `Unused first letters: <b>${open.join('').toUpperCase()}</b>` : 'All five places filled';
  $('pen').innerHTML = G.pen.length ? [...new Set(G.pen.map(w => w[0]))].sort().map(c => `<div class="row" role="group" aria-label="Starting with ${c.toUpperCase()}"><b aria-hidden="true">${c.toUpperCase()}</b><div>${G.pen.filter(w => w[0] === c).reverse().map(w => `<button data-w="${w}" class="${all7(w) ? 'gold' : ''}" aria-pressed="${G.flock.includes(w)}">${w}</button>`).join('')}</div></div>`).join('') : '<p>Find as many words as you like, four letters or more. Then send out the five rarest, before time runs out.</p>';
  $('send').disabled = G.flock.length < 5; popped = '';
}
// Rows stay in alphabetical order, so a new word can land in one that is scrolled out of sight.
function showWord(w) { const pen = $('pen'), a = pen.getBoundingClientRect(), b = pen.querySelector(`[data-w="${w}"]`).getBoundingClientRect(); if (b.top < a.top) pen.scrollTop -= a.top - b.top + 2; else if (b.bottom > a.bottom) pen.scrollTop += b.bottom - a.bottom + 2; }
function key(c) { if (typed.length < 14) { typed += c; $('type').textContent = typed; } }
function add() {
  const w = typed.toLowerCase(); if (!w) return; typed = '';
  const out = s => { draw(); say(s, true); };
  if (w.length < 4) return out('Four letters or more.'); if (G.pen.includes(w)) return out(`You already have ${w}.`); if (G.bad.includes(w)) return out(`You already tried ${w}. It isn't a word we know.`);
  if (!Object.hasOwn(P.w, w) && (P.n || '').split(' ').includes(w)) return out(`${cap(w)} is a name, so it doesn't count. No points off.`);
  if (!Object.hasOwn(P.w, w)) { G.bad.push(w); store(); return out(`${w} isn't in our word list: ${FINE} points off.`); }
  G.pen.push(w); const free = G.flock.length < 5 && !G.flock.some(x => x[0] === w[0]); if (free) { G.flock.push(w); popped = w; } tell('buzz', 'add');
  store(); draw(); showWord(w); say(all7(w) ? `All seven letters! ${w} earns 50 extra if you send it.` : free ? '' : 'Saved. Tap it to swap it in.');
}
$('pen').onclick = e => { const w = e.target.dataset.w; if (!w) return; const i = G.flock.indexOf(w), same = G.flock.findIndex(x => x[0] === w[0]);
  if (i >= 0) { G.flock.splice(i, 1); if (G.bet === w) G.bet = ''; say(''); }
  else if (same >= 0) { say(`${w} takes the place of ${G.flock[same]}.`); if (G.bet === G.flock[same]) G.bet = ''; G.flock[same] = w; popped = w; }
  else if (G.flock.length < 5) { G.flock.push(w); popped = w; say(''); } else return say('Your flock is full. Tap a dark word to take it out first.', true);
  store(); draw(); };
$('flock').onclick = e => { const t = e.target.closest('[data-try]')?.dataset.try; if (t) { typed = t.toUpperCase(); $('type').textContent = typed; return say(`Find a word starting with ${typed}.`); } const w = e.target.closest('[data-w]')?.dataset.w; if (!w) return; G.bet = G.bet === w ? '' : w; store(); draw(); };
/* The keypad acts when a finger lands, not on "click": a browser drops the click if the finger slides or two taps overlap.
   VoiceOver, Switch Control and the keyboard send a click with no touch before it, so those still count; the click that follows a touch is ignored. */
const held = new Map(); let lifted = -1e4;
function pad(box, act) {
  const hit = e => { const on = e.target.closest('button'); if (on || box !== $('ltrs')) return on; // between two letters, the nearest one within 12px counts
    let near = null, d = 12; for (const b of box.children) { const r = b.getBoundingClientRect(), x = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (x < d) { d = x; near = b; } } return near; };
  box.addEventListener('pointerdown', e => { const b = e.button ? null : hit(e); if (!b) return; held.set(e.pointerId, b); b.classList.add('down'); act(b); });
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (b && (!e.detail || (!held.size && e.timeStamp - lifted > 700))) act(b); });
}
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { const b = held.get(e.pointerId); if (!b) return; held.delete(e.pointerId); lifted = e.timeStamp; if (![...held.values()].includes(b)) b.classList.remove('down'); });
pad($('ltrs'), b => key(b.dataset.c));
pad(document.querySelector('.acts'), b => ({ del: rub, enter: add, mix: shuffle })[b.id]());
function rub() { typed = typed.slice(0, -1); $('type').textContent = typed; }
function shuffle() { const a = [...order]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } order = a.join(''); draw(); }
addEventListener('keydown', e => { if ($('play').hidden || $('dlg').open || e.metaKey || e.ctrlKey || e.altKey) return; const c = e.key.toUpperCase();
  if (/^[A-Z]$/.test(c)) P.l.includes(c) ? key(c) : say(`${c} isn't one of today's letters.`, true); else if (e.key === 'Backspace') rub(); else if (e.key === 'Enter' && (typed || e.target === document.body)) { e.preventDefault(); add(); } else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); shuffle(); } });
$('send').onclick = () => ask();
// The last step before a flock goes: bet on one of its sheep, or on none. It opens with nothing picked, so it never suggests a word; an earlier bet is only named below the list, and stands unless the player picks another. Once time is up (late) there is no way back to the letters.
function ask(late) {
  const day = typeof G.n === 'number', one = G.flock.length === 1; let picked = '';
  sheet(`<h2>${late ? "Time's up" : 'Bet on a black sheep?'}</h2><p>${late ? 'You can still bet. ' : ''}${one ? "Tap your sheep if you think it's black." : 'Tap the one you think is black.'} If you're right it scores ${BET}. If not, it scores 0.</p><div class="picks" id="picks"></div><div class="btns"><p id="betOn" role="status"></p><button class="btn go" id="yes">Send ${one ? 'it' : 'them'} out</button>${late ? '' : '<button class="btn alt" data-x>Keep looking</button>'}</div>`, late && (() => finish()), late);
  $('picks').innerHTML = G.flock.map(w => `<button data-w="${w}">${sheep()}<b>${w}</b><span aria-hidden="true"></span></button>`).join('');
  const show = () => { for (const b of $('picks').children) { const on = b.dataset.w === picked; b.setAttribute('aria-pressed', on); b.firstElementChild.outerHTML = sheep(TIERS[3], on); b.lastElementChild.textContent = on ? 'Your bet' : 'Bet'; }
    $('betOn').textContent = `${picked ? `Betting on ${picked}: ${BET} or nothing.` : G.bet ? `Your earlier bet on ${G.bet} still counts${one ? '' : ' unless you pick another'}.` : 'No bet, so normal points.'}${day && !late ? " You can't change anything after sending." : ''}`; };
  $('picks').onclick = e => { const w = e.target.closest('button')?.dataset.w; if (!w) return; G.bet = picked = picked === w ? '' : w; store(); draw(); show(); };
  $('yes').onclick = () => { after = null; close(); finish(); }; show();
  // Someone still tapping letters must not bet or send: on many phones these buttons land where the letters were. They wake up once the taps have stopped for a second, or after five.
  if (late) { const all = [...$('picks').children, $('yes')], end = Date.now() + 5000; let quiet = 0; for (const b of all) b.disabled = true;
    const wake = () => { $('dlg').removeEventListener('pointerdown', rest); for (const b of all) b.disabled = false; }, rest = () => { clearTimeout(quiet); quiet = setTimeout(wake, Math.max(0, Math.min(1000, end - Date.now()))); }; $('dlg').addEventListener('pointerdown', rest); rest(); }
}
// Scores and saves the game being played. A day with no words sent is kept, but doesn't feed the streak.
function bank() {
  const { n, flock, bet, bad = [] } = save.game, r = { f: flock.slice(), b: bet, x: bad.length }; r.s = total(setOf(n), r); save.game = null; clearInterval(beat);
  if (typeof n === 'number') { save.days[n] = r; if (r.f.length && save.last < n) { save.streak = save.last === n - 1 ? save.streak + 1 : 1; save.last = n; } (save.duels[n] || []).forEach(d => settle(n, d)); } else save.extra++;
  store(); return r;
}
function finish(late) { const n = G.n; reveal(n, bank(), false, late); }

/* ---------- the reveal: rarest last, one sheep at a time ---------- */
const title = q => q >= .8 ? 'Blackest of the black' : q >= .6 ? 'Proper black sheep' : q >= .4 ? 'Off wandering' : q >= .2 ? 'Edge of the flock' : 'One of the flock';
const about = (p, w) => { const c = p.w[w]; return `${Array.isArray(c) ? `With ${c[1]}, ${once(c)}` : cap(once(c))}${all7(w) ? ', all seven letters' : ''}`; };
function reveal(n, r, fast, late) {
  const p = setOf(n), day = typeof n === 'number', ws = r.f.slice().sort((a, b) => (a === r.b) - (b === r.b) || use(p.w[b]) - use(p.w[a])); view('show'); $('rT').textContent = day ? `Flock ${n}` : 'Practice';
  $('out').innerHTML = `${late ? `<section class="card late"><h3>Time's up</h3><p>No sheep went out this time.</p></section>` : ''}<section class="card reveal"${ws.length ? '' : ' hidden'}>${ws.map(w => `<div class="rv wait">${sheep(TIERS[3], w === r.b)}<div><b>${w}</b><small></small></div><i></i></div>`).join('')}${r.x ? `<div class="rv wait" id="fine"><span></span><div><b>${pl(r.x, 'invented word')}</b><small>${FINE} points off for each</small></div><i>−${fine(r)}</i></div>` : ''}</section><section class="card tot"><strong id="sum">0</strong><div id="rest" hidden></div></section><div id="more" class="out" style="padding:0" hidden></div>`;
  let i = 0, sum = 0; const still = fast || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const step = () => { const w = ws[i], c = p.w[w], t = tier(c), pts = worth(p, w, w === r.b), el = $('out').querySelectorAll('.rv')[i];
    el.firstElementChild.outerHTML = sheep(t, w === r.b); el.querySelector('small').textContent = `${about(p, w)}${w === r.b ? (t === TIERS[0] ? '. Bet won!' : `. Bet lost: it isn't black, so 0 instead of ${worth(p, w)}`) : ''}`; el.querySelector('i').textContent = `+${pts}`; el.classList.remove('wait'); if (!still) { el.classList.add('now'); tell('buzz', t === TIERS[0] ? 'black' : 'sheep'); }
    sum += pts; $('sum').textContent = sum; if (++i < ws.length) still ? step() : timer = setTimeout(step, i === ws.length - 1 ? 1500 : 950); else still ? done() : timer = setTimeout(done, 700); };
  const done = () => { $('fine')?.classList.remove('wait'); $('sum').textContent = r.s; const top = best(p), q = r.s / top.s;
    $('rest').innerHTML = `<h2>${ws.length ? title(q) : 'Nobody left the barn'}</h2><p>The best possible flock scores ${top.s}${day ? `. ${save.streak} day streak.` : '.'}</p><div class="meter" aria-hidden="true"><i style="width:${q * 100}%"></i></div>${top.b ? `<p id="star">${day ? "Today's" : 'The'} black sheep was <b>${top.b}</b>${r.f.includes(top.b) ? ', and you found it' : ''}.</p>` : ''}`; $('rest').hidden = false;
    const rare = p.m.filter(w => !r.f.includes(w) && !top.f.includes(w)).sort((a, b) => all7(b) - all7(a)).slice(0, 8);
    $('more').innerHTML = `${day ? (save.duels[n] || []).map(d => duel(p, r, d)).join('') : ''}<div style="display:grid;gap:9px">${day ? `${ws.length ? '<button class="btn go" id="brag">Share my score</button><button class="btn" id="dare">Challenge a friend</button>' : ''}<button class="btn alt" id="again">Practice round</button>` : '<button class="btn go" id="again">Another round</button>'}</div>
     <section class="card reveal" id="top"><h3>Best possible flock: ${top.s}</h3>${top.f.map(w => `<div class="rv">${sheep(tier(p.w[w]), w === top.b)}<div><b>${w}</b><small>${about(p, w)}${w === top.b ? '. The one to bet on.' : ''}</small></div><i>+${worth(p, w, w === top.b)}</i></div>`).join('')}<p>Other words can score the same.</p></section>
     ${rare.length ? `<section class="card"><h3>More black sheep you missed</h3><div class="missed">${rare.map(x => `<span>${x}</span>`).join('')}</div></section>` : ''}`; $('more').hidden = false;
    $('again').onclick = () => begin('x' + save.extra); if ($('dare')) { $('dare').onclick = () => dare(n, r); $('brag').onclick = () => brag(n, r); } };
  if (!ws.length) done(); else still ? step() : timer = setTimeout(step, 600);
}

/* ---------- sharing ---------- */
// A result to post in a chat. It shows how rare each word was, never the word, so it spoils nothing for people still to play.
function boast(n, r) {
  const p = setOf(n), dots = r.f.slice().sort((a, b) => use(p.w[a]) - use(p.w[b])).map(w => { const t = tier(p.w[w]); return ['⚫', '🟤', '🔘', '⚪'][TIERS.indexOf(t)] + (w === r.b ? (t === TIERS[0] ? '🎯' : '❌') : ''); }).join('');
  return `Black Sheep ${n} 🐑 ${r.s}/${best(p).s}\n${dots}${save.last === n && save.streak > 1 ? `\n🔥 ${save.streak} day streak` : ''}`;
}
async function brag(n, r) {
  const text = boast(n, r); if (app) return tell('share', text);
  if (navigator.share) try { return await navigator.share({ text }); } catch (e) { if (e.name === 'AbortError') return; }
  let done = true; try { await navigator.clipboard.writeText(text); } catch (e) { done = false; }
  sheet(`<h2>${done ? 'Copied' : 'Your score'}</h2><p>${done ? 'Paste it into WhatsApp or any chat.' : 'Copy this and paste it into WhatsApp or any chat.'}</p><pre id="boast">${esc(text)}</pre><div class="btns"><button class="btn go" data-x>Done</button></div>`);
}

/* ---------- friends ---------- */
function faceoff(p, r, d) { const same = r.f.filter(w => d.f.includes(w)); return { same, me: total(p, r, same), them: total(p, d, same) }; }
function duel(p, r, d) { const o = faceoff(p, r, d), col = x => x.f.map(w => `<span class="${o.same.includes(w) ? 'same' : ''}">${w}<em style="font-style:normal">${o.same.includes(w) ? 0 : worth(p, w, w === x.b)}</em></span>`);
  const a = col(r), b = col(d); return `<section class="card"><h3>${o.me > o.them ? `You beat ${esc(d.name)}` : o.me < o.them ? `${esc(d.name)} beat you` : `You and ${esc(d.name)} tied`}</h3><div class="duel"><b>You ${o.me}</b><b>${esc(d.name)} ${o.them}</b>${[0, 1, 2, 3, 4].filter(i => a[i] || b[i]).map(i => (a[i] || '<span></span>') + (b[i] || '<span></span>')).join('')}${r.x || d.x ? [r, d].map(x => `<span>${x.x ? `${pl(x.x, 'invented word')}<em style="font-style:normal">−${fine(x)}</em>` : ''}</span>`).join('') : ''}</div>${o.same.length ? '<p>Words you both picked score nothing.</p>' : ''}</section>`; }
function settle(n, d) { const t = save.tally[d.name] ||= { w: 0, l: 0, last: 0 }; if (t.last >= n || !save.days[n]) return; const o = faceoff(setOf(n), save.days[n], d); if (o.me > o.them) t.w++; if (o.me < o.them) t.l++; t.last = n; }
// A challenge travels as a link. The words sit after the #, which browsers never send to the server. The page there passes them to the app or plays in the browser.
const LINK = 'https://beppe-saltini.github.io/sheep/#';
const encode = o => 'SHEEP-' + btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
function decode(s) { try { const [v, n, name, f, b, x = 0] = JSON.parse(decodeURIComponent(escape(atob(s.match(/SHEEP-([\w+/-]+)/)[1].replace(/-/g, '+').replace(/_/g, '/'))))); if (v !== 1 || !Number.isInteger(n) || n < 1 || typeof name !== 'string' || !name.trim() || !Array.isArray(f) || f.length < 1 || f.length > 5) return null;
  const p = setOf(n); if (!f.every(w => typeof w === 'string' && Object.hasOwn(p.w, w)) || new Set(f.map(w => w[0])).size !== f.length || (b && !f.includes(b)) || !Number.isInteger(x) || x < 0) return null; return { n, name: name.trim().slice(0, 14), f, b: b || '', x }; } catch (e) { return null; } }
function dare(n, r) {
  sheet(`<h2>Challenge a friend</h2><p>Your words stay hidden until they've sent their own flock.</p><label for="nm">Your name</label><input id="nm" maxlength="14" autocomplete="nickname" value="${esc(save.name)}"><div class="btns"><button class="btn go" id="copy">Send my challenge</button><button class="btn alt" data-x>Done</button></div><p id="ok" role="status"></p><input id="raw" aria-label="Challenge text" readonly hidden>`);
  $('copy').onclick = async () => { const name = $('nm').value.trim(); if (!name) { $('ok').textContent = 'Add your name first, so they know who sent it.'; return $('nm').focus(); } save.name = name; store();
    const k = r.f.map(w => tier(setOf(n).w[w])).filter(t => t === TIERS[0]).length, text = `Black Sheep ${n}: I scored ${r.s} with ${k ? pl(k, 'black sheep').replace('sheeps', 'sheep') : 'no black sheep'}. Think you're odder than me?\n${LINK}${encode([1, n, name, r.f, r.b, r.x || 0])}`;
    if (app) return tell('share', text);
    if (navigator.share) try { return await navigator.share({ text }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); $('ok').textContent = 'Copied. Paste it into WhatsApp or any chat.'; } catch (e) { $('raw').hidden = false; $('raw').value = text; $('raw').select(); $('ok').textContent = 'Copy the text in the box and send it.'; } };
}
// Takes on a challenge from a link or a pasted message. Returns { d } with the challenge, or { err } saying why not. `again` means it was already here.
function take(s) {
  const d = decode(s), n = dayNo(), mine = save.days[n]; if (!d) return { err: "That doesn't look like a whole challenge. Ask your friend to send it again." };
  if (d.n !== n) return { err: `That challenge is for Flock ${d.n} and today is Flock ${n}. Ask for a fresh one.` };
  if (mine && d.name === save.name && d.b === mine.b && d.f.join() === mine.f.join()) return { err: "That's your own challenge. Send it to a friend." };
  const l = save.duels[n] ||= []; if (l.some(x => x.name === d.name)) return { d, again: true };
  l.push({ name: d.name, f: d.f, b: d.b, x: d.x }); for (const k in save.duels) if (k < n - 7) delete save.duels[k]; settle(n, d); store(); return { d };
}
// A tapped link. The app calls this with the link it was opened by; in a browser it comes from the address.
window.openChallenge = s => {
  const { d, err } = take(s), n = dayNo(), busy = !$('play').hidden;
  if (busy) return say(err || `${d.name}'s challenge is in. You'll compare at the end.`); // never cover a running clock
  if (err) return sheet(`<h2>Challenge</h2><p>${esc(err)}</p><div class="btns"><button class="btn go" data-x>OK</button></div>`);
  if (save.days[n]) { after = null; if ($('dlg').open) close(); reveal(n, save.days[n], true); return $('out').querySelector('.duel')?.scrollIntoView({ block: 'center' }); }
  home(); let go = false; const on = save.game?.n === n;
  sheet(`<h2>${esc(d.name)} challenges you</h2><p>You both get the same seven letters. Send your flock and you'll see who did better. If you both pick the same word, it scores nothing for either of you.</p><div class="btns"><button class="btn go" id="on">${on ? 'Carry on' : 'Play now'}</button><button class="btn alt" data-x>Later</button></div>`, () => go && $('go').onclick());
  $('on').onclick = () => { go = true; close(); };
};
$('addF').onclick = () => {
  sheet(`<h2>Enter a challenge</h2><p>Tapping the link your friend sent is quicker. If that doesn't work, paste their message here.</p><label for="code">Challenge</label><input id="code" autocomplete="off"><p id="err" role="status"></p><div class="btns"><button class="btn go" id="use">Take it on</button><button class="btn alt" data-x>Cancel</button></div>`);
  $('use').onclick = () => { const n = dayNo(), { d, err, again } = take($('code').value); if (err || again) return $('err').textContent = err || `You already have today's challenge from ${d.name}.`; close(); save.days[n] ? reveal(n, save.days[n], true) : home(); };
};

/* ---------- sheets, start ---------- */
let after = null, locked = false; const close = () => $('dlg').close();
// lock: only its own buttons close it.
function sheet(h, then, lock) { after = then || null; locked = !!lock; $('dlg').innerHTML = h; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; }
$('dlg').addEventListener('cancel', e => { if (locked) e.preventDefault(); });
$('dlg').addEventListener('close', () => { if ($('dlg').open) return; const f = after; after = null; f?.(); });
$('dlg').addEventListener('click', e => { if ((e.target === $('dlg') && !locked) || e.target.dataset.x !== undefined) close(); });
const wool = () => TIERS.map((t, i) => `<div>${sheep(t)}<span>${['Rarer than once in 5 million words', 'Once in 2 to 5 million', 'Once in 500,000 to 2 million', 'More common than that'][i]}</span><b>${t.pts}</b></div>`).join('');
function how(then) { sheet(`<h2>How to play</h2><p>You have <b>90 seconds</b> to make words from the seven letters, the same seven for everyone today. When time runs out, you can still place a bet, then your flock goes as it is. Closing the game doesn't stop the clock.</p><p>Send out <b>five words</b>, each starting with a different letter. The rarer the word is in everyday English, the more it scores.</p><div class="wool">${wool()}</div><p><b>Betting is optional.</b> Tap one of your sheep to bet it's black, while you play or when you're asked at the end. If you're right it scores ${BET} instead of 100. If not, it scores 0.</p><p>A word that uses all seven letters earns 50 extra. Almost any dictionary word counts, but each invented word takes <b>${FINE} points</b> off your score. Names don't count, but cost nothing.</p><div class="btns"><button class="btn go" data-x>${then ? 'Start' : 'Got it'}</button></div>`, () => { save.seen = true; store(); then?.(); }); }
function start(kept) {
  let old = kept?.v ? kept : null; if (!old) try { old = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!old) try { old = JSON.parse(window.sheepSave); } catch (e) {} if (old?.v === 1) save = { ...save, ...old };
  for (const n in save.days) { const r = save.days[n], p = setOf(+n); if (r.f.every(w => Object.hasOwn(p.w, w))) r.s = total(p, r); } // scores kept in step with the word list
  if (save.game && typeof save.game.n === 'number' && save.game.n !== dayNo()) save.game.end ? left() || bank() : save.game = null; // an earlier day's game still counts
  $('hills').innerHTML = `<svg class="h" viewBox="0 0 1000 270" preserveAspectRatio="none" aria-hidden="true"><path d="M0 120C160 40 300 60 460 120S820 40 1000 100V270H0z" fill="var(--grass2)"/><path d="M0 190C200 120 420 150 560 175S860 130 1000 170V270H0z" fill="var(--grass)"/></svg><div class="herd">${[3, 3, 0, 3, 2].map(i => sheep(TIERS[i])).join('')}</div>`;
  $('wool').innerHTML = wool(); home(); if (save.game) begin(save.game.n);
  if (!app) fromAddress();
}
// Takes the challenge out of the address too, so that a reload doesn't open it again.
function fromAddress() { const h = location.hash; if (!h.includes('SHEEP-')) return; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} openChallenge(h); }
if (!app) addEventListener('hashchange', fromAddress);
addEventListener('pagehide', store);
// Left open past midnight: show the new day's flock.
addEventListener('visibilitychange', () => { if (!document.hidden && !$('home').hidden && !$('dlg').open) home(); });
const hot = window.claude?.hot; hot?.snapshot?.(() => save); if (hot?.ready) hot.ready(start); else start(hot?.data);
}
