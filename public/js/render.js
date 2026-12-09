/**
 * All rendering. Model output is only ever inserted as text nodes — the topic
 * name, lesson bodies and chat answers never touch innerHTML.
 */

const LEVELS = {
  middle: { label: 'Middle school', sub: 'Class 6–8' },
  matric: { label: 'Matric', sub: 'Class 9–10' },
  fsc: { label: 'FSc', sub: 'Inter 1–2' },
  intro_cs: { label: 'University', sub: 'Year 1' },
};

const LANGUAGES = {
  simple_en: { label: 'Simple English', script: 'en' },
  urdu: { label: 'اردو', script: 'ur' },
  roman_urdu: { label: 'Roman Urdu', script: 'en' },
};

export const LANGUAGE_LABELS = Object.fromEntries(
  Object.entries(LANGUAGES).map(([key, value]) => [key, value.label]),
);
export const LEVEL_LABELS = Object.fromEntries(
  Object.entries(LEVELS).map(([key, value]) => [key, value.label]),
);

/* ——— DOM helpers ——— */

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') {
      for (const [dataKey, dataValue] of Object.entries(value)) {
        if (dataValue !== undefined && dataValue !== null) node.dataset[dataKey] = String(dataValue);
      }
    }
    else if (key === 'style') Object.assign(node.style, value);
    else if (key in node && typeof value !== 'object') node[key] = value;
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  append(node, children);
  return node;
}

function append(node, children) {
  for (const child of [].concat(children)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

function icon(paths, extra = {}) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  if (extra.class) svg.setAttribute('class', extra.class);
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', paths);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.5');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.append(path);
  return svg;
}

const chevron = () => icon('M8 5l5 5-5 5');

const isRtl = (language) => language === 'urdu';
const dirProps = (language) => ({
  dir: isRtl(language) ? 'rtl' : 'ltr',
  lang: isRtl(language) ? 'ur' : 'en',
});

const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0);

/* ——— segmented control ——— */

function segmented({ name, label, options, value, action, columns }) {
  return el('fieldset', { class: 'field-group' }, [
    el('legend', { class: 'label' }, label),
    el(
      'div',
      {
        class: 'segmented',
        role: 'radiogroup',
        'aria-label': label,
        dataset: columns ? { count: String(columns) } : {},
      },
      options.map((option) =>
        el('label', { class: `seg${value === option.value ? ' is-on' : ''}` }, [
          el('input', {
            type: 'radio',
            name,
            value: option.value,
            checked: value === option.value,
            dataset: { action, focusKey: `${name}-${option.value}` },
          }),
          el('span', { class: 'seg-text' }, [
            el('span', { class: 'seg-title' }, option.label),
            option.sub ? el('span', { class: 'seg-sub' }, option.sub) : null,
          ]),
        ]),
      ),
    ),
  ]);
}

/* ——— mode picker ——— */

function modeCard({ action, eyebrow, title, text, points }) {
  return el(
    'button',
    {
      class: 'mode-card',
      type: 'button',
      dataset: { action, focusKey: `mode-${action}` },
    },
    [
      el('span', { class: 'mode-card-eyebrow' }, eyebrow),
      el('span', { class: 'mode-card-title' }, title),
      el('span', { class: 'mode-card-text' }, text),
      el('span', { class: 'mode-card-points' }, points.map((point) =>
        el('span', { class: 'mode-point' }, point),
      )),
      el('span', { class: 'mode-card-cta' }, ['Open', chevron()]),
    ],
  );
}

function renderModePick() {
  return el('section', { class: 'view view-mode' }, [
    el('header', { class: 'hero' }, [
      el('p', { class: 'eyebrow' }, 'Free · No sign-up · 3G friendly'),
      el('h1', { class: 'display' }, 'What do you want to learn?'),
      el(
        'p',
        { class: 'lede' },
        'Two ways in. Pick one now — you can switch whenever you like.',
      ),
    ]),

    el('div', { class: 'mode-cards' }, [
      modeCard({
        action: 'mode-coding',
        eyebrow: 'Learn coding',
        title: 'Code Quest',
        text: 'Five checkpoints, from a first function to a boss level. Fill the blanks, run real code, earn stars.',
        points: ['Fill the keywords', 'Run the tests', 'No setup'],
      }),
      modeCard({
        action: 'mode-anything',
        eyebrow: 'Learn anything',
        title: 'Any topic',
        text: 'Type a topic and get a short lesson, five questions, and a tutor you can ask — in simple English, Urdu, or Roman Urdu.',
        points: ['1-minute lesson', 'Five questions', 'Ask the tutor'],
      }),
    ]),

    el(
      'p',
      { class: 'note' },
      'Your choice is remembered on this phone. Nothing is stored on our servers.',
    ),
  ]);
}

