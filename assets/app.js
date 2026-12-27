// Draws the page from the workflow, the record, Mercury's notes and the plain title list.
const $ = id => document.getElementById(id), V = new URL(import.meta.url).searchParams.get('v') || '';
const errs = []; addEventListener('error', e => { errs.push(String(e.message)); mark(); }); addEventListener('unhandledrejection', e => { errs.push(String(e.reason)); mark(); });
const mark = () => { document.documentElement.dataset.errors = errs.join(' | '); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const get = f => fetch(`content/${f}.json?t=${Math.floor(Date.now() / 3e5)}`).then(r => { if (!r.ok) throw Error(f + ' ' + r.status); return r.json(); });
const TZ = 'America/New_York', fmt = (d, o) => new Intl.DateTimeFormat('en-US', { timeZone: TZ, ...o }).format(new Date(d));
const iso = d => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d));
const noon = d => new Date(d + 'T17:00:00Z'), add = (d, n) => new Date(+noon(d) + n * 864e5).toISOString().slice(0, 10);
const time = d => fmt(d, { hour: 'numeric', minute: '2-digit' }), today = iso(Date.now());
const near = d => { const k = iso(d); return k === today ? 'Today' : k === add(today, 1) ? 'Tomorrow' : k === add(today, -1) ? 'Yesterday' : fmt(d, { month: 'short', day: 'numeric' }); };
const short = t => { const h = t.split(/: | \(/)[0]; return h.length > 16 ? h : t; };
const num = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const ICON = {
  article: '<path d="M11 21v-8M11 13C5 13 3 9 4 3c6 0 8 4 7 10zM11 15c4 0 7-2 7-7-5 0-7 2-7 7z" fill="none" stroke="#ACE71D" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/>',
  episode: '<circle cx="11" cy="10" r="2.6" fill="#ffd24a"/><g fill="none" stroke="#ff8fb8" stroke-width="1.75"><circle cx="11" cy="5" r="2.6"/><circle cx="11" cy="15" r="2.6"/><circle cx="6" cy="10" r="2.6"/><circle cx="16" cy="10" r="2.6"/></g>',
  improve: '<path d="M11 3c4 5 6 7.500 6 10.500a6 6 0 0 1-12 0C5 10.500 7 8 11 3z" fill="none" stroke="#7fd3ea" stroke-width="1.75" stroke-linejoin="round"/>',
  fix: '<path d="M14 4a5 5 0 0 0-6 6.500L3 15.500 6.500 19l5-5A5 5 0 0 0 18 8l-3 3-4-4z" fill="none" stroke="#ffb35c" stroke-width="1.75" stroke-linejoin="round"/>',
  research: '<circle cx="9.500" cy="9.500" r="6" fill="none" stroke="#c9b6ff" stroke-width="1.75"/><path d="M14 14l5 5" stroke="#c9b6ff" stroke-width="1.75" stroke-linecap="round"/>',
  google: '<path d="M4 9v4h3l7 5V4L7 9zM17 8c1.500 1.500 1.500 4.500 0 6" fill="none" stroke="#F5F7F2" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/>',
};
const icon = k => `<svg viewBox="0 0 22 22" aria-hidden="true">${ICON[k] || ICON.improve}</svg>`;
const steps = j => j == null ? '' : ` <button type="button" class="see" data-j="${j}">See the steps</button>`;
const item = (e, t = text(e.t)) => `<li>${icon(e.k)}<span>${e.u ? `<a href="${esc(e.u)}">${esc(t)}</a>` : esc(t)}${e.w ? `, by ${esc(e.w)}` : ''}${steps(e.j)}</span></li>`;
const edge = (c, k) => `<svg class="edge" viewBox="0 0 1200 26" preserveAspectRatio="none" aria-hidden="true"><path fill="${c}" d="M0 26V${10 + k * 5 % 9}C150 ${2 + k * 3 % 8} 260 ${20 - k * 4 % 9} 420 ${12 + k % 6}S700 ${3 + k * 7 % 12} 860 ${15 - k % 7}S1100 ${6 + k * 2 % 9} 1200 ${12 + k % 5}V26z"/></svg>`;

const [W, D, N, P] = await Promise.all([get('workflow'), get('data'), get('notes'), get('plain')]);
const text = t => {
  if (Object.hasOwn(P, t)) return P[t];
  const prefix = t.match(/^(Shared on Google: |Wrote |Published )/);
  return prefix && Object.hasOwn(P, t.slice(prefix[0].length)) ? prefix[0] + P[t.slice(prefix[0].length)] : t;
};
const byDay = Object.fromEntries(D.days.map(d => [d.d, d.ev])), later = {};
D.next.forEach(n => (later[iso(n.at)] ??= []).push(n));

// ---------- the models: one color each, everywhere on the page
const HUE = { sonnet: '#ff9f6b', sol: '#ffd24a', neon: '#7fd3ea', astra: '#c9b6ff', image: '#5DCA4A', opus: '#ff9fc2', team: '#F5F7F2' }, names = D.crew || {}, judges = D.judges || [];
const tag = (k, name = names[k] || 'AI model') => `<i class="tag" style="--c:${HUE[k] || '#c4c8bf'}">${esc(name)}</i>`;
const whoIs = p => { const r = p.run && (D.runs || []).find(x => x.t === p.run), a = p.who === 'judges' ? judges.slice(0, 1) : p.run ? (r?.w ? [r.w] : []) : p.who || [], b = p.who === 'judges' ? judges.slice(1) : (p.then || []).filter(k => !a.includes(k)); return [a, b]; };

// ---------- the words up top
$('title').textContent = W.title; $('intro').textContent = W.intro;
const stale = (Date.now() - new Date(D.generatedAt)) / 36e5 > 12;
// The button answers one question: does a person have to do anything? Tapping it says what, and how.
{ const asks = D.status.asks || [], s = stale ? 'stale' : asks.length ? 'ask' : D.status.s, n = asks.length, ready = D.growing.filter(g => g.s === 4 && D.trails[g.j]?.[0]?.a !== 'episode').length, run = ready && D.next.find(x => /^Publish what passed, write/.test(x.t) && new Date(x.at) > Date.now()), up = [...D.next, ...D.daily].filter(x => new Date(x.at) > Date.now()).sort((a, b) => new Date(a.at) - new Date(b.at))[0];
  const [pill, head, ...say] = { ok: ['All running, nothing to do', 'Nothing to do right now', 'Mercury is handling everything itself. If it ever needs an answer, it sends a text and this button turns yellow.'],
    ask: [`Mercury has ${num(n, 'question')}`, n === 1 ? 'One question to answer' : `${n} questions to answer`, 'Mercury already sent this by text. Reply to that text in plain words, like \u201cyes\u201d, \u201cno\u201d or \u201cdo it this way\u201d. It gets back to work right away and texts again when it\u2019s fixed.'],
    fixing: ['Fixing a snag, nothing to do', 'Mercury is fixing a snag', `${D.status.t} It gets three tries, each a different way. If none of them work, it sends a text.`],
    down: ['Mercury missed its last round', 'Mercury missed its last round', 'It should check on everything at least once a day and it hasn\u2019t. To get it going again, tell Claude Code: \u201cMercury missed its last round. Find out why and fix it.\u201d'],
    stale: ['This page is behind', 'This page is behind', `It last updated ${near(D.generatedAt)}, ${time(D.generatedAt)}, and it should update every few hours. Tell Claude Code: \u201cThe autopilot page stopped updating. Find out why and fix it.\u201d`] }[s];
  const brief = { ok: 'Nothing to do', ask: num(n, 'question'), fixing: 'Fixing a snag', down: 'Missed a round', stale: 'Page is behind' }[s]; $('status').innerHTML = `<span class="wide">${esc(pill)}</span><span class="slim">${esc(brief)}</span>`; $('status').dataset.s = s;
  $('now').innerHTML = `<button class="x" type="button" popovertarget="now" popovertargetaction="hide" aria-label="Close"></button><h2 id="now-h">${esc(head)}</h2>${n && s === 'ask' ? `<ul>${asks.map(a => `<li><b>${esc(text(a.t))}</b><span>${esc(a.need)}. Asked ${near(a.at) === 'Today' || near(a.at) === 'Yesterday' ? near(a.at).toLowerCase() : near(a.at)}, ${time(a.at)}.</span></li>`).join('')}</ul>` : ''}${say.map(p => `<p>${esc(p)}</p>`).join('')}`
    + (s === 'ok' || s === 'ask' || s === 'fixing' ? `<dl>${run ? `<dt>Going live</dt><dd>${num(ready, 'new article')}<span>${near(run.at)}, ${time(run.at)}</span></dd>` : up ? `<dt>Next up</dt><dd>${esc(up.t)}<span>${near(up.at)}, ${time(up.at)}</span></dd>` : ''}<dt>On the way</dt><dd>${num(D.growing.length, 'page')} in all<a href="#grow-h">See them</a></dd></dl>` : '');
  $('now').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); $('now').hidePopover(); document.querySelector(a.hash).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }); }
