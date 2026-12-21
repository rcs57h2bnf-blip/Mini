import { ALLOWED_GUESSES, WORD_ANSWERS } from '../data/words.js';
import { hashString } from '../lib/daily.js';

export const WORD_LENGTH = 5;
export const MAX_ATTEMPTS = 6;

export function evaluateGuess(guess, answer) {
  const normalizedGuess = guess.toUpperCase();
  const normalizedAnswer = answer.toUpperCase();
  if (normalizedGuess.length !== WORD_LENGTH || normalizedAnswer.length !== WORD_LENGTH) {
    throw new Error('Guesses and answers must contain five letters');
  }
  const result = Array(WORD_LENGTH).fill('absent');
  const remaining = new Map();
  for (let index = 0; index < WORD_LENGTH; index += 1) {
    if (normalizedGuess[index] === normalizedAnswer[index]) {
      result[index] = 'correct';
    } else {
      const letter = normalizedAnswer[index];
      remaining.set(letter, (remaining.get(letter) || 0) + 1);
    }
  }
  for (let index = 0; index < WORD_LENGTH; index += 1) {
    if (result[index] === 'correct') continue;
    const letter = normalizedGuess[index];
    const count = remaining.get(letter) || 0;
    if (count > 0) {
      result[index] = 'present';
      remaining.set(letter, count - 1);
    }
  }
  return result;
}

export function getDailyWord(dateKey) {
  const index = hashString(`word-rush:${dateKey}`) % WORD_ANSWERS.length;
  return WORD_ANSWERS[index].toUpperCase();
}

export function isAllowedGuess(guess) {
  return ALLOWED_GUESSES.has(guess.toLowerCase());
}

export function getWordStatus(guesses, answer) {
  if (guesses.at(-1) === answer) return 'won';
  if (guesses.length >= MAX_ATTEMPTS) return 'lost';
  return 'playing';
}

export function createShareText(guesses, answer, dateKey) {
  const status = getWordStatus(guesses, answer);
  const score = status === 'won' ? guesses.length : 'X';
  const grid = guesses.map((guess) => evaluateGuess(guess, answer).map((result) => ({
    correct: '🟩',
    present: '🟨',
    absent: '⬛',
  })[result]).join('')).join('\n');
  return `Mini-game- Word Rush ${dateKey}\n${score}/${MAX_ATTEMPTS}\n\n${grid}`;
}