/* ——— home ——— */

function renderHome(state) {
  const levelOptions = Object.entries(LEVELS).map(([value, info]) => ({
    value,
    label: info.label,
    sub: info.sub,
  }));
  const languageOptions = Object.entries(LANGUAGES).map(([value, info]) => ({
    value,
    label: info.label,
  }));

  const presets = state.presets.length
    ? el('section', { class: 'block' }, [
        el('div', { class: 'block-head' }, [
          el('h2', {}, 'Start with one'),
          el('p', { class: 'hint' }, 'Already loaded'),
        ]),
        el(
          'div',
          { class: 'chips' },
          state.presets.map((preset) =>
            el('button', {
              class: 'chip',
              type: 'button',
              dataset: { action: 'preset', topic: preset.topic, level: preset.level },
            }, [
              el('span', { class: 'chip-subject' }, preset.subject),
              el('span', { class: 'chip-topic' }, preset.topic),
            ]),
          ),
        ),
      ])
    : null;

  const history = state.history.length
    ? el('section', { class: 'block' }, [
        el('div', { class: 'block-head' }, [el('h2', {}, 'Recent')]),
        el('ul', { class: 'history' }, state.history.map((entry, index) =>
          el('li', {}, [
            el('button', {
              class: 'history-row',
              type: 'button',
              dataset: { action: 'history', index: String(index) },
            }, [
              el('span', { class: 'history-main' }, [
                el('span', { class: 'history-topic' }, entry.topic),
                el('span', { class: 'history-meta' }, [
                  LEVEL_LABELS[entry.level] ?? entry.level,
                  ' · ',
                  LANGUAGE_LABELS[entry.language] ?? entry.language,
                  entry.quizScore ? ` · ${entry.quizScore}` : '',
                ].join('')),
              ]),
              chevron(),
            ]),
          ]),
        )),
      ])
    : null;

  return el('section', { class: 'view view-home' }, [
    el('header', { class: 'hero' }, [
      el('div', { class: 'mode-tag' }, [
        el('span', { class: 'mode-tag-label' }, 'Learn anything'),
        el('button', { class: 'btn btn-quiet', type: 'button', dataset: { action: 'tour' } }, 'Take the tour'),
        el('button', { class: 'btn btn-quiet', type: 'button', dataset: { action: 'mode-reset' } }, 'Switch'),
      ]),
      el('p', { class: 'eyebrow' }, 'Free · No sign-up · 3G friendly'),
      el('h1', { class: 'display' }, 'Learn anything in a minute.'),
      el(
        'p',
        { class: 'lede' },
        'Type a topic. You get a short lesson, five questions, and a tutor you can ask — in simple English, Urdu, or Roman Urdu.',
      ),
    ]),

    el('div', { class: 'home-grid' }, [
      el('div', { class: 'home-main' }, [
        el('div', { class: 'panel' }, [
          el('form', { class: 'teach-form', id: 'teach-form', novalidate: true }, [
            el('label', { class: 'sr-only', for: 'topic-input' }, 'Topic'),
            el('input', {
              id: 'topic-input',
              class: 'input',
              type: 'text',
              placeholder: 'Photosynthesis',
              maxLength: 120,
              autocomplete: 'off',
              value: state.topic,
              dataset: { focusKey: 'topic' },
              'aria-describedby': 'topic-hint',
            }),
            el('button', { class: 'btn btn-primary', type: 'submit' }, 'Teach me'),
          ]),
          el(
            'p',
            { class: 'hint', id: 'topic-hint' },
            'Any subject, from class 6 to university. Nothing is stored on our servers.',
          ),
          segmented({
            name: 'level',
            label: 'Level',
            action: 'set-level',
            value: state.level,
            options: levelOptions,
            columns: 4,
          }),
          segmented({
            name: 'language',
            label: 'Language',
            action: 'set-language',
            value: state.language,
            options: languageOptions,
          }),
        ]),
      ]),
      el('div', { class: 'home-side' }, [presets, history]),
    ]),

    el(
      'p',
      { class: 'note' },
      'Lessons are cached for six hours, so a repeat visit costs nothing and works on a weak line. Short mode shows a 40-word summary instead of the full page.',
    ),
  ]);
}

