import { CATEGORY_DATA } from '../data/categories.js';
import { createRandom, hashString } from '../lib/daily.js';

export const RARITY_TIERS = [
  null,
  { id: 'common', label: 'Common', points: 100 },
  { id: 'uncommon', label: 'Uncommon', points: 250 },
  { id: 'rare', label: 'Rare', points: 500 },
  { id: 'legendary', label: 'Legendary', points: 1000 },
];

export function normalizeAnswer(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^(a|an|the) /, '');
}

export function findCategoryAnswer(category, guess) {
  const normalized = normalizeAnswer(guess);
  if (!normalized) return null;
  return category.answers.find((entry) => {
    if (normalizeAnswer(entry.answer) === normalized) return true;
    return (entry.aliases || []).some((alias) => normalizeAnswer(alias) === normalized);
  }) || null;
}

export function scoreCategoryAnswer(category, guess) {
  const answer = findCategoryAnswer(category, guess);
  if (!answer) return { answer: null, tier: null, points: 0 };
  const tier = RARITY_TIERS[answer.rarity];
  return { answer, tier, points: tier.points };
}

export function createCategoryRounds(seedKey, count = 5) {
  if (!Number.isInteger(count) || count < 1 || count > CATEGORY_DATA.length) {
    throw new Error(`Choose between 1 and ${CATEGORY_DATA.length} categories`);
  }
  const random = createRandom(hashString(`krillion-categories:${seedKey}`));
  const shuffled = [...CATEGORY_DATA];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
  }
  return shuffled.slice(0, count).map((category) => ({
    ...category,
    answers: category.answers.map((entry) => ({ ...entry, aliases: [...(entry.aliases || [])] })),
  }));
}

export function getRarityExamples(category) {
  return RARITY_TIERS.slice(1).map((tier, index) => {
    const answer = category.answers.find((entry) => entry.rarity === index + 1);
    return answer ? { ...answer, tier } : null;
  }).filter(Boolean);
}

export function getCategoryRank(score) {
  if (score >= 4000) return 'Rarity legend';
  if (score >= 2500) return 'Category expert';
  if (score >= 1500) return 'Sharp spotter';
  if (score >= 500) return 'Curious contender';
  return 'Warm-up round';
}
