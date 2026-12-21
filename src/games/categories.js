import { formatDate, getDateKey } from '../lib/daily.js';
import { loadJSON, saveJSON } from '../lib/storage.js';
import {
  RARITY_TIERS,
  createCategoryRounds,
  getCategoryRank,
  getRarityExamples,
  scoreCategoryAnswer,
} from './category-engine.js';

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  })[character]);
}

function makeResult(category, guess) {
  const { answer, tier, points } = scoreCategoryAnswer(category, guess);
  return {
    categoryId: category.id,
    categoryName: category.name,
    guess,
    answer: answer?.answer || null,
    rarity: answer?.rarity || 0,
    tier: tier?.id || null,
    points,
    skipped: !answer,
  };
}

export function mountCategoryGame(container) {
  const dateKey = getDateKey();
  const dailyStorageKey = `mini-game-:categories:${dateKey}`;
  const bestStorageKey = 'mini-game-:categories:best';
  let mode = 'daily';
  let rounds = createCategoryRounds(dateKey);
  let currentResult = null;
  let draft = '';
  let notice = '';
  const results = [];
  const savedBest = loadJSON(bestStorageKey, { best: 0 }) || {};
  let best = Number.isFinite(savedBest.best) && savedBest.best >= 0 ? savedBest.best : 0;
  let newBest = false;
  const saved = loadJSON(dailyStorageKey, {}) || {};

  if (saved.seedKey === dateKey && Array.isArray(saved.results)) {
    for (let index = 0; index < Math.min(saved.results.length, rounds.length); index += 1) {
      const item = saved.results[index];
      const category = rounds[index];
      if (!item || item.categoryId !== category.id || typeof item.guess !== 'string') break;
      const score = scoreCategoryAnswer(category, item.guess);
      if (!score.answer && item.guess.trim()) break;
      results.push(makeResult(category, item.guess));
    }
  }

  container.innerHTML = `
    <section class="game-shell category-shell">
      <div class="game-heading">
        <div>
          <p class="eyebrow">How rare is your answer?</p>
          <h1>Krillion Categories</h1>
          <p>Name something that fits. The rarer the answer, the bigger the score.</p>
        </div>
        <button class="button button-quiet" type="button" data-action="new-set">New set</button>
      </div>
      <div class="category-meta">
        <span id="category-mode"></span>
        <span>${formatDate(dateKey)}</span>
        <span>One answer per category</span>
      </div>
      <div class="category-layout">
        <div class="category-stage" id="category-stage"></div>
        <aside class="category-sidebar">
          <div class="category-scorecard">
            <div><span>Total score</span><strong id="category-total">0</strong></div>
            <div><span>Personal best</span><strong id="category-best">0</strong></div>
          </div>
          <div class="category-round-label" id="category-round-label"></div>
          <div class="category-progress" id="category-progress" aria-label="Set progress"></div>
          <div class="rarity-guide">
            <h2>Rarity guide</h2>
            ${RARITY_TIERS.slice(1).map((tier) => `
              <div class="rarity-row ${tier.id}">
                <span><i></i>${tier.label}</span>
                <strong>${tier.points.toLocaleString()}</strong>
              </div>
            `).join('')}
          </div>
          <p class="rarity-note">One answer only. Do you play it safe or chase a legendary find?</p>
        </aside>
      </div>
      <details class="how-to">
        <summary>How to play</summary>
        <p>Each set contains five categories. Give one answer per category: common answers earn 100 points, uncommon 250, rare 500, and legendary 1,000. Answers are checked against a curated rarity list with common aliases accepted. Skip a category to see examples from every tier.</p>
      </details>
    </section>
  `;

  const stage = container.querySelector('#category-stage');

  function totalScore() {
    return results.reduce((total, result) => total + result.points, 0);
  }

  function persistDaily() {
    if (mode !== 'daily') return;
    saveJSON(dailyStorageKey, {
      seedKey: dateKey,
      results: results.map((result) => ({ categoryId: result.categoryId, guess: result.guess })),
    });
  }

  function updateBest() {
    const score = totalScore();
    if (results.length === rounds.length && score > best) {
      best = score;
      newBest = true;
      saveJSON(bestStorageKey, { best });
    }
  }

  function renderSidebar() {
    container.querySelector('#category-mode').textContent = mode === 'daily' ? 'Daily set' : 'Practice set';
    container.querySelector('#category-total').textContent = totalScore().toLocaleString();
    container.querySelector('#category-best').textContent = best.toLocaleString();
    const round = Math.min(results.length + (currentResult ? 0 : 1), rounds.length);
    container.querySelector('#category-round-label').textContent = `Category ${round} of ${rounds.length}`;
    container.querySelector('#category-progress').innerHTML = rounds.map((category, index) => {
      const complete = index < results.length;
      const current = !currentResult && index === results.length && results.length < rounds.length;
      return `<span class="${complete ? 'complete' : current ? 'current' : ''}" title="${escapeHTML(category.name)}"></span>`;
    }).join('');
  }

  function questionMarkup(category) {
    return `
      <div class="category-card category-question">
        <p class="eyebrow">Category ${results.length + 1} of ${rounds.length}</p>
        <h2>${escapeHTML(category.name)}</h2>
        <p class="category-prompt">${escapeHTML(category.prompt)}</p>
        <form data-category-form>
          <label for="category-answer">Your answer</label>
          <div class="category-answer-row">
            <input id="category-answer" name="answer" type="text" value="${escapeHTML(draft)}" maxlength="80" autocomplete="off" placeholder="Type what fits…" required />
            <button class="button button-primary" type="submit">Lock answer</button>
          </div>
        </form>
        <button class="button button-quiet category-skip" type="button" data-action="skip">Skip category</button>
        <p class="game-message category-message" role="status">${escapeHTML(notice)}</p>
      </div>
    `;
  }

  function feedbackMarkup(result) {
    const category = rounds.find((round) => round.id === result.categoryId);
    const tier = RARITY_TIERS[result.rarity];
    const examples = getRarityExamples(category);
    const last = results.length === rounds.length;
    return `
      <div class="category-card category-feedback ${result.tier || 'skipped'}" aria-live="polite">
        <p class="eyebrow">${result.skipped ? 'Category skipped' : 'Answer locked'}</p>
        <div class="answer-award">
          <strong>${result.points ? '+' : ''}${result.points.toLocaleString()}</strong>
          <span>${tier?.label || 'No points'}</span>
        </div>
        <h2>${result.skipped ? escapeHTML(category.name) : escapeHTML(result.answer)}</h2>
        <p class="category-prompt">${result.skipped
          ? 'No points this time, but every tier is revealed below.'
          : result.rarity === 4
            ? 'A legendary find—the top rarity tier!'
            : `${tier.label} answer. Rarer possibilities earn even more.`}</p>
        <div class="answer-examples">
          <h3>Answers from every tier</h3>
          <div>${examples.map((example) => `
            <span class="example-chip ${example.tier.id}">
              <strong>${escapeHTML(example.answer)}</strong>
              <small>${example.tier.label} · ${example.tier.points.toLocaleString()}</small>
            </span>
          `).join('')}</div>
        </div>
        <button class="button button-primary" type="button" data-action="next">${last ? 'See final score' : 'Next category'} <span aria-hidden="true">→</span></button>
      </div>
    `;
  }

  function finalMarkup() {
    const score = totalScore();
    return `
      <div class="category-card category-final" aria-live="polite">
        <p class="eyebrow">Set complete</p>
        <div class="final-score">${score.toLocaleString()}<span>points</span></div>
        <h2>${getCategoryRank(score)}</h2>
        <p class="category-prompt">${newBest ? 'That is your new personal best.' : `Your personal best is ${best.toLocaleString()} points.`}</p>
        <div class="category-review">
          ${results.map((result) => `
            <div class="review-row">
              <div><strong>${escapeHTML(result.categoryName)}</strong><span>${result.skipped ? 'Skipped' : `You said “${escapeHTML(result.guess)}”`}</span></div>
              <strong class="${result.tier || 'skipped'}">${result.points ? '+' : ''}${result.points.toLocaleString()}</strong>
            </div>
          `).join('')}
        </div>
        <button class="button button-primary" type="button" data-action="new-set">Play a new set <span aria-hidden="true">→</span></button>
      </div>
    `;
  }

  function render() {
    renderSidebar();
    if (currentResult) stage.innerHTML = feedbackMarkup(currentResult);
    else if (results.length >= rounds.length) stage.innerHTML = finalMarkup();
    else stage.innerHTML = questionMarkup(rounds[results.length]);
  }

  function focusAnswer() {
    const input = container.querySelector('#category-answer');
    if (!input) return;
    input.focus({ preventScroll: true });
    input.setSelectionRange(input.value.length, input.value.length);
  }

  function award(guess) {
    const category = rounds[results.length];
    const result = makeResult(category, guess);
    results.push(result);
    currentResult = result;
    draft = '';
    notice = '';
    persistDaily();
    updateBest();
    render();
  }

  function startNewSet() {
    if (results.length > 0 && results.length < rounds.length && !window.confirm('Start a new set and leave this one behind?')) return;
    mode = 'practice';
    rounds = createCategoryRounds(`${dateKey}:practice:${Date.now()}`);
    results.length = 0;
    currentResult = null;
    newBest = false;
    draft = '';
    notice = '';
    render();
    focusAnswer();
  }

  function onSubmit(event) {
    if (!event.target.matches('[data-category-form]')) return;
    event.preventDefault();
    const guess = String(new FormData(event.target).get('answer') || '').trim();
    draft = guess;
    if (!guess) {
      notice = 'Type an answer or skip this category.';
      render();
      focusAnswer();
      return;
    }
    const category = rounds[results.length];
    const score = scoreCategoryAnswer(category, guess);
    if (!score.answer) {
      notice = 'That answer is not in this set’s curated list. Try another answer or skip to see examples.';
      render();
      focusAnswer();
      return;
    }
    award(guess);
  }

  function onClick(event) {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'skip' && !currentResult && results.length < rounds.length) award('');
    if (action === 'next' && currentResult) {
      currentResult = null;
      notice = '';
      render();
      if (results.length < rounds.length) focusAnswer();
    }
    if (action === 'new-set') startNewSet();
  }

  function onInput(event) {
    if (event.target.id !== 'category-answer') return;
    draft = event.target.value;
    if (notice) {
      notice = '';
      const message = container.querySelector('.category-message');
      if (message) message.textContent = '';
    }
  }

  container.addEventListener('submit', onSubmit);
  container.addEventListener('click', onClick);
  container.addEventListener('input', onInput);
  updateBest();
  render();

  return () => {
    container.removeEventListener('submit', onSubmit);
    container.removeEventListener('click', onClick);
    container.removeEventListener('input', onInput);
  };
}
