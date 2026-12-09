// Pixel battlefield for Code Quest. 400x100 canvas, drawn with fillRect, scaled up crisp.
export const canvas = document.createElement('canvas');
canvas.width = 400; canvas.height = 100;
canvas.setAttribute('role', 'img');
canvas.setAttribute('aria-label', 'Pixel battlefield: your army attacks the enemy base, one structure per level');
const ctx = canvas.getContext('2d');
const W = 400, H = 100, G = 78;
const C = { ink: '#1f2933', brick: '#a8705e', brick2: '#8a5a4b', brickD: '#6e473b', stone: '#8e949b', stone2: '#6f767e',
  flag: '#c4573f', blue: '#4a6fa5', blue2: '#31507d', sand: '#e3d19b', white: '#f2f1ec', metal: '#6b7782', metal2: '#4d5862' };

// enemy structures, front (left) to back (right)
const ST = [
  { name: 'wall', x: 200, w: 8, h: 30 }, { name: 'gate', x: 218, w: 18, h: 38 }, { name: 'turret', x: 248, w: 18, h: 44 },
  { name: 'barracks', x: 280, w: 44, h: 30 }, { name: 'core', x: 336, w: 40, h: 58 },
].map((s, i) => ({ ...s, i, dying: false, fall: 0, dead: false, rubble: Array.from({ length: 9 }, () => [Math.random() * s.w, Math.random() * 5, 2 + Math.random() * 4]) }));
const TARGET = ST.map((s) => [s.x + s.w / 2, G - s.h * 0.55]);

let parts = [], shots = [], shake = 0, flash = 0, baseHit = 0, t = 0, running = false, last = 0, anim = 0, cur = 0, planes = [];
const rnd = (a, b) => a + Math.random() * (b - a);
const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

function boom(x, y, n = 26, big = 1, colors = ['#f6d68a', '#e08a4a', '#c4573f', '#6e473b', '#f2f1ec']) {
  for (let i = 0; i < n; i++) parts.push({ x, y, vx: rnd(-60, 60) * big, vy: rnd(-90, 20) * big, life: rnd(.4, 1.1), max: 1.1, c: colors[i % colors.length], s: Math.random() < .3 ? 3 : 2, g: 160 });
  parts.push({ x, y, ring: true, life: .35, max: .35, r: 0, big });
}
const smoke = (x, y) => parts.push({ x, y, vx: rnd(-6, 6), vy: rnd(-22, -10), life: rnd(1, 1.8), max: 1.8, c: '#8d949b', s: 3, g: -2, soft: true });

function brick(x, y, w, h, c1, c2) {
  R(x, y, w, h, c1);
  for (let yy = 3; yy < h; yy += 4) { R(x, y + yy, w, 1, c2); for (let xx = (yy / 4) % 2 ? 3 : 0; xx < w; xx += 6) R(x + xx, y + yy - 3, 1, 3, c2); }
  R(x, y, w, 1, '#c28a76'); R(x + w - 2, y, 2, h, C.brickD); R(x, y + h - 2, w, 2, C.brickD);
}
function outline(x, y, w, h) { R(x - 1, y - 1, w + 2, 1, C.ink); R(x - 1, y + h, w + 2, 1, C.ink); R(x - 1, y, 1, h, C.ink); R(x + w, y, 1, h, C.ink); }

