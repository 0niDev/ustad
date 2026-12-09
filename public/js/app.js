import { api, ApiError } from './api.js';
import {
  state,
  update,
  subscribe,
  persistPrefs,
  addHistory,
  setHistoryScore,
  rememberFocus,
  restoreFocus,
} from './state.js';
import { renderApp, renderChat } from './render.js';
import { openTeacher, LEARN_STEPS } from './teacher.js';
import { readRaw, writeRaw } from './store.js';

const DEFAULT_DIFFICULTY = {
  middle: 'easy',
  matric: 'easy',
  fsc: 'medium',
  intro_cs: 'medium',
};

const ERROR_TITLES = {
  RATE_LIMIT: 'Slow down a second',
  QUOTA: 'Daily limit reached',
  UPSTREAM: 'The tutor stalled',
  PARSE: 'A jumbled answer',
  INVALID_INPUT: 'Check that again',
  NOT_FOUND: 'That did not load',
  BLOCKED: 'Cannot help with that',
};

const toError = (err) => {
  if (err instanceof ApiError) {
    return {
      title: ERROR_TITLES[err.code] ?? 'Something went wrong',
      message: err.message,
      code: err.code,
    };
  }
  return { title: 'Something went wrong', message: 'One more try?', code: 'UPSTREAM' };
};

/* ——— toast ——— */

let toastTimer;
function toast(message) {
  const node = document.getElementById('toast');
  if (!node) return;
  node.textContent = message;
  node.dataset.visible = 'true';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    node.dataset.visible = 'false';
  }, 2600);
}

/* ——— lesson flow ——— */

let lessonToken = 0;

async function teach({ topic, level, language } = {}) {
  const nextTopic = (topic ?? state.topic).trim();
  if (nextTopic.length < 2) {
    toast('Type a topic first.');
    document.getElementById('topic-input')?.focus();
    return;
  }

  const nextLevel = level ?? state.level;
  const nextLanguage = language ?? state.language;
  const token = ++lessonToken;

  update({
    topic: nextTopic,
    level: nextLevel,
    language: nextLanguage,
    view: 'lesson',
    loadingLesson: true,
    lessonError: null,
    lesson: null,
    lessonMeta: null,
    quiz: null,
    quizMeta: null,
    quizIndex: 0,
    quizAnswers: [],
  });

  persistPrefs();

  try {
    const { data, meta } = await api.lesson({
      topic: nextTopic,
      level: nextLevel,
      language: nextLanguage,
    });
    if (token !== lessonToken) return;

    addHistory({
      topic: data.topic,
      level: data.level,
      language: data.language,
      summary: data.shortSummary,
      quizScore: null,
      at: Date.now(),
    });

    update({ lesson: data, lessonMeta: meta ?? {}, loadingLesson: false });
  } catch (err) {
    if (token !== lessonToken) return;
    update({ loadingLesson: false, lessonError: toError(err) });
  }
}

/* ——— quiz flow ——— */

let quizToken = 0;

async function startQuiz({ force = false } = {}) {
  const lesson = state.lesson;
  if (!lesson) return;

  const difficulty = DEFAULT_DIFFICULTY[lesson.level] ?? 'easy';
  const reusable =
    state.quiz &&
    !force &&
    state.quizMeta?.difficulty === difficulty &&
    state.quiz.topic === lesson.topic;

  if (reusable) {
    update({ view: 'quiz', quizIndex: 0, quizAnswers: [], quizError: null });
    return;
  }

  const token = ++quizToken;
  update({
    view: 'quiz',
    loadingQuiz: true,
    quizError: null,
    quiz: null,
    quizMeta: null,
    quizIndex: 0,
    quizAnswers: [],
  });

  try {
    const { data, meta } = await api.quiz({
      topic: lesson.topic,
      level: lesson.level,
      language: lesson.language,
      difficulty,
      lesson: {
        sections: lesson.sections,
        takeaways: lesson.takeaways,
        shortSummary: lesson.shortSummary,
      },
    });
    if (token !== quizToken) return;
    update({
      quiz: data,
      quizMeta: { ...(meta ?? {}), difficulty },
      loadingQuiz: false,
    });
  } catch (err) {
    if (token !== quizToken) return;
    update({ loadingQuiz: false, quizError: toError(err) });
  }
}

function answerQuestion(index) {
  const quiz = state.quiz;
  if (!quiz) return;
  const questionIndex = state.quizIndex;
  if (typeof state.quizAnswers[questionIndex] === 'number') return;

  const answers = state.quizAnswers.slice();
  answers[questionIndex] = index;
  update({ quizAnswers: answers });

  requestAnimationFrame(() => {
    document.querySelector('[data-feedback]')?.focus();
  });
}

