{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = Object.fromEntries(PACKS.map(p => [p.id, p]));
const store = {get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} }};
const src = id => `img/${id}.webp`;

// GitHub Pages can't store requests, so there the form writes a message that the visitor sends on Messenger.
const PAGES = location.hostname.endsWith('.github.io');
let lang = store.get('lucky-lang') === 'km' ? 'km' : 'en';
let range = 'all', open = false, heat = 2, busy = false;
let box = (store.get('lucky-box') || '').split(',').filter(id => byId[id]).slice(0, 8);
const t = k => T[lang][k];
const label = p => p[lang].join(lang === 'km' ? ' រសជាតិ ' : ', ');

/* ---------- language ---------- */
$$('[data-t]').forEach(e => { e.dataset.en = e.textContent; });
function speak() {
  document.documentElement.lang = lang;
  document.title = t('title');
  $$('[data-t]').forEach(e => { e.textContent = lang === 'km' ? T.km[e.dataset.t] ?? e.dataset.en : e.dataset.en; });
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  feedLabel(); drawHeat(); drawChips(); drawGrid(); drawBox(); drawVids(); err.hidden = true;
  send.textContent = t(busy ? 'sending' : PAGES ? 'msend' : 'send');
  if (PAGES) { $('[data-t=pv]').textContent = t('pvm'); if (!$('#hand').hidden) $('#hand-t').value = message(); $('#hand-s').textContent = ''; }
}
// a 14-point star centred on the toggle, big enough at the end to cover the window
function star(x, y, r) {
  const p = [];
  for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, q = i % 2 ? r * .72 : r; p.push(`${(x + Math.cos(a) * q).toFixed(1)}px ${(y + Math.sin(a) * q).toFixed(1)}px`); }
  return `polygon(${p.join()})`;
}
$$('[data-lang]').forEach(b => b.onclick = () => {
  if (b.dataset.lang === lang) return;
  lang = b.dataset.lang; store.set('lucky-lang', lang);
  if (calm || !document.startViewTransition) return speak();
  const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, st = document.documentElement.style;
  st.setProperty('--b0', star(x, y, 1)); st.setProperty('--b1', star(x, y, Math.hypot(innerWidth, innerHeight) * 1.45));
  document.startViewTransition(speak);
});

