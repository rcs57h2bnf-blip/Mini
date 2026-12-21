import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BALL_RADIUS,
  COURSE_PADDING,
  createDailyHole,
  createGolfFrame,
  getScoreName,
  resetGolfFrame,
  shootBall,
  stepGolfFrame,
} from '../src/games/golf-engine.js';

function course(overrides = {}) {
  return {
    dateKey: '2026-12-21',
    number: 355,
    par: 3,
    tee: { x: 50, y: 50 },
    hole: { x: 600, y: 300 },
    sand: [],
    water: [],
    walls: [],
    wind: 0,
    ...overrides,
  };
}

test('daily holes are deterministic and vary across dates', () => {
  assert.deepEqual(createDailyHole('2026-12-21'), createDailyHole('2026-12-21'));
  const layouts = new Set();
  for (let day = 1; day <= 14; day += 1) {
    const dateKey = `2026-12-${String(day).padStart(2, '0')}`;
    const daily = createDailyHole(dateKey);
    layouts.add(JSON.stringify(daily));
    assert.ok(daily.tee.x > 0 && daily.tee.x < 640);
    assert.ok(daily.tee.y > 0 && daily.tee.y < 360);
    assert.ok(daily.hole.x > 0 && daily.hole.x < 640);
    assert.ok(daily.hole.y > 0 && daily.hole.y < 360);
    assert.ok(daily.par >= 2 && daily.par <= 4);
  }
  assert.ok(layouts.size > 1);
});

test('shooting consumes one stroke and prevents a second shot while moving', () => {
  const frame = createGolfFrame(course());
  assert.equal(shootBall(frame, 0, 50), true);
  assert.equal(frame.strokes, 1);
  assert.equal(frame.status, 'moving');
  assert.equal(shootBall(frame, 0, 50), false);
  assert.equal(frame.strokes, 1);
});

test('a slow ball near the cup is holed', () => {
  const frame = createGolfFrame(course({ hole: { x: 100, y: 50 } }));
  frame.ball = { x: 95, y: 50, vx: 2, vy: 0 };
  frame.strokes = 1;
  frame.status = 'moving';
  assert.deepEqual(stepGolfFrame(frame), { type: 'holed' });
  assert.equal(frame.status, 'holed');
  assert.deepEqual(frame.ball, { x: 100, y: 50, vx: 0, vy: 0 });
});

test('water adds a penalty and returns the ball to the tee', () => {
  const frame = createGolfFrame(course({ water: [{ x: 90, y: 40, w: 20, h: 20 }] }));
  frame.ball = { x: 95, y: 50, vx: 2, vy: 0 };
  frame.strokes = 1;
  frame.status = 'moving';
  assert.deepEqual(stepGolfFrame(frame), { type: 'water' });
  assert.equal(frame.penalties, 1);
  assert.equal(frame.strokes, 2);
  assert.equal(frame.status, 'ready');
  assert.equal(frame.ball.x, frame.course.tee.x);
  assert.equal(frame.ball.y, frame.course.tee.y);
});

test('sand slows the ball more than fairway grass', () => {
  const fairway = createGolfFrame(course());
  const sand = createGolfFrame(course({ sand: [{ x: 110, y: 50, rx: 30, ry: 30 }] }));
  for (const frame of [fairway, sand]) {
    frame.ball = { x: 100, y: 50, vx: 10, vy: 0 };
    frame.status = 'moving';
    stepGolfFrame(frame);
  }
  assert.ok(Math.abs(sand.ball.vx) < Math.abs(fairway.ball.vx));
});

test('outer walls bounce the ball back into the course', () => {
  const frame = createGolfFrame(course());
  frame.ball = { x: COURSE_PADDING + BALL_RADIUS + 1, y: 100, vx: -5, vy: 0 };
  frame.status = 'moving';
  assert.deepEqual(stepGolfFrame(frame), { type: 'wall' });
  assert.ok(frame.ball.vx > 0);
  assert.equal(frame.ball.x, COURSE_PADDING + BALL_RADIUS);
});

test('a slowing ball stops and becomes ready for another shot', () => {
  const frame = createGolfFrame(course());
  frame.ball = { x: 100, y: 100, vx: 0.1, vy: 0 };
  frame.status = 'moving';
  assert.deepEqual(stepGolfFrame(frame), { type: 'stopped' });
  assert.equal(frame.status, 'ready');
  assert.equal(frame.ball.vx, 0);
});

test('reset restores strokes, penalties, position, and status', () => {
  const frame = createGolfFrame(course());
  frame.strokes = 4;
  frame.penalties = 1;
  frame.status = 'holed';
  frame.ball.x = 200;
  resetGolfFrame(frame);
  assert.equal(frame.strokes, 0);
  assert.equal(frame.penalties, 0);
  assert.equal(frame.status, 'ready');
  assert.equal(frame.ball.x, frame.course.tee.x);
});

test('score names cover under-par and over-par results', () => {
  assert.equal(getScoreName(1, 3), 'Eagle');
  assert.equal(getScoreName(2, 3), 'Birdie');
  assert.equal(getScoreName(3, 3), 'Par');
  assert.equal(getScoreName(4, 3), 'Bogey');
  assert.equal(getScoreName(5, 3), 'Double bogey');
  assert.equal(getScoreName(7, 3), '+4');
});