$('kept').textContent = `Mercury keeps this page. Last updated ${near(D.generatedAt) === 'Today' ? 'today' : near(D.generatedAt)} at ${time(D.generatedAt)} Eastern.`;
const age = Math.round((noon(today) - noon(D.since)) / 864e5), tot = D.totals;
$('days-h').innerHTML = `In ${age} days it published <em>${num(tot.articles + tot.episodes, 'page')}</em>, made <em>${num(tot.improvements, 'improvement')}</em> and fixed <em>${num(tot.fixes, 'snag')}</em>`;

// ---------- the stops
$('tabs').innerHTML = W.stops.map(s => `<button type="button" role="tab" id="t-${s.id}" aria-controls="card" aria-selected="false" tabindex="-1" data-id="${s.id}">${esc(s.name)}</button>`).join('');
const show = id => {
  const s = W.stops.find(x => x.id === id), r = D.stops[id] || {};
  $('tabs').querySelectorAll('button').forEach(b => { const on = b.dataset.id === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  $('card').setAttribute('aria-labelledby', 't-' + id);
  const by = whoIs(s).flat().slice(0, 2).map(k => names[k]).filter(Boolean), row = (k, x) => x ? `<dt>${k}</dt><dd>${esc(short(text(x.t)))} <span>${near(x.at)}, ${time(x.at)}</span></dd>` : '';
  $('card').innerHTML = `<b class="pl">${esc(s.place)}</b><p>${esc(s.what)}</p><dl>${row('Last', r.last)}${row('Next', r.next)}${by.length ? `<dt>AI</dt><dd>${esc(list(by))}</dd>` : ''}</dl>`;
};
let yard = null, touring = true;
const pick = id => { show(id); touring = false; label(); yard?.go(id); };
const label = () => { $('play').textContent = touring ? 'Pause the tour' : 'Take the tour'; };
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b.dataset.id); });
$('tabs').addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; const bs = [...$('tabs').children], i = bs.indexOf(document.activeElement), n = bs[(i + k + bs.length) % bs.length]; n.focus(); pick(n.dataset.id); e.preventDefault(); });
show('find');

