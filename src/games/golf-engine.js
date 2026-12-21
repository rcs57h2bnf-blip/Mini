import { createRandom, getDayNumber, hashString } from '../lib/daily.js';

export const GOLF_WIDTH = 640;
export const GOLF_HEIGHT = 360;
export const BALL_RADIUS = 7;
export const HOLE_RADIUS = 11;
export const COURSE_PADDING = 18;

const TEMPLATES = [
  {
    par: 3,
    tee: { x: 64, y: 180 },
    hole: { x: 556, y: 180 },
    sand: [{ x: 320, y: 180, rx: 65, ry: 42 }],
    water: [],
    walls: [],
  },
  {
    par: 3,
    tee: { x: 64, y: 290 },
    hole: { x: 560, y: 70 },
    sand: [{ x: 480, y: 90, rx: 55, ry: 35 }],
    water: [{ x: 270, y: 150, w: 72, h: 210 }],
    walls: [],
  },
  {
    par: 4,
    tee: { x: 60, y: 180 },
    hole: { x: 575, y: 180 },
    sand: [{ x: 480, y: 180, rx: 50, ry: 70 }],
    water: [{ x: 250, y: 80, w: 70, h: 200 }],
    walls: [{ x: 400, y: 20, w: 22, h: 130 }],
  },
  {
    par: 2,
    tee: { x: 70, y: 80 },
    hole: { x: 550, y: 280 },
    sand: [{ x: 300, y: 180, rx: 70, ry: 45 }],
    water: [],
    walls: [{ x: 380, y: 80, w: 22, h: 140 }],
  },
  {
    par: 3,
    tee: { x: 65, y: 300 },
    hole: { x: 565, y: 60 },
    sand: [{ x: 470, y: 80, rx: 60, ry: 35 }],
    water: [],
    walls: [{ x: 280, y: 170, w: 190, h: 22 }],
  },
  {
    par: 4,
    tee: { x: 60, y: 60 },
    hole: { x: 570, y: 300 },
    sand: [{ x: 460, y: 260, rx: 65, ry: 40 }],
    water: [{ x: 250, y: 180, w: 90, h: 180 }],
    walls: [{ x: 390, y: 40, w: 22, h: 130 }],
  },
];

function mirrorPoint(point, mirrorX, mirrorY) {
  return {
    x: mirrorX ? GOLF_WIDTH - point.x : point.x,
    y: mirrorY ? GOLF_HEIGHT - point.y : point.y,
  };
}

function mirrorRect(rect, mirrorX, mirrorY) {
  return {
    ...rect,
    x: mirrorX ? GOLF_WIDTH - rect.x - rect.w : rect.x,
    y: mirrorY ? GOLF_HEIGHT - rect.y - rect.h : rect.y,
  };
}

export function createDailyHole(dateKey) {
  const seed = hashString(`daily-holes:${dateKey}`);
  const random = createRandom(seed);
  const template = TEMPLATES[seed % TEMPLATES.length];
  const mirrorX = Boolean(seed & 1024);
  const mirrorY = Boolean(seed & 2048);
  return {
    dateKey,
    number: getDayNumber(dateKey),
    par: template.par,
    tee: mirrorPoint(template.tee, mirrorX, mirrorY),
    hole: mirrorPoint(template.hole, mirrorX, mirrorY),
    sand: template.sand.map((sand) => ({ ...mirrorPoint(sand, mirrorX, mirrorY), rx: sand.rx, ry: sand.ry })),
    water: template.water.map((rect) => mirrorRect(rect, mirrorX, mirrorY)),
    walls: template.walls.map((rect) => mirrorRect(rect, mirrorX, mirrorY)),
    wind: Number(((random() - 0.5) * 1.4).toFixed(2)),
  };
}

export function createGolfFrame(course) {
  return {
    course,
    ball: { x: course.tee.x, y: course.tee.y, vx: 0, vy: 0 },
    strokes: 0,
    penalties: 0,
    status: 'ready',
  };
}

export function resetGolfFrame(frame) {
  frame.ball = { x: frame.course.tee.x, y: frame.course.tee.y, vx: 0, vy: 0 };
  frame.strokes = 0;
  frame.penalties = 0;
  frame.status = 'ready';
}

export function shootBall(frame, angleDegrees, power) {
  if (frame.status !== 'ready') return false;
  const angle = angleDegrees * Math.PI / 180;
  const speed = 2 + Math.max(0, Math.min(100, power)) * 0.11;
  frame.ball.vx = Math.cos(angle) * speed + frame.course.wind * (power / 100);
  frame.ball.vy = Math.sin(angle) * speed;
  frame.strokes += 1;
  frame.status = 'moving';
  return true;
}

export function isPointInSand(course, x, y) {
  return course.sand.some((sand) => {
    const dx = (x - sand.x) / sand.rx;
    const dy = (y - sand.y) / sand.ry;
    return dx * dx + dy * dy <= 1;
  });
}

