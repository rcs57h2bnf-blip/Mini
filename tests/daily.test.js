import test from 'node:test';
import assert from 'node:assert/strict';
import { createRandom, getDateKey, getDayNumber, hashString } from '../src/lib/daily.js';

test('date keys use a stable local calendar date', () => {
  assert.equal(getDateKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(getDateKey(new Date(2026, 11, 21, 0, 1)), '2026-12-21');
});

test('day numbers handle leap years without DST drift', () => {
  assert.equal(getDayNumber('2024-12-31'), 366);
  assert.equal(getDayNumber('2026-12-21'), 355);
  assert.equal(getDayNumber('2026-01-01'), 1);
});

test('hashing and seeded random values are repeatable', () => {
  assert.equal(hashString('mini-game-'), hashString('mini-game-'));
  assert.notEqual(hashString('mini-game-'), hashString('mini-game'));
  const first = createRandom(12345);
  const second = createRandom(12345);
  for (let index = 0; index < 20; index += 1) {
    const value = first();
    assert.equal(value, second());
    assert.ok(value >= 0 && value < 1);
  }
});