/* ——— lesson ——— */

function renderLessonSkeleton(state) {
  return el('section', { class: 'view' }, [
    el('header', { class: 'lesson-head' }, [
      el('p', { class: 'eyebrow' }, 'Lesson'),
      el('h1', { class: 'lesson-title' }, state.topic || 'Your lesson'),
      el('p', { class: 'loading-note' }, [
        el('span', { class: 'spinner', 'aria-hidden': 'true' }),
        'Writing your lesson…',
      ]),
    ]),
    el('div', { class: 'skeleton-stack', 'aria-hidden': 'true' }, [
      el('div', { class: 'skeleton skeleton-title' }),
      el('div', { class: 'skeleton skeleton-line' }),
      el('div', { class: 'skeleton skeleton-line short' }),
      el('div', { class: 'skeleton skeleton-card' }),
    ]),
  ]);
}

function errorCard({ title, message, retryAction, extra = [] }) {
  return el('div', { class: 'error-card', role: 'alert' }, [
    el('p', { class: 'error-title' }, title),
    el('p', { class: 'error-text' }, message),
    el('div', { class: 'error-actions' }, [
      retryAction
        ? el('button', { class: 'btn btn-primary', type: 'button', dataset: { action: retryAction } }, 'Try again')
        : null,
      ...extra,
    ]),
  ]);
}

