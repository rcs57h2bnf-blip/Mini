import { CROSSWORDS } from './data/crosswords.js';
import { mountCategoryGame } from './games/categories.js';
import { mountCrossword } from './games/crossword.js';
import { mountGolfGame } from './games/golf.js';
import { mountWordGame } from './games/word.js';
import { formatDate, getDateKey } from './lib/daily.js';

const app = document.querySelector('#app');
const dateKey = getDateKey();

const CARDS = [
  {
    id: 'word',
    title: 'Word Rush',
    label: 'WORD GAME',
    description: 'Five letters, six tries, and one daily word. How quickly can you crack it?',
    icon: 'W',
    color: 'coral',
    meta: 'Daily challenge',
  },
  {
    id: 'categories',
    title: 'Krillion Categories',
    label: 'CATEGORY GAME',
    description: 'Name something that fits. Safe answers score 100; legendary finds earn 1,000.',
    icon: '?',
    color: 'teal',
    meta: '5 categories · rarity scoring',
  },
  {
    id: 'mini',
    title: 'Mini Crossword',
    label: 'CROSSWORD',
    description: 'A bite-sized grid for a quick break or a warm-up before the bigger puzzles.',
    icon: '4×4',
    color: 'yellow',
    meta: `${CROSSWORDS.mini.entries.length} clues`,
  },
  {
    id: 'midi',
    title: 'Midi Crossword',
    label: 'CROSSWORD',
    description: 'A compact word square with just enough intertwined clues to slow you down.',
    icon: '5×5',
    color: 'purple',
    meta: `${CROSSWORDS.midi.entries.length} clues`,
  },
  {
    id: 'big',
    title: 'Big Crossword',
    label: 'CROSSWORD',
    description: 'Four puzzle zones, more clues, and a proper seat-and-stay-a-while challenge.',
    icon: '10×10',
    color: 'blue',
    meta: `${CROSSWORDS.big.entries.length} clues`,
  },
  {
    id: 'krillion',
    title: 'Krillion Crossword',
    label: 'CROSSWORD',
    description: 'The giant of the collection. Nine zones and 72 clues for dedicated solvers.',
    icon: '14×14',
    color: 'dark',
    meta: `${CROSSWORDS.krillion.entries.length} clues`,
  },
  {
    id: 'golf',
    title: 'Daily Holes',
    label: 'GOLF MINI-GAME',
    description: 'A fresh playable hole every day. Mind the sand, avoid the water, chase par.',
    icon: '⛳',
    color: 'green',
    meta: 'New hole daily',
  },
];

let cleanup = null;

function renderHome() {
  document.title = 'Mini-game- — Daily puzzles & mini-games';
  app.innerHTML = `
    <section class="home-hero">
      <div class="hero-copy">
        <p class="eyebrow light">Your daily arcade</p>
        <h1>Pick a puzzle.<br />Play a little.</h1>
        <p class="hero-description">Word games, rarity-scored categories, crosswords of every size, and a tiny daily golf course. No downloads, no noise—just one more round.</p>
        <div class="hero-actions">
          <a class="button button-accent" href="#golf">Play today’s hole <span aria-hidden="true">→</span></a>
          <a class="button button-ghost" href="#word">Try Word Rush</a>
        </div>
      </div>
      <div class="hero-card">
        <div class="hero-card-top">
          <span class="live-dot"></span>
          <span>Today at Mini-game-</span>
        </div>
        <p class="hero-date">${formatDate(dateKey)}</p>
        <div class="hero-game-row">
          <span class="mini-icon coral">W</span>
          <div><strong>Word Rush</strong><span>A fresh five-letter word</span></div>
          <span class="row-arrow">→</span>
        </div>
        <div class="hero-game-row">
          <span class="mini-icon green">⛳</span>
          <div><strong>Daily Holes</strong><span>A new course under par</span></div>
          <span class="row-arrow">→</span>
        </div>
        <div class="hero-game-row">
          <span class="mini-icon yellow">14×14</span>
          <div><strong>Krillion</strong><span>The big-grid challenge</span></div>
          <span class="row-arrow">→</span>
        </div>
        <a class="hero-card-link" href="#krillion">Take on the giant grid <span aria-hidden="true">↗</span></a>
      </div>
    </section>
    <section class="game-library" aria-labelledby="library-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Choose your challenge</p>
          <h2 id="library-title">Seven ways to play</h2>
        </div>
        <p>Progress saves automatically on this device.</p>
      </div>
      <div class="game-grid">
        ${CARDS.map((card) => `
          <a class="game-card" href="#${card.id}">
            <div class="card-topline">
              <span class="game-icon ${card.color}">${card.icon}</span>
              <span class="card-arrow" aria-hidden="true">↗</span>
            </div>
            <p class="card-label">${card.label}</p>
            <h3>${card.title}</h3>
            <p class="card-description">${card.description}</p>
            <span class="card-meta">${card.meta}</span>
          </a>
        `).join('')}
      </div>
    </section>
  `;
}

function renderRoute() {
  if (cleanup) {
    cleanup();
    cleanup = null;
  }
  const route = window.location.hash.slice(1) || 'home';
  document.querySelectorAll('[data-nav]').forEach((link) => {
    const active = link.dataset.nav === route;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  if (route === 'home') renderHome();
  else if (route === 'word') {
    document.title = 'Word Rush — Mini-game-';
    cleanup = mountWordGame(app);
  } else if (route === 'golf') {
    document.title = 'Daily Holes — Mini-game-';
    cleanup = mountGolfGame(app);
  } else if (route === 'categories') {
    document.title = 'Krillion Categories — Mini-game-';
    cleanup = mountCategoryGame(app);
  } else if (CROSSWORDS[route]) {
    document.title = `${CROSSWORDS[route].name} — Mini-game-`;
    cleanup = mountCrossword(app, CROSSWORDS[route]);
  } else {
    window.location.hash = '#home';
    return;
  }
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', renderRoute);
renderRoute();
