import test from 'node:test';
import assert from 'node:assert/strict';
import { CROSSWORD_LIST, CROSSWORDS } from '../src/data/crosswords.js';
import {
  buildPuzzle,
  countFilledCells,
  getCellEntry,
  isPuzzleComplete,
} from '../src/games/crossword-engine.js';

const EXPECTED = {
  mini: { cells: 16, entries: 8 },
  midi: { cells: 25, entries: 10 },
  big: { cells: 73, entries: 34 },
  krillion: { cells: 144, entries: 72 },
};

test('all crossword definitions build valid grids', () => {
  for (const definition of CROSSWORD_LIST) {
    const puzzle = buildPuzzle(definition);
    assert.equal(puzzle.cells.filter(Boolean).length, EXPECTED[definition.id].cells);
    assert.equal(puzzle.entries.length, EXPECTED[definition.id].entries);
    for (const entry of puzzle.entries) {
      assert.ok(entry.number > 0);
      assert.equal(entry.cells.length, entry.answer.length);
      entry.cells.forEach((cellIndex, index) => {
        assert.equal(puzzle.cells[cellIndex].solution, entry.answer[index]);
      });
    }
  }
});

test('crossword numbering is sequential', () => {
  for (const definition of CROSSWORD_LIST) {
    const puzzle = buildPuzzle(definition);
    const numbers = puzzle.cells.filter((cell) => cell?.number).map((cell) => cell.number);
    assert.deepEqual(numbers, Array.from({ length: numbers.length }, (_, index) => index + 1));
  }
});

test('conflicting intersections are rejected', () => {
  const definition = structuredClone(CROSSWORDS.mini);
  definition.entries.find((entry) => entry.direction === 'across' && entry.row === 0).answer = 'CART';
  assert.throws(() => buildPuzzle(definition), /Conflicting intersection/);
});

test('out-of-bounds entries are rejected', () => {
  const definition = structuredClone(CROSSWORDS.mini);
  definition.entries.find((entry) => entry.direction === 'across' && entry.row === 0).col = 2;
  assert.throws(() => buildPuzzle(definition), /Out-of-bounds/);
});

test('cell entry lookup respects direction', () => {
  const puzzle = buildPuzzle(CROSSWORDS.mini);
  assert.equal(getCellEntry(puzzle, 0, 'across').answer, 'CARD');
  assert.equal(getCellEntry(puzzle, 0, 'down').answer, 'CARD');
  assert.equal(getCellEntry(puzzle, 1, 'across').answer, 'CARD');
  assert.equal(getCellEntry(puzzle, 1, 'down').answer, 'AREA');
  const big = buildPuzzle(CROSSWORDS.big);
  assert.equal(big.cells[50], null);
  assert.equal(getCellEntry(big, 50, 'across'), null);
  assert.equal(getCellEntry(big, 50, 'down'), null);
});

test('completion and filled-cell counts use white cells only', () => {
  const puzzle = buildPuzzle(CROSSWORDS.mini);
  const values = Array(puzzle.cells.length).fill('');
  assert.equal(countFilledCells(puzzle, values), 0);
  assert.equal(isPuzzleComplete(puzzle, values), false);
  puzzle.cells.forEach((cell, index) => {
    if (cell) values[index] = cell.solution;
  });
  assert.equal(countFilledCells(puzzle, values), 16);
  assert.equal(isPuzzleComplete(puzzle, values), true);
});