function renderLesson(state) {
  if (state.loadingLesson) return renderLessonSkeleton(state);

  if (state.lessonError) {
    return el('section', { class: 'view' }, [
      el('header', { class: 'lesson-head' }, [
        el('button', { class: 'btn btn-quiet', type: 'button', dataset: { action: 'home' }, style: { alignSelf: 'flex-start', marginLeft: '-14px' } }, [
          icon('M12 15l-5-5 5-5'),
          ' New topic',
        ]),
        el('h1', { class: 'lesson-title' }, state.topic || 'That did not load'),
      ]),
      errorCard({
        title: state.lessonError.title,
        message: state.lessonError.message,
        retryAction: 'retry-lesson',
        extra: [
          el('button', { class: 'btn btn-secondary', type: 'button', dataset: { action: 'home' } }, 'Pick a ready-made topic'),
        ],
      }),
    ]);
  }

  const lesson = state.lesson;
  if (!lesson) return renderHome(state);

  const meta = state.lessonMeta ?? {};

  const body = state.shortMode
    ? el('div', { class: 'lesson-body', ...dirProps(lesson.language) }, [
        el('div', { class: 'summary-card' }, [
          el('p', { class: 'eyebrow' }, 'In forty words'),
          el('p', { class: 'summary-text' }, lesson.shortSummary),
        ]),
        el('p', { class: 'hint' }, [
          'Short mode is on. ',
          el('button', { class: 'btn btn-quiet', type: 'button', dataset: { action: 'toggle-short' }, style: { padding: '0 4px', minHeight: '32px' } }, 'Read the full lesson'),
        ]),
      ])
    : el('div', { class: 'lesson-body', ...dirProps(lesson.language) }, [
        el('p', { class: 'lesson-overview' }, lesson.overview),
        el('div', { class: 'sections' }, lesson.sections.map((section, index) =>
          el('article', { class: 'section-card' }, [
            el('span', { class: 'section-index' }, `Part ${index + 1}`),
            el('h2', { class: 'section-heading' }, section.heading),
            el('p', { class: 'section-body' }, section.body),
            el('div', { class: 'example' }, [
              el('span', { class: 'example-label' }, 'In the village'),
              el('p', { class: 'example-text' }, section.example),
            ]),
          ]),
        )),
      ]);

  return el('section', { class: 'view view-lesson' }, [
    el('div', { class: 'lesson-grid' }, [
      el('div', { class: 'lesson-main' }, [
        el('header', { class: 'lesson-head' }, [
          el('button', {
            class: 'btn btn-quiet',
            type: 'button',
            dataset: { action: 'home' },
            style: { alignSelf: 'flex-start', marginLeft: '-14px' },
          }, [icon('M12 15l-5-5 5-5'), ' New topic']),
          el('h1', { class: 'lesson-title' }, lesson.topic),
          el('div', { class: 'badges' }, [
            el('span', { class: 'badge' }, `${LEVEL_LABELS[lesson.level] ?? lesson.level} · ${LANGUAGE_LABELS[lesson.language] ?? lesson.language}`),
            meta.cached
              ? el('span', { class: 'badge badge-solid' }, [el('span', { class: 'badge-dot' }), 'cached · instant'])
              : el('span', { class: 'badge' }, `written in ${Math.max(1, Math.round((meta.ms ?? 0) / 1000))}s`),
            meta.demo ? el('span', { class: 'badge' }, 'demo content') : null,
          ]),
        ]),
        body,
      ]),
      el('aside', { class: 'lesson-rail' }, [
        el('div', { class: 'rail-card', ...dirProps(lesson.language) }, [
          el('p', { class: 'eyebrow' }, 'Remember these three'),
          el('ol', { class: 'takeaways' }, lesson.takeaways.map((takeaway, index) =>
            el('li', { class: 'takeaway' }, [
              el('span', { class: 'takeaway-num' }, String(index + 1).padStart(2, '0')),
              el('span', {}, takeaway),
            ]),
          )),
        ]),
        el('div', { class: 'rail-actions' }, [
          el('button', { class: 'btn btn-primary', type: 'button', dataset: { action: 'take-quiz' } }, 'Take the quiz'),
          el('button', { class: 'btn btn-secondary', type: 'button', dataset: { action: 'ask-lesson' } }, 'Ask a question'),
        ]),
        el('p', { class: 'note' }, 'Cached for six hours. No account, nothing stored on our servers.'),
      ]),
    ]),

    el('div', { class: 'action-bar' }, [
      el('button', { class: 'btn btn-primary', type: 'button', dataset: { action: 'take-quiz' } }, 'Take the quiz'),
      el('button', { class: 'btn btn-secondary', type: 'button', dataset: { action: 'ask-lesson' } }, 'Ask a question'),
    ]),
  ]);
}

/* ——— quiz ——— */

function renderQuizSkeleton(state) {
  return el('section', { class: 'view' }, [
    el('header', { class: 'lesson-head' }, [
      el('p', { class: 'eyebrow' }, 'Quiz'),
      el('h1', { class: 'lesson-title' }, state.lesson?.topic ?? 'Quiz'),
      el('p', { class: 'loading-note' }, [
        el('span', { class: 'spinner', 'aria-hidden': 'true' }),
        'Writing five questions…',
      ]),
    ]),
    el('div', { class: 'skeleton-stack', 'aria-hidden': 'true' }, [
      el('div', { class: 'skeleton skeleton-line short' }),
      el('div', { class: 'skeleton skeleton-card' }),
      el('div', { class: 'skeleton skeleton-card' }),
    ]),
  ]);
}