function nextQuestion() {
  const quiz = state.quiz;
  if (!quiz) return;

  if (state.quizIndex < quiz.questions.length - 1) {
    update({ quizIndex: state.quizIndex + 1 });
    requestAnimationFrame(() => {
      document.querySelector('.option')?.focus();
    });
    return;
  }
  finishQuiz();
}

function finishQuiz() {
  const quiz = state.quiz;
  if (!quiz) return;

  const total = quiz.questions.length;
  const right = quiz.questions.reduce(
    (count, question, index) => count + (state.quizAnswers[index] === question.correctIndex ? 1 : 0),
    0,
  );

  const lesson = state.lesson;
  if (lesson) {
    setHistoryScore(lesson.topic, lesson.level, lesson.language, `${right}/${total}`);
  }

  update({ view: 'score' });
  requestAnimationFrame(() => {
    document.querySelector('[data-score]')?.focus();
  });
}

/* ——— chat ——— */

function anchorFromLesson(lesson) {
  return {
    topic: lesson.topic,
    level: lesson.level,
    language: lesson.language,
    shortSummary: lesson.shortSummary,
    takeaways: lesson.takeaways,
  };
}

function openChat() {
  rememberFocus(document.activeElement);
  update({
    chat: {
      ...state.chat,
      open: true,
      anchor: state.lesson ? anchorFromLesson(state.lesson) : state.chat.anchor,
    },
  });
  requestAnimationFrame(() => {
    document.getElementById('chat-input')?.focus();
  });
}

function closeChat() {
  if (!state.chat.open) return;
  update({ chat: { ...state.chat, open: false } });
  restoreFocus();
}

async function sendChat(text, missedQuestion) {
  const chat = state.chat;
  const anchor = chat.anchor;
  const question = (text ?? '').trim();
  if (!anchor || !question || chat.pending) return;

  // History is what came before this turn, trimmed to the last six.
  const history = chat.messages
    .filter((message) => message.role === 'user' || message.role === 'tutor')
    .slice(-6)
    .map((message) => ({ role: message.role, text: message.text }));

  update({
    chat: {
      ...chat,
      open: true,
      messages: [...chat.messages, { role: 'user', text: question }],
      pending: true,
    },
  });

  try {
    const { data } = await api.chat({
      topic: anchor.topic,
      level: anchor.level,
      language: anchor.language,
      anchor: { shortSummary: anchor.shortSummary, takeaways: anchor.takeaways },
      history,
      question,
      ...(missedQuestion ? { missedQuestion } : {}),
    });

    update({
      chat: {
        ...state.chat,
        pending: false,
        messages: [
          ...state.chat.messages,
          { role: 'tutor', text: data.answer, check: data.checkQuestion ?? null },
        ],
      },
    });
  } catch (err) {
    update({
      chat: {
        ...state.chat,
        pending: false,
        messages: [
          ...state.chat.messages,
          {
            role: 'error',
            text: err instanceof ApiError ? err.message : 'The tutor did not answer. One more try?',
          },
        ],
      },
    });
  }
}

function askAboutMiss(index) {
  const quiz = state.quiz;
  if (!quiz) return;
  const question = quiz.questions[index];
  if (!question) return;

  const chosen = state.quizAnswers[index];
  const missedQuestion = {
    question: question.question,
    chosenOption: typeof chosen === 'number' ? question.options[chosen] : 'No answer',
    correctOption: question.options[question.correctIndex],
    explanation: question.explanation,
  };

  openChat();
  sendChat(`I got this wrong: "${question.question}". Can you explain it?`, missedQuestion);
}

function answerCheck(messageIndex, optionIndex) {
  const messages = state.chat.messages.slice();
  const message = messages[messageIndex];
  if (!message?.check || typeof message.checkAnswer === 'number') return;
  messages[messageIndex] = { ...message, checkAnswer: optionIndex };
  update({ chat: { ...state.chat, messages } });
}

/* ——— navigation ——— */

function goHome() {
  update({
    view: 'home',
    lessonError: null,
    quizError: null,
    loadingLesson: false,
    loadingQuiz: false,
  });
}

function toggleShort() {
  update({ shortMode: !state.shortMode });
  persistPrefs();
}

/* ——— Learn Anything tour (teacher) ——— */

const TOUR_KEY = 'ustad.tour.v1';
let tourOpen = false;

