import { loadJSON, removeStoredValue, saveJSON } from '../lib/storage.js';
import {
  buildPuzzle,
  countFilledCells,
  getCellEntry,
  isPuzzleComplete,
} from './crossword-engine.js';

export function mountCrossword(container, definition) {
  const puzzle = buildPuzzle(definition);
  const storageKey = `mini-game-:crossword:${definition.id}`;
  const saved = loadJSON(storageKey, { values: [], revealed: [] }) || {};
  const values = Array(puzzle.cells.length).fill('');
  const revealed = new Set();
  if (Array.isArray(saved.values)) {
    saved.values.forEach((value, index) => {
      if (puzzle.cells[index] && typeof value === 'string' && /^[A-Z]$/i.test(value)) {
        values[index] = value.toUpperCase();
      }
    });
  }
  if (Array.isArray(saved.revealed)) {
    saved.revealed.forEach((index) => {
      if (puzzle.cells[index]) {
        revealed.add(index);
        values[index] = puzzle.cells[index].solution;
      }
    });
  }

  const firstCell = puzzle.cells.findIndex(Boolean);
  let activeIndex = firstCell;
  let direction = puzzle.cells[firstCell].across !== null ? 'across' : 'down';
  let activeEntry = getCellEntry(puzzle, activeIndex, direction);
  let notice = '';
  let checked = false;
  let focusChanged = false;
  const totalCells = puzzle.cells.filter(Boolean).length;

  container.innerHTML = `
    <section class="game-shell crossword-shell">
      <div class="game-heading">
        <div>
          <p class="eyebrow">${definition.eyebrow}</p>
          <h1>${definition.name}</h1>
          <p>${definition.description}</p>
        </div>
        <button class="button button-quiet" type="button" data-action="reset">Reset</button>
      </div>
      <div class="crossword-meta">
        <span>${definition.width} × ${definition.height}</span>
        <span>${definition.entries.length} clues</span>
        <span id="crossword-progress"></span>
      </div>
      <div class="crossword-toolbar">
        <button class="button button-primary" type="button" data-action="check">Check puzzle</button>
        <button class="button button-secondary" type="button" data-action="reveal">Reveal letter</button>
      </div>
      <div class="current-clue" id="current-clue" aria-live="polite"></div>
      <p class="game-message" id="crossword-message" aria-live="polite"></p>
      <div class="crossword-layout">
        <div class="crossword-board-wrap">
          <div class="crossword-grid" id="crossword-grid" style="--cols: ${definition.width}" role="grid" aria-label="${definition.name} grid">
            ${puzzle.cells.map((cell, index) => {
              if (!cell) return '<div class="crossword-cell black" aria-hidden="true"></div>';
              return `<div class="crossword-cell" data-cell-wrap="${index}" role="gridcell">
                <span class="cell-number">${cell.number || ''}</span>
                <input data-cell="${index}" value="${values[index]}" maxlength="1" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Row ${cell.row + 1}, column ${cell.col + 1}" />
              </div>`;
            }).join('')}
          </div>
        </div>
        <div class="clue-panel">
          ${['across', 'down'].map((group) => `
            <section class="clue-group">
              <h2>${group === 'across' ? 'Across' : 'Down'}</h2>
              <div class="clue-list">
                ${puzzle.entries.filter((entry) => entry.direction === group).map((entry) => `
                  <button type="button" class="clue-item" data-entry="${entry.id}">
                    <span>${entry.number}</span>${entry.clue}
                  </button>
                `).join('')}
              </div>
            </section>
          `).join('')}
        </div>
      </div>
      <details class="how-to">
        <summary>How to play</summary>
        <p>Select a square or clue to begin. Type to fill letters, use arrow keys to move, and press Enter or select the same square again to switch between across and down.</p>
      </details>
    </section>
  `;

  const grid = container.querySelector('#crossword-grid');
  const message = container.querySelector('#crossword-message');
  const currentClue = container.querySelector('#current-clue');
  const progress = container.querySelector('#crossword-progress');

  function persist() {
    saveJSON(storageKey, {
      values,
      revealed: [...revealed],
      completed: isPuzzleComplete(puzzle, values),
    });
  }

  function focusCell(index) {
    const input = container.querySelector(`[data-cell="${index}"]`);
    input?.focus({ preventScroll: true });
  }

  function renderActive() {
    activeEntry = getCellEntry(puzzle, activeIndex, direction);
    container.querySelectorAll('[data-cell-wrap]').forEach((wrapper) => {
      const index = Number(wrapper.dataset.cellWrap);
      wrapper.classList.toggle('active', index === activeIndex);
      wrapper.classList.toggle('in-entry', Boolean(activeEntry?.cells.includes(index)));
      wrapper.classList.toggle('revealed', revealed.has(index));
      wrapper.classList.remove('correct', 'incorrect');
      if (checked && puzzle.cells[index]) {
        if (values[index] && values[index] !== puzzle.cells[index].solution) wrapper.classList.add('incorrect');
        if (values[index] && values[index] === puzzle.cells[index].solution) wrapper.classList.add('correct');
      }
      const input = wrapper.querySelector('input');
      input.readOnly = revealed.has(index) || isPuzzleComplete(puzzle, values);
    });
    container.querySelectorAll('[data-entry]').forEach((button) => {
      button.classList.toggle('active', Number(button.dataset.entry) === activeEntry?.id);
    });
    currentClue.textContent = activeEntry
      ? `${activeEntry.number} ${activeEntry.direction === 'across' ? 'Across' : 'Down'} — ${activeEntry.clue}`
      : '';
    progress.textContent = `${countFilledCells(puzzle, values)} / ${totalCells} letters`;
    message.textContent = notice;
    message.className = `game-message ${isPuzzleComplete(puzzle, values) ? 'success' : ''}`;
  }

  function render() {
    container.querySelectorAll('[data-cell]').forEach((input) => {
      const index = Number(input.dataset.cell);
      input.value = values[index];
    });
    renderActive();
  }

  function setActive(index, toggle = false) {
    const cell = puzzle.cells[index];
    if (!cell) return;
    if (toggle && cell.across !== null && cell.down !== null) {
      direction = direction === 'across' ? 'down' : 'across';
    } else if (cell[direction] === null) {
      direction = direction === 'across' ? 'down' : 'across';
    }
    activeIndex = index;
    notice = '';
    checked = false;
    renderActive();
  }

  function completeIfReady() {
    if (!isPuzzleComplete(puzzle, values)) return false;
    notice = 'Puzzle complete — beautifully done!';
    persist();
    return true;
  }

  function moveInEntry(step) {
    if (!activeEntry) return;
    const position = activeEntry.cells.indexOf(activeIndex);
    const next = activeEntry.cells[position + step];
    if (next !== undefined) {
      activeIndex = next;
      renderActive();
      focusCell(next);
    }
  }

  function moveByArrow(key) {
    const moves = {
      ArrowLeft: [0, -1, 'across'],
      ArrowRight: [0, 1, 'across'],
      ArrowUp: [-1, 0, 'down'],
      ArrowDown: [1, 0, 'down'],
    };
    const [rowStep, colStep, nextDirection] = moves[key];
    let row = puzzle.cells[activeIndex].row + rowStep;
    let col = puzzle.cells[activeIndex].col + colStep;
    while (row >= 0 && row < puzzle.height && col >= 0 && col < puzzle.width) {
      const index = row * puzzle.width + col;
      if (puzzle.cells[index]) {
        direction = nextDirection;
        setActive(index);
        focusCell(index);
        return;
      }
      row += rowStep;
      col += colStep;
    }
  }

  function onFocusIn(event) {
    const input = event.target.closest('[data-cell]');
    if (!input) return;
    input.select();
    const index = Number(input.dataset.cell);
    if (index !== activeIndex) {
      focusChanged = true;
      setActive(index);
    }
  }

  function onClick(event) {
    const input = event.target.closest('[data-cell]');
    if (input) {
      const index = Number(input.dataset.cell);
      if (focusChanged) focusChanged = false;
      else setActive(index, true);
      input.select();
      return;
    }
    const clueButton = event.target.closest('[data-entry]');
    if (clueButton) {
      const entry = puzzle.entries.find((item) => item.id === Number(clueButton.dataset.entry));
      if (!entry) return;
      direction = entry.direction;
      activeIndex = entry.cells.find((index) => !values[index]) ?? entry.cells[0];
      notice = '';
      checked = false;
      renderActive();
      focusCell(activeIndex);
      return;
    }
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'check') {
      checked = true;
      if (completeIfReady()) {
        renderActive();
        return;
      }
      const wrong = puzzle.cells.reduce((total, cell, index) => total + (cell && values[index] && values[index] !== cell.solution ? 1 : 0), 0);
      notice = wrong
        ? `${wrong} ${wrong === 1 ? 'letter needs' : 'letters need'} another look.`
        : 'Every filled letter is correct. Keep going!';
      renderActive();
    }
    if (action === 'reveal') {
      const cell = puzzle.cells[activeIndex];
      values[activeIndex] = cell.solution;
      revealed.add(activeIndex);
      checked = false;
      notice = `Revealed ${cell.solution}.`;
      completeIfReady();
      persist();
      render();
    }
    if (action === 'reset') {
      if (!window.confirm(`Reset your ${definition.name} progress?`)) return;
      values.fill('');
      revealed.clear();
      activeIndex = firstCell;
      direction = puzzle.cells[firstCell].across !== null ? 'across' : 'down';
      notice = '';
      checked = false;
      removeStoredValue(storageKey);
      render();
      focusCell(activeIndex);
    }
  }

  function onInput(event) {
    const input = event.target.closest('[data-cell]');
    if (!input || input.readOnly) return;
    const index = Number(input.dataset.cell);
    const letters = input.value.replace(/[^a-z]/gi, '').toUpperCase();
    const letter = letters.at(-1) || '';
    input.value = letter;
    values[index] = letter;
    checked = false;
    notice = '';
    persist();
    if (completeIfReady()) {
      renderActive();
      return;
    }
    renderActive();
    if (letter) moveInEntry(1);
  }

  function onKeydown(event) {
    const input = event.target.closest('[data-cell]');
    if (!input) return;
    const index = Number(input.dataset.cell);
    if (event.key.startsWith('Arrow')) {
      event.preventDefault();
      moveByArrow(event.key);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setActive(index, true);
      return;
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      if (input.readOnly) return;
      if (values[index]) {
        values[index] = '';
        input.value = '';
      } else {
        moveInEntry(-1);
        if (activeIndex !== index && !revealed.has(activeIndex)) {
          values[activeIndex] = '';
          const previousInput = container.querySelector(`[data-cell="${activeIndex}"]`);
          if (previousInput) previousInput.value = '';
        }
      }
      checked = false;
      notice = '';
      persist();
      renderActive();
    }
  }

  container.addEventListener('focusin', onFocusIn);
  container.addEventListener('click', onClick);
  container.addEventListener('input', onInput);
  container.addEventListener('keydown', onKeydown);
  render();

  return () => {
    container.removeEventListener('focusin', onFocusIn);
    container.removeEventListener('click', onClick);
    container.removeEventListener('input', onInput);
    container.removeEventListener('keydown', onKeydown);
  };
}
