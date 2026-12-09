/**
 * One mutable state object, one notify loop. No framework: render.js rebuilds
 * the current view from this, app.js wires the events.
 */

const PREFS_KEY = 'ustad.prefs.v1';
const HISTORY_KEY = 'ustad.history.v1';
const MAX_HISTORY = 20;

import { readJSON as read, writeJSON as write } from './store.js';

function saveDataPref() {
  try {
    return Boolean(navigator.connection?.saveData);
  } catch {
    return false;
  }
}

const saved = read(PREFS_KEY, {});
const savedHistory = read(HISTORY_KEY, []);

export const state = {
  view: 'home', // home | lesson | quiz | score
  mode: null, // chosen per visit: null (picker) | 'anything' | 'coding'
  topic: '',
  level: saved.level ?? 'middle',
  language: saved.language ?? 'simple_en',
  shortMode: typeof saved.shortMode === 'boolean' ? saved.shortMode : saveDataPref(),

  presets: [],
  presetsLoaded: false,

  lesson: null,
  lessonMeta: null,
  lessonError: null,
  loadingLesson: false,

  quiz: null,
  quizMeta: null,
  quizError: null,
  loadingQuiz: false,
  quizIndex: 0,
  quizAnswers: [],

  history: Array.isArray(savedHistory) ? savedHistory.slice(0, MAX_HISTORY) : [],

  chat: {
    open: false,
    pending: false,
    messages: [],
    anchor: null,
  },
};

const listeners = new Set();
let lastFocus = null;

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notify() {
  for (const listener of listeners) listener(state);
}

export function update(patch) {
  Object.assign(state, patch);
  notify();
}

export function persistPrefs() {
  write(PREFS_KEY, {
    level: state.level,
    language: state.language,
    shortMode: state.shortMode,
  });
}

export function rememberFocus(element) {
  if (element instanceof HTMLElement) lastFocus = element;
}

export function restoreFocus() {
  const target = lastFocus;
  lastFocus = null;
  if (target && document.contains(target)) target.focus();
}

const historyId = (entry) => `${entry.topic.trim().toLowerCase()}|${entry.level}|${entry.language}`;

export function addHistory(entry) {
  const id = historyId(entry);
  state.history = [entry, ...state.history.filter((item) => historyId(item) !== id)].slice(
    0,
    MAX_HISTORY,
  );
  write(HISTORY_KEY, state.history);
}

export function setHistoryScore(topic, level, language, score) {
  const id = `${topic.trim().toLowerCase()}|${level}|${language}`;
  let changed = false;
  state.history = state.history.map((item) => {
    if (historyId(item) !== id) return item;
    changed = true;
    return { ...item, quizScore: score };
  });
  if (changed) write(HISTORY_KEY, state.history);
}

export function clearHistory() {
  state.history = [];
  write(HISTORY_KEY, state.history);
}