// ---------- blades: one per day, then ten days of seeds
const span = []; for (let d = D.since; d <= today; d = add(d, 1)) span.push(d); const past = span.length; for (let i = 1; i <= 10; i++) span.push(add(today, i));
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${[['gb', '#16260d', '#4d7a26'], ['gl', '#1d3310', '#a3d33a'], ['gs', '#1d3310', '#6f9f35']].map(([i, a, b]) => `<linearGradient id="${i}" x1="0" y1="1" x2=".15" y2="0"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}" stop-opacity=".95"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}<linearGradient id="pw" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#cfd3bd"/><stop offset=".6" stop-color="#ffffff"/></linearGradient><linearGradient id="pp" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#b8487b"/><stop offset=".7" stop-color="#ffb3d1"/></linearGradient><radialGradient id="pc" cx=".4" cy=".35"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#c47d12"/></radialGradient></defs></svg>`);
const blade = (d, i) => {
  const ev = byDay[d] || [], n = ev.length, fut = i >= past, isToday = d === today, live = ev.some(e => e.k === 'article' || e.k === 'episode');
  if (fut) { const l = later[d]; return `<svg width="16" height="30" viewBox="0 0 16 30" aria-hidden="true">${l ? '<path d="M8 30c0-8 0-10 0-14M8 20c-5 0-6-4-6-7 4 0 6 2 6 7zM8 18c4 0 5-3 5-6-4 0-5 2-5 6z" fill="none" stroke="#dff7a8" stroke-width="1.600" stroke-dasharray="2.500 2"/>' : '<circle cx="8" cy="27" r="1.600" fill="#dff7a8" opacity=".6"/>'}</svg>`; }
  // a tuft of real-looking blades: the more that got done, the taller the middle one
  const h = n ? 26 + Math.min(n, 7) * 11 : 12, r = k => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, H = Math.ceil(h + 6), top = (k, hh) => [9 + (r(k) - .5) * 9 + (r(k + 9) - .5) * hh * .22, H - hh];
  const bl = (k, hh, w, g) => { const x = 9 + (r(k) - .5) * (k ? 13 : 2), [tx, ty] = k ? top(k, hh) : [9 + lean, H - h], c = x + (r(k + 5) - .5) * 3; return `<path d="M${(x - w).toFixed(1)} ${H}Q${(c - w * .7).toFixed(1)} ${(H - hh * .55).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}Q${(c + w * 1.1).toFixed(1)} ${(H - hh * .5).toFixed(1)} ${(x + w).toFixed(1)} ${H}z" fill="url(#${g})"/>`; }, lean = (r(20) - .5) * h * .2;
  const pet = ev.some(e => e.k === 'article') ? 'pw' : 'pp', fx = (9 + lean).toFixed(1), fy = (H - h).toFixed(1), tilt = .62 + r(31) * .3;
  return `<svg width="18" height="${H}" viewBox="0 0 18 ${H}" aria-hidden="true">${[1, 2, 3, 4, 5].map(k => bl(k, h * (.3 + r(k + 40) * .4) + 5, 1.1 + r(k + 50) * .5, 'gb')).join('')}${bl(0, h, live ? 1.5 : 2.1, live ? 'gs' : n ? 'gl' : 'gb')}${live ? `<g transform="translate(${fx} ${fy}) rotate(${((r(33) - .5) * 40).toFixed(0)}) scale(1 ${tilt.toFixed(2)})">${Array.from({ length: 13 }, (_, k) => `<ellipse cx="0" cy="-5" rx="1.7" ry="4.300" transform="rotate(${(k * 27.7).toFixed(0)})" fill="url(#${pet})"/>`).join('')}<circle r="2.700" fill="url(#pc)"/></g>` : ''}</svg>`;
};
$('blades').innerHTML = span.map((d, i) => { const n = (byDay[d] || []).length, l = (later[d] || []).length, first = d.endsWith('-01') || i === 0; return `<button type="button" data-d="${d}" aria-pressed="false" class="${d === today ? 'today' : first ? 'mo' : ''}" data-mo="${first ? fmt(noon(d), { month: 'short' }) : ''}" aria-label="${fmt(noon(d), { month: 'long', day: 'numeric' })}: ${i >= past ? (l ? num(l, 'thing') + ' planned' : 'nothing extra planned') : n ? num(n, 'thing') + ' recorded' : 'no work recorded'}">${blade(d, i)}</button>`; }).join('');
const pickDay = (d, move) => {
  $('blades').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === d));
  const ev = byDay[d] || [], l = (later[d] || []), head = fmt(noon(d), { weekday: 'long', month: 'long', day: 'numeric' });
  $('day').innerHTML = `<h3>${d === today ? 'Today, ' + fmt(noon(d), { month: 'long', day: 'numeric' }) : head}</h3>` + (ev.length ? `<ul>${ev.map(e => item(e)).join('')}</ul>` : d <= today ? '<p class="q">No work was recorded for this day.</p>' : '')
    + (d > today ? (l.length ? `<ul>${l.map(n => `<li>${icon({ find: 'research', write: 'article', check: 'research', publish: 'google', watch: 'improve', fix: 'fix' }[n.s])}<span>${esc(text(n.t))}, ${time(n.at)}</span></li>`).join('')}</ul>` : '<p class="q">No extra work is on the calendar for this day.</p>') : '');
  if (move) { const b = $('blades').querySelector(`[data-d="${d}"]`), w = $('blades-wrap'); w.scrollLeft = b.offsetLeft - w.clientWidth / 2 + 9; }
};
$('blades').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pickDay(b.dataset.d); });
$('blades').addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; const n = document.activeElement[k > 0 ? 'nextElementSibling' : 'previousElementSibling']; if (n) { n.focus(); pickDay(n.dataset.d); } e.preventDefault(); });
pickDay(byDay[today] ? today : D.days.at(-1).d, false);
{ const w = $('blades-wrap'), b = $('blades').querySelector('.today'); w.scrollLeft = b.offsetLeft - w.clientWidth * .62; }

