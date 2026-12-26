const pick = (k, byTouch) => {
  document.querySelectorAll('.opts button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
  document.querySelectorAll('.dot, .org').forEach(d => d.classList.toggle('on', d.dataset.k === k));
  document.querySelectorAll('.res').forEach(r => { r.hidden = r.dataset.k !== k; });
  if (byTouch && innerWidth <= 760) document.querySelector('.out').scrollIntoView({ block: 'center' });
};
document.querySelectorAll('.opts button, .dot').forEach(e => e.addEventListener('click', () => pick(e.dataset.k, true)));
const bar = document.querySelector('.bar'), main = document.querySelector('.btn.big');
if (bar && main && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => bar.classList.toggle('off', e.isIntersecting)).observe(main);
document.querySelectorAll('.bform').forEach(f => f.addEventListener('submit', e => {
  e.preventDefault();
  const n = f.n.value.trim(), err = f.querySelector('.ferr');
  err.hidden = !!n; f.n.setAttribute('aria-invalid', !n);
  if (!n) { f.n.focus(); return; }
  const d = f.querySelector('[name=d]:checked'), D = f.dataset;
  const t = `${D.msg}\n${D.mn}: ${n}\n${D.mp}: ${f.p.value}\n${D.md}: ${d ? d.value : ''}`;
  window.open(`https://wa.me/${D.wa}?text=${encodeURIComponent(t)}`, '_blank', 'noopener');
}));