function drawStruct(s) {
  const x = s.x, y = G - s.h;
  if (s.name === 'wall') { brick(x, y, s.w, s.h, C.brick, C.brick2); R(x, y - 3, 3, 3, C.brick); R(x + 5, y - 3, 3, 3, C.brick); outline(x, y, s.w, s.h); }
  if (s.name === 'gate') {
    brick(x, y, s.w, s.h, C.brick, C.brick2); for (let k = 0; k < 3; k++) R(x + k * 7, y - 3, 4, 3, C.brick);
    R(x + 5, G - 15, 8, 15, C.ink); R(x + 6, G - 16, 6, 1, C.ink); for (let k = 0; k < 3; k++) R(x + 6 + k * 2, G - 14, 1, 13, C.metal);
    R(x + s.w / 2, y - 12, 1, 9, C.ink); R(x + s.w / 2 + 1, y - 12, 6, 4, C.flag); outline(x, y, s.w, s.h);
  }
  if (s.name === 'turret') {
    brick(x, y + 12, s.w, s.h - 12, C.stone, C.stone2); R(x - 2, y + 6, s.w + 4, 8, C.metal); R(x + 2, y, s.w - 4, 7, C.metal2);
    R(x - 14, y + 7, 16, 4, C.metal2); R(x - 16, y + 6, 3, 6, C.ink); R(x + 7, y + 2, 4, 3, Math.floor(t * 2) % 2 ? C.flag : '#e3d19b');
    outline(x, y + 12, s.w, s.h - 12);
  }
  if (s.name === 'barracks') {
    brick(x, y + 8, s.w, s.h - 8, C.brick, C.brick2);
    for (let k = 0; k < 6; k++) R(x - 2 + k * 8, y + 7 - Math.min(k, 5 - k) * 1.2 - 2, 8, 4, C.brickD);
    R(x + 4, y + 14, 6, 6, C.ink); R(x + 17, y + 14, 6, 6, C.ink); R(x + 30, y + 14, 6, 6, C.ink); R(x + 5, y + 15, 2, 2, '#e3d19b'); R(x + 18, y + 15, 2, 2, '#e3d19b');
    R(x + 18, G - 8, 8, 8, C.ink); outline(x, y + 8, s.w, s.h - 8);
  }
  if (s.name === 'core') {
    brick(x, y + 8, s.w, s.h - 8, C.stone, C.stone2); R(x + 4, y + 2, s.w - 8, 8, C.metal); R(x + 12, y - 4, 16, 6, C.metal2);
    R(x + 19, y - 18, 2, 14, C.ink); R(x + 21, y - 18, 8, 5, C.flag); R(x + 14, y - 10, 12, 2, C.metal); R(x + 13, y - 12, 2, 3, C.metal);
    const g = Math.floor(t * 3) % 2 ? '#e3d19b' : '#d3a85a'; R(x + 10, y + 18, 20, 12, C.ink); R(x + 12, y + 20, 16, 8, g);
    R(x + 15, G - 14, 10, 14, C.ink); outline(x, y + 8, s.w, s.h - 8);
  }
}

function drawOurs() {
  const lv = cur, b = baseHit > 0 ? (Math.random() * 2 - 1) : 0;
  // bunker + flag
  R(10 + b, G - 24, 34, 24, C.blue2); R(10 + b, G - 24, 34, 3, C.blue); for (let k = 0; k < 4; k++) R(10 + b + k * 9, G - 28, 6, 4, C.blue);
  R(22 + b, G - 12, 10, 12, C.ink); R(14 + b, G - 18, 4, 4, C.sand); outline(10 + b, G - 24, 34, 24);
  R(44 + b, G - 44, 1, 20, C.ink); R(45 + b, G - 44, 9, 6, C.sand); R(45 + b, G - 44, 9, 1, '#f3e6bd');
  // weapons unlock level by level
  R(56, G - 7, 12, 3, C.metal2); R(54, G - 5, 7, 5, C.metal); R(55, G - 3, 5, 3, C.ink); R(66, G - 8, 12, 3, C.metal2); R(78, G - 9, 2, 5, C.ink); // cannon
  if (lv >= 1) { R(86, G - 6, 14, 5, C.blue2); R(88, G - 2, 4, 3, C.ink); R(96, G - 2, 4, 3, C.ink); R(88, G - 10, 10, 3, C.flag); R(90, G - 12, 3, 2, C.sand); R(96, G - 12, 3, 2, C.sand); }
  if (lv >= 2) { R(108, G - 14, 24, 14, C.metal); R(108, G - 16, 24, 3, C.metal2); R(114, G - 8, 12, 8, C.ink); outline(108, G - 14, 24, 14); R(103, G - 6, 6, 2, C.sand); }
  if (lv >= 3) { for (const ax of [142, 158]) { R(ax, G - 6, 12, 5, C.blue2); R(ax + 8, G - 12, 10, 3, C.metal2); R(ax + 1, G - 2, 4, 3, C.ink); R(ax + 8, G - 2, 4, 3, C.ink); } }
  if (lv >= 4) { R(176, G - 26, 10, 26, C.metal); R(176, G - 26, 10, 3, C.metal2); R(178, G - 34, 6, 9, C.flag); R(179, G - 38, 4, 5, C.flag); R(177, G - 20, 8, 2, C.ink); outline(176, G - 26, 10, 26); }
}