function startTour() {
  if (tourOpen) return;
  document.dispatchEvent(new CustomEvent('ustad:hide-welcome'));
  tourOpen = true;
  writeRaw(TOUR_KEY, 'seen');
  if (state.mode !== 'anything' || state.view !== 'home') update({ mode: 'anything', view: 'home' });
  openTeacher(LEARN_STEPS, {
    onClose: () => {
      tourOpen = false;
      document.getElementById('topic-input')?.focus();
    },
  });
}

// Code Quest's "Go to Learn Anything" button lands here.
document.addEventListener('ustad:learn-tour', startTour);

// First time in Learn Anything with Tutorial on: show the tour automatically, once.
function maybeAutoTour() {
  if (readRaw('ustad.tutorial.v1') === 'off' || readRaw(TOUR_KEY)) return;
  requestAnimationFrame(startTour);
}

/* ——— events ——— */

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;

  if (target.tagName === 'A') event.preventDefault();

  switch (action) {
    case 'home':
      goHome();
      break;
    case 'mode-anything':
      document.dispatchEvent(new CustomEvent('ustad:hide-welcome'));
      update({ mode: 'anything' });
      requestAnimationFrame(() => {
        document.getElementById('topic-input')?.focus();
      });
      maybeAutoTour();
      break;
    case 'tour':
      startTour();
      break;
    case 'mode-coding':
      update({ mode: 'coding' });
      document.getElementById('quest-open')?.click();
      break;
    case 'mode-reset':
      update({ mode: null });
      break;
    case 'preset':
      teach({ topic: target.dataset.topic, level: target.dataset.level });
      break;
    case 'history': {
      const entry = state.history[Number(target.dataset.index)];
      if (entry) {
        teach({ topic: entry.topic, level: entry.level, language: entry.language });
      }
      break;
    }
    case 'take-quiz':
      startQuiz();
      break;
    case 'retry-quiz':
      startQuiz({ force: true });
      break;
    case 'retry-lesson':
      teach({ topic: state.topic, level: state.level, language: state.language });
      break;
    case 'back-lesson':
      update({ view: 'lesson' });
      break;
    case 'quiz-answer':
      answerQuestion(Number(target.dataset.index));
      break;
    case 'quiz-next':
      nextQuestion();
      break;
    case 'quiz-retake':
      update({ view: 'quiz', quizIndex: 0, quizAnswers: [] });
      break;
    case 'ask-missed':
      askAboutMiss(Number(target.dataset.index));
      break;
    case 'ask-lesson':
      openChat();
      break;
    case 'toggle-short':
      toggleShort();
      break;
    case 'chat-open':
      openChat();
      break;
    case 'chat-close':
      closeChat();
      break;
    case 'chat-suggest':
      sendChat(target.dataset.text);
      break;
    case 'check-answer':
      answerCheck(Number(target.dataset.messageIndex), Number(target.dataset.index));
      break;
    default:
      break;
  }
});

document.addEventListener('change', (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.type !== 'radio') return;
  if (input.dataset.action === 'set-level') {
    state.level = input.value;
    persistPrefs();
    update({ level: input.value });
  }
  if (input.dataset.action === 'set-language') {
    state.language = input.value;
    persistPrefs();
    update({ language: input.value });
  }
});

document.addEventListener('input', (event) => {
  if (event.target instanceof HTMLInputElement && event.target.id === 'topic-input') {
    state.topic = event.target.value;
  }
});

document.addEventListener('submit', (event) => {
  if (event.target.id === 'teach-form') {
    event.preventDefault();
    teach();
    return;
  }
  if (event.target.id === 'chat-form') {
    event.preventDefault();
    const input = document.getElementById('chat-input');
    if (!input) return;
    const text = input.value;
    input.value = '';
    sendChat(text);
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.chat.open) closeChat();
});

/* ——— boot ——— */

subscribe(() => {
  const active = document.activeElement;
  const focusKey = active instanceof HTMLElement ? active.dataset.focusKey : null;

  renderApp(state);
  renderChat(state);

  if (focusKey) {
    document.querySelector(`[data-focus-key="${CSS.escape(focusKey)}"]`)?.focus();
  }
});

renderApp(state);
renderChat(state);

(async function loadPresets() {
  try {
    const payload = await api.presets();
    const presets = payload?.data?.presets ?? payload?.data ?? [];
    if (Array.isArray(presets) && presets.length) update({ presets });
  } catch {
    /* the page still works without preset chips */
  }
})();
