// Ustad "Print Shop" 3D layer — decorative only; touches no app logic.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = '#c4573f', G = '#e3d19b', B = '#4a6fa5', M = '#6c9b82', P = '#d3a8a4';

  // [kind, x%, y%, size, colour, z, bob s, spin s, parallax, label]
  const defs = [
    ['cube', 7, 20, 64, R, -80, 22, 26, 16],
    ['glyph', 93, 16, 120, G, 60, 24, 7, 22, 'π'],
    ['disc', 92, 62, 92, B, 90, 28, 18, 20],
    ['pyr', 5, 66, 84, G, -30, 24, 22, 14],
    ['glyph', 50, 93, 110, P, 40, 26, 8, 12, 'Aa'],
    ['cube', 15, 90, 44, B, -100, 20, 30, 10],
    ['glyph', 80, 90, 120, M, 70, 22, 9, 18, '∑'],
    ['ring', 21, 44, 60, M, -50, 26, 20, 18],
    ['cube', 97, 42, 40, R, 110, 18, 22, 8],
    ['glyph', 64, 7, 90, R, -40, 20, 6, 12, 'ا'],
    ['disc', 4, 40, 54, R, -70, 24, 16, 12],
    ['glyph', 30, 8, 80, B, 30, 22, 8, 10, '?'],
  ];
  const scene = document.createElement('div');
  scene.id = 'scene3d';
  scene.setAttribute('aria-hidden', 'true');
  const stage = document.createElement('div');
  stage.className = 'stage';
  defs.forEach(([k, x, y, s, c, z, t, r, d, label], i) => {
    const o = document.createElement('div');
    o.className = `obj ${k}`;
    o.style.cssText = `--x:${x}%;--y:${y}%;--s:${s}px;--c:${c};--z:${z}px;--t:${t / 4 + 3}s;--r:${r}s;--d:${d * 2};--p:${(i % 3) * -0.07 - 0.04};animation-delay:${-i * 0.9}s`;
    if (k === 'glyph') {
      o.textContent = label;
    } else {
      const spin = document.createElement('div');
      spin.className = 'spin';
      const n = { cube: 6, ring: 3, pyr: 4, disc: 3 }[k];
      for (let j = 0; j < n; j++) {
        const f = document.createElement(k === 'ring' ? 'i' : 'div');
        f.className = k === 'pyr' ? 't' : 'f';
        spin.appendChild(f);
      }
      o.appendChild(spin);
    }
    stage.appendChild(o);
  });
  scene.appendChild(stage);
  document.body.prepend(scene);

  // pointer parallax + scroll depth
  const root = document.documentElement;
  let raf = 0, mx = 0, my = 0;
  const apply = () => { raf = 0; root.style.setProperty('--mx', mx.toFixed(3)); root.style.setProperty('--my', my.toFixed(3)); };
  addEventListener('pointermove', (e) => {
    mx = (e.clientX / innerWidth - 0.5) * 2; my = (e.clientY / innerHeight - 0.5) * 2;
    if (!raf && !reduce) raf = requestAnimationFrame(apply);
  }, { passive: true });
  addEventListener('scroll', () => root.style.setProperty('--sy', String(scrollY)), { passive: true });

  // card tilt (delegated)
  const SEL = '.panel,.section-card,.rail-card,.question-card,.summary-card,.score-block,.check-card';
  let cur = null;
  const reset = (el) => { el.classList.remove('tilting'); el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); };
  document.addEventListener('pointermove', (e) => {
    if (reduce || e.pointerType === 'touch') return;
    const el = e.target.closest?.(SEL);
    if (cur && cur !== el) reset(cur);
    cur = el;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    el.classList.add('tilting');
    el.style.setProperty('--ry', ((px - 0.5) * 6).toFixed(2) + 'deg');
    el.style.setProperty('--rx', ((0.5 - py) * 6).toFixed(2) + 'deg');
    el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
    el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
  }, { passive: true });
  document.addEventListener('pointerleave', () => cur && reset(cur), true);

  // hero: isometric book stack, flat shaded, floating pieces
  const iso = (x, y, w, d, h, top, left, right) => {
    // isometric box: origin top-left-back at (x,y); w along +x(right-down), d along +x(left-down)
    const a = 0.866, b = 0.5;
    const P = (i, j, k) => `${(x + (i - j) * a).toFixed(1)},${(y + (i + j) * b - k).toFixed(1)}`;
    return `<polygon points="${P(0, 0, h)} ${P(w, 0, h)} ${P(w, d, h)} ${P(0, d, h)}" fill="${top}" stroke="#1f2933" stroke-width="3" stroke-linejoin="round"/>
<polygon points="${P(0, d, h)} ${P(w, d, h)} ${P(w, d, 0)} ${P(0, d, 0)}" fill="${left}" stroke="#1f2933" stroke-width="3" stroke-linejoin="round"/>
<polygon points="${P(w, 0, h)} ${P(w, d, h)} ${P(w, d, 0)} ${P(w, 0, 0)}" fill="${right}" stroke="#1f2933" stroke-width="3" stroke-linejoin="round"/>`;
  };
  const art = `
<div class="hero-art" aria-hidden="true"><div class="plate">
<svg viewBox="0 0 400 400">
  <ellipse cx="200" cy="360" rx="150" ry="26" fill="#1f2933" opacity=".22"/>
  <g class="float c">${iso(200, 250, 120, 120, 30, '#ecebe5', '#4a6fa5', '#31507d')}
    <path d="M158 282 l62 36" stroke="#ecebe5" stroke-width="4"/></g>
  <g class="float b">${iso(200, 200, 110, 110, 30, '#ecebe5', '#e3d19b', '#b49f63')}</g>
  <g class="float">${iso(200, 152, 100, 100, 30, '#ecebe5', '#c4573f', '#8f4231')}
    <rect x="170" y="164" width="34" height="8" fill="#1f2933" transform="skewY(30) translate(0 -88)"/></g>
  <g class="float b" transform="translate(262 78) rotate(28)">
    <rect x="0" y="0" width="18" height="110" fill="#e3d19b" stroke="#1f2933" stroke-width="3"/>
    <polygon points="0,110 18,110 9,134" fill="#ecebe5" stroke="#1f2933" stroke-width="3"/>
    <polygon points="5,124 13,124 9,134" fill="#1f2933"/>
    <rect x="0" y="0" width="18" height="16" fill="#d3a8a4" stroke="#1f2933" stroke-width="3"/></g>
  <g class="orbit"><rect x="184" y="14" width="34" height="34" fill="#6c9b82" stroke="#1f2933" stroke-width="3"/>
    <text x="201" y="40" font-family="Big Shoulders Display,Impact,sans-serif" font-weight="900" font-size="28" text-anchor="middle" fill="#1f2933">A</text></g>
  <g class="orbit r"><circle cx="352" cy="214" r="20" fill="#4a6fa5" stroke="#1f2933" stroke-width="3"/>
    <path d="M338 214h28M352 200v28" stroke="#ecebe5" stroke-width="3"/></g>
  <g class="orbit" style="animation-duration:30s"><polygon points="40,292 66,248 92,292" fill="#d3a8a4" stroke="#1f2933" stroke-width="3" stroke-linejoin="round"/></g>
  <path d="M40 110h56M40 124h36M40 138h46" stroke="#1f2933" stroke-width="4" stroke-linecap="square"/>
</svg></div></div>`;
  const vr = () => document.getElementById('view-root');
  const mount = () => {
    const root = vr();
    if (!root) return;
    const home = root.querySelector('.home-grid, .home-main');
    const has = root.querySelector('.hero-art');
    if (home && !has) root.insertAdjacentHTML('afterbegin', art);
    else if (!home && has) has.remove();
  };
  const start = () => {
    const root = vr();
    if (!root) return;
    mount();
    new MutationObserver(mount).observe(root, { childList: true });
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', start) : start();
})();

