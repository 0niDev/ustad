// Teacher: a spotlight tour of the real Learn Anything page. It scrolls to each element, hand-draws a
// marker outline around it, and writes (fast) what it is and how to use it.
const NS = 'http://www.w3.org/2000/svg';
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const j = (n) => (Math.random() - 0.5) * n;

export const LEARN_STEPS = [
  { sel: '#topic-input', title: 'Type any topic', text: 'Write anything you want to learn, like Photosynthesis, Fractions or How the Internet Works. This is the only box you have to fill.' },
  { sel: '#teach-form .btn-primary', title: 'Press Teach me', text: 'Tap this, or press Enter, and Ustad writes a one-minute lesson on your topic. It takes a few seconds.' },
  { sel: '.panel fieldset:nth-of-type(1)', title: 'Choose your level', text: 'Middle school, Matric, FSc or University. Tap one and the lesson and quiz match it.' },
  { sel: '.panel fieldset:nth-of-type(2)', title: 'Choose your language', text: 'Simple English, اردو or Roman Urdu. The lesson, the quiz and the tutor all answer in the language you pick.' },
  { sel: '.chips', title: 'Or start with a preset', text: 'No idea what to type? Tap one of these and the lesson starts straight away.' },
  { sel: '.history', title: 'Your recent lessons', text: 'Every lesson you open is saved here with your quiz score. Tap one to open it again.' },
  { sel: '#short-toggle', title: 'Short mode', text: 'On slow internet or little data? Switch this on and you get a 40-word summary instead of the whole lesson.' },
  { sel: '.ask-btn[data-action="chat-open"]', title: 'Ask the tutor', text: 'Stuck on something? Tap Ask and type your question. The tutor answers from your lesson, then checks that you got it.' },
  { sel: '#quest-open', title: 'Code Quest', text: 'A small coding game. Fill the blanks, run the code and clear five levels. Your progress is saved.' },
  { sel: '#tutorial-toggle', title: 'Tutorial switch', text: 'Turn this off once you know your way around. Switch it back on, or press Take the tour, to see me again.' },
  { title: 'What happens next', text: 'After Teach me you get the lesson with key takeaways. At the end, take the 5-question quiz. Got one wrong? Tap Ask about this and the tutor explains it. Now go learn something!' },
];

const svgEl = (tag, attrs, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  parent?.appendChild(n);
  return n;
};

// A wobbly rectangle outline that overshoots at the end, like a marker stroke.
function boxPath(w, h) {
  const p = 3;
  const a = [p + j(3), p + j(3)], b = [w - p + j(3), p + j(3)], c = [w - p + j(3), h - p + j(3)], d = [p + j(3), h - p + j(3)];
  const side = (f, t) => `Q${(f[0] + t[0]) / 2 + j(6)},${(f[1] + t[1]) / 2 + j(6)} ${t[0]},${t[1]}`;
  return `M${a[0]},${a[1]} ${side(a, b)} ${side(b, c)} ${side(c, d)} ${side(d, a)} L${a[0] + j(6)},${a[1] + 14}`;
}

function scribble(w) {
  let d = 'M2,6', x = 2;
  while (x < w - 6) { x += 18 + Math.random() * 10; d += ` Q${x - 9},${j(3) + 1} ${Math.min(x, w - 2)},${5 + j(3)}`; }
  return d;
}

// Wrap each character in a span so it can be "written" in without moving the layout.
function inkify(node, text) {
  node.textContent = '';
  node.setAttribute('aria-label', text);
  const out = [];
  for (const ch of text) {
    const s = document.createElement('span');
    s.className = 't-c';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = ch;
    node.appendChild(s);
    out.push(s);
  }
  return out;
}

