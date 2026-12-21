const SQUARES = {
  card: {
    words: ['CARD', 'AREA', 'REAR', 'DART'],
    clues: ['ID, credit, or business one', 'Length times width', 'Back side', 'Move suddenly'],
  },
  heart: {
    words: ['HEART', 'EMBER', 'ABUSE', 'RESIN', 'TREND'],
    clues: ['Organ that pumps blood', 'Glowing piece of coal', 'Mistreat', 'Sticky plant substance', 'General direction'],
  },
  acid: {
    words: ['ACID', 'CODE', 'IDEA', 'DEAD'],
    clues: ['Lemon juice, chemically', 'Program instructions', 'Thought', 'No longer alive'],
  },
  atom: {
    words: ['ATOM', 'TAPE', 'OPEN', 'MENU'],
    clues: ['Smallest unit of an element', 'Sticky roll', 'Not closed', 'List of dishes'],
  },
  baby: {
    words: ['BABY', 'AREA', 'BEAR', 'YARD'],
    clues: ['Infant', 'Region', 'Large mammal; or endure', 'Garden enclosure'],
  },
  aged: {
    words: ['AGED', 'GEAR', 'EASE', 'DREW'],
    clues: ['Grew older', 'Equipment; or a toothed wheel', 'Make less severe', 'Sketched, in the past'],
  },
  also: {
    words: ['ALSO', 'LEAN', 'SAIL', 'ONLY'],
    clues: ['In addition', 'Tilt; or thin', 'Canvas on a mast', 'Just'],
  },
  atomAlt: {
    words: ['ATOM', 'TIRE', 'ORAL', 'MELT'],
    clues: ['Small particle', 'Wheel covering; or grow weary', 'Spoken', 'Turn from solid to liquid'],
  },
  back: {
    words: ['BACK', 'ABLE', 'CLIP', 'KEPT'],
    clues: ['Reverse side', 'Capable', 'Paper fastener', 'Held onto'],
  },
  ball: {
    words: ['BALL', 'AREA', 'LEAD', 'LADY'],
    clues: ['Round object used in play', 'Two-dimensional extent', 'Front position; or a soft metal', 'Gentlewoman'],
  },
  band: {
    words: ['BAND', 'AREA', 'NEAR', 'DARK'],
    clues: ['Strip or group', 'Zone', 'Close to', 'Absent of light'],
  },
  bath: {
    words: ['BATH', 'AREA', 'TEAR', 'HARD'],
    clues: ['Soak in a tub', 'Neighborhood', 'Rip; or a drop from the eye', 'Not soft'],
  },
  areaReal: {
    words: ['AREA', 'REAL', 'EARL', 'ALLY'],
    clues: ['Region', 'Genuine', 'Noble rank', 'Friend or supporter'],
  },
  dark: {
    words: ['DARK', 'AREA', 'REAR', 'KART'],
    clues: ['Not light', 'Field of study', 'Raise, as a child', 'Small racing car'],
  },
};

function addSquare(entries, row, col, square) {
  square.words.forEach((word, index) => {
    entries.push({ direction: 'across', row: row + index, col, answer: word, clue: square.clues[index] });
    entries.push({ direction: 'down', row, col: col + index, answer: word, clue: square.clues[index] });
  });
}

function makePuzzle(id, name, eyebrow, description, width, height, blocks) {
  const entries = [];
  blocks.forEach((block) => addSquare(entries, block.row, block.col, SQUARES[block.square]));
  return { id, name, eyebrow, description, width, height, entries };
}

const mini = makePuzzle(
  'mini',
  'Mini Crossword',
  'A quick warm-up',
  'Four across, four down, and no time to overthink.',
  4,
  4,
  [{ row: 0, col: 0, square: 'card' }],
);

const midi = makePuzzle(
  'midi',
  'Midi Crossword',
  'A little more thinking',
  'A compact five-by-five grid with ten intertwined clues.',
  5,
  5,
  [{ row: 0, col: 0, square: 'heart' }],
);

const big = makePuzzle(
  'big',
  'Big Crossword',
  'Settle in',
  'Four puzzle zones and 34 clues across a ten-by-ten grid.',
  10,
  10,
  [
    { row: 0, col: 0, square: 'heart' },
    { row: 0, col: 6, square: 'acid' },
    { row: 6, col: 0, square: 'atom' },
    { row: 6, col: 6, square: 'baby' },
  ],
);

const krillion = makePuzzle(
  'krillion',
  'Krillion Crossword',
  'The giant challenge',
  'Nine puzzle zones, 72 clues, and one very large grid.',
  14,
  14,
  [
    { row: 0, col: 0, square: 'aged' },
    { row: 0, col: 5, square: 'also' },
    { row: 0, col: 10, square: 'atomAlt' },
    { row: 5, col: 0, square: 'back' },
    { row: 5, col: 5, square: 'ball' },
    { row: 5, col: 10, square: 'band' },
    { row: 10, col: 0, square: 'bath' },
    { row: 10, col: 5, square: 'areaReal' },
    { row: 10, col: 10, square: 'dark' },
  ],
);

export const CROSSWORDS = { mini, midi, big, krillion };
export const CROSSWORD_LIST = [mini, midi, big, krillion];