export function isPointInWater(course, x, y) {
  return course.water.some((rect) => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h);
}

function collideWithRect(ball, rect) {
  const nearestX = Math.max(rect.x, Math.min(ball.x, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(ball.y, rect.y + rect.h));
  let dx = ball.x - nearestX;
  let dy = ball.y - nearestY;
  const distanceSquared = dx * dx + dy * dy;
  if (distanceSquared >= BALL_RADIUS * BALL_RADIUS) return false;
  let nx;
  let ny;
  if (distanceSquared === 0) {
    const distances = [
      { value: Math.abs(ball.x - rect.x), nx: -1, ny: 0, x: rect.x - BALL_RADIUS, y: ball.y },
      { value: Math.abs(rect.x + rect.w - ball.x), nx: 1, ny: 0, x: rect.x + rect.w + BALL_RADIUS, y: ball.y },
      { value: Math.abs(ball.y - rect.y), nx: 0, ny: -1, x: ball.x, y: rect.y - BALL_RADIUS },
      { value: Math.abs(rect.y + rect.h - ball.y), nx: 0, ny: 1, x: ball.x, y: rect.y + rect.h + BALL_RADIUS },
    ];
    distances.sort((a, b) => a.value - b.value);
    const side = distances[0];
    nx = side.nx;
    ny = side.ny;
    ball.x = side.x;
    ball.y = side.y;
  } else {
    const distance = Math.sqrt(distanceSquared);
    nx = dx / distance;
    ny = dy / distance;
    ball.x = nearestX + nx * BALL_RADIUS;
    ball.y = nearestY + ny * BALL_RADIUS;
  }
  const dot = ball.vx * nx + ball.vy * ny;
  if (dot < 0) {
    ball.vx -= 1.72 * dot * nx;
    ball.vy -= 1.72 * dot * ny;
  }
  return true;
}

export function stepGolfFrame(frame, dt = 1) {
  if (frame.status !== 'moving') return null;
  const { ball, course } = frame;
  const step = Math.max(0.1, Math.min(2, dt));
  ball.x += ball.vx * step;
  ball.y += ball.vy * step;
  let event = null;

  if (ball.x < COURSE_PADDING + BALL_RADIUS) {
    ball.x = COURSE_PADDING + BALL_RADIUS;
    ball.vx = Math.abs(ball.vx) * 0.72;
    event = { type: 'wall' };
  } else if (ball.x > GOLF_WIDTH - COURSE_PADDING - BALL_RADIUS) {
    ball.x = GOLF_WIDTH - COURSE_PADDING - BALL_RADIUS;
    ball.vx = -Math.abs(ball.vx) * 0.72;
    event = { type: 'wall' };
  }
  if (ball.y < COURSE_PADDING + BALL_RADIUS) {
    ball.y = COURSE_PADDING + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.72;
    event = { type: 'wall' };
  } else if (ball.y > GOLF_HEIGHT - COURSE_PADDING - BALL_RADIUS) {
    ball.y = GOLF_HEIGHT - COURSE_PADDING - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.72;
    event = { type: 'wall' };
  }

  course.walls.forEach((rect) => {
    if (collideWithRect(ball, rect)) event = { type: 'wall' };
  });

  if (isPointInWater(course, ball.x, ball.y)) {
    frame.penalties += 1;
    frame.strokes += 1;
    frame.status = 'ready';
    ball.x = course.tee.x;
    ball.y = course.tee.y;
    ball.vx = 0;
    ball.vy = 0;
    return { type: 'water' };
  }

  const dx = ball.x - course.hole.x;
  const dy = ball.y - course.hole.y;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (Math.hypot(dx, dy) <= HOLE_RADIUS && speed <= 7.5) {
    ball.x = course.hole.x;
    ball.y = course.hole.y;
    ball.vx = 0;
    ball.vy = 0;
    frame.status = 'holed';
    return { type: 'holed' };
  }

  const friction = isPointInSand(course, ball.x, ball.y) ? 0.94 : 0.985;
  const frictionStep = Math.pow(friction, step);
  ball.vx *= frictionStep;
  ball.vy *= frictionStep;
  if (Math.hypot(ball.vx, ball.vy) < 0.12) {
    ball.vx = 0;
    ball.vy = 0;
    frame.status = 'ready';
    return { type: 'stopped' };
  }
  return event;
}

export function getScoreName(strokes, par) {
  const difference = strokes - par;
  if (difference <= -3) return 'Albatross';
  if (difference === -2) return 'Eagle';
  if (difference === -1) return 'Birdie';
  if (difference === 0) return 'Par';
  if (difference === 1) return 'Bogey';
  if (difference === 2) return 'Double bogey';
  return `${difference > 0 ? '+' : ''}${difference}`;
}
