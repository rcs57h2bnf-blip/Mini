function readRun(cells, width, height, start, direction) {
  const indexes = [];
  let row = start.row;
  let col = start.col;
  while (row >= 0 && row < height && col >= 0 && col < width) {
    const index = row * width + col;
    if (!cells[index]) break;
    indexes.push(index);
    if (direction === 'across') col += 1;
    else row += 1;
  }
  return indexes;
}

export function buildPuzzle(definition) {
  const { width, height } = definition;
  const cells = Array(width * height).fill(null);
  const entries = definition.entries.map((entry, id) => ({
    ...entry,
    id,
    answer: entry.answer.toUpperCase(),
    cells: [],
    number: 0,
  }));

  entries.forEach((entry) => {
    if (entry.answer.length < 2 || !/^[A-Z]+$/.test(entry.answer)) {
      throw new Error(`Invalid answer in ${definition.id}`);
    }
    [...entry.answer].forEach((letter, offset) => {
      const row = entry.row + (entry.direction === 'down' ? offset : 0);
      const col = entry.col + (entry.direction === 'across' ? offset : 0);
      if (row < 0 || row >= height || col < 0 || col >= width) {
        throw new Error(`Out-of-bounds entry in ${definition.id}`);
      }
      const index = row * width + col;
      if (cells[index] && cells[index].solution !== letter) {
        throw new Error(`Conflicting intersection in ${definition.id}`);
      }
      if (!cells[index]) {
        cells[index] = { row, col, solution: letter, across: null, down: null, number: null };
      }
    });
  });

  entries.forEach((entry, entryIndex) => {
    [...entry.answer].forEach((letter, offset) => {
      const row = entry.row + (entry.direction === 'down' ? offset : 0);
      const col = entry.col + (entry.direction === 'across' ? offset : 0);
      const index = row * width + col;
      const cell = cells[index];
      if (cell[entry.direction] !== null) {
        throw new Error(`Overlapping ${entry.direction} entries in ${definition.id}`);
      }
      cell[entry.direction] = entryIndex;
      entry.cells.push(index);
    });
  });

  let number = 0;
  const derived = new Map();
  cells.forEach((cell, index) => {
    if (!cell) return;
    const startsAcross = (cell.col === 0 || !cells[index - 1]) && cell.col + 1 < width && cells[index + 1];
    const startsDown = (cell.row === 0 || !cells[index - width]) && cell.row + 1 < height && cells[index + width];
    if (startsAcross || startsDown) {
      number += 1;
      cell.number = number;
    }
    if (startsAcross) {
      const run = readRun(cells, width, height, cell, 'across');
      derived.set(`across:${cell.row}:${cell.col}`, run.map((cellIndex) => cells[cellIndex].solution).join(''));
    }
    if (startsDown) {
      const run = readRun(cells, width, height, cell, 'down');
      derived.set(`down:${cell.row}:${cell.col}`, run.map((cellIndex) => cells[cellIndex].solution).join(''));
    }
    if (cell.across === null && cell.down === null) {
      throw new Error(`Unchecked cell in ${definition.id}`);
    }
  });

  if (derived.size !== entries.length) {
    throw new Error(`Entry count mismatch in ${definition.id}`);
  }

  entries.forEach((entry) => {
    const key = `${entry.direction}:${entry.row}:${entry.col}`;
    if (derived.get(key) !== entry.answer) {
      throw new Error(`Grid mismatch at ${key} in ${definition.id}`);
    }
    entry.number = cells[entry.row * width + entry.col].number;
  });

  entries.sort((a, b) => a.number - b.number || a.direction.localeCompare(b.direction));
  return { ...definition, cells, entries };
}

export function getCellEntry(puzzle, cellIndex, direction) {
  const cell = puzzle.cells[cellIndex];
  if (!cell || cell[direction] === null) return null;
  return puzzle.entries.find((entry) => entry.id === cell[direction]) || null;
}

export function isPuzzleComplete(puzzle, values) {
  return puzzle.cells.every((cell, index) => !cell || values[index] === cell.solution);
}

export function countFilledCells(puzzle, values) {
  return puzzle.cells.reduce((total, cell, index) => total + (cell && values[index] ? 1 : 0), 0);
}
