import { createHash } from 'node:crypto';

const sha1 = (input) => createHash('sha1').update(input).digest('hex');

const norm = (topic) => String(topic ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

export function lessonKey({ topic, level, language }) {
  return sha1(`${norm(topic)}|${level}|${language}`);
}

export function quizKey({ topic, level, language, difficulty }) {
  return sha1(`${norm(topic)}|${level}|${language}|${difficulty}`);
}

export const normalizeTopic = norm;
