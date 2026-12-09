// Code Quest — a 5-checkpoint "fill in the keywords" coding game. Client-side only.
const LEVELS = [
  {
    mission: 'Breach the wall · Cannon', id: 1, teach: 'Functions and return: a function is a little machine, and return is how it hands the answer back.', tag: 'Checkpoint 1 · Output', title: 'Say Hello', fn: 'greet',
    story: 'A function is a little machine: something goes in, something comes out. The keyword that sends the result back is the one every function needs.',
    task: 'Finish greet so it gives back "Hello, " followed by the name.',
    starter: 'function greet(name) {\n  ____ "Hello, " + name;\n}',
    answers: ['return'], bank: ['return', 'print', 'say', 'let'],
    hint: 'It is the 6-letter keyword that hands a value back from a function (r-e-t-u-r-n).',
    tests: [{ args: ['Ali'], expect: 'Hello, Ali' }, { args: ['Sara'], expect: 'Hello, Sara' }],
  },
  {
    mission: 'Smash the gate · Rocket launcher', id: 2, teach: 'Decisions with if and else: the program picks one path depending on whether a check is true.', tag: 'Checkpoint 2 · Decisions', title: 'Adult or Not', fn: 'isAdult',
    story: 'Programs choose a path with if and else. If the condition is true the first block runs, otherwise the second one does.',
    task: 'Return true when age is 18 or more, otherwise false.',
    starter: 'function isAdult(age) {\n  ____ (age >= 18) {\n    return true;\n  } ____ {\n    return false;\n  }\n}',
    answers: ['if', 'else'], bank: ['if', 'else', 'for', 'while', 'then'],
    hint: 'First blank starts the check. Second blank is what runs when the check fails.',
    tests: [{ args: [20], expect: true }, { args: [18], expect: true }, { args: [9], expect: false }],
  },
  {
    mission: 'Destroy the turret · Bomber', id: 3, teach: 'Loops: for repeats code for you, and += keeps a running total as it counts.', tag: 'Checkpoint 3 · Loops', title: 'Add It Up', fn: 'sum',
    story: 'A loop repeats code so you do not have to. A for loop counts i from 1 to n, and += adds onto a running total.',
    task: 'Make sum(n) add every number from 1 to n.',
    starter: 'function sum(n) {\n  let total = 0;\n  ____ (let i = 1; i <= n; i++) {\n    total ____ i;\n  }\n  return total;\n}',
    answers: ['for', '+='], bank: ['for', '+=', 'if', '=', '-=', 'while'],
    hint: 'A "for" loop sets up the counting. Adding i onto total is written with two characters.',
    tests: [{ args: [3], expect: 6 }, { args: [5], expect: 15 }, { args: [0], expect: 0 }],
  },
  {
    mission: 'Flatten the barracks · Artillery', id: 4, teach: 'Arrays and map: a list of items, and a one-line rule that transforms every item at once.', tag: 'Checkpoint 4 · Arrays', title: 'Double Trouble', fn: 'doubleAll',
    story: 'An array is a list. The map method walks through it and builds a new list by applying your rule to every item.',
    task: 'Return a new list where every number is doubled.',
    starter: 'function doubleAll(list) {\n  return list.____(n => n ____ 2);\n}',
    answers: ['map', '*'], bank: ['map', '*', '+', 'filter', 'push', '/'],
    hint: 'One method transforms every item. Doubling is multiplication.',
    tests: [{ args: [[1, 2, 3]], expect: [2, 4, 6] }, { args: [[]], expect: [] }, { args: [[5]], expect: [10] }],
  },
  {
    mission: 'Take down the command core · Missile', id: 5, teach: 'Boss level: mix a loop with a decision to visit every item and count only the ones you want.', tag: 'Boss · Put it together', title: 'Count the Evens', fn: 'countEvens',
    story: 'Final checkpoint. Combine a loop with a decision: visit every number in the list, and count it only when it is even (n % 2 is 0).',
    task: 'Return how many even numbers are in the list.',
    starter: 'function countEvens(list) {\n  let count = 0;\n  ____ (const n ____ list) {\n    ____ (n % 2 === 0) {\n      count++;\n    }\n  }\n  return count;\n}',
    answers: ['for', 'of', 'if'], bank: ['for', 'of', 'if', 'in', 'else', 'while', 'return'],
    hint: 'Loop with "for … of" to visit each item, then use an "if" to check it.',
    tests: [{ args: [[1, 2, 3, 4]], expect: 2 }, { args: [[]], expect: 0 }, { args: [[2, 4, 6]], expect: 3 }, { args: [[1, 3]], expect: 0 }],
  },
];