function scene() {
  // sky bands
  const sky = ['#a9bcc8', '#b6c7d1', '#c3d1d8', '#cfdadd', '#dbe3e1', '#e6ebe4'];
  sky.forEach((c, i) => R(0, i * 14, W, 15, c));
  // clouds
  for (let i = 0; i < 4; i++) { const cx = ((i * 130 + t * 4) % (W + 60)) - 40, cy = 8 + (i % 2) * 14 + i * 2; R(cx, cy, 26, 5, '#f4f5f1'); R(cx + 5, cy - 4, 14, 5, '#f4f5f1'); R(cx + 3, cy + 5, 20, 2, '#d9e0e0'); }
  // mountains
  for (let x = 0; x < W; x += 2) { const h1 = 20 + Math.sin(x * .03) * 8 + Math.sin(x * .09) * 3, h2 = 12 + Math.sin(x * .05 + 2) * 6; R(x, G - h1 - 12, 2, h1 + 12, '#9fb0b6'); R(x, G - h2 - 4, 2, h2 + 4, '#8fa39d'); }
  // ground
  R(0, G, W, H - G, '#7f9382'); R(0, G, W, 2, '#97ab98'); for (let x = 0; x < W; x += 7) R(x, G + 5 + (x % 3) * 4, 4, 1, '#6f8372'); R(0, G + 12, W, H, '#6d806f');
  for (let x = 20; x < W; x += 31) { R(x, G + 2, 1, 2, '#97ab98'); R(x + 2, G + 3, 1, 2, '#6f8372'); }
  // trees (neutral zone)
  for (const tx of [160, 190, 392]) { R(tx, G - 9, 2, 9, '#5c4a3d'); R(tx - 4, G - 18, 10, 10, '#5d7f65'); R(tx - 2, G - 22, 6, 5, '#6c9172'); }
}