// ---------- Mercury: who does what
$('merc-h').innerHTML = W.mercury.title.split(/(?<=\.) /).map(x => `<span>${esc(x)}</span>`).join(' '); $('merc-p').textContent = W.mercury.text;
const all = (D.trails || []).flat(), done = (k, ...a) => all.filter(s => s.w === k && a.includes(s.a)).length;
const TALLY = { sonnet: () => [[done('sonnet', 'write', 'episode'), 'page written', 'pages written'], [done('sonnet', 'rewrite'), 'rewrite']], sol: () => [[done('sol', 'change'), 'page improved', 'pages improved']], neon: () => [[D.days.flatMap(d => d.ev).filter(e => e.k === 'research' && /Neon/.test(e.w || '')).length, 'topic hunt'], [done('neon', 'judge'), 'grade given', 'grades given']], astra: () => [[done('astra', 'judge'), 'grade given', 'grades given'], [done('astra', 'agree'), 'repair approved', 'repairs approved']], image: () => [[done('image', 'photo'), 'photo made', 'photos made']], opus: () => [[done('opus', 'judge'), 'grade given', 'grades given']] };
$('crew').innerHTML = W.crew.filter(c => names[c.id]).map(c => { const t = (TALLY[c.id]?.() || []).filter(x => x[0]).map(x => num(...x)); return `<li style="--c:${HUE[c.id]}"><b>${esc(c.role)}</b><strong>${esc(names[c.id])}</strong><p>${esc(c.does)}</p><small>${t.length ? esc(list(t)) + ' on record' : 'No grading needed so far'}</small></li>`; }).join('');
$('parts').innerHTML = W.parts.map(p => { const [a, b] = whoIs(p); return a.length ? `<li><span>${esc(p.t)}</span><span>${a.map(k => tag(k)).join(' and ')}${b.map(k => `, then ${tag(k)}`).join('')}${p.note ? `<em>${esc(p.note)}</em>` : ''}</span></li>` : ''; }).join('');