/* ---------- hero: packs orbit the raccoon; drag to spin, tap to burst ---------- */
const hero = $('.hero'), stage = $('#stage'), lockup = $('#lockup'), feed = $('#feed');
const MILD = ['p43', 'p64', 'p92', 'p38', 'p14', 'p45', 'p25', 'p96', 'p66'], HOT = ['p73', 'p5', 'p69', 'p47', 'p62', 'p76', 'p95', 'p25', 'p63'];
const orbs = MILD.map((id, i) => {
  const e = new Image(); e.className = 'orb'; e.src = src(id); e.alt = ''; e.draggable = false; e.dataset.i = i; stage.append(e); return e;
});
let W = 0, H = 0, spin = .9, vel = 0, blast = calm ? 1 : 2.6, bv = 0, drag = null, seen = true, last = 0;
function place() {
  const cx = W / 2, cy = H * .635, rx = Math.min(W * (W < 520 ? .4 : W < 800 ? .42 : .45), H * .62), ry = H * .26, n = orbs.length;
  orbs.forEach((e, i) => {
    const a = spin + i / n * Math.PI * 2, d = (Math.sin(a) + 1) / 2, s = .6 + d * .42;
    const x = cx + Math.cos(a) * rx * blast, y = cy + (Math.sin(a) * ry + Math.cos(a) * H * -.1) * blast;
    e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) rotate(${(Math.cos(a) * 16 + (blast - 1) * 60).toFixed(1)}deg) scale(${s.toFixed(3)})`;
    e.style.zIndex = d > .55 ? 60 + Math.round(d * 20) : Math.round(d * 40);
  });
}
function frame(now) {
  if (!seen) return;
  const dt = Math.min(.04, (now - last) / 1000 || .016); last = now;
  if (!drag) { vel += ((hero.classList.contains('on-fire') ? 1.1 : .22) - vel) * Math.min(1, dt * 1.6); spin += vel * dt; }
  bv += ((1 - blast) * 70 - bv * 9) * dt; blast += bv * dt;
  place(); requestAnimationFrame(frame);
}
const sized = new ResizeObserver(() => { W = stage.clientWidth; H = stage.clientHeight; stage.style.setProperty('--h', H * .3 + 'px'); place(); });
sized.observe(stage);
if (!calm) new IntersectionObserver(([v]) => { const was = seen; seen = v.isIntersecting; if (seen && !was) { last = performance.now(); requestAnimationFrame(frame); } }).observe(hero);
if (!calm) requestAnimationFrame(frame);

function pow(x, y, word) {
  const e = document.createElement('div'); e.className = 'pow'; e.textContent = word; e.style.left = x + 'px'; e.style.top = y + 'px';
  stage.append(e); setTimeout(() => e.remove(), 900);
}
let boomN = 0;
function burst(x, y, word) {
  if (!calm) { bv = 9; lockup.classList.remove('hit'); void lockup.offsetWidth; lockup.classList.add('hit'); }
  pow(x, y, word ?? t('boom')[boomN++ % 4]);
}
stage.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; drag = {x: e.clientX, at: e.clientX, spin, hit: e.target.closest('.orb')}; });
addEventListener('pointermove', e => {
  if (!drag) return;
  const k = 1.6 / Math.max(W, 1) * 2; vel = (e.clientX - drag.x) * -k * 30; drag.x = e.clientX;
  spin = drag.spin - (e.clientX - drag.at) * k; if (calm) place();
});
addEventListener('pointercancel', () => { drag = null; });
addEventListener('pointerup', e => {
  if (!drag) return;
  const d = drag; drag = null; vel = Math.max(-6, Math.min(6, vel));
  if (Math.abs(e.clientX - d.at) > 6) return;
  const r = stage.getBoundingClientRect();
  burst(e.clientX - r.left, e.clientY - r.top);
  if (d.hit) { const id = (hero.classList.contains('on-fire') ? HOT : MILD)[d.hit.dataset.i]; if (!box.includes(id)) toggle(id); }
});
function feedLabel() { $('#feed-t').textContent = t(hero.classList.contains('on-fire') ? 'cool' : 'feed'); }
feed.onclick = () => {
  const hot = hero.classList.toggle('on-fire'); feed.setAttribute('aria-pressed', hot); feedLabel();
  orbs.forEach((o, i) => { o.src = src((hot ? HOT : MILD)[i]); });
  if (hot) { burst(W * .2, H * .3, t('hot')); vel = 7; } else burst(W * .5, H * .3, lang === 'km' ? 'អាស៎…' : 'Ahhh…');
};
HOT.forEach(id => { new Image().src = src(id); });

/* ---------- heat dial ---------- */
const FACE = ['sail', 'mon', 'thumb', 'super', 'fire'];
const SPOT = [[18, 24, -20], [34, 7, -10], [50, 0, 0], [66, 7, 10], [82, 24, 20]];
function drawHeat() {
  const all = PACKS.filter(p => p.heat === heat), show = [];
  for (const p of all) if (!show.some(q => q.en[0] === p.en[0])) show.push(p);
  for (const p of all) if (!show.includes(p)) show.push(p);
  const pick = show.slice(0, 5), spots = pick.length === 4 ? [SPOT[0], [36, 5, -7], [64, 5, 7], SPOT[4]] : SPOT;
  $('#heat').dataset.h = heat;
  $('#dial').setAttribute('aria-valuetext', t('l' + heat));
  $('#level').textContent = t('l' + heat); $('#level-d').textContent = t('d' + heat); $('#level-go').textContent = t('see')(all.length);
  $('#fan').innerHTML = pick.map((p, i) => `<img class="pk" src="${src(p.id)}" alt="${label(p)}" style="--x:${spots[i][0]}%;--y:${spots[i][1]}%;--r:${spots[i][2]}deg;--i:${i}">`).join('') + `<img class="face" src="img/c-${FACE[heat]}.webp" alt="">`;
}
$('#dial').oninput = e => { heat = +e.target.value; drawHeat(); };
$('#level-go').onclick = () => { range = 'h' + heat; open = true; drawChips(); drawGrid(); $('#shelf').scrollIntoView(); };

/* ---------- videos ---------- */
const reel = id => `https://www.facebook.com/reel/${id}/`;
function drawVids() {
  $('#vids').innerHTML = VIDEOS.map(([id, im, n, en, km, at]) => `<a class="vid" href="${reel(id)}" target="_blank" rel="noopener" data-v="${id}" style="--at:${at}"><img src="${src(im)}" alt="" loading="lazy"><i></i><span class="cap"><b>${lang === 'km' ? km : en}</b><small>${t('views')(n)}</small></span><span class="sr">${t('play')}</span></a>`).join('');
}
// On the real site a video plays in a window over the page. The claude.ai preview blocks Facebook's player, so there the link opens Facebook.
const player = $('#player');
$('#vids').addEventListener('click', e => {
  const a = e.target.closest('.vid');
  if (!a || window.claude || !player.showModal || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const v = VIDEOS.find(x => x[0] === a.dataset.v), f = document.createElement('iframe');
  f.src = 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(reel(v[0])) + '&show_text=false&autoplay=true';
  f.title = lang === 'km' ? v[4] : v[3]; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
  player.classList.toggle('tall', !!v[6]); $('#frame').replaceChildren(f); $('#player-fb').href = reel(v[0]); player.showModal();
});
const stopVideo = () => { $('#frame').replaceChildren(); player.close(); };
$('#player-x').onclick = stopVideo;
player.addEventListener('click', e => { if (e.target === player) stopVideo(); });
player.addEventListener('close', () => $('#frame').replaceChildren());

/* ---------- phone menu ---------- */
const menu = $('#menu'), burger = $('#burger');
const showMenu = on => { menu.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); };
burger.onclick = () => showMenu(!menu.classList.contains('open'));
menu.addEventListener('click', e => { if (e.target.closest('a')) showMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { showMenu(false); burger.focus(); } });
document.addEventListener('pointerdown', e => { if (!e.target.closest('.top')) showMenu(false); });

/* ---------- shelf ---------- */
const inRange = r => r === 'all' ? PACKS : r[0] === 'h' && r.length === 2 ? PACKS.filter(p => p.heat === +r[1]) : PACKS.filter(p => p.range === r);
function drawChips() {
  const list = /^h\d$/.test(range) ? [...RANGES, range] : RANGES;
  $('#chips').innerHTML = list.map(r => `<button type="button" data-r="${r}" aria-pressed="${r === range}">${/^h\d$/.test(r) ? t('l' + r[1]) : t('r_' + r)} <small>${inRange(r).length}</small></button>`).join('');
}
function drawGrid() {
  const cols = getComputedStyle($('#grid')).gridTemplateColumns.split(' ').length, few = cols < 3 ? 8 : Math.round(12 / cols) * cols; // whole rows only
  const all = inRange(range), show = open || range !== 'all' ? all : all.slice(0, few);
  $('#grid').innerHTML = show.map(p => `<button type="button" class="card" data-id="${p.id}" aria-pressed="${box.includes(p.id)}">
    <span class="im"><img src="${src(p.id)}" alt="" loading="lazy"></span><span class="tag"><span class="in"><b>${p[lang][0]}</b><em>${p[lang][1]}</em>
    <span class="row"><span class="pep" role="img" aria-label="${t('heat')} ${p.heat + 1} ${t('of')}">${[0, 1, 2, 3, 4].map(i => `<i class="${i <= p.heat ? 'y' : ''}"></i>`).join('')}</span><span>${p.g}</span></span></span></span>
    <span class="plus" aria-hidden="true">${box.includes(p.id) ? '✓' : '+'}</span></button>`).join('');
  const m = $('#more'); m.hidden = range !== 'all'; m.textContent = open ? t('less') : t('more')(PACKS.length);
}
$('#chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; range = b.dataset.r; drawChips(); drawGrid(); $(`#chips [data-r="${range}"]`).focus({preventScroll: true}); };
$('#more').onclick = () => { open = !open; drawGrid(); if (!open) $('#shelf').scrollIntoView(); };
$('#grid').onclick = e => { const c = e.target.closest('.card'); if (c) toggle(c.dataset.id); };
$$('[data-go]').forEach(a => a.addEventListener('click', () => { range = a.dataset.go; open = false; drawChips(); drawGrid(); }));

/* ---------- box ---------- */
let fullT;
function toggle(id) {
  if (box.includes(id)) box = box.filter(x => x !== id);
  else if (box.length >= 8) { $('#tray-c').textContent = t('full'); clearTimeout(fullT); fullT = setTimeout(drawBox, 3000); return; }
  else box.push(id);
  store.set('lucky-box', box.join()); drawBox();
  const c = $(`.card[data-id="${id}"]`), on = box.includes(id);
  if (c) { c.setAttribute('aria-pressed', on); c.querySelector('.plus').textContent = on ? '✓' : '+'; }
}
function drawBox() {
  const h = box.map(id => `<button type="button" data-id="${id}" aria-label="${t('drop')}: ${label(byId[id])}"><img src="${src(id)}" alt=""></button>`).join('');
  $('#tray-i').innerHTML = h; $('#picked').innerHTML = h || `<span>${t('empty')}</span>`;
  $('#tray-c').textContent = t('count')(box.length); trayShow();
}
let atForm = false;
function trayShow() { $('#tray').hidden = !box.length || atForm; }
new IntersectionObserver(([v]) => { atForm = v.isIntersecting; trayShow(); }, {rootMargin: '0px 0px -25% 0px'}).observe($('#find'));
for (const s of ['#tray-i', '#picked']) $(s).onclick = e => { const b = e.target.closest('button'); if (b) toggle(b.dataset.id); };

/* ---------- requests ---------- */
const form = $('#lead'), err = $('#err'), send = $('#send');
const sells = () => form.elements.intent.value === 'sell';
const mode = () => { form.classList.toggle('sells', sells()); };
$$('[name=intent]').forEach(r => r.addEventListener('change', mode));
$$('[data-intent]').forEach(a => a.addEventListener('click', () => { $('#i-' + a.dataset.intent).checked = true; mode(); }));

// On its own server the form posts to /api/leads. In the claude.ai preview it saves to the page's private database.
async function save(lead) {
  if (!window.claude) {
    const r = await fetch('api/leads', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(lead)});
    if (!r.ok) throw Error('HTTP ' + r.status);
    return true;
  }
  const db = await Promise.race([claude.use('db'), new Promise(r => setTimeout(r, 10000, null))]);
  if (!db) return false;
  await db.doc('leads/' + lead.id).set(lead);
  return true;
}
const newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
let id = newId();
function message() {
  const v = n => form.elements[n].value.trim(), label = n => form.elements[n].closest('.f').querySelector('span').textContent;
  const lines = ['name', 'contact', 'place', ...(sells() ? ['shop'] : [])].map(n => `${label(n)}: ${v(n)}`);
  if (sells()) lines.push(`${label('kind')}: ${form.elements.kind.selectedOptions[0].textContent}`);
  if (box.length) lines.push(`${$('[data-t=fx]').textContent}:`, ...box.map(i => '- ' + byId[i][lang].join(', ')));
  if (v('note')) lines.push(v('note'));
  return [t('hello'), $(sells() ? '[data-t=i2]' : '[data-t=i1]').textContent, ...lines].join('\n');
}
$('#hand-go').onclick = () => {
  const say = k => { $('#hand-s').textContent = t(k); };
  if (!navigator.clipboard) return say('nocopy');
  navigator.clipboard.writeText($('#hand-t').value).then(() => say('copied'), () => say('nocopy'));
};
$('#hand-back').onclick = () => { $('#hand').hidden = true; form.hidden = false; $('#f-name').focus(); };
form.addEventListener('submit', async e => {
  e.preventDefault(); if (busy) return;
  const v = n => form.elements[n].value.trim(), need = ['name', 'contact', 'place', ...(sells() ? ['shop'] : [])];
  let first;
  for (const n of ['name', 'contact', 'place', 'shop']) { const bad = need.includes(n) && !v(n); form.elements[n].setAttribute('aria-invalid', bad); if (bad) first ??= n; }
  if (first) { err.textContent = t(first === 'shop' ? 'badShop' : 'bad'); err.hidden = false; form.elements[first].focus(); return; }
  err.hidden = true;
  if (PAGES) {
    $('#hand-t').value = message(); $('#hand-s').textContent = '';
    form.hidden = true; $('#hand').hidden = false; $('#hand').focus({preventScroll: true}); $('#find').scrollIntoView();
    return;
  }
  busy = true; send.disabled = true; send.textContent = t('sending');
  const lead = {id, at: new Date().toISOString(), lang, intent: sells() ? 'sell' : 'buy', name: v('name'), contact: v('contact'), place: v('place'),
    shop: sells() ? v('shop') : '', kind: sells() ? v('kind') : '', note: v('note'), packs: box.map(i => byId[i].en.join(', '))};
  try {
    if (await save(lead)) {
      form.reset(); mode(); id = newId(); box = []; store.set('lucky-box', ''); drawBox(); drawGrid();
      form.hidden = true; $('#ok').hidden = false; $('#ok').focus({preventScroll: true}); $('#find').scrollIntoView();
    } else { err.textContent = t('preview'); err.hidden = false; }
  } catch (x) { console.error(x); err.textContent = t(window.claude ? 'preview' : 'fail'); err.hidden = false; }
  busy = false; send.disabled = false; send.textContent = t('send');
});
$('#again').onclick = () => { $('#ok').hidden = true; form.hidden = false; $('#f-name').focus(); };

mode(); speak();
}
