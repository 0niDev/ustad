import { z } from 'zod';
import { DIFFICULTIES, LANGUAGES, LEVELS, MAX_HISTORY_TURNS } from '../config/constants.js';

const ALNUM_OR_SPACE = /[a-zA-Z0-9\u0600-\u06FF\s]/u;

/** Cheap prompt-injection noise filter: reject topics that are mostly symbols. */
function isNoise(value) {
  const chars = [...value];
  if (chars.length === 0) return true;
  const noisy = chars.filter((c) => !ALNUM_OR_SPACE.test(c)).length;
  return noisy / chars.length > 0.5;
}

export const topicSchema = z
  .string({ error: 'Pick a topic.' })
  .trim()
  .min(2, 'Give me a topic with at least 2 characters.')
  .max(120, 'Keep the topic under 120 characters.')
  .refine((v) => /[a-zA-Z\u0600-\u06FF]/.test(v), 'That topic needs at least one letter.')
  .refine((v) => !isNoise(v), 'That topic looks like noise. Try a real subject.');

export const levelSchema = z.enum(LEVELS, { error: 'Pick a valid level.' });
export const languageSchema = z.enum(LANGUAGES, { error: 'Pick a valid language.' });
export const difficultySchema = z.enum(DIFFICULTIES, { error: 'Pick a valid difficulty.' });

const lessonSectionSchema = z.object({
  heading: z.string().max(120),
  body: z.string().max(1200),
  example: z.string().max(600),
});

/** Loose inbound lesson shape: enough grounding, no need to trust every field. */
export const lessonInputSchema = z
  .object({
    version: z.number().optional(),
    topic: z.string().optional(),
    shortSummary: z.string().max(600).optional(),
    overview: z.string().max(1200).optional(),
    sections: z.array(lessonSectionSchema).min(1).max(8),
    takeaways: z.array(z.string().max(300)).max(5).optional(),
  })
  .optional();

export const lessonBodySchema = z.object({
  topic: topicSchema,
  level: levelSchema,
  language: languageSchema,
});

export const quizBodySchema = z.object({
  topic: topicSchema,
  level: levelSchema,
  language: languageSchema,
  difficulty: difficultySchema.optional(),
  lesson: lessonInputSchema,
});

const turnSchema = z.object({
  role: z.enum(['user', 'tutor']),
  text: z.string().trim().min(1).max(800),
});

export const missedQuestionSchema = z.object({
  question: z.string().trim().min(1).max(300),
  chosenOption: z.string().trim().max(300),
  correctOption: z.string().trim().max(300),
  explanation: z.string().trim().max(600).optional().default(''),
});

export const chatBodySchema = z.object({
  topic: topicSchema,
  level: levelSchema,
  language: languageSchema,
  anchor: z.object({
    shortSummary: z.string().trim().min(1).max(600),
    takeaways: z.array(z.string().trim().max(300)).max(5).default([]),
  }),
  history: z.array(turnSchema).max(MAX_HISTORY_TURNS).default([]),
  question: z.string().trim().min(2, 'Type a question first.').max(500, 'Keep the question under 500 characters.'),
  missedQuestion: missedQuestionSchema.optional(),
});

/** Code Quest AI coach: the student's question plus the level and their current code. */
export const coachBodySchema = z.object({
  title: z.string().trim().max(80),
  task: z.string().trim().max(300),
  story: z.string().trim().max(400).default(''),
  hint: z.string().trim().max(300).default(''),
  starter: z.string().max(600),
  answers: z.array(z.string().max(20)).max(8),
  code: z.string().max(800).default(''),
  failing: z
    .array(z.object({ call: z.string().max(200), expected: z.string().max(100), got: z.string().max(100) }))
    .max(4)
    .default([]),
  question: z.string().trim().min(2, 'Type a question first.').max(300, 'Keep the question under 300 characters.'),
});
