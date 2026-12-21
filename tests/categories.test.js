import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORY_DATA } from '../src/data/categories.js';
import {
  RARITY_TIERS,
  createCategoryRounds,
  findCategoryAnswer,
  getCategoryRank,
  getRarityExamples,
  normalizeAnswer,
  scoreCategoryAnswer,
} from '../src/games/category-engine.js';

test('category data has unique ids, valid tiers, and unambiguous answers', () => {
  assert.equal(new Set(CATEGORY_DATA.map((category) => category.id)).size, CATEGORY_DATA.length);
  for (const category of CATEGORY_DATA) {
    assert.ok(category.answers.length >= 12, category.id);
    const owners = new Map();
    for (let rarity = 1; rarity <= 4; rarity += 1) {
      assert.ok(category.answers.some((entry) => entry.rarity === rarity), `${category.id} tier ${rarity}`);
    }
    for (const entry of category.answers) {
      assert.ok(Number.isInteger(entry.rarity) && entry.rarity >= 1 && entry.rarity <= 4);
      for (const value of [entry.answer, ...(entry.aliases || [])]) {
        const normalized = normalizeAnswer(value);
        assert.ok(normalized.length > 0);
        if (owners.has(normalized)) assert.equal(owners.get(normalized), entry.answer, `${category.id}: ${normalized}`);
        else owners.set(normalized, entry.answer);
      }
    }
  }
});

test('answer normalization ignores articles, punctuation, spacing, and accents', () => {
  assert.equal(normalizeAnswer('  The Göbekli-Tepe! '), 'gobekli tepe');
  assert.equal(normalizeAnswer('An   apple'), 'apple');
  assert.equal(normalizeAnswer(' LEAFY   sea-dragon '), 'leafy sea dragon');
  assert.equal(normalizeAnswer(''), '');
});

test('aliases match and rarity tiers award increasing points', () => {
  const kitchen = CATEGORY_DATA.find((category) => category.id === 'kitchen');
  assert.equal(findCategoryAnswer(kitchen, 'Refrigerator').answer, 'fridge');
  assert.equal(scoreCategoryAnswer(kitchen, 'fridge').points, 100);
  assert.equal(scoreCategoryAnswer(kitchen, 'colander').points, 250);
  assert.equal(scoreCategoryAnswer(kitchen, 'mandoline').points, 500);
  assert.equal(scoreCategoryAnswer(kitchen, 'salamander').points, 1000);
  assert.deepEqual(scoreCategoryAnswer(kitchen, 'television'), { answer: null, tier: null, points: 0 });
  const points = RARITY_TIERS.slice(1).map((tier) => tier.points);
  assert.deepEqual(points, [...points].sort((a, b) => a - b));
});

test('daily category rounds are deterministic and do not repeat categories', () => {
  const first = createCategoryRounds('2026-12-21');
  const second = createCategoryRounds('2026-12-21');
  assert.deepEqual(first, second);
  assert.equal(first.length, 5);
  assert.equal(new Set(first.map((category) => category.id)).size, 5);
  assert.notEqual(first[0], CATEGORY_DATA.find((category) => category.id === first[0].id));
});

test('different seeds produce varied category sets', () => {
  const sets = new Set();
  for (let index = 0; index < 12; index += 1) {
    const rounds = createCategoryRounds(`practice-${index}`);
    sets.add(rounds.map((category) => category.id).join(','));
  }
  assert.ok(sets.size > 1);
});

test('round count validation rejects impossible sets', () => {
  assert.throws(() => createCategoryRounds('test', 0), /Choose between/);
  assert.throws(() => createCategoryRounds('test', CATEGORY_DATA.length + 1), /Choose between/);
});

test('rarity examples include one answer from every tier', () => {
  for (const category of CATEGORY_DATA) {
    const examples = getRarityExamples(category);
    assert.equal(examples.length, 4);
    assert.deepEqual(examples.map((example) => example.rarity), [1, 2, 3, 4]);
    assert.deepEqual(examples.map((example) => example.tier.points), [100, 250, 500, 1000]);
  }
});

test('category ranks cover the full scoring range', () => {
  assert.equal(getCategoryRank(0), 'Warm-up round');
  assert.equal(getCategoryRank(500), 'Curious contender');
  assert.equal(getCategoryRank(1500), 'Sharp spotter');
  assert.equal(getCategoryRank(2500), 'Category expert');
  assert.equal(getCategoryRank(4000), 'Rarity legend');
  assert.equal(getCategoryRank(5000), 'Rarity legend');
});
