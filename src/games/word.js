import { getDateKey, formatDate } from '../lib/daily.js';
import { loadJSON, removeStoredValue, saveJSON } from '../lib/storage.js';
import {
  MAX_ATTEMPTS,
  WORD_LENGTH,
  createShareText,
  evaluateGuess,
  getDailyWord,
  getWordStatus,
  isAllowedGuess,
} from './word-engine.js';

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ENTERZXCVBNMBACK'];
const WIN_MESSAGES = ['Genius!', 'Magnificent!', 'Impressive!', 'Splendid!', 'Great job!', 'Phew!'];

export function mountWordGame(container) {
  const dateKey = getDateKey();
  const answer = getDailyWord(dateKey);
  const storageKey = `mini-game-:word:${dateKey}`;
  const saved = loadJSON(storageKey, { guesses: [] }) || {};
  const guesses = Array.isArray(saved.guesses)
    ? saved.guesses.filter((guess) => typeof guess === 'string' && /^[A-Z]{5}$/i.test(guess)).slice(0, MAX_ATTEMPTS).map((guess) => guess.toUpperCase())
    : [];
  let current = '';
  let notice = '';
  let status = getWordStatus(guesses, answer);

  container.innerHTML = `
    <section class="game-shell word-shell">
      <div class="game-heading">
        <div>
          <p class="eyebrow">Daily word puzzle</p>
          <h1>Word Rush</h1>
          <p>Find the five-letter word in six tries or fewer.</p>
        </div>
        <button class="button button-quiet" type="button" data-action="reset">Reset</button>
      </div>
      <div class="word-meta">
        <span>${formatDate(dateKey)}</span>
        <span id="word-progress"></span>
      </div>
      <div class="word-board" id="word-board" aria-label="Word guessing board"></div>
      <p class="game-message" id="word-message" aria-live="polite"></p>
      <div class="word-keyboard" id="word-keyboard" aria-label="On-screen keyboard"></div>
      <div class="word-actions">
        <button class="button button-primary" type="button" data-action="share" hidden>Copy result</button>
      </div>
      <details class="how-to">
        <summary>How to play</summary>
        <p>Green means the right letter in the right spot. Yellow means the letter is in the word but in another spot. Gray means it is not in the word.</p>
      </details>
    </section>
  `;

  const board = container.querySelector('#word-board');
  const keyboard = container.querySelector('#word-keyboard');
  const message = container.querySelector('#word-message');
  const progress = container.querySelector('#word-progress');
  const shareButton = container.querySelector('[data-action="share"]');

  function persist() {
    saveJSON(storageKey, { guesses });
  }

  function render() {
    status = getWordStatus(guesses, answer);
    const rows = [];
    for (let row = 0; row < MAX_ATTEMPTS; row += 1) {
      const guess = guesses[row] || (row === guesses.length ? current : '');
      const evaluation = guesses[row] ? evaluateGuess(guess, answer) : [];
      const cells = [];
      for (let col = 0; col < WORD_LENGTH; col += 1) {
        const letter = guess[col] || '';
        cells.push(`<div class="word-cell ${evaluation[col] || ''} ${letter ? 'filled' : ''}" aria-label="${letter || 'Empty'}">${letter}</div>`);
      }
      rows.push(`<div class="word-row">${cells.join('')}</div>`);
    }
    board.innerHTML = rows.join('');

    const letterStates = new Map();
    const priority = { absent: 1, present: 2, correct: 3 };
    guesses.forEach((guess) => {
      evaluateGuess(guess, answer).forEach((result, index) => {
        const letter = guess[index];
        if ((priority[result] || 0) > (priority[letterStates.get(letter)] || 0)) {
          letterStates.set(letter, result);
        }
      });
    });
    keyboard.innerHTML = KEY_ROWS.map((row) => {
      const keys = row === 'ENTERZXCVBNMBACK'
        ? ['ENTER', ...'ZXCVBNM', 'BACK']
        : [...row];
      return `<div class="keyboard-row">${keys.map((key) => {
        const value = key === 'BACK' ? '⌫' : key;
        const state = letterStates.get(key) || '';
        const label = key === 'BACK' ? 'Backspace' : key === 'ENTER' ? 'Enter' : key;
        return `<button type="button" class="key ${state}" data-key="${key}" aria-label="${label}">${value}</button>`;
      }).join('')}</div>`;
    }).join('');

    if (status === 'won' && !notice) notice = WIN_MESSAGES[guesses.length - 1];
    if (status === 'lost' && !notice) notice = `The word was ${answer}.`;
    message.textContent = notice;
    message.className = `game-message ${status === 'won' ? 'success' : status === 'lost' ? 'error' : ''}`;
    progress.textContent = status === 'playing' ? `Attempt ${guesses.length + 1} of ${MAX_ATTEMPTS}` : `${guesses.length} ${guesses.length === 1 ? 'guess' : 'guesses'}`;
    shareButton.hidden = status === 'playing';
  }

  function submit() {
    if (status !== 'playing') return;
    if (current.length !== WORD_LENGTH) {
      notice = 'Add five letters first.';
      render();
      return;
    }
    if (!isAllowedGuess(current)) {
      notice = 'That word is not in this game’s dictionary.';
      render();
      return;
    }
    guesses.push(current);
    current = '';
    notice = '';
    persist();
    render();
  }

  function handleKey(key) {
    if (status !== 'playing') return;
    notice = '';
    if (key === 'ENTER') submit();
    else if (key === 'BACK') current = current.slice(0, -1);
    else if (/^[A-Z]$/.test(key) && current.length < WORD_LENGTH) current += key;
    render();
  }

  function onKeydown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest('button, input, textarea, select') && ['Enter', ' '].includes(event.key)) return;
    if (event.key === 'Enter') handleKey('ENTER');
    else if (event.key === 'Backspace') handleKey('BACK');
    else if (/^[a-zA-Z]$/.test(event.key)) handleKey(event.key.toUpperCase());
    else return;
    event.preventDefault();
  }

  async function onClick(event) {
    const keyButton = event.target.closest('[data-key]');
    if (keyButton) {
      handleKey(keyButton.dataset.key);
      return;
    }
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'reset') {
      if (!window.confirm('Reset today’s Word Rush progress?')) return;
      guesses.length = 0;
      current = '';
      notice = '';
      removeStoredValue(storageKey);
      render();
    }
    if (action === 'share') {
      try {
        await navigator.clipboard.writeText(createShareText(guesses, answer, dateKey));
        notice = 'Result copied to your clipboard.';
      } catch {
        notice = 'Clipboard access is unavailable in this browser.';
      }
      render();
    }
  }

  window.addEventListener('keydown', onKeydown);
  container.addEventListener('click', onClick);
  render();

  return () => {
    window.removeEventListener('keydown', onKeydown);
    container.removeEventListener('click', onClick);
  };
}
