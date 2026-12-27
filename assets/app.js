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
const item = (e, t = text(e.t)) => `<li>${icon(e.k)}<span>${e.u ? `<a href="${esc(e.u)}">${esc(t)}</a>` : esc(t)}</span></li>`;
const edge = (c, k) => `<svg class="edge" viewBox="0 0 1200 26" preserveAspectRatio="none" aria-hidden="true"><path fill="${c}" d="M0 26V${10 + k * 5 % 9}C150 ${2 + k * 3 % 8} 260 ${20 - k * 4 % 9} 420 ${12 + k % 6}S700 ${3 + k * 7 % 12} 860 ${15 - k % 7}S1100 ${6 + k * 2 % 9} 1200 ${12 + k % 5}V26z"/></svg>`;

const [W, D, N, P] = await Promise.all([get('workflow'), get('data'), get('notes'), get('plain')]);
const text = t => {
  if (Object.hasOwn(P, t)) return P[t];
  const prefix = t.match(/^(Shared on Google: |Wrote |Published )/);
  return prefix && Object.hasOwn(P, t.slice(prefix[0].length)) ? prefix[0] + P[t.slice(prefix[0].length)] : t;
};
const byDay = Object.fromEntries(D.days.map(d => [d.d, d.ev])), later = {};
D.next.forEach(n => (later[iso(n.at)] ??= []).push(n));

// ---------- the words up top
$('title').textContent = W.title; $('intro').textContent = W.intro;
const stale = (Date.now() - new Date(D.generatedAt)) / 36e5 > 12;
{ const t = stale ? `Last update: ${near(D.generatedAt)}, ${time(D.generatedAt)}` : D.status.t, [a, ...b] = t.split(/(?<=\.) /); $('status').innerHTML = `<span>${esc(a)}${b.length ? `<i> ${esc(b.join(' '))}</i>` : ''}</span>`; } $('status').dataset.s = stale ? 'fixing' : D.status.s;
$('kept').textContent = `Mercury keeps this page. Last updated ${near(D.generatedAt) === 'Today' ? 'today' : near(D.generatedAt)} at ${time(D.generatedAt)} Eastern.`;
const age = Math.round((noon(today) - noon(D.since)) / 864e5), tot = D.totals;
$('days-h').innerHTML = `In ${age} days it published <em>${num(tot.articles + tot.episodes, 'page')}</em>, made <em>${num(tot.improvements, 'improvement')}</em> and fixed <em>${num(tot.fixes, 'snag')}</em>`;

// ---------- the stops
$('tabs').innerHTML = W.stops.map(s => `<button type="button" role="tab" id="t-${s.id}" aria-controls="card" aria-selected="false" tabindex="-1" data-id="${s.id}">${esc(s.name)}</button>`).join('');
const show = id => {
  const s = W.stops.find(x => x.id === id), r = D.stops[id] || {};
  $('tabs').querySelectorAll('button').forEach(b => { const on = b.dataset.id === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  $('card').setAttribute('aria-labelledby', 't-' + id);
  const row = (k, x) => x ? `<dt>${k}</dt><dd>${esc(short(text(x.t)))} <span>${near(x.at)}, ${time(x.at)}</span></dd>` : '';
  $('card').innerHTML = `<b class="pl">${esc(s.place)}</b><p>${esc(s.what)}</p><dl>${row('Last', r.last)}${row('Next', r.next)}</dl>`;
};
let yard = null, touring = true;
const pick = id => { show(id); touring = false; label(); yard?.go(id); };
const label = () => { $('play').textContent = touring ? 'Pause the tour' : 'Take the tour'; };
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b.dataset.id); });
$('tabs').addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; const bs = [...$('tabs').children], i = bs.indexOf(document.activeElement), n = bs[(i + k + bs.length) % bs.length]; n.focus(); pick(n.dataset.id); e.preventDefault(); });
show('find');

