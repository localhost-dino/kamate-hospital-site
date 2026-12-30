document.documentElement.classList.add('js');
/* always open at the top of the page (no restored scroll position, no jump to #section) */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
scrollTo(0, 0); addEventListener('load', () => scrollTo(0, 0)); addEventListener('pageshow', e => { if (e.persisted) scrollTo(0, 0); });
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* reveal on scroll */
const rv = $$('.rv');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('in', e.isIntersecting)), { rootMargin: '0px 0px -6% 0px' });
  rv.forEach((el, i) => { el.style.transitionDelay = (i % 3) * 70 + 'ms'; io.observe(el); });
} else rv.forEach(el => el.classList.add('in'));

/* header shadow + mobile menu */
const hdr = $('.top');
addEventListener('scroll', () => hdr && hdr.classList.toggle('sc', scrollY > 10), { passive: true });
const burger = $('.burger'), nav = $('#nav');
if (burger && nav) {
  const set = open => {
    nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open);
    $('.sr', burger).textContent = open ? burger.dataset.close : burger.dataset.open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) nav.querySelector('a').focus();
  };
  burger.addEventListener('click', () => set(burger.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); burger.focus(); } });
  nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
}

/* "Where does it hurt?" picker */
const pick = (k, byTouch) => {
  $$('.opts button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
  $$('.dot, .org').forEach(d => d.classList.toggle('on', d.dataset.k === k));
  $$('.res').forEach(r => { r.hidden = r.dataset.k !== k; });
  if (byTouch && innerWidth <= 760) $('.out').scrollIntoView({ block: 'center' });
};
$$('.opts button, .dot').forEach(e => e.addEventListener('click', () => pick(e.dataset.k, true)));

/* mobile call bar hides while the main CTA is on screen */
const bar = $('.bar'), main = $('.hero .btn, .phead .btn, .appt .mform');
if (bar && main && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => bar.classList.toggle('off', e.isIntersecting)).observe(main);

/* multi-step appointment request (opens WhatsApp; nothing is stored) */
const f = $('.mform');
if (f) {
  const steps = $$('.step', f), marks = $$('.msteps li', f), D = f.dataset;
  const prev = $('[data-prev]', f), next = $('[data-next]', f), send = $('[type=submit]', f);
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const max = new Date(); max.setDate(max.getDate() + 90);
  f.dt.min = today(); f.dt.max = `${max.getFullYear()}-${pad(max.getMonth() + 1)}-${pad(max.getDate())}`;
  let at = 0, busy = false;
  const err = (input, id, bad) => { $('#' + id).hidden = !bad; input.setAttribute('aria-invalid', bad); return !bad; };
  const digits = () => f.ph.value.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  const check = s => {
    if (s === 0) {
      const a = err(f.n, 'e-n', f.n.value.trim().length < 2);
      const b = err(f.ph, 'e-ph', !/^[6-9]\d{9}$/.test(digits()));
      if (!a) f.n.focus(); else if (!b) f.ph.focus();
      return a && b;
    }
    if (s === 2) { const v = f.dt.value, ok = !!v && v >= f.dt.min && v <= f.dt.max; if (!err(f.dt, 'e-dt', !ok)) { f.dt.focus(); return false; } }
    if (s === 3) { if (!err(f.ok, 'e-ok', !f.ok.checked)) { f.ok.focus(); return false; } }
    return true;
  };
  const fmt = v => new Date(v + 'T00:00').toLocaleDateString(document.documentElement.lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const data = () => [[D.lName, f.n.value.trim()], [D.lPhone, digits()], [D.lDept, f.dep.value], [D.lProb, f.pr.value.trim() || '—'], [D.lDate, fmt(f.dt.value)], [D.lTime, f.querySelector('[name=t]:checked').value]];
  const show = s => {
    at = s;
    steps.forEach((el, i) => { el.hidden = i !== s; });
    marks.forEach((m, i) => { m.classList.toggle('ok', i < s); i === s ? m.setAttribute('aria-current', 'step') : m.removeAttribute('aria-current'); });
    $('.mbar i', f).style.width = (s + 1) * 25 + '%';
    prev.hidden = s === 0; next.hidden = s === 3; send.hidden = s !== 3;
    if (s === 3) {
      const dl = $('.review', f); dl.textContent = '';
      data().forEach(([k, v]) => { const d = document.createElement('div'), t = document.createElement('dt'), dd = document.createElement('dd'); t.textContent = k; dd.textContent = v; d.append(t, dd); dl.append(d); });
    }
    const first = steps[s].querySelector('input, select, textarea');
    if (first && s !== 3) first.focus({ preventScroll: true });
    f.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  next.addEventListener('click', () => { if (check(at)) show(at + 1); });
  prev.addEventListener('click', () => show(at - 1));
  f.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && at < 3) { e.preventDefault(); next.click(); } });
  f.addEventListener('submit', e => {
    e.preventDefault();
    if (busy || !check(3)) return;
    busy = true; send.disabled = true; const label = $('span', send), old = label.textContent; label.textContent = D.sending;
    const text = D.msg + '\n' + data().map(([k, v]) => `${k}: ${v}`).join('\n');
    window.open(`https://wa.me/${D.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    $('.done', f).hidden = false;
    setTimeout(() => { busy = false; send.disabled = false; label.textContent = old; }, 4000);
  });
}

/* map loads only when asked (faster page, no Google request until then) */
$$('.mapbox').forEach(m => $('button', m).addEventListener('click', () => {
  const f = document.createElement('iframe');
  f.src = m.dataset.src; f.title = m.dataset.title; f.referrerPolicy = 'no-referrer-when-downgrade';
  m.replaceWith(f); f.focus();
}));

/* ===== v4 motion layer ===== */
const calm = false; /* owner's choice: animations play on every device */
/* headline word-by-word */
const h1 = $('.hero h1');
if (h1 && !calm) {
  let i = 0;
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) {
      const frag = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(w => {
        if (!w.trim()) { frag.append(w); return; }
        const s = document.createElement('span'); s.className = 'w'; s.textContent = w; s.style.animationDelay = (0.1 + i++ * 0.07) + 's'; frag.append(s);
      });
      c.replaceWith(frag);
    } else if (c.nodeType === 1) walk(c);
  });
  walk(h1);
}
/* count-up stats */
const cnt = $$('[data-n]');
if (cnt.length && 'IntersectionObserver' in window) {
  const co = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || e.intersectionRatio < .6) { if (e.isIntersecting || e.target._run) return; e.target._done = false; e.target.textContent = e.target.dataset.n.includes('.') ? '0.0' : '0'; return; }
    if (e.target._run || e.target._done) return; e.target._done = true; e.target._run = true; const el = e.target, end = parseFloat(el.dataset.n), dec = (el.dataset.n.split('.')[1] || '').length, t0 = performance.now(), dur = 1600;
    const loc = document.documentElement.lang.startsWith('mr') ? 'mr-IN' : 'en-IN';
    const tick = t => { const k = Math.min(1, (t - t0) / dur), v = end * (1 - Math.pow(1 - k, 3)); el.textContent = v.toLocaleString(loc, { minimumFractionDigits: dec, maximumFractionDigits: dec }); if (k < 1) requestAnimationFrame(tick); else { el.textContent = el.dataset.n; el._run = false; } };
    requestAnimationFrame(tick);
  }), { threshold: [0, .6] });
  cnt.forEach(el => co.observe(el));
}
/* scroll progress, parallax, back to top */
const prog = $('.prog'), top2 = $('.totop'), hp = $('.hvis .hp1 img');
let ticking = false;
const onScroll = () => {
  const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
  if (prog) prog.style.setProperty('--p', h > 0 ? y / h : 0);
  if (top2) top2.classList.toggle('on', y > innerHeight * 1.2);
  if (hp && !calm && y < innerHeight) hp.style.setProperty('--py', (y * 0.12).toFixed(1) + 'px');
  ticking = false;
};
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();
if (top2) top2.addEventListener('click', () => scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }));
/* cursor spotlight on cards */
if (matchMedia('(hover: hover)').matches) $$('.wcard, .dcard, .qgrid a').forEach(c => c.addEventListener('pointermove', e => {
  const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px');
}));

/* quick booking card on home: hands name/phone/department to the full form (kept in this tab only) */
const qf = $('.qform');
if (qf) qf.addEventListener('submit', e => {
  e.preventDefault();
  const ph = qf.ph.value.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''), ok = qf.n.value.trim().length >= 2 && /^[6-9]\d{9}$/.test(ph);
  $('.ferr', qf).hidden = ok; qf.ph.setAttribute('aria-invalid', !ok);
  if (!ok) { (qf.n.value.trim().length < 2 ? qf.n : qf.ph).focus(); return; }
  try { sessionStorage.setItem('kq', JSON.stringify({ n: qf.n.value.trim(), ph, dep: qf.dep.selectedIndex })); } catch (_) {}
  location.href = qf.getAttribute('action');
});
if (f) { try { const q = JSON.parse(sessionStorage.getItem('kq') || 'null'); if (q) { sessionStorage.removeItem('kq'); f.n.value = q.n; f.ph.value = q.ph; f.dep.selectedIndex = q.dep; $('[data-next]', f).click(); } } catch (_) {} }

/* ===== booking v2: date chips, live ticks, calendar file ===== */
if (f) {
  const dc = $('.dchips', f);
  if (dc) {
    const loc = document.documentElement.lang.startsWith('mr') ? 'mr-IN' : 'en-IN', pad2 = n => String(n).padStart(2, '0');
    for (let i = 0; i < 7; i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      const v = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'dchip'; b.dataset.v = v; b.setAttribute('aria-pressed', 'false');
      const top = document.createElement('small'); top.textContent = i === 0 ? dc.dataset.tod : i === 1 ? dc.dataset.tom : d.toLocaleDateString(loc, { weekday: 'short' });
      const big = document.createElement('b'); big.textContent = d.toLocaleDateString(loc, { day: 'numeric' });
      const mon = document.createElement('span'); mon.textContent = d.toLocaleDateString(loc, { month: 'short' });
      b.append(top, big, mon); dc.append(b);
    }
    const sync = () => $$('.dchip', dc).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === f.dt.value));
    dc.addEventListener('click', e => { const b = e.target.closest('.dchip'); if (!b) return; f.dt.value = b.dataset.v; f.dt.setAttribute('aria-invalid', 'false'); $('#e-dt').hidden = true; sync(); });
    f.dt.addEventListener('input', sync);
  }
  /* green tick when a field becomes valid */
  const ok = { n: v => v.trim().length >= 2, ph: v => /^[6-9]\d{9}$/.test(v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')) };
  ['n', 'ph'].forEach(k => f[k].addEventListener('input', () => { const good = ok[k](f[k].value); f[k].parentElement.classList.toggle('good', good); if (good) { f[k].setAttribute('aria-invalid', 'false'); $('#e-' + k).hidden = true; } }));
  /* calendar file for the requested slot (morning 10:00, afternoon 14:00, evening 18:00) */
  const ics = $('[data-ics]', f);
  if (ics) ics.addEventListener('click', () => {
    if (!f.dt.value) return;
    const slot = [...f.querySelectorAll('[name=t]')].findIndex(r => r.checked), hh = [10, 14, 18][slot] || 10;
    const d = f.dt.value.replace(/-/g, ''), st = `${d}T${String(hh).padStart(2, '0')}0000`, en = `${d}T${String(hh + 1).padStart(2, '0')}0000`;
    const esc = t => t.replace(/[\\,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kamate Hospital//Request//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@kamate`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`, `DTSTART;TZID=Asia/Kolkata:${st}`, `DTEND;TZID=Asia/Kolkata:${en}`, `SUMMARY:${esc(f.dataset.title + ' – ' + f.dep.value)}`, `LOCATION:${esc(f.dataset.addr || '')}`, `DESCRIPTION:${esc(f.dataset.msg)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' })); a.download = 'kamate-appointment.ics'; document.body.append(a); a.click(); a.remove();
  });
  /* hide the form steps once the request is sent, show the success panel */
  f.addEventListener('submit', () => { if ($('.done', f).hidden) return; f.classList.add('sent'); $('.done', f).scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); });
}
/* stagger cards inside each grid, magnetic main buttons */
$$('.wgrid, .tlist, .dgrid').forEach(g => [...g.children].forEach((c, i) => { if (c.classList.contains('rv')) c.style.transitionDelay = Math.min(i, 6) * 90 + 'ms'; }));
if (!calm && matchMedia('(hover: hover) and (pointer: fine)').matches) $$('.btn.big').forEach(b => {
  b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px, ${(e.clientY - r.top - r.height / 2) * .3}px)`; });
  b.addEventListener('pointerleave', () => { b.style.transform = ''; });
});
