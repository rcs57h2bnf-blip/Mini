import test from 'node:test';
import assert from 'node:assert/strict';
import { WORD_ANSWERS } from '../src/data/words.js';
import {
  createShareText,
  evaluateGuess,
  getDailyWord,
  getWordStatus,
  isAllowedGuess,
} from '../src/games/word-engine.js';

test('evaluateGuess marks an exact match', () => {
  assert.deepEqual(evaluateGuess('apple', 'APPLE'), Array(5).fill('correct'));
});

test('evaluateGuess handles repeated letters without overcounting', () => {
  assert.deepEqual(evaluateGuess('PPPPP', 'APPLE'), [
    'absent', 'correct', 'correct', 'absent', 'absent',
  ]);
  assert.deepEqual(evaluateGuess('PALPS', 'APPLE'), [
    'present', 'present', 'present', 'present', 'absent',
  ]);
});

test('evaluateGuess rejects invalid lengths', () => {
  assert.throws(() => evaluateGuess('FOUR', 'APPLE'), /five letters/);
  assert.throws(() => evaluateGuess('APPLE', 'LONGER'), /five letters/);
});

test('daily word selection is deterministic and uses the answer list', () => {
  const first = getDailyWord('2026-12-21');
  assert.equal(first, getDailyWord('2026-12-21'));
  assert.ok(WORD_ANSWERS.includes(first.toLowerCase()));
  assert.match(first, /^[A-Z]{5}$/);
});

test('guess validation is case insensitive', () => {
  assert.equal(isAllowedGuess('ApPlE'), true);
  assert.equal(isAllowedGuess('ZZZZZ'), false);
});

test('word status distinguishes playing, won, and lost games', () => {
  assert.equal(getWordStatus(['BEACH'], 'APPLE'), 'playing');
  assert.equal(getWordStatus(['BEACH', 'APPLE'], 'APPLE'), 'won');
  assert.equal(getWordStatus(Array(6).fill('BEACH'), 'APPLE'), 'lost');
});

test('share text contains the score and one emoji row per guess', () => {
  const result = createShareText(['BEACH', 'APPLE'], 'APPLE', '2026-12-21');
  assert.match(result, /2\/6/);
  assert.match(result, /2026-12-21/);
  assert.equal(result.split('\n').filter((line) => /^[🟩🟨⬛]+$/u.test(line)).length, 2);
});