function renderQuiz(state) {
  if (state.loadingQuiz) return renderQuizSkeleton(state);

  if (state.quizError) {
    return el('section', { class: 'view' }, [
      el('header', { class: 'lesson-head' }, [
        el('p', { class: 'eyebrow' }, 'Quiz'),
        el('h1', { class: 'lesson-title' }, state.lesson?.topic ?? 'Quiz'),
      ]),
      errorCard({
        title: state.quizError.title,
        message: state.quizError.message,
        retryAction: 'retry-quiz',
      }),
      el('button', { class: 'btn btn-secondary btn-block', type: 'button', dataset: { action: 'back-lesson' } }, 'Back to the lesson'),
    ]);
  }

  const quiz = state.quiz;
  if (!quiz?.questions?.length) return renderLesson(state);

  const index = Math.min(state.quizIndex, quiz.questions.length - 1);
  const question = quiz.questions[index];
  const chosen = state.quizAnswers[index];
  const answered = typeof chosen === 'number';
  const isLast = index === quiz.questions.length - 1;
  const lang = state.lesson?.language ?? 'simple_en';

  const options = question.options.map((option, optionIndex) => {
    let optionState = null;
    let mark = null;
    if (answered) {
      if (optionIndex === question.correctIndex) {
        optionState = 'correct';
        mark = 'Correct';
      } else if (optionIndex === chosen) {
        optionState = 'wrong';
        mark = 'Your answer';
      } else {
        optionState = 'dim';
      }
    }
    return el('button', {
      class: 'option',
      type: 'button',
      disabled: answered,
      dataset: {
        action: answered ? undefined : 'quiz-answer',
        index: String(optionIndex),
        state: optionState ?? undefined,
      },
    }, [
      el('span', { class: 'option-letter', 'aria-hidden': 'true' }, String.fromCharCode(65 + optionIndex)),
      el('span', { class: 'option-text' }, option),
      mark ? el('span', { class: 'option-mark' }, mark) : null,
    ]);
  });

  const feedback = answered
    ? el('div', { class: 'feedback', role: 'status', tabIndex: -1, dataset: { feedback: 'true' } }, [
        el('p', { class: 'feedback-head' }, [
          el('span', { class: `feedback-mark${chosen === question.correctIndex ? '' : ' is-wrong'}`, 'aria-hidden': 'true' },
            chosen === question.correctIndex ? '✓' : '✕'),
          chosen === question.correctIndex ? 'Correct' : 'Not quite',
        ]),
        el('p', { class: 'feedback-text' }, question.explanation),
        el('div', { class: 'feedback-actions' }, [
          el('button', { class: 'btn btn-primary', type: 'button', dataset: { action: 'quiz-next' } }, isLast ? 'See my score' : 'Next question'),
          chosen !== question.correctIndex
            ? el('button', { class: 'btn btn-secondary', type: 'button', dataset: { action: 'ask-missed', index: String(index) } }, 'Ask the tutor')
            : null,
        ]),
      ])
    : null;

  return el('section', { class: 'view view-quiz' }, [
    el('header', { class: 'lesson-head' }, [
      el('p', { class: 'eyebrow' }, 'Quiz'),
      el('h1', { class: 'lesson-title' }, state.lesson?.topic ?? quiz.topic),
      el('div', { class: 'badges' }, [
        el('span', { class: 'badge' }, `${quiz.questions.length} questions`),
        el('span', { class: 'badge' }, quiz.difficulty),
        state.quizMeta?.cached ? el('span', { class: 'badge' }, 'cached') : null,
      ]),
    ]),

    el('div', { class: 'quiz-progress' }, [
      el('div', { class: 'progress-track', role: 'progressbar', 'aria-valuemin': '1', 'aria-valuemax': String(quiz.questions.length), 'aria-valuenow': String(index + 1), 'aria-label': 'Quiz progress' }, [
        el('div', { class: 'progress-fill', style: { width: `${pct(index + 1, quiz.questions.length)}%` } }),
      ]),
      el('span', { class: 'progress-label' }, `${index + 1} of ${quiz.questions.length}`),
    ]),

    el('div', { class: 'question-card', ...dirProps(lang) }, [
      el('h2', { class: 'question-text' }, question.question),
      el('div', { class: 'options' }, options),
    ]),

    feedback,

    answered
      ? null
      : el('button', { class: 'btn btn-quiet', type: 'button', dataset: { action: 'back-lesson' } }, 'Back to the lesson'),
  ]);
}

/* ——— score ——— */

function scoreMessage(right, total) {
  if (right === total) return 'Full marks. You could teach this one.';
  if (right >= total - 1) return 'Strong. One small gap left.';
  if (right >= Math.ceil(total / 2)) return 'Halfway there. The review below is the useful part.';
  return 'Rough round — but every miss comes with the reason.';
}

