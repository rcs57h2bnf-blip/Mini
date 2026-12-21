import { formatDate, getDateKey } from '../lib/daily.js';
import { loadJSON, saveJSON } from '../lib/storage.js';
import {
  BALL_RADIUS,
  COURSE_PADDING,
  GOLF_HEIGHT,
  GOLF_WIDTH,
  HOLE_RADIUS,
  createDailyHole,
  createGolfFrame,
  getScoreName,
  resetGolfFrame,
  shootBall,
  stepGolfFrame,
} from './golf-engine.js';

function defaultAngle(course) {
  return Math.round(Math.atan2(course.hole.y - course.tee.y, course.hole.x - course.tee.x) * 180 / Math.PI);
}

export function mountGolfGame(container) {
  const dateKey = getDateKey();
  const course = createDailyHole(dateKey);
  const frame = createGolfFrame(course);
  const storageKey = `mini-game-:golf:${dateKey}`;
  const saved = loadJSON(storageKey, { best: null }) || {};
  let best = Number.isInteger(saved.best) && saved.best > 0 ? saved.best : null;
  let angle = defaultAngle(course);
  let power = 55;
  let notice = 'Line up your shot and press Take shot.';
  let animationId = null;
  let previousTime = 0;

  container.innerHTML = `
    <section class="game-shell golf-shell">
      <div class="game-heading">
        <div>
          <p class="eyebrow">A new hole every day</p>
          <h1>Daily Holes</h1>
          <p>A tiny golf course with one very important hole.</p>
        </div>
        <button class="button button-quiet" type="button" data-action="restart">Restart hole</button>
      </div>
      <div class="golf-meta">
        <span>${formatDate(dateKey)}</span>
        <span>Hole ${course.number}</span>
        <span>Par ${course.par}</span>
        <span>Wind ${course.wind >= 0 ? '→' : '←'} ${Math.abs(course.wind).toFixed(2)}</span>
      </div>
      <div class="golf-layout">
        <div class="golf-course-wrap">
          <canvas id="golf-course" width="${GOLF_WIDTH}" height="${GOLF_HEIGHT}" aria-label="Top-down golf hole. Use the angle and power controls, then take a shot."></canvas>
          <p class="canvas-hint">Tip: select a point on the course to aim toward it.</p>
        </div>
        <aside class="golf-panel">
          <div class="scorecard">
            <div><span>Strokes</span><strong id="golf-strokes">0</strong></div>
            <div><span>Penalties</span><strong id="golf-penalties">0</strong></div>
            <div><span>Personal best</span><strong id="golf-best">—</strong></div>
          </div>
          <div class="shot-status" id="golf-status">Ready</div>
          <label class="control-label" for="golf-angle">Angle <output id="angle-output">${angle}°</output></label>
          <input id="golf-angle" data-control="angle" type="range" min="-180" max="180" step="1" value="${angle}" />
          <label class="control-label" for="golf-power">Power <output id="power-output">${power}%</output></label>
          <input id="golf-power" data-control="power" type="range" min="5" max="100" step="1" value="${power}" />
          <button class="button button-primary button-wide" type="button" data-action="shoot">Take shot</button>
          <p class="game-message" id="golf-message" aria-live="polite">${notice}</p>
        </aside>
      </div>
      <details class="how-to">
        <summary>How to play</summary>
        <p>Set the angle and power, then take your shot. Land the ball in the cup in as few strokes as possible. Sand slows the ball, walls bounce it, and water adds a penalty stroke and returns you to the tee.</p>
      </details>
    </section>
  `;

  const canvas = container.querySelector('#golf-course');
  const context = canvas.getContext('2d');
  const message = container.querySelector('#golf-message');
  const statusLabel = container.querySelector('#golf-status');
  const shootButton = container.querySelector('[data-action="shoot"]');
  const angleInput = container.querySelector('#golf-angle');
  const powerInput = container.querySelector('#golf-power');

  function drawRoundedRect(x, y, width, height, radius, fill) {
    const corner = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + corner, y);
    context.lineTo(x + width - corner, y);
    context.quadraticCurveTo(x + width, y, x + width, y + corner);
    context.lineTo(x + width, y + height - corner);
    context.quadraticCurveTo(x + width, y + height, x + width - corner, y + height);
    context.lineTo(x + corner, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - corner);
    context.lineTo(x, y + corner);
    context.quadraticCurveTo(x, y, x + corner, y);
    context.closePath();
    context.fillStyle = fill;
    context.fill();
  }

  function draw() {
    context.clearRect(0, 0, GOLF_WIDTH, GOLF_HEIGHT);
    drawRoundedRect(0, 0, GOLF_WIDTH, GOLF_HEIGHT, 20, '#69a94f');
    for (let x = 0; x < GOLF_WIDTH; x += 80) {
      context.fillStyle = x % 160 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.025)';
      context.fillRect(x, 0, 80, GOLF_HEIGHT);
    }
    context.strokeStyle = 'rgba(255,255,255,0.65)';
    context.lineWidth = 3;
    context.strokeRect(COURSE_PADDING, COURSE_PADDING, GOLF_WIDTH - COURSE_PADDING * 2, GOLF_HEIGHT - COURSE_PADDING * 2);

    course.water.forEach((rect) => {
      drawRoundedRect(rect.x, rect.y, rect.w, rect.h, 12, '#4ca6c8');
      context.strokeStyle = 'rgba(255,255,255,0.35)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(rect.x + 12, rect.y + rect.h * 0.35);
      context.quadraticCurveTo(rect.x + rect.w * 0.5, rect.y + rect.h * 0.25, rect.x + rect.w - 12, rect.y + rect.h * 0.35);
      context.stroke();
    });
    course.sand.forEach((sand) => {
      context.beginPath();
      context.ellipse(sand.x, sand.y, sand.rx, sand.ry, 0, 0, Math.PI * 2);
      context.fillStyle = '#e8d8a6';
      context.fill();
      context.strokeStyle = 'rgba(122,96,45,0.25)';
      context.stroke();
    });
    course.walls.forEach((rect) => {
      drawRoundedRect(rect.x, rect.y, rect.w, rect.h, 5, '#65745f');
      context.fillStyle = 'rgba(255,255,255,0.18)';
      context.fillRect(rect.x + 4, rect.y + 4, Math.max(2, rect.w - 8), 3);
    });

    context.strokeStyle = '#f4f1de';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(course.hole.x, course.hole.y);
    context.lineTo(course.hole.x, course.hole.y - 38);
    context.stroke();
    context.fillStyle = '#ff6b5f';
    context.beginPath();
    context.moveTo(course.hole.x, course.hole.y - 38);
    context.lineTo(course.hole.x + 25, course.hole.y - 30);
    context.lineTo(course.hole.x, course.hole.y - 22);
    context.closePath();
    context.fill();
    context.beginPath();
    context.arc(course.hole.x, course.hole.y, HOLE_RADIUS, 0, Math.PI * 2);
    context.fillStyle = '#17213a';
    context.fill();

    context.fillStyle = 'rgba(255,255,255,0.7)';
    context.fillRect(course.tee.x - 8, course.tee.y + 10, 16, 3);

    if (frame.status === 'ready') {
      const radians = angle * Math.PI / 180;
      const length = 35 + power * 0.75;
      context.save();
      context.setLineDash([8, 7]);
      context.strokeStyle = 'rgba(255,255,255,0.9)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(frame.ball.x, frame.ball.y);
      context.lineTo(frame.ball.x + Math.cos(radians) * length, frame.ball.y + Math.sin(radians) * length);
      context.stroke();
      context.restore();
    }

    context.beginPath();
    context.arc(frame.ball.x + 2, frame.ball.y + 3, BALL_RADIUS, 0, Math.PI * 2);
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.fill();
    context.beginPath();
    context.arc(frame.ball.x, frame.ball.y, BALL_RADIUS, 0, Math.PI * 2);
    context.fillStyle = '#ffffff';
    context.fill();
    context.strokeStyle = '#d8dee9';
    context.lineWidth = 1;
    context.stroke();
  }

  function updatePanel() {
    container.querySelector('#golf-strokes').textContent = frame.strokes;
    container.querySelector('#golf-penalties').textContent = frame.penalties;
    container.querySelector('#golf-best').textContent = best ?? '—';
    container.querySelector('#angle-output').textContent = `${angle}°`;
    container.querySelector('#power-output').textContent = `${power}%`;
    statusLabel.textContent = frame.status === 'moving' ? 'Ball moving…' : frame.status === 'holed' ? getScoreName(frame.strokes, course.par) : 'Ready';
    statusLabel.dataset.status = frame.status;
    shootButton.disabled = frame.status !== 'ready';
    angleInput.disabled = frame.status === 'moving';
    powerInput.disabled = frame.status === 'moving';
    message.textContent = notice;
    message.className = `game-message ${frame.status === 'holed' ? 'success' : ''}`;
  }

  function handleEvent(event) {
    if (!event) return;
    if (event.type === 'water') notice = 'Water hazard! One penalty stroke, back to the tee.';
    if (event.type === 'stopped') notice = 'Ball stopped. Adjust your aim for the next shot.';
    if (event.type === 'holed') {
      const score = getScoreName(frame.strokes, course.par);
      notice = `${score}! Holed in ${frame.strokes} ${frame.strokes === 1 ? 'stroke' : 'strokes'}.`;
      best = best === null ? frame.strokes : Math.min(best, frame.strokes);
      saveJSON(storageKey, { best });
    }
  }

  function animate(time) {
    const dt = previousTime ? Math.min(2, (time - previousTime) / 16.667) : 1;
    previousTime = time;
    let event = null;
    for (let index = 0; index < 2 && frame.status === 'moving'; index += 1) {
      event = stepGolfFrame(frame, dt / 2) || event;
    }
    handleEvent(event);
    draw();
    updatePanel();
    if (frame.status === 'moving') animationId = requestAnimationFrame(animate);
    else {
      animationId = null;
      previousTime = 0;
    }
  }

  function startAnimation() {
    if (animationId !== null) return;
    previousTime = 0;
    animationId = requestAnimationFrame(animate);
  }

  function onInput(event) {
    const control = event.target.dataset.control;
    if (control === 'angle') angle = Number(event.target.value);
    if (control === 'power') power = Number(event.target.value);
    if (!control) return;
    notice = '';
    draw();
    updatePanel();
  }

  function onClick(event) {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'shoot' && shootBall(frame, angle, power)) {
      notice = '';
      updatePanel();
      startAnimation();
    }
    if (action === 'restart') {
      if (animationId !== null) cancelAnimationFrame(animationId);
      animationId = null;
      resetGolfFrame(frame);
      angle = defaultAngle(course);
      angleInput.value = angle;
      notice = 'Hole restarted. Your personal best is still saved.';
      draw();
      updatePanel();
    }
  }

  function onCanvasClick(event) {
    if (frame.status !== 'ready') return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * GOLF_WIDTH / rect.width;
    const y = (event.clientY - rect.top) * GOLF_HEIGHT / rect.height;
    const dx = x - frame.ball.x;
    const dy = y - frame.ball.y;
    if (Math.hypot(dx, dy) < 12) return;
    angle = Math.round(Math.atan2(dy, dx) * 180 / Math.PI);
    power = Math.max(5, Math.min(100, Math.round(Math.hypot(dx, dy) / 4.5)));
    angleInput.value = angle;
    powerInput.value = power;
    notice = 'Aim updated. Press Take shot when you’re ready.';
    draw();
    updatePanel();
  }

  container.addEventListener('input', onInput);
  container.addEventListener('click', onClick);
  canvas.addEventListener('click', onCanvasClick);
  draw();
  updatePanel();

  return () => {
    if (animationId !== null) cancelAnimationFrame(animationId);
    container.removeEventListener('input', onInput);
    container.removeEventListener('click', onClick);
    canvas.removeEventListener('click', onCanvasClick);
  };
}
