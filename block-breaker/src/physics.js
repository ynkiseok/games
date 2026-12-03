// 이동, 충돌, 반사. 기준: plans/game-design.md 3장, plans/technical-plan.md 4장
// 좌표는 왼쪽 위가 원점이다. 공의 x, y는 중심이고 패들의 x, y는 왼쪽 위 모서리다.

import { SCREEN, PADDLE, BALL } from './config.js';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export function createPaddle(width = PADDLE.width) {
  return { x: (SCREEN.width - width) / 2, y: PADDLE.y, width, height: PADDLE.height };
}

// 패들의 중심을 centerX로 옮긴다. 화면 밖으로는 나가지 않는다.
export function placePaddle(paddle, centerX) {
  paddle.x = clamp(centerX - paddle.width / 2, 0, SCREEN.width - paddle.width);
}

// direction: -1 왼쪽, 0 정지, 1 오른쪽
export function movePaddle(paddle, direction, dt) {
  placePaddle(paddle, paddle.x + paddle.width / 2 + direction * PADDLE.keyboardSpeed * dt);
}

export function moveBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
}

// 좌우 벽과 천장(상단 표시 영역의 아래)에서 반사한다. 바닥은 뚫려 있다.
export function bounceWalls(ball) {
  const left = BALL.radius;
  const right = SCREEN.width - BALL.radius;
  const top = SCREEN.hudHeight + BALL.radius;
  let hit = false;

  if (ball.x < left) {
    ball.x = left;
    ball.vx = Math.abs(ball.vx);
    hit = true;
  } else if (ball.x > right) {
    ball.x = right;
    ball.vx = -Math.abs(ball.vx);
    hit = true;
  }
  if (ball.y < top) {
    ball.y = top;
    ball.vy = Math.abs(ball.vy);
    hit = true;
  }
  return hit;
}

export function isBallLost(ball) {
  return ball.y - BALL.radius > SCREEN.height;
}

// 원(공)과 사각형이 겹치는지 판정한다.
export function ballOverlapsRect(ball, rect) {
  const dx = ball.x - clamp(ball.x, rect.x, rect.x + rect.width);
  const dy = ball.y - clamp(ball.y, rect.y, rect.y + rect.height);
  return dx * dx + dy * dy < BALL.radius * BALL.radius;
}

// 겹침이 얕은 축('x' 또는 'y')을 구한다.
export function shallowAxis(ball, rect) {
  const overlapX = BALL.radius + rect.width / 2 - Math.abs(ball.x - (rect.x + rect.width / 2));
  const overlapY = BALL.radius + rect.height / 2 - Math.abs(ball.y - (rect.y + rect.height / 2));
  return overlapX < overlapY ? 'x' : 'y';
}

// 패들 윗면에 맞으면 맞은 위치에 따라 각도를 정하고, 옆면에 맞으면 좌우로 튕긴다.
export function bouncePaddle(ball, paddle) {
  if (!ballOverlapsRect(ball, paddle)) return false;

  const center = paddle.x + paddle.width / 2;

  if (ball.y > paddle.y && shallowAxis(ball, paddle) === 'x') {
    const side = ball.x < center ? -1 : 1;
    ball.x = center + side * (paddle.width / 2 + BALL.radius);
    ball.vx = side * Math.abs(ball.vx);
    return true;
  }

  // 이미 위로 가는 공은 다시 튕기지 않는다.
  if (ball.vy <= 0) return false;

  const offset = clamp((ball.x - center) / (paddle.width / 2), -1, 1);
  const angle = offset * (PADDLE.maxBounceAngleDeg * Math.PI) / 180;
  const speed = Math.hypot(ball.vx, ball.vy);
  ball.vx = speed * Math.sin(angle);
  ball.vy = -speed * Math.cos(angle);
  ball.y = paddle.y - BALL.radius;
  return true;
}

// 공과 사각형의 가장 가까운 점까지의 거리(제곱)
function distanceSquared(ball, rect) {
  const dx = ball.x - clamp(ball.x, rect.x, rect.x + rect.width);
  const dy = ball.y - clamp(ball.y, rect.y, rect.y + rect.height);
  return dx * dx + dy * dy;
}

// 블록에 맞은 공을 반사하고 블록 밖으로 밀어낸다.
function reflectFromRect(ball, rect) {
  const sideX = ball.x < rect.x + rect.width / 2 ? -1 : 1;
  const sideY = ball.y < rect.y + rect.height / 2 ? -1 : 1;
  const approachingX = ball.vx * sideX < 0;
  const approachingY = ball.vy * sideY < 0;

  let axis = shallowAxis(ball, rect);
  // 모서리에서 얕은 축으로는 이미 멀어지는 중이면 다른 축을 반사한다.
  if (axis === 'x' && !approachingX && approachingY) axis = 'y';
  else if (axis === 'y' && !approachingY && approachingX) axis = 'x';

  if (axis === 'x') {
    ball.x = rect.x + rect.width / 2 + sideX * (rect.width / 2 + BALL.radius);
    ball.vx = sideX * Math.abs(ball.vx);
  } else {
    ball.y = rect.y + rect.height / 2 + sideY * (rect.height / 2 + BALL.radius);
    ball.vy = sideY * Math.abs(ball.vy);
  }
}

// 공이 닿은 블록 하나를 타격한다. 여러 블록에 겹치면 가장 가까운 블록을 고른다.
// 내구도가 0이 된 블록은 bricks에서 제거한다.
// 반환값: 닿지 않았으면 null, 닿았으면 { brick, destroyed }
export function hitBrick(ball, bricks) {
  let target = null;
  let nearest = Infinity;
  for (const brick of bricks) {
    if (!ballOverlapsRect(ball, brick)) continue;
    const distance = distanceSquared(ball, brick);
    if (distance < nearest) {
      target = brick;
      nearest = distance;
    }
  }
  if (!target) return null;

  reflectFromRect(ball, target);
  target.hits -= 1;
  const destroyed = target.hits <= 0;
  if (destroyed) bricks.splice(bricks.indexOf(target), 1);
  return { brick: target, destroyed };
}