// ---------- follow one job
const KINDS = [['article', 'Articles'], ['episode', 'Podcast pages'], ['improve', 'Page improvements'], ['fix', 'Repairs']];
const jobs = D.growing.filter(g => g.j != null).map(g => ({ k: D.trails[g.j][0]?.a === 'episode' ? 'episode' : 'article', t: g.t, j: g.j, now: g.note })).concat(D.days.flatMap(d => d.ev.filter(e => e.j != null).map(e => ({ k: e.k, t: e.t, j: e.j, u: e.u, d: d.d }))).reverse());
const say = (s, i, tr) => { const n = s.w === 'team' ? 'Our team' : s.m || 'Mercury', graded = tr.slice(0, i).some(x => x.a === 'judge'); return [n, {
  write: 'wrote the first draft', episode: 'turned the interview into a page', facts: 'checked every fact in a fresh run', photo: 'made the photo', look: s.ok ? 'approved the photo' : 'sent the photo back',
  judge: s.ok ? `graded it ${s.n} out of 100. It passed` : `graded it ${s.n} out of 100. Sent back`, rewrite: graded ? 'fixed what the grade flagged' : 'fixed what the checks flagged', team: 'made edits by hand', check: 'checked the change against the facts', second: 'took a second look',
  change: 'found a page to improve and changed it', mend: 'found a fault in one of its own scripts and fixed it', agree: 'read the fix and agreed', fixed: 'put the fix to work', live: 'put it live' }[s.a] || 'moved it along']; };