// ---------- blades: one per day, then ten days of seeds
const span = []; for (let d = D.since; d <= today; d = add(d, 1)) span.push(d); const past = span.length; for (let i = 1; i <= 10; i++) span.push(add(today, i));
const blade = (d, i) => {
  const ev = byDay[d] || [], n = ev.length, fut = i >= past, isToday = d === today, live = ev.some(e => e.k === 'article' || e.k === 'episode');
  if (fut) { const l = later[d]; return `<svg width="16" height="30" viewBox="0 0 16 30" aria-hidden="true">${l ? '<path d="M8 30c0-8 0-10 0-14M8 20c-5 0-6-4-6-7 4 0 6 2 6 7zM8 18c4 0 5-3 5-6-4 0-5 2-5 6z" fill="none" stroke="#dff7a8" stroke-width="1.600" stroke-dasharray="2.500 2"/>' : '<circle cx="8" cy="27" r="1.600" fill="#dff7a8" opacity=".6"/>'}</svg>`; }
  const h = n ? 26 + Math.min(n, 7) * 11 : 12, lean = ((i * 7) % 5 - 2) * 1.6, c = n ? (live ? '#ACE71D' : '#7fd64b') : '#4f9f3c', x = 9 + lean;
  const bl = (o, hh, w, l, col) => `<path d="M${9 + o - w} ${h}Q${9 + o - w * .6} ${h - hh * .6} ${9 + o + l} ${h - hh}Q${9 + o + w * .9} ${h - hh * .5} ${9 + o + w} ${h}z" fill="${col}"/>`;
  return `<svg width="18" height="${h}" viewBox="0 0 18 ${h}" aria-hidden="true">${bl(-4, h * .55, 2, -3, '#3f8d34')}${bl(4, h * .45, 2, 3, '#3f8d34')}${bl(0, h, 3.4, lean, c)}${live ? `<g transform="translate(${x} 0)"><g fill="${ev.some(e => e.k === 'article') ? '#F5F7F2' : '#ff9fc2'}">${[0, 72, 144, 216, 288].map(a => `<circle cx="${(Math.cos(a / 57.3) * 4.2).toFixed(1)}" cy="${(Math.sin(a / 57.3) * 4.2).toFixed(1)}" r="3.1"/>`).join('')}</g><circle r="2.500" fill="#ffc52e"/></g>` : ''}</svg>`;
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

// ---------- growing now
const ST = ['Just planted', 'Written', 'In checks', 'On hold', 'Ready'];
const sprout = (s, i) => { const h = 34 + s * 24, y = 150 - h, leaf = (yy, d) => `<path d="M60 ${yy}c${d * 6} -16 ${d * 24} -18 ${d * 36} -12c${-d * 6} 14 ${-d * 20} 18 ${-d * 36} 12z" fill="${d > 0 ? '#5DCA4A' : '#83d94c'}"/>`;
  return `<svg viewBox="0 -16 120 216" aria-hidden="true"><path d="M60 152Q${56 + i % 3 * 4} ${150 - h / 2} 60 ${y}" stroke="#5DCA4A" stroke-width="5" fill="none" stroke-linecap="round"/>${Array.from({ length: s + 1 }, (_, k) => leaf(140 - k * 22, k % 2 ? 1 : -1)).join('')}${s === 4 ? `<g transform="translate(60 ${y - 4})"><g fill="#F5F7F2">${[0, 60, 120, 180, 240, 300].map(a => `<circle cx="${(Math.cos(a / 57.3) * 13).toFixed(1)}" cy="${(Math.sin(a / 57.3) * 13).toFixed(1)}" r="9"/>`).join('')}</g><circle r="8" fill="#ffc52e"/></g>` : s === 3 ? `<ellipse cx="60" cy="${y - 5}" rx="8" ry="12" fill="#a584ff"/>` : ''}<path d="M30 150h60l-8 46H38z" fill="#d4673c"/><path d="M26 142h68v14H26z" fill="#e67d4f"/></svg>`; };
$('pots').innerHTML = D.growing.map((g, i) => `<li data-s="${g.s}">${sprout(g.s, i)}<b>${esc(short(text(g.t)))}</b><span>${esc(g.note)}</span></li>`).join('');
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
document.querySelectorAll('.growing,.seeds,.dighead,.rock').forEach((s, i) => s.insertAdjacentHTML('afterbegin', edge(getComputedStyle(s).backgroundColor, i * 3 + 1)));
$('rules').innerHTML = W.rules.map(r => `<div><dt>${esc(r.t)}</dt><dd>${esc(r.d)}</dd></div>`).join('');

// ---------- the yard
const q = new URLSearchParams(location.search), still = q.has('still') || matchMedia('(prefers-reduced-motion:reduce)').matches;
try {
  const S = await import('./scene.js' + (V ? '?v=' + V : '')), [h, m] = fmt(Date.now(), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).split(':').map(Number), name = S.SKIES[q.get('sky')] ? q.get('sky') : S.skyNow(h + m / 60), sky = S.SKIES[name];
  sky.sky.forEach((c, i) => document.documentElement.style.setProperty('--s' + (i + 1), c)); document.documentElement.style.setProperty('--ink', sky.ink); document.documentElement.dataset.sky = name;
  await document.fonts?.load('96px Anton'); const lastEv = D.days.at(-1).d, len = noon(lastEv) - noon(D.since);
  yard = S.yard($('scene'), { data: D, notes: N, skyName: name, still, onArrive: show, onPick: pick, focus: () => { const y = $('yard').getBoundingClientRect().top, a = document.querySelector('.lead').getBoundingClientRect().bottom - y, b = document.querySelector('.stop').getBoundingClientRect().top - y; return { y: a + (b - a) * .56, h: b - a }; }, onGrow: f => { $('clock').textContent = fmt(+noon(D.since) + len * f, { month: 'short', day: 'numeric' }); $('clock').classList.toggle('on', f < 1); } });
  $('play').addEventListener('click', () => { touring = !touring; label(); yard.tour(touring); if (!touring) yard.go($('tabs').querySelector('[aria-selected=true]').dataset.id); }); $('replay').addEventListener('click', () => { $('yard').scrollIntoView({ block: 'start' }); yard.replay(); });
  if (still) document.querySelector('.ctl').hidden = true;
  $('scene').addEventListener('yardlost', () => $('yard').classList.add('flat')); document.documentElement.dataset.scene = JSON.stringify(yard.info());
} catch (e) { $('yard').classList.add('flat'); document.documentElement.style.setProperty('--ink', '#F5F7F2'); document.documentElement.dataset.scene = 'none: ' + e.message; }
document.documentElement.dataset.ready = '1'; mark();