function renderScore(state) {
  const quiz = state.quiz;
  if (!quiz?.questions?.length) return renderQuiz(state);

  const total = quiz.questions.length;
  const right = quiz.questions.reduce(
    (count, question, index) => count + (state.quizAnswers[index] === question.correctIndex ? 1 : 0),
    0,
  );
  const lang = state.lesson?.language ?? 'simple_en';

  const review = quiz.questions.map((question, index) => {
    const chosen = state.quizAnswers[index];
    const correct = chosen === question.correctIndex;
    const chosenText = typeof chosen === 'number' ? question.options[chosen] : 'No answer';
    const correctText = question.options[question.correctIndex];

    return el('article', { class: 'review-item', ...dirProps(lang) }, [
      el('div', { class: 'review-top' }, [
        el('span', { class: `review-status${correct ? '' : ' is-miss'}`, 'aria-hidden': 'true' }, correct ? '✓' : '✕'),
        el('div', {}, [
          el('p', { class: 'review-question' }, question.question),
          el('p', { class: 'sr-only' }, correct ? 'Correct.' : 'Incorrect.'),
        ]),
      ]),
      el('p', { class: 'review-answer' }, [
        correct ? null : ['Your answer: ', el('strong', {}, chosenText), '. '].map((part) => part).filter(Boolean),
        'Correct: ',
        el('strong', {}, correctText),
        '. ',
        question.explanation,
      ]),
      correct
        ? null
        : el('div', { class: 'review-actions' }, [
            el('button', { class: 'btn btn-secondary', type: 'button', dataset: { action: 'ask-missed', index: String(index) } }, 'Ask the tutor'),
          ]),
    ]);
  });

  return el('section', { class: 'view view-score' }, [
    el('header', { class: 'lesson-head' }, [
      el('p', { class: 'eyebrow' }, 'Score'),
      el('h1', { class: 'lesson-title' }, state.lesson?.topic ?? quiz.topic),
    ]),

    el('div', { class: 'score-grid' }, [
      el('div', { class: 'score-aside' }, [
        el('div', { class: 'score-block' }, [
          el('p', { class: 'score-number', tabIndex: -1, dataset: { score: 'true' } }, [
            String(right),
            el('span', {}, `/${total}`),
          ]),
          el('p', { class: 'score-message' }, scoreMessage(right, total)),
        ]),
        el('div', { class: 'desktop-actions' }, [
          el('button', { class: 'btn btn-primary', type: 'button', dataset: { action: 'quiz-retake' } }, 'Retake the quiz'),
          el('button', { class: 'btn btn-secondary', type: 'button', dataset: { action: 'home' } }, 'New topic'),
        ]),
      ]),
      el('section', { class: 'block review-col' }, [
        el('h2', { class: 'section-heading', style: { fontSize: '1rem' } }, 'Review'),
        el('div', { class: 'review' }, review),
      ]),
    ]),

    el('div', { class: 'action-bar' }, [
      el('button', { class: 'btn btn-primary', type: 'button', dataset: { action: 'quiz-retake' } }, 'Retake the quiz'),
      el('button', { class: 'btn btn-secondary', type: 'button', dataset: { action: 'home' } }, 'New topic'),
    ]),
  ]);
}

/* ——— chat drawer ——— */

function checkCard(message, messageIndex, lang) {
  const check = message.check;
  const answered = typeof message.checkAnswer === 'number';

  return el('div', { class: 'check-card', ...dirProps(lang) }, [
    el('p', { class: 'check-label' }, 'Quick check'),
    el('p', { class: 'check-question' }, check.question),
    el('div', { class: 'check-options' }, check.options.map((option, optionIndex) => {
      let state = null;
      if (answered) {
        if (optionIndex === check.correctIndex) state = 'correct';
        else if (optionIndex === message.checkAnswer) state = 'wrong';
      }
      return el('button', {
        class: 'check-option',
        type: 'button',
        disabled: answered,
        dataset: {
          action: answered ? undefined : 'check-answer',
          messageIndex: String(messageIndex),
          index: String(optionIndex),
          state: state ?? undefined,
        },
      }, option);
    })),
    answered
      ? el('p', { class: 'check-result', role: 'status' }, [
          message.checkAnswer === check.correctIndex ? 'Correct. ' : 'Not quite. ',
          check.explanation ?? '',
        ])
      : null,
  ]);
}

