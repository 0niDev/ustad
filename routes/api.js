import { Router } from 'express';
import { config } from '../config/env.js';
import { defaultDifficulty } from '../config/constants.js';
import { PRESETS } from '../data/presets.js';
import { validateBody } from '../lib/validate.js';
import { lessonBodySchema, quizBodySchema, chatBodySchema, coachBodySchema } from '../schemas/zod.js';
import { ok } from '../lib/respond.js';
import { upstream } from '../lib/errors.js';
import * as cache from '../lib/cache.js';
import * as ratelimit from '../lib/ratelimit.js';
import { demoLesson, demoQuiz, demoChat } from '../services/demoFixtures.js';
import { safetyGuard } from '../services/safety.js';
import { askCoach } from '../services/coach.js';

export const apiRoutes = Router();

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, config.isTest ? 0 : ms));

apiRoutes.get('/health', (_req, res) => {
  const daily = ratelimit.dailySnapshot();
  ok(res, {
    status: 'up',
    uptime: Math.round(process.uptime()),
    cacheSize: cache.stats().size,
    dailyUsed: daily.used,
    dailyCap: daily.cap,
    demoMode: config.demoMode,
  });
});

apiRoutes.get('/presets', (_req, res) => {
  ok(res, { presets: PRESETS });
});

apiRoutes.post(
  '/lesson',
  validateBody(lessonBodySchema),
  safetyGuard((b) => ({ kind: 'topic', text: b.topic, level: b.level })),
  async (req, res, next) => {
  try {
    const started = Date.now();
    await pause(420);
    const lesson = demoLesson(req.body);
    ok(res, lesson, { cached: false, ms: Date.now() - started, demo: true });
  } catch (err) {
    next(err);
  }
});

apiRoutes.post(
  '/quiz',
  validateBody(quizBodySchema),
  safetyGuard((b) => ({ kind: 'topic', text: b.topic, level: b.level })),
  async (req, res, next) => {
  try {
    const { topic, level, language, difficulty } = req.body;
    const started = Date.now();
    await pause(520);

    const lesson = req.body.lesson?.sections?.length
      ? req.body.lesson
      : demoLesson({ topic, level, language });

    const quiz = demoQuiz({
      topic,
      difficulty: difficulty ?? defaultDifficulty(level),
      lesson,
    });

    ok(res, quiz, { cached: false, ms: Date.now() - started, demo: true });
  } catch (err) {
    next(err);
  }
});

apiRoutes.post(
  '/chat',
  validateBody(chatBodySchema),
  safetyGuard((b) => ({ kind: 'question', text: b.question, topic: b.topic, level: b.level })),
  async (req, res, next) => {
  try {
    const started = Date.now();
    await pause(600);
    const reply = demoChat(req.body);
    ok(res, reply, { cached: false, ms: Date.now() - started, demo: true });
  } catch (err) {
    next(err);
  }
});

apiRoutes.post(
  '/coach',
  validateBody(coachBodySchema),
  safetyGuard((b) => ({ kind: 'question', text: b.question, topic: `Code Quest: ${b.title}`, level: 'beginner coding' })),
  async (req, res, next) => {
    try {
      const started = Date.now();
      const answer = await askCoach(req.body);
      ok(res, { answer }, { ms: Date.now() - started });
    } catch (err) {
      next(upstream(err));
    }
  },
);