function frame(now) {
  if (!running) return;
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; t += dt;
  ctx.save(); ctx.clearRect(0, 0, W, H);
  if (shake > 0) { ctx.translate(Math.round(rnd(-1, 1) * shake), Math.round(rnd(-1, 1) * shake)); shake = Math.max(0, shake - dt * 10); }
  scene(); drawOurs();
  // enemy structures
  ST.forEach((s) => {
    if (s.dying) { s.fall = Math.min(1, s.fall + dt / .9); if (s.fall >= 1) { s.dead = true; s.dying = false; } if (Math.random() < .5) smoke(s.x + rnd(0, s.w), G - s.h * (1 - s.fall)); }
    if (!s.dead) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, G); ctx.clip();
      ctx.translate(s.dying ? Math.round(rnd(-1.5, 1.5)) : 0, Math.round(s.h * s.fall)); drawStruct(s); ctx.restore();
    }
    if (s.dying || s.dead) s.rubble.forEach(([rx, ry, rw]) => { R(s.x + rx - 1, G - 3 - ry * .6, rw + 1, 4, '#4f4640'); R(s.x + rx, G - 4 - ry * .6, rw, 3, '#7a6a60'); });
    if (s.dead && Math.random() < .03) smoke(s.x + rnd(0, s.w), G - 4);
  });
  // our flag on the conquered ground
  if (ST.every((s) => s.dead)) { R(300, G - 22, 1, 22, C.ink); R(301, G - 22, 10, 6, C.sand); R(301, G - 22, 10, 1, '#f3e6bd'); if (Math.random() < .02) firework(); }
  // targeting reticle on current mission
  if (!ST[cur].dead && !ST[cur].dying && !shots.length && !planes.length) {
    const [tx, ty] = TARGET[cur], p = 2 + Math.floor(t * 4) % 3, c = '#c4573f';
    R(tx - 9 - p, ty, 6, 1, c); R(tx + 4 + p, ty, 6, 1, c); R(tx, ty - 9 - p, 1, 6, c); R(tx, ty + 4 + p, 1, 6, c);
  }
  // planes
  planes = planes.filter((p) => {
    p.x += p.v * dt;
    if (!p.dropped && p.x >= p.tx - 14) { p.dropped = true; shots.push({ kind: 'bomb', x: p.x + 6, y: p.y + 5, tx: p.tx, ty: p.ty, t: 0, dur: .55, cb: p.cb }); }
    R(p.x, p.y, 16, 4, C.metal2); R(p.x + 12, p.y - 2, 5, 3, C.metal); R(p.x + 2, p.y - 3, 7, 2, C.sand); R(p.x + 4, p.y + 4, 8, 2, C.metal); R(p.x - 3, p.y - 2, 3, 3, C.metal2);
    if (Math.random() < .5) smoke(p.x - 3, p.y + 1);
    return p.x < W + 20;
  });
  // projectiles
  shots = shots.filter((s) => {
    s.t += dt / s.dur; const k = Math.min(1, s.t);
    if (s.kind === 'ebullet') {
      s.x = s.sx + (s.tx - s.sx) * k; s.y = s.sy + (s.ty - s.sy) * k - Math.sin(k * Math.PI) * 10; R(s.x - 1, s.y - 1, 3, 3, '#f6d68a'); R(s.x - 4, s.y, 3, 1, '#c4573f');
    } else {
      const arc = { shell: 26, rocket: 0, bomb: 0, missile: 34 }[s.kind] || 0;
      s.x = s.sx + (s.tx - s.sx) * (s.kind === 'bomb' ? 1 : k); s.y = s.sy + (s.ty - s.sy) * k - Math.sin(k * Math.PI) * arc;
      if (s.kind === 'bomb') { s.x = s.tx; R(s.x - 1, s.y - 3, 3, 6, C.ink); R(s.x, s.y - 4, 1, 1, C.flag); }
      else if (s.kind === 'missile') { R(s.x - 2, s.y - 2, 6, 4, C.white); R(s.x + 4, s.y - 1, 2, 2, C.flag); for (let i = 0; i < 2; i++) smoke(s.x - 3, s.y); parts.push({ x: s.x - 3, y: s.y, vx: -30, vy: rnd(-5, 5), life: .3, max: .3, c: '#f6d68a', s: 2, g: 0 }); }
      else if (s.kind === 'rocket') { R(s.x - 2, s.y - 1, 6, 3, C.white); R(s.x + 3, s.y - 1, 2, 3, C.flag); parts.push({ x: s.x - 3, y: s.y, vx: -20, vy: rnd(-4, 4), life: .25, max: .25, c: '#f6d68a', s: 2, g: 0 }); smoke(s.x - 3, s.y); }
      else { R(s.x - 1, s.y - 1, 3, 3, C.ink); }
    }
    if (k >= 1) {
      if (s.kind === 'ebullet') { boom(s.tx, s.ty, 14, .6); baseHit = .4; shake = 3; }
      else { boom(s.tx, s.ty, s.kind === 'missile' ? 70 : 34, s.kind === 'missile' ? 2 : 1); shake = s.kind === 'missile' ? 7 : 4; flash = s.kind === 'missile' ? .5 : .2; s.cb?.(); }
      return false;
    }
    return true;
  });
  // particles
  parts = parts.filter((p) => {
    p.life -= dt;
    if (p.ring) { p.r += dt * 120 * p.big; const r = Math.round(p.r); ctx.strokeStyle = '#f6e7b8'; ctx.lineWidth = 2; ctx.strokeRect(Math.round(p.x - r), Math.round(p.y - r), r * 2, r * 2); return p.life > 0; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.y > G + 6) { p.y = G + 6; p.vy *= -.3; p.vx *= .6; }
    ctx.globalAlpha = Math.max(0, p.soft ? p.life / p.max * .6 : Math.min(1, p.life * 2)); R(p.x, p.y, p.s, p.s, p.c); ctx.globalAlpha = 1;
    return p.life > 0;
  });
  baseHit = Math.max(0, baseHit - dt);
  if (flash > 0) { ctx.globalAlpha = flash; R(0, 0, W, H, '#fff6dc'); ctx.globalAlpha = 1; flash = Math.max(0, flash - dt); }
  ctx.restore();
  anim = requestAnimationFrame(frame);
}