function renderChatLog(state) {
  const chat = state.chat;
  const anchor = chat.anchor;
  const lang = anchor?.language ?? 'simple_en';

  if (!anchor) {
    return [
      el('div', { class: 'chat-empty' }, [
        el('p', { class: 'chat-empty-title' }, 'Pick a topic first'),
        el(
          'p',
          { class: 'chat-empty-text' },
          'Start a lesson, then ask anything about it. The tutor answers from the lesson — not the whole internet.',
        ),
        el('div', { class: 'suggestions' }, [
          el('button', { class: 'suggestion', type: 'button', dataset: { action: 'chat-close' } }, 'Back to lessons'),
        ]),
      ]),
    ];
  }

  if (!chat.messages.length) {
    return [
      el('div', { class: 'chat-empty', ...dirProps(lang) }, [
        el('p', { class: 'chat-empty-title' }, `Ask about ${anchor.topic}`),
        el(
          'p',
          { class: 'chat-empty-text' },
          'Short answers, one worked example when you are stuck, and a quick check question when it helps.',
        ),
        el('div', { class: 'suggestions' }, [
          el('button', { class: 'suggestion', type: 'button', dataset: { action: 'chat-suggest', text: 'Explain this in simpler words.' } }, 'Simpler words'),
          el('button', { class: 'suggestion', type: 'button', dataset: { action: 'chat-suggest', text: 'Give me another example from village life.' } }, 'Another example'),
          el('button', { class: 'suggestion', type: 'button', dataset: { action: 'chat-suggest', text: 'Why does this matter for my exams?' } }, 'Exam angle'),
        ]),
      ]),
    ];
  }

  const nodes = chat.messages.map((message, index) => {
    if (message.role === 'error') {
      return el('div', { class: 'bubble bubble-error', role: 'status' }, message.text);
    }
    if (message.role === 'tutor') {
      return el('div', { class: 'bubble bubble-tutor', ...dirProps(lang) }, [
        message.text,
        message.check ? checkCard(message, index, lang) : null,
      ]);
    }
    return el('div', { class: 'bubble bubble-user', ...dirProps(lang) }, message.text);
  });

  if (chat.pending) {
    nodes.push(el('div', { class: 'typing', role: 'status' }, [
      el('span', { 'aria-hidden': 'true' }),
      el('span', { 'aria-hidden': 'true' }),
      el('span', { 'aria-hidden': 'true' }),
      el('span', { class: 'sr-only' }, 'Tutor is typing'),
    ]));
  }

  return nodes;
}

export function renderChat(state) {
  const drawer = document.getElementById('chat-drawer');
  const scrim = document.getElementById('chat-scrim');
  const log = document.getElementById('chat-log');
  const toggle = document.getElementById('short-toggle');
  const askBtn = document.querySelector('[data-action="chat-open"]');
  const send = document.getElementById('chat-send');

  if (!drawer || !log) return;

  const open = state.chat.open;
  drawer.dataset.open = open ? 'true' : 'false';
  drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
  if (scrim) {
    scrim.hidden = false;
    scrim.dataset.visible = open ? 'true' : 'false';
  }
  if (askBtn) askBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (toggle) toggle.setAttribute('aria-checked', state.shortMode ? 'true' : 'false');
  if (send) send.disabled = state.chat.pending;

  const anchor = state.chat.anchor;
  const logDir = isRtl(anchor?.language) ? 'rtl' : 'ltr';
  log.setAttribute('dir', logDir);

  const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  log.replaceChildren(...renderChatLog(state));
  if (open && atBottom) log.scrollTop = log.scrollHeight;
}

/* ——— entry ——— */

let lastView = null;

export function renderApp(state) {
  const root = document.getElementById('view-root');
  if (!root) return;

  let view;
  if (state.view === 'lesson') view = renderLesson(state);
  else if (state.view === 'quiz') view = renderQuiz(state);
  else if (state.view === 'score') view = renderScore(state);
  else view = state.mode === 'anything' ? renderHome(state) : renderModePick(state);

  root.replaceChildren(view);
  document.title =
    state.view === 'home' || !state.lesson
      ? 'Ustad — learn anything in a minute'
      : `${state.lesson.topic} · Ustad`;

  if (lastView !== state.view) {
    window.scrollTo({ top: 0, behavior: 'auto' });
    lastView = state.view;
  }
}
