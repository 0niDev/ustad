export const LEVELS = ['middle', 'matric', 'fsc', 'intro_cs'];
export const LANGUAGES = ['simple_en', 'urdu', 'roman_urdu'];
export const DIFFICULTIES = ['easy', 'medium', 'hard'];

export const LEVEL_LABELS = {
  middle: 'Middle school',
  matric: 'Matric',
  fsc: 'FSc / Inter',
  intro_cs: 'University',
};

export const LANGUAGE_LABELS = {
  simple_en: 'Simple English',
  urdu: 'اردو',
  roman_urdu: 'Roman Urdu',
};

/** Difficulty a student gets when they don't pick one. */
export function defaultDifficulty(level) {
  return level === 'fsc' || level === 'intro_cs' ? 'medium' : 'easy';
}

export const MAX_HISTORY_TURNS = 6;
