// 수치 상수. 기준: specs/Spec.md 5장, plans/game-design.md, plans/technical-plan.md
// 길이는 논리 좌표, 속도는 초당, 시간은 초 단위다.

export const SCREEN = Object.freeze({ width: 800, height: 600, hudHeight: 40 });

export const PADDLE = Object.freeze({
  width: 120,
  expandedWidth: 180,
  height: 14,
  y: 560,
  keyboardSpeed: 600,
  maxBounceAngleDeg: 60,
});

export const BALL = Object.freeze({ radius: 8 });

export const LAUNCH = Object.freeze({ maxAngleDeg: 30 });

export const BRICK = Object.freeze({
  width: 72,
  height: 22,
  gap: 4,
  columns: 10,
  left: 22,
  top: 60,
  pointsByHits: Object.freeze({ 1: 10, 2: 20, 3: 30 }),
});

export const LIVES = Object.freeze({ start: 3, max: 5 });

export const ITEM = Object.freeze({
  types: Object.freeze(['expand', 'multiBall', 'slow', 'extraLife']),
  dropChance: 0.15,
  fallSpeed: 150,
  duration: 10,
  slowFactor: 0.7,
  multiBallCount: 3,
  multiBallAngleDeg: 30,
  size: 28,
});

export const SNOW = Object.freeze({
  count: 90,
  minRadius: 1,
  maxRadius: 2.2,
  minAlpha: 0.25,
  maxAlpha: 0.55,
  minSpeed: 20,
  maxSpeed: 50,
  sway: 10, // 좌우로 흔들리는 속도의 최댓값
});

export const LOOP = Object.freeze({ step: 1 / 120, maxFrameTime: 0.1 });

export const STORAGE_KEY = 'blockBreaker.highScore';