const visible = (n) => {
  if (!n) return false;
  const r = n.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

export function openTeacher(steps = LEARN_STEPS, { onClose } = {}) {
  // Skip steps whose element is not on the page right now (no presets yet, no history yet).
  const list = steps.filter((s) => !s.sel || visible(document.querySelector(s.sel)));
  if (!list.length) { onClose?.(); return { close() {} }; }

  const root = document.createElement('div');
  root.id = 'teacher';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Teacher: tour of Learn Anything');
  root.innerHTML = `<div class="t-block"></div>
    <div class="t-spot" aria-hidden="true"><svg class="t-svg" preserveAspectRatio="none"><path pathLength="1"/></svg></div>
    <div class="t-card">
      <div class="t-row">
        <span class="q-tag t-count"></span>
        <button class="q-close" data-t="close" aria-label="Close tour">✕</button>
      </div>
      <h3 class="t-ink t-title"></h3>
      <svg class="t-under" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 200 10"><path pathLength="1"/></svg>
      <p class="t-ink t-text"></p>
      <div class="t-foot">
        <button class="btn btn-quiet" data-t="back">← Back</button>
        <button class="btn btn-primary" data-t="next">Next →</button>
      </div>
    </div>`;
  document.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const spot = $('.t-spot'), card = $('.t-card'), spotPath = $('.t-svg path'), under = $('.t-under'), underPath = $('.t-under path');
  const nextBtn = $('[data-t=next]'), backBtn = $('[data-t=back]');

  let i = 0, run = 0, closed = false;
  const sleep = (ms) => new Promise((r) => (reduce() ? r() : setTimeout(r, ms)));
  const CHUNK = 5; // letters revealed per tick: fast ink

  async function write(node, text, ms, id) {
    const chars = inkify(node, text);
    let prev = null;
    for (let k = 0; k < chars.length; k++) {
      if (run !== id) return;
      prev?.classList.remove('pen');
      chars[k].classList.add('on');
      if (chars[k].textContent.trim()) { chars[k].classList.add('pen'); prev = chars[k]; }
      if (k % CHUNK === CHUNK - 1) await sleep(ms);
    }
    prev?.classList.remove('pen');
  }

  const draw = (path, svg, w, h, d) => {
    path.classList.remove('drawn');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    path.setAttribute('d', d);
    path.getBoundingClientRect(); // restart the stroke animation
    path.classList.add('drawn');
  };

  // Put the outline on the target and the note card next to it.
  function place(redraw) {
    const step = list[i];
    const target = step.sel ? document.querySelector(step.sel) : null;
    root.classList.toggle('t-center', !target);
    if (target) {
      const r = target.getBoundingClientRect();
      const pad = 7;
      const w = r.width + pad * 2, h = r.height + pad * 2;
      Object.assign(spot.style, { display: 'block', left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${w}px`, height: `${h}px` });
      if (redraw) draw(spotPath, $('.t-svg'), w, h, boxPath(w, h));
    } else {
      spot.style.display = 'none';
    }

    const vw = innerWidth, vh = innerHeight, cw = Math.min(380, vw - 24);
    card.style.width = `${cw}px`;
    const ch = card.offsetHeight;
    let left, top;
    if (!target) {
      left = (vw - cw) / 2; top = Math.max(12, (vh - ch) / 2);
    } else {
      const r = target.getBoundingClientRect();
      left = Math.min(Math.max(12, r.left + r.width / 2 - cw / 2), vw - cw - 12);
      if (vh - r.bottom >= ch + 24) top = r.bottom + 18;
      else if (r.top >= ch + 24) top = r.top - ch - 18;
      else top = vh - ch - 12; // no room beside it: dock at the bottom
    }
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
  }

  async function show(n) {
    i = Math.max(0, Math.min(list.length - 1, n));
    const id = ++run;
    const step = list[i];

    $('.t-count').textContent = `Teacher · ${i + 1} of ${list.length}`;
    backBtn.hidden = i === 0;
    nextBtn.textContent = i === list.length - 1 ? 'Start learning' : 'Next →';

    // Lay the note out first (letters hidden) so the card has its final size, then draw and write.
    inkify($('.t-title'), step.title);
    inkify($('.t-text'), step.text);
    under.classList.remove('on');
    underPath.classList.remove('drawn');

    const target = step.sel ? document.querySelector(step.sel) : null;
    target?.scrollIntoView({ block: 'center', behavior: 'auto' });
    await new Promise((r) => requestAnimationFrame(r));
    if (run !== id) return;

    place(true);
    card.classList.remove('in'); card.getBoundingClientRect(); card.classList.add('in');
    await sleep(target ? 260 : 60);
    if (run !== id) return;

    await write($('.t-title'), step.title, 10, id);
    if (run !== id) return;
    const uw = Math.min($('.t-title').offsetWidth, 300);
    under.style.width = `${uw}px`;
    draw(underPath, under, 200, 10, scribble(200));
    await write($('.t-text'), step.text, 8, id);
  }

  function close() {
    if (closed) return;
    closed = true;
    run++;
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', onMove);
    window.removeEventListener('scroll', onMove, true);
    root.remove();
    onClose?.();
  }
  const next = () => (i >= list.length - 1 ? close() : show(i + 1));
  const back = () => show(i - 1);

  function onKey(e) {
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); back(); }
  }
  let raf = 0;
  function onMove(e) {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => place(e?.type === 'resize'));
  }

  window.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', onMove);
  window.addEventListener('scroll', onMove, true);
  root.addEventListener('click', (e) => {
    const a = e.target.closest('[data-t]')?.dataset.t;
    if (a === 'close') close();
    else if (a === 'next') next();
    else if (a === 'back') back();
  });

  show(0);
  nextBtn.focus({ preventScroll: true });
  return { close };
}