function firework() {
  const x = rnd(60, 340), y = rnd(10, 40), cols = [['#e3d19b', '#f6efd4'], ['#d3a8a4', '#f2f1ec'], ['#8fa9d6', '#f2f1ec'], ['#9cc8ab', '#f2f1ec']][Math.floor(rnd(0, 4))];
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; parts.push({ x, y, vx: Math.cos(a) * rnd(25, 45), vy: Math.sin(a) * rnd(25, 45), life: rnd(.7, 1.1), max: 1.1, c: cols[i % 2], s: 2, g: 30 }); }
}

export function start() { if (running) return; running = true; last = performance.now(); anim = requestAnimationFrame(frame); }
export function stop() { running = false; cancelAnimationFrame(anim); }
export function setLevel(i) { cur = i; }
// mirror saved progress (no animation)
export function sync(clearedIdx) {
  ST.forEach((s, i) => { s.dead = clearedIdx.includes(i); s.dying = false; s.fall = s.dead ? 1 : 0; });
  parts = []; shots = []; planes = [];
}
export function enemyShot() {
  const s = ST.find((q) => q.name === 'turret' && !q.dead && !q.dying) || ST.find((q) => !q.dead && !q.dying);
  if (!s) return;
  shots.push({ kind: 'ebullet', sx: s.x - 4, sy: G - s.h + 8, tx: 30, ty: G - 14, x: 0, y: 0, t: 0, dur: .8 });
  parts.push({ x: s.x - 6, y: G - s.h + 8, ring: true, life: .2, max: .2, r: 0, big: .3 });
}
// level i: weapon fires at structure i; cb runs once the animation has settled.
export function fire(i, cb) {
  const [tx, ty] = TARGET[i], hit = () => { ST[i].dying = true; };
  const done = (ms) => setTimeout(() => cb?.(), ms);
  if (i === 0) { shots.push({ kind: 'shell', sx: 78, sy: G - 8, tx, ty, t: 0, dur: 1, cb: hit }); done(2000); }
  if (i === 1) { shots.push({ kind: 'rocket', sx: 98, sy: G - 11, tx, ty, t: 0, dur: .7, cb: hit }); done(1900); }
  if (i === 2) { planes.push({ x: -20, y: 14, v: 150, tx, ty, cb: hit, dropped: false }); done(3000); }
  if (i === 3) { [0, 350, 700].forEach((d, k) => setTimeout(() => shots.push({ kind: 'shell', sx: 154 + (k % 2) * 16, sy: G - 12, tx: tx - 14 + k * 14, ty: ty + 6, t: 0, dur: 1, cb: k === 2 ? hit : () => { ST[3].dying = ST[3].dying; } }), d)); done(3200); }
  if (i === 4) { shots.push({ kind: 'missile', sx: 181, sy: G - 38, tx, ty, t: 0, dur: 1.6, cb: () => { hit(); setTimeout(firework, 300); setTimeout(firework, 700); setTimeout(firework, 1100); } }); done(4000); }
}