import * as game from './play-game.js';
import { readJSON, writeJSON, readRaw, writeRaw } from './store.js';
import { api } from './api.js';
const KEY = 'ustad.quest.v1';
// Progress is mirrored to a cookie too, so restarting `npm run dev` (new port / cleared storage) keeps your level.
const load = () => { const v = readJSON(KEY, null); return v && typeof v.stars === 'object' && v.stars ? v : { stars: {} }; };
const save = () => writeJSON(KEY, S);
const S = load();
const TKEY = 'ustad.tutorial.v1';
let tutorial = readRaw(TKEY) !== 'off';
const newAi = () => ({ open: false, busy: false, thread: [] });
const run = { idx: 0, hint: false, coached: false, wrong: 0, res: null, msg: null, clear: null, ai: newAi() };

const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const KW = /\b(function|return|if|else|for|while|let|const|of|in|true|false)\b/g;
const hi = (t) => esc(t)
  .replace(/("[^"]*")/g, '<span class="s">$1</span>')
  .replace(KW, (m) => `\u0001${m}\u0002`)
  .replace(/\b(\d+)\b/g, '<span class="n">$1</span>')
  .replace(/\u0001(.*?)\u0002/g, '<span class="k">$1</span>');

const total = () => Object.values(S.stars).reduce((a, b) => a + b, 0);
const unlocked = (i) => i === 0 || S.stars[LEVELS[i - 1].id];
const firstOpen = () => { const i = LEVELS.findIndex((l) => !S.stars[l.id]); return i < 0 ? LEVELS.length - 1 : i; };

const el = document.createElement('div');
el.id = 'quest';
el.hidden = true;
el.setAttribute('role', 'dialog');
el.setAttribute('aria-label', 'Code Quest');
document.body.appendChild(el);

function trail() {
  return LEVELS.map((l, i) => {
    const st = S.stars[l.id] ? 'done' : unlocked(i) ? (i === firstOpen() ? 'now' : '') : 'lock';
    const face = S.stars[l.id] ? '✓' : unlocked(i) ? l.id : '🔒';
    const node = `<button class="q-node ${st} ${i === run.idx ? 'cur' : ''}" data-go="${i}" ${st === 'lock' ? 'disabled' : ''} aria-label="Checkpoint ${l.id}">${face}<small>${S.stars[l.id] ? '★'.repeat(S.stars[l.id]) : 'LVL ' + l.id}</small></button>`;
    return node + (i < LEVELS.length - 1 ? `<span class="q-line ${S.stars[l.id] ? 'on' : ''}"></span>` : '');
  }).join('');
}

function code(l) {
  const parts = l.starter.split('____');
  return parts.map((p, i) => hi(p) + (i < parts.length - 1
    ? `<input class="q-blank" data-i="${i}" size="${Math.max(3, l.answers[i].length)}" maxlength="12" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Blank ${i + 1}">`
    : '')).join('');
}

function coach() {
  if (!tutorial) return '';
  const l = LEVELS[run.idx];
  if (S.stars[1]) return `<div class="q-coach" role="status"><span class="q-coach-face" aria-hidden="true">🎓</span>
    <p><b>Tutorial:</b> Level 1 is cleared! Keep playing, or jump to Learn Anything and let the teacher show you how it works.</p>
    <button class="btn btn-primary" data-q="learn">Go to Learn Anything →</button></div>`;
  const msg = run.wrong > 0 ? 'Not quite. Press <b>Hint</b> or <b>🤖 Ask AI coach</b> for a nudge, fix the blank and Run again.'
    : l.id === 1 ? 'Keep playing! Tap a keyword below (try <b>return</b>) to fill the yellow blank, then press <b>▶ Run code</b>.'
    : 'Keep playing! Fill the yellow blanks, then press <b>▶ Run code</b>.';
  return `<div class="q-coach" role="status"><span class="q-coach-face" aria-hidden="true">🎓</span><p><b>Tutorial:</b> ${msg}</p></div>`;
}

const AI_CHIPS = {
  explain: 'Explain this level in simple words.',
  why: 'Why is my code not passing?',
  nudge: 'Give me a small nudge for the blank.',
};

function aiPanel() {
  const ai = run.ai;
  const bubbles = ai.thread.map((m) => `<div class="q-bub ${m.role} ${m.err ? 'err' : ''}"><b>${m.role === 'you' ? 'You' : '🤖 Coach'}</b>${esc(m.text)}</div>`).join('')
    + (ai.busy ? '<div class="q-bub coach"><b>🤖 Coach</b><span class="q-dots"><i></i><i></i><i></i></span></div>' : '');
  return `<div class="q-ai" id="q-ai"><div class="q-ai-head"><b>🤖 AI Coach</b><small>It guides you but will not give the answer. Asking costs 1 star, like Hint.</small></div>
    <div class="q-ai-chips">${Object.entries(AI_CHIPS).map(([k, t]) => `<button type="button" class="q-chip" data-ai="${k}" ${ai.busy ? 'disabled' : ''}>${esc(t)}</button>`).join('')}</div>
    ${bubbles ? `<div class="q-ai-thread" aria-live="polite">${bubbles}</div>` : ''}
    <form class="q-ai-form" data-ai-form><input class="q-ai-in" maxlength="300" autocomplete="off" placeholder="Or type your own question…" aria-label="Ask the AI coach" ${ai.busy ? 'disabled' : ''}><button class="btn btn-primary" ${ai.busy ? 'disabled' : ''}>Ask</button></form></div>`;
}

function view() {
  const l = LEVELS[run.idx];
  const tests = l.tests.map((t, i) => {
    const r = run.res?.[i];
    const call = `${l.fn}(${t.args.map((a) => JSON.stringify(a)).join(', ')})`;
    return `<div class="q-test ${r ? (r.ok ? 'ok' : 'bad') : ''}"><b>${r ? (r.ok ? '✓' : '✗') : '○'}</b><span>${esc(call)} <em>should give</em> ${esc(JSON.stringify(t.expect))}${r && !r.ok ? `<br>but it gave ${esc(String(r.got))}` : ''}</span></div>`;
  }).join('');
  el.innerHTML = `<div class="q-wrap ${tutorial && !S.stars[1] ? 'tut' : ''}">
    <div class="q-top"><div class="q-title">Code Quest</div>
      <div class="q-stats"><span class="q-pill">★ ${total()} / ${LEVELS.length * 3}</span><span class="q-pill">${Object.keys(S.stars).length}/${LEVELS.length} cleared</span>
      <button class="q-close" data-q="close" aria-label="Close Code Quest">✕</button></div></div>
    <div class="q-trail">${trail()}</div>
    ${coach()}
    <ol class="q-steps" aria-label="How to play"><li><b>1</b> Read the mission</li><li><b>2</b> Fill the yellow blanks</li><li><b>3</b> Press <i>Run code</i></li></ol>
    <div class="q-grid">
      <section class="q-card"><h3 class="q-sect"><span class="q-num">1</span>The mission</h3><span class="q-tag">${l.tag}</span><h2>${l.title}</h2>
        <p class="q-story">${l.story}</p><div class="q-task">🎯 ${l.task}</div>
        <h4 class="q-sub">Checks</h4><p class="q-help">When you press Run, we call your function with the input in the brackets. It must give back the answer shown.</p>
        <div class="q-tests">${tests}</div>
        ${run.hint ? `<div class="q-hint">💡 ${l.hint}</div>` : ''}</section>
      <section><h3 class="q-sect"><span class="q-num">2</span>Fill the yellow blanks</h3>
        <p class="q-help">Type inside a yellow box, or tap a word from the word bank below it.</p>
        <div class="q-editor"><div class="q-editor-bar"><i></i><i></i><i></i><span>${l.fn}.js</span></div>
        <pre class="q-code" dir="ltr">${code(l)}</pre></div>
        <div class="q-bank"><b>Word bank</b>${l.bank.map((k) => `<button type="button" class="q-key" data-key="${esc(k)}">${esc(k)}</button>`).join('')}</div>
        <h3 class="q-sect q-sect3"><span class="q-num">3</span>Check your answer</h3>
        <div class="q-actions"><button class="btn btn-primary" data-q="run">▶ Run code</button>
          <button class="btn" data-q="hint">💡 Hint</button><button class="btn q-ai-btn" data-q="ai" aria-expanded="${run.ai.open}">🤖 Ask AI coach</button><button class="btn btn-quiet" data-q="reset">↺ Reset</button></div>
        ${run.msg ? `<div class="q-msg ${run.msg.t}">${esc(run.msg.m)}</div>` : ''}
        ${run.ai.open ? aiPanel() : ''}</section>
    </div>
    <h3 class="q-sect q-battle"><span class="q-num">★</span>Battle view <small>Pass every check and your weapon fires on the enemy base.</small></h3>
    <div class="q-field"><div class="q-hud"><span>Mission ${l.id}: ${l.mission}</span><span class="q-hp">Enemy base ${LEVELS.map((x) => `<i class="${S.stars[x.id] ? 'off' : ''}"></i>`).join('')}</span></div><div class="q-slot"></div></div>
    ${run.clear ? clearView() : ''}</div>`;
  el.querySelector('.q-slot').appendChild(game.canvas);
  if (!run.ai.open) el.querySelector('.q-blank')?.focus({ preventScroll: true });
}

const blanks = () => [...el.querySelectorAll('.q-blank')];
function assemble() {
  const vals = blanks().map((b) => b.value.trim());
  const parts = LEVELS[run.idx].starter.split('____');
  return { vals, text: parts.map((p, i) => p + (i < vals.length ? vals[i] : '')).join('') };
}

function runCode() {
  const l = LEVELS[run.idx];
  const { vals, text } = assemble();
  if (vals.some((v) => !v)) { run.msg = { t: 'err', m: 'Fill every yellow blank first.' }; keepAndRender(); return; }
  let w;
  try { w = new Worker('/sandbox/worker.js'); } catch { run.msg = { t: 'err', m: 'Cannot start the code runner.' }; keepAndRender(); return; }
  const timer = setTimeout(() => { w.terminate(); fail('Your code took too long. Is something looping forever?'); }, 1500);
  const fail = (m) => { run.wrong++; run.res = null; run.msg = { t: 'err', m }; keepAndRender(); game.enemyShot(); };
  w.onmessage = (e) => {
    clearTimeout(timer); w.terminate();
    if (e.data.error) return fail('Syntax problem: ' + e.data.error + '. Check your keywords.');
    run.res = e.data.res;
    if (run.res.every((r) => r.ok)) return win(l);
    run.wrong++; run.msg = { t: 'err', m: 'Not quite — see the red test and try again.' }; keepAndRender(); game.enemyShot();
  };
  w.onerror = () => { clearTimeout(timer); w.terminate(); fail('The runner hit an error.'); };
  w.postMessage({ code: text, fn: l.fn, tests: l.tests });
}

function failingChecks() {
  const l = LEVELS[run.idx];
  return (run.res || []).map((x, i) => ({ x, t: l.tests[i] })).filter((o) => !o.x.ok).slice(0, 3).map((o) => ({
    call: `${l.fn}(${o.t.args.map((a) => JSON.stringify(a)).join(', ')})`, expected: JSON.stringify(o.t.expect), got: String(o.x.got),
  }));
}

async function askCoach(question) {
  const ai = run.ai;
  if (ai.busy || !question.trim()) return;
  const l = LEVELS[run.idx], idx = run.idx;
  const { vals, text } = assemble();
  ai.thread.push({ role: 'you', text: question.trim() });
  ai.busy = true; ai.open = true; run.coached = true;
  keepAndRender();
  const note = run.msg?.t === 'err' && !run.res ? ` (The game said: ${run.msg.m})` : '';
  try {
    const res = await api.coach({
      title: l.title, task: l.task, story: l.story, hint: l.hint, starter: l.starter, answers: l.answers,
      code: vals.some(Boolean) ? text : '', failing: failingChecks(), question: (question.trim() + note).slice(0, 300),
    });
    ai.thread.push({ role: 'coach', text: res.data.answer });
  } catch (err) {
    ai.thread.push({ role: 'coach', text: err.message || 'The coach is away. Try the Hint button.', err: true });
  }
  ai.busy = false;
  if (el.hidden || run.idx !== idx) return;
  keepAndRender();
  el.querySelector('.q-ai-thread')?.lastElementChild?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function keepAndRender() { const v = blanks().map((b) => b.value); view(); blanks().forEach((b, i) => { b.value = v[i] || ''; b.classList.toggle('filled', !!b.value); }); }

function win(l) {
  const stars = Math.max(1, 3 - (run.hint || run.coached ? 1 : 0) - (run.wrong >= 2 ? 1 : 0));
  const idx = run.idx;
  S.stars[l.id] = Math.max(S.stars[l.id] || 0, stars); save();
  run.msg = { t: 'win', m: 'All tests passed! Fire!' }; keepAndRender();
  el.querySelector('.q-field')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  game.fire(idx, () => {
    if (el.hidden || run.idx !== idx) return;
    run.clear = { stars, last: Object.keys(S.stars).length === LEVELS.length };
    keepAndRender();
    window.ustadBurst?.(innerWidth / 2, innerHeight / 2, run.clear.last ? 90 : 40, run.clear.last ? 380 : 220);
  });
}

function clearView() {
  const { stars, last } = run.clear;
  const s = [0, 1, 2].map((i) => `<span class="${i < stars ? '' : 'off'}">★</span>`).join('');
  if (last) return `<div class="q-clear"><div class="q-card">
    <svg class="q-trophy" viewBox="0 0 120 120"><path d="M34 14h52v34c0 18-12 30-26 30S34 66 34 48z" fill="#c4573f" stroke="#1f2933" stroke-width="5"/><path d="M34 22H14c0 20 8 30 22 32M86 22h20c0 20-8 30-22 32" fill="none" stroke="#1f2933" stroke-width="5"/><rect x="50" y="78" width="20" height="16" fill="#1f2933"/><rect x="34" y="94" width="52" height="14" fill="#4a6fa5" stroke="#1f2933" stroke-width="5"/><path d="M60 26l6 12 13 2-10 9 3 13-12-7-12 7 3-13-10-9 13-2z" fill="#e3d19b" stroke="#1f2933" stroke-width="3"/></svg>
    <h2>You Win!</h2><div class="q-stars">${s}</div><p><b>All 5 checkpoints cleared.</b><br>${total()} of ${LEVELS.length * 3} stars. You can write real code now.</p>
    <div class="q-actions" style="justify-content:center"><button class="btn btn-primary" data-q="again">Play again</button><button class="btn" data-q="close">Back to Ustad</button></div></div></div>`;
  return `<div class="q-clear"><div class="q-card"><h2>Cleared!</h2><div class="q-stars">${s}</div>
    <p>${stars === 3 ? 'Perfect run.' : 'Nice work. Fewer hints and tries earn more stars.'}</p>
    <div class="q-actions" style="justify-content:center"><button class="btn btn-primary" data-q="next">Next checkpoint →</button>${tutorial && LEVELS[run.idx].id === 1 ? '<button class="btn" data-q="learn">Go to Learn Anything</button>' : ''}</div>
    <button class="q-small" data-q="stay">Stay on this level</button></div></div>`;
}

function go(i) { game.sync(LEVELS.map((l, k) => (S.stars[l.id] ? k : -1)).filter((k) => k >= 0)); game.setLevel(i); run.idx = i; run.hint = false; run.coached = false; run.ai = newAi(); run.wrong = 0; run.res = null; run.msg = null; run.clear = null; view(); }
// Hand over to Learn Anything: close the game, then app.js opens the teacher tour there.
function toLearn() {
  run.clear = null;
  close();
  document.dispatchEvent(new CustomEvent('ustad:learn-tour'));
}
function open() { hideWelcome(); el.hidden = false; game.start(); document.body.style.overflow = 'hidden'; go(firstOpen()); }
function close() { el.hidden = true; game.stop(); document.body.style.overflow = ''; }

el.addEventListener('click', (e) => {
  const q = e.target.closest('[data-q]')?.dataset.q;
  const key = e.target.closest('[data-key]');
  const node = e.target.closest('[data-go]');
  if (node && !node.disabled) return go(+node.dataset.go);
  const chip = e.target.closest('[data-ai]');
  if (chip) return askCoach(AI_CHIPS[chip.dataset.ai]);
  if (key) {
    const bs = blanks();
    const t = bs.includes(document.activeElement) ? document.activeElement : bs.find((b) => !b.value) || bs[0];
    t.value = key.dataset.key; t.classList.add('filled');
    (bs.find((b) => !b.value) || t).focus();
    window.ustadBurst?.(e.clientX, e.clientY, 6, 50);
    return;
  }
  if (q === 'close') close();
  else if (q === 'run') runCode();
  else if (q === 'hint') { run.hint = true; keepAndRender(); }
  else if (q === 'ai') { run.ai.open = !run.ai.open; keepAndRender(); if (run.ai.open) el.querySelector('.q-ai-in')?.focus({ preventScroll: true }); }
  else if (q === 'reset') { run.res = null; run.msg = null; view(); }
  else if (q === 'stay') { run.clear = null; keepAndRender(); }
  else if (q === 'next') go(Math.min(run.idx + 1, LEVELS.length - 1));
  else if (q === 'learn') toLearn();
  else if (q === 'again') { S.stars = {}; save(); go(0); }
});
el.addEventListener('submit', (e) => {
  if (!e.target.matches('[data-ai-form]')) return;
  e.preventDefault();
  const input = e.target.querySelector('.q-ai-in');
  askCoach(input.value);
});
el.addEventListener('input', (e) => { if (e.target.classList.contains('q-blank')) e.target.classList.toggle('filled', !!e.target.value); });
el.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.classList.contains('q-blank')) { e.preventDefault(); runCode(); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !el.hidden) close(); });
document.getElementById('quest-open')?.addEventListener('click', open);

