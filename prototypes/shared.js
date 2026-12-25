// Shared pieces: flag geometry, the EJ mark and the cursor trails.
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
addEventListener('message', e => { if (e.data && 'theme' in e.data) { const r = document.documentElement; e.data.theme ? r.dataset.theme = e.data.theme : delete r.dataset.theme } });

// Taegeuk, radius 12, tilted along the flag's diagonal
const taegeuk = (red = '#cd2e3a', blue = '#0047a0') => `<g transform="rotate(33.69)"><circle r="12" fill="${blue}"/><path fill="${red}" d="M-12 0A12 12 0 0 1 12 0A6 6 0 0 0 0 0A6 6 0 0 1-12 0Z"/></g>`;
// Trigrams as rows of whole (1) or broken (0) bars
const TRI = { geon: [1, 1, 1], gon: [0, 0, 0], gam: [0, 1, 0], ri: [1, 0, 1] };
const trigram = (k, c = 'currentColor') => TRI[k].map((b, i) => { const y = -5 + i * 3.5; return b ? `<rect x="-6" y="${y}" width="12" height="2.4" fill="${c}"/>` : `<rect x="-6" y="${y}" width="5.5" height="2.4" fill="${c}"/><rect x=".5" y="${y}" width="5.5" height="2.4" fill="${c}"/>` }).join('');
// EJ logo 8. Ink is black on light and white on dark; only the taegeuk has colour and it turns counterclockwise
const ejMark = (c = 'currentColor') => `<svg viewBox="0 4 58 36" role="img" aria-label="EJ"><path fill="${c}" d="M0 4h24v8H0zM0 18h24v8H0zM0 32h24v8H0zM34 4h24v22a14 14 0 0 1-28 0h8a6 6 0 0 0 12 0V12H34z"/><g transform="translate(43 21.5) scale(.42)"><g>${taegeuk('#e8404c', '#4a90e8')}${calm ? '' : '<animateTransform attributeName="transform" type="rotate" from="0" to="-360" dur="9s" repeatCount="indefinite"/>'}</g></g></svg>`;

// Cursor trails. makeTrail(canvas, kind, host) returns {set, kind}
function makeTrail(cv, kind, host = window, opt = {}) {
  const x = cv.getContext('2d'); let W = 0, H = 0, P = [], last = null, idle = 0, raf = 0, seen = true, on = true;
  const dpr = Math.min(devicePixelRatio || 1, 2), keys = Object.keys(TRI);
  const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0) };
  const ro = new ResizeObserver(size); ro.observe(cv); size();
  const io = new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen && !raf) raf = requestAnimationFrame(tick) }); io.observe(cv);
  const cells = new Map();
  function add(px, py) {
    if (last && Math.hypot(px - last.x, py - last.y) > 300) last = null;
    const a = last || { x: px, y: py }, d = Math.hypot(px - a.x, py - a.y);
    if (kind === 'snow') for (let i = 0; i < Math.min(4, .5 + d / 16); i++) { const t = Math.random(); P.push({ x: a.x + (px - a.x) * t + (Math.random() - .5) * 12, y: a.y + (py - a.y) * t + (Math.random() - .5) * 12, vx: (Math.random() - .5) * .5, vy: .3 + Math.random() * .7, r: .8 + Math.random() * 2, l: 1, k: .012 + Math.random() * .012, a: Math.random() * 6 }) }
    if (kind === 'tri') { const g = 16, n = Math.max(1, Math.ceil(d / 8)); for (let i = 0; i <= n; i++) { const cx = Math.floor((a.x + (px - a.x) * i / n) / g), cy = Math.floor((a.y + (py - a.y) * i / n) / g), id = cx + ',' + cy; const c = cells.get(id); if (c) c.l = Math.max(c.l, .9); else cells.set(id, { x: cx * g, y: cy * g, g, l: 1, k: keys[(cx * 7 + cy * 13 & 1023) % 4], c: (cx * 5 + cy * 3 & 1023) % 3 }) } }
    if (kind === 'ink' || kind === 'ribbon') P.push({ x: px, y: py, l: 1, w: Math.max(2, 20 - d * .45) });
    last = { x: px, y: py };
  }
  function tick(t) {
    raf = 0; if (!seen || document.hidden) return;
    if (opt.demo && !calm && performance.now() - idle > 1600) { const s = t / 900 + (opt.seed || 0); add(W * (.5 + .34 * Math.sin(s)), H * (.56 + .2 * Math.sin(s * 2.3))) }
    x.clearRect(0, 0, W, H);
    if (kind === 'snow') { P = P.filter(p => (p.l -= p.k) > 0 && p.y < H + 9); for (const p of P) { p.x += p.vx + Math.sin(p.a += .04) * .35; p.y += p.vy; x.globalAlpha = p.l * .95; x.fillStyle = '#fff'; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill() } }
    if (kind === 'tri') for (const [id, c] of cells) {
      if ((c.l -= .028) <= 0) { cells.delete(id); continue }
      x.globalAlpha = Math.min(1, c.l * 1.5); x.fillStyle = ['#cd2e3a', '#3f86e0', opt.ink || '#fff'][c.c];
      TRI[c.k].forEach((b, i) => { const y = c.y + 2.5 + i * 4.3, w = c.g - 4; if (b) x.fillRect(c.x + 2, y, w, 2.8); else { x.fillRect(c.x + 2, y, w / 2 - 1, 2.8); x.fillRect(c.x + 3 + w / 2, y, w / 2 - 1, 2.8) } });
    }
    if (kind === 'ink') { P = P.filter(p => (p.l -= .011) > 0); x.strokeStyle = opt.ink || '#0b1b3d'; x.lineCap = 'round'; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (Math.hypot(a.x - b.x, a.y - b.y) > 300) continue; x.globalAlpha = Math.min(1, b.l * 1.6); x.lineWidth = b.w * (.25 + .75 * b.l); x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke() } }
    if (kind === 'ribbon') { P = P.filter(p => (p.l -= .014) > 0); for (const s of [-1, 1]) { x.strokeStyle = s < 0 ? '#cd2e3a' : '#0047a0'; x.lineCap = 'round'; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (Math.hypot(a.x - b.x, a.y - b.y) > 300) continue; const o = (p, j) => { const q = P[Math.min(P.length - 1, j + 1)], r = P[Math.max(0, j - 1)], n = Math.hypot(q.x - r.x, q.y - r.y) || 1, w = Math.sin(j * .32 + t / 260) * 13 * s; return [p.x - (q.y - r.y) / n * w, p.y + (q.x - r.x) / n * w] }; x.globalAlpha = b.l; x.lineWidth = 7 * b.l + 1; x.beginPath(); x.moveTo(...o(a, i - 1)); x.lineTo(...o(b, i)); x.stroke() } } }
    x.globalAlpha = 1; raf = requestAnimationFrame(tick);
  }
  host.addEventListener('pointermove', e => { if (calm || !on || e.pointerType === 'touch') return; idle = performance.now(); const b = cv.getBoundingClientRect(); add(e.clientX - b.left, e.clientY - b.top) }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !raf) raf = requestAnimationFrame(tick) });
  raf = requestAnimationFrame(tick);
  return { power(v) { on = v; last = null }, set(k) { kind = k; P = []; cells.clear(); last = null } };
}