// ---- POP layer: click bursts + confetti on correct answers ----
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COL = ['#c4573f', '#e3d19b', '#4a6fa5', '#6c9b82', '#d3a8a4'];
  const burst = (x, y, n = 14, power = 90) => {
    if (reduce) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.className = 'pip';
      const a = Math.random() * Math.PI * 2, d = power * (0.4 + Math.random());
      p.style.cssText = `left:${x}px;top:${y}px;--c:${COL[i % COL.length]};--w:${6 + Math.random() * 9}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 20}px;--rot:${Math.random() * 540 - 270}deg`;
      document.body.appendChild(p);
      p.addEventListener('animationend', () => p.remove());
    }
  };
  window.ustadBurst = burst;
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest?.('.btn,.ask-btn,.send-btn,.chip,.suggestion,.seg,.option,.switch');
    if (b && !b.disabled) burst(e.clientX, e.clientY, 8, 60);
  }, { passive: true });
  // confetti when an option is marked correct
  const seen = new WeakSet();
  const check = () => document.querySelectorAll('.option[data-state="correct"]').forEach((el) => {
    if (seen.has(el)) return;
    seen.add(el);
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 40, 220);
  });
  const root = document.getElementById('view-root') || document.body;
  new MutationObserver(check).observe(root, { subtree: true, attributes: true, attributeFilter: ['data-state'], childList: true });
})();