const MOW = '<svg class="mow" viewBox="0 0 64 60" aria-hidden="true"><path d="M14 26C2 22-1 10 1 3c8 4 16 10 19 18zM50 26c12-4 15-16 13-23-8 4-16 10-19 18z" fill="#F5F7F2"/><path d="M12 18h6v14h-6zM46 18h6v14h-6zM13 40h5v11h-5zM46 40h5v11h-5z" fill="#0d0d0d"/><rect x="17" y="12" width="30" height="44" rx="13" fill="#232526"/><path d="M32 13c9 0 12 8 12 18s-4 17-12 17-12-7-12-17 3-18 12-18z" fill="#ACE71D"/><path d="M26 24h12l-2 8h-8z" fill="#191919"/><path d="M22 53h7M35 53h7" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';
let kind = 'article', open = null, more = false;
const follow = (j, move) => {
  const job = jobs.find(x => x.j === j); if (!job) return; const changed = kind !== job.k; open = j; kind = job.k; if (changed) more = false; listJobs();
  const tr = D.trails[j], g = tr.filter(s => s.a === 'judge'), at = tr.filter(s => s.at), crew = [...new Set(tr.filter(s => s.m).map(s => s.m))], back = g.filter(s => !s.ok).length, a = at[0], z = at.at(-1), days = Math.round((noon(iso(z.at)) - noon(iso(a.at))) / 864e5);
  const sum = [`${num(tr.length, 'step')} ${days < 1 ? 'in one day' : `over ${num(days, 'day')}`}`, crew.length && num(crew.length, 'AI model'), back && `sent back ${back === 1 ? 'once' : back === 2 ? 'twice' : back + ' times'}`].filter(Boolean);
  const gr = g.length > 1 ? `<ol class="grades" aria-label="Grades out of 100">${g.map((s, i) => `<li class="${s.ok ? 'ok' : ''}" style="--h:${Math.round(18 + Math.pow(s.n / 100, 2) * 82)}px;--i:${i}"><b>${s.n}</b><svg viewBox="0 0 20 100" preserveAspectRatio="none" aria-hidden="true"><path d="M3 100Q4 46 ${i % 2 ? 7 : 13} 0 17 50 17 100z"/></svg></li>`).join('')}</ol>` : '';
  let last = ''; const rows = tr.map((s, i) => { const end = s.a === 'live' || s.a === 'fixed', wait = s.a === 'wait', [n, v] = wait ? ['', s.t] : say(s, i, tr), d = s.at ? near(s.at) : '', when = s.at ? `${d === last ? '' : `<b>${d}</b>`}${time(s.at)}` : '<b>Now</b>'; last = d || last;
    return `<li class="${end ? 'end' : wait ? 'wait' : ''}" style="--c:${end ? '#ACE71D' : wait ? '#F5F7F2' : HUE[s.w] || '#c4c8bf'};--i:${i}"><time>${when}</time><i class="dot"></i><p>${wait ? esc(v) : `<b>${esc(n)}</b> ${esc(v)}`}.${s.a === 'change' && !s.m ? ' <small>We didn\'t record which model back then.</small>' : ''}</p></li>`; }).join('');
  $('path').innerHTML = `<h3>${job.u ? `<a href="${esc(job.u)}">${esc(text(job.t))}</a>` : esc(text(job.t))}</h3><p class="sum">${esc(list(sum))}.</p>${gr}<ol class="walk" style="--n:${tr.length}">${rows}</ol>${MOW}`;
  const w = $('path').querySelector('.walk'), m = $('path').querySelector('.mow'), li = w.lastElementChild, y0 = w.offsetTop, y1 = w.offsetTop + li.offsetTop; m.style.setProperty('--a', y0 - 20 + 'px'); m.style.setProperty('--b', y1 + 'px'); w.style.setProperty('--len', li.offsetTop + 16 + 'px'); w.style.setProperty('--t', m.style.getPropertyValue('--t')); $('path').style.setProperty('--t', Math.min(3.2, .9 + tr.length * .16) + 's');
  if (move) (innerWidth < 760 || move === 2 ? (move === 2 && innerWidth >= 760 ? $('kinds') : $('path')) : $('path')).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: innerWidth < 760 || move === 2 ? 'start' : 'nearest' });
};
const listJobs = () => {
  const mine = jobs.filter(x => x.k === kind), cut = more ? mine.length : innerWidth < 760 ? 4 : 8, i = mine.findIndex(x => x.j === open), shown = mine.filter((x, n) => n < cut || n === i);
  $('kinds').innerHTML = KINDS.map(([k, t]) => { const n = jobs.filter(x => x.k === k).length; return n ? `<button type="button" data-k="${k}" aria-pressed="${k === kind}">${t} <span>${n}</span></button>` : ''; }).join('');
  $('jobs').innerHTML = shown.map(x => `<li><button type="button" data-j="${x.j}" aria-pressed="${x.j === open}"><b>${esc(x.k === 'improve' || x.k === 'fix' ? text(x.t) : short(text(x.t)))}</b><span>${x.now ? esc(x.now) : (x.k === 'fix' ? 'Fixed ' : 'Live ') + fmt(noon(x.d), { month: 'short', day: 'numeric' })}</span></button></li>`).join('');
  $('morej').hidden = shown.length >= mine.length; $('morej').textContent = `Show all ${mine.length}`;
};
$('kinds').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; more = false; follow(jobs.find(x => x.k === k).j); $('kinds').querySelector(`[data-k="${k}"]`)?.focus({ preventScroll: true }); });
$('jobs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; follow(+b.dataset.j, 1); $('jobs').querySelector(`[data-j="${b.dataset.j}"]`)?.focus({ preventScroll: true }); });
$('morej').addEventListener('click', () => { more = true; listJobs(); });
document.addEventListener('click', e => { const b = e.target.closest('.see'); if (b) follow(+b.dataset.j, 2); });
if (jobs.length) follow((jobs.find(x => x.k === 'article' && D.trails[x.j].length > 6) || jobs[0]).j); else $('follow').hidden = true;

// ---------- growing now
const ST = ['Just planted', 'Written', 'In checks', 'On hold', 'Ready'];
const sprout = (s, i) => { const h = 34 + s * 24, y = 150 - h, leaf = (yy, d) => `<path d="M60 ${yy}c${d * 6} -16 ${d * 24} -18 ${d * 36} -12c${-d * 6} 14 ${-d * 20} 18 ${-d * 36} 12z" fill="${d > 0 ? '#5DCA4A' : '#83d94c'}"/>`;
  return `<svg viewBox="0 -16 120 216" aria-hidden="true"><path d="M60 152Q${56 + i % 3 * 4} ${150 - h / 2} 60 ${y}" stroke="#5DCA4A" stroke-width="5" fill="none" stroke-linecap="round"/>${Array.from({ length: s + 1 }, (_, k) => leaf(140 - k * 22, k % 2 ? 1 : -1)).join('')}${s === 4 ? `<g transform="translate(60 ${y - 4})"><g fill="#F5F7F2">${[0, 60, 120, 180, 240, 300].map(a => `<circle cx="${(Math.cos(a / 57.3) * 13).toFixed(1)}" cy="${(Math.sin(a / 57.3) * 13).toFixed(1)}" r="9"/>`).join('')}</g><circle r="8" fill="#ffc52e"/></g>` : s === 3 ? `<ellipse cx="60" cy="${y - 5}" rx="8" ry="12" fill="#a584ff"/>` : ''}<path d="M30 150h60l-8 46H38z" fill="#d4673c"/><path d="M26 142h68v14H26z" fill="#e67d4f"/></svg>`; };
$('pots').innerHTML = D.growing.map((g, i) => `<li data-s="${g.s}">${sprout(g.s, i)}<b>${esc(short(text(g.t)))}</b><span>${esc(g.note)}.${steps(g.j)}</span></li>`).join('');
$('grow-sub').textContent = (N.note?.text && (Date.now() - noon(N.note.at)) / 864e5 < 9 ? N.note.text : D.growing.length ? `${num(D.growing.length, 'article')} on the way.` : 'The greenhouse is empty. The next article gets written on the next writing day.') + (tot.improving ? ` ${num(tot.improving, 'page improvement')} ${tot.improving === 1 ? 'is' : 'are'} also in the 24-hour hold.` : '');

// ---------- coming up
$('next').innerHTML = D.next.filter(n => new Date(n.at) > Date.now()).slice(0, 7).map(n => `<li><time datetime="${n.at}">${fmt(n.at, { weekday: 'short', month: 'short', day: 'numeric' })}<small>${time(n.at)}</small></time><span>${esc(text(n.t))}</span></li>`).join('');
$('daily').innerHTML = D.daily.map(n => `<li><time>${time(n.at)}</time><span>${esc(text(n.t))}</span></li>`).join('');
const CS = ['#ACE71D', '#6938EF', '#5DCA4A', '#ff8f5a', '#ffd24a', '#7fd3ea'];
$('packets').innerHTML = D.topics.slice(0, 6).map((t, i) => `<li class="pk" style="--c:${CS[i % 6]}"><b>${esc(text(t))}</b><svg viewBox="0 0 80 70" aria-hidden="true"><path d="M40 66V30M40 44C22 44 16 32 18 18c16 0 23 10 22 26zM40 38c14 0 21-9 20-24-14 0-21 8-20 24z" fill="${CS[i % 6]}" stroke="#191919" stroke-width="2.500" stroke-linejoin="round"/><path d="M12 66h56" stroke="#191919" stroke-width="2.500" stroke-linecap="round"/></svg></li>`).join('');
if (D.topics.length > 6) $('packets').insertAdjacentHTML('afterend', `<p class="more">Plus ${D.topics.length - 6} more in the box.</p>`); if (!D.topics.length) { $('pk-h').textContent = 'The seed box is empty'; $('packets').outerHTML = '<p class="more">Mercury refills it on the next topic day.</p>'; }

// ---------- history: a layer of soil per week
const monday = d => add(d, -((noon(d).getUTCDay() + 6) % 7)), weeks = {};
D.days.forEach(x => (weeks[monday(x.d)] ??= []).push(...x.ev)); const wk = Object.entries(weeks).sort().reverse();
const mix = (a, b, t) => '#' + [0, 2, 4].map(i => Math.round(parseInt(a.slice(1 + i, 3 + i), 16) * (1 - t) + parseInt(b.slice(1 + i, 3 + i), 16) * t).toString(16).padStart(2, '0')).join('');
const layer = ([m, ev], i) => { const t = wk.length < 2 ? 0 : i / (wk.length - 1), tone = i % 2 ? .1 : 0, c = mix(mix('#3a2a1d', '#1e1b19', Math.sqrt(t)), '#6b4a33', tone * (1 - t)), pub = ev.filter(e => e.k === 'article' || e.k === 'episode'), rest = ev.filter(e => !pub.includes(e) && e.k !== 'research'), n = k => rest.filter(e => e.k === k).length;
  const also = [n('improve') && num(n('improve'), 'page improvement'), n('fix') && num(n('fix'), 'fix', 'fixes'), n('google') && num(n('google'), 'Google post')].filter(Boolean);
  return `<div class="soil st" style="background:${c}">${edge(c, i + 2)}<div class="in"><div><p class="wk" style="color:var(--cloud)">${i === 0 && add(m, 6) >= today ? 'This week' : 'Week of ' + fmt(noon(m), { month: 'short', day: 'numeric' })}</p><p>${pub.length ? num(pub.length, 'new page') : 'No new pages'}</p></div><div>${pub.length ? `<ul class="wkl">${pub.map(e => item(e, short(text(e.t)))).join('')}</ul>` : ''}${also.length ? `<details${pub.length ? '' : ' open'}><summary>${pub.length ? 'Plus ' : ''}${list(also)}</summary><ul class="wkl">${rest.map(e => item(e)).join('')}</ul></details>` : ''}</div></div></div>`; };
let deep = 4; const dig = () => { $('strata').innerHTML = wk.slice(0, deep).map(layer).join(''); const left = wk.length - deep; $('deeper').parentElement.parentElement.hidden = left <= 0; $('deeper').textContent = `Dig ${left === 1 ? 'one more week' : `${left} more weeks`} down`; };
$('deeper').addEventListener('click', () => { const from = deep; deep = 999; dig(); const f = $('strata').children[from]?.querySelector('a,summary'); f?.focus({ preventScroll: true }); }); dig();
document.querySelectorAll('.merc,.follow,.growing,.seeds,.dighead,.rock').forEach((s, i) => s.insertAdjacentHTML('afterbegin', edge(getComputedStyle(s).backgroundColor, i * 3 + 1)));
$('rules').innerHTML = W.rules.map(r => `<div><dt>${esc(r.t)}</dt><dd>${esc(r.d)}</dd></div>`).join('');

// ---------- the yard
const q = new URLSearchParams(location.search), noChip = () => { try { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|software|basic render/i.test(n); } catch { return false; } }, // no graphics chip: one finished picture instead of a slideshow
  still = q.has('still') || matchMedia('(prefers-reduced-motion:reduce)').matches || !q.has('q') && noChip();
try {
  const S = await import('./scene.js' + (V ? '?v=' + V : '')), [h, m] = fmt(Date.now(), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).split(':').map(Number), name = S.SKIES[q.get('sky')] ? q.get('sky') : S.skyNow(h + m / 60), sky = S.SKIES[name];
  sky.sky.forEach((c, i) => document.documentElement.style.setProperty('--s' + (i + 1), c)); document.documentElement.style.setProperty('--ink', sky.ink); document.documentElement.style.setProperty('--turf', sky.turf); document.documentElement.dataset.sky = name;
  await document.fonts?.load('96px Anton'); const lastEv = D.days.at(-1).d, len = noon(lastEv) - noon(D.since);
  yard = S.yard($('scene'), { data: D, notes: N, skyName: name, still, onArrive: show, onPick: pick, focus: () => { const y = $('yard').getBoundingClientRect().top, a = document.querySelector('.lead').getBoundingClientRect().bottom - y, b = document.querySelector('.stop').getBoundingClientRect().top - y; return { y: a + (b - a) * .56, h: b - a }; }, onGrow: f => { $('clock').textContent = fmt(+noon(D.since) + len * f, { month: 'short', day: 'numeric' }); $('clock').classList.toggle('on', f < 1); } });
  $('play').addEventListener('click', () => { touring = !touring; label(); yard.tour(touring); if (!touring) yard.go($('tabs').querySelector('[aria-selected=true]').dataset.id); }); $('replay').addEventListener('click', () => { $('yard').scrollIntoView({ block: 'start' }); yard.replay(); });
  if (still) document.querySelector('.ctl').hidden = true;
  $('scene').addEventListener('yardlost', () => $('yard').classList.add('flat')); document.documentElement.dataset.scene = JSON.stringify(yard.info()); globalThis.__yard = yard; // for tools/look.mjs
} catch (e) { $('yard').classList.add('flat'); document.documentElement.style.setProperty('--ink', '#F5F7F2'); document.documentElement.dataset.scene = 'none: ' + e.message; }
document.documentElement.dataset.ready = '1'; mark();
