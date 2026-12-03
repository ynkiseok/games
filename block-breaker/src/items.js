// 아이템 생성, 효과, 만료. 기준: specs/Spec.md 5.3, plans/game-design.md 3장

import { SCREEN, ITEM, LIVES, PADDLE } from './config.js';
import { LEVELS } from './levels.js';
import { placePaddle } from './physics.js';

// 낙하 중인 아이템과 효과를 모두 없앤다.
export function clearItems(game) {
  game.items = [];
  game.effects = { expand: 0, slow: 0 };
  setPaddleWidth(game.paddle, PADDLE.width);
}

function setPaddleWidth(paddle, width) {
  const center = paddle.x + paddle.width / 2;
  paddle.width = width;
  placePaddle(paddle, center);
}

// 깨진 블록 자리에서 확률에 따라 아이템을 만든다.
export function maybeDropItem(game, brick) {
  if (game.random() >= ITEM.dropChance) return;
  const type = ITEM.types[Math.floor(game.random() * ITEM.types.length)];
  game.items.push({ type, x: brick.x + brick.width / 2, y: brick.y + brick.height / 2 });
}

// 공 속도에 곱할 값
export function speedFactor(game) {
  return game.effects.slow > 0 ? ITEM.slowFactor : 1;
}

// 지속 효과의 남은 시간을 줄이고, 끝난 효과를 되돌린다.
export function tickEffects(game, dt) {
  for (const name of Object.keys(game.effects)) {
    // 부동소수점 오차로 한 번 더 남지 않게 아주 작은 값은 0으로 본다.
    const left = game.effects[name] - dt;
    game.effects[name] = left > 1e-9 ? left : 0;
  }
  if (game.effects.expand === 0 && game.paddle.width !== PADDLE.width) {
    setPaddleWidth(game.paddle, PADDLE.width);
  }
}

// 공이 3개가 되도록 첫 번째 공의 자리에서 위쪽으로 새 공을 만든다.
function addBalls(game) {
  const [source] = game.balls;
  if (!source) return;
  const speed = LEVELS[game.level].ballSpeed;
  const missing = ITEM.multiBallCount - game.balls.length;
  for (let i = 0; i < missing; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const angle = (side * ITEM.multiBallAngleDeg * Math.PI) / 180;
    game.balls.push({
      x: source.x,
      y: source.y,
      vx: speed * Math.sin(angle),
      vy: -speed * Math.cos(angle),
    });
  }
}

export function applyItem(game, type) {
  if (type === 'expand') {
    game.effects.expand = ITEM.duration;
    setPaddleWidth(game.paddle, PADDLE.expandedWidth);
  } else if (type === 'slow') {
    game.effects.slow = ITEM.duration;
  } else if (type === 'multiBall') {
    addBalls(game);
  } else if (type === 'extraLife') {
    game.lives = Math.min(game.lives + 1, LIVES.max);
  }
}

function touchesPaddle(item, paddle) {
  const half = ITEM.size / 2;
  return item.x + half > paddle.x && item.x - half < paddle.x + paddle.width
    && item.y + half > paddle.y && item.y - half < paddle.y + paddle.height;
}

// 아이템을 떨어뜨리고, 패들에 닿으면 효과를 적용한다.
export function updateItems(game, dt, events) {
  game.items = game.items.filter((item) => {
    item.y += ITEM.fallSpeed * dt;
    if (touchesPaddle(item, game.paddle)) {
      applyItem(game, item.type);
      events.push('itemCatch');
      return false;
    }
    return item.y - ITEM.size / 2 <= SCREEN.height;
  });
}