// ---- Tutorial mode: on by default, switch at the top of the first page ----
const tToggle = document.getElementById('tutorial-toggle');
let welcome = null;
function hideWelcome() { welcome?.remove(); welcome = null; }
document.addEventListener('ustad:hide-welcome', hideWelcome);
function showWelcome() {
  if (welcome || !tutorial || !el.hidden) return;
  welcome = document.createElement('div');
  welcome.className = 'tut-welcome';
  welcome.setAttribute('role', 'dialog');
  welcome.setAttribute('aria-label', 'Tutorial');
  welcome.innerHTML = `<span class="q-tag">Tutorial mode · on</span>
    <h2>Welcome to Ustad</h2>
    <p>First stop is <b>Code Quest</b>, a tiny coding game. Play level 1, then a teacher walks you through Learn Anything.</p>
    <button class="btn btn-primary" data-t="start">Start the tutorial →</button>
    <p class="tut-off">Know your way around? Turn <b>Tutorial</b> off with the switch up there ↑</p>`;
  welcome.addEventListener('click', (e) => { if (e.target.closest('[data-t=start]')) open(); });
  document.body.appendChild(welcome);
  welcome.querySelector('button').focus({ preventScroll: true });
}
function setTutorial(on) {
  tutorial = on;
  writeRaw(TKEY, on ? 'on' : 'off');
  tToggle?.setAttribute('aria-checked', String(on));
  tToggle?.classList.remove('tut-ping');
  if (on) { if (el.hidden) showWelcome(); else keepAndRender(); }
  else { hideWelcome(); document.getElementById('teacher')?.querySelector('[data-t=close]')?.click(); if (!el.hidden) keepAndRender(); }
}
tToggle?.setAttribute('aria-checked', String(tutorial));
tToggle?.addEventListener('click', () => setTutorial(!tutorial));
if (tutorial) { showWelcome(); tToggle?.classList.add('tut-ping'); }
