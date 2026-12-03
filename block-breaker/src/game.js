// 상태 전이, 점수, 목숨. 기준: plans/game-design.md 2장·5장, plans/technical-plan.md 3장·4장
// 소리를 직접 내지 않고, update가 사건 이름 목록을 돌려준다.

import { BALL, BRICK, LAUNCH, LIVES } from './config.js';
import { LEVELS, createBricks } from './levels.js';
import { clearItems, maybeDropItem, speedFactor, tickEffects, updateItems } from './items.js';
import {
  createPaddle, placePaddle, movePaddle, moveBall,
  bounceWalls, bouncePaddle, hitBrick, isBallLost,
} from './physics.js';

export function createGame({ random = Math.random } = {}) {
  const game = { random };
  reset(game);
  game.status = 'title';
  game.paused = false;
  return game;
}

// 점수 0, 목숨 3, 첫 레벨의 처음 상태로 만든다.
function reset(game) {
  game.score = 0;
  game.lives = LIVES.start;
  game.level = 0;
  game.paddle = createPaddle();
  game.bricks = createBricks(game.level);
  prepareBall(game);
}

// 패들 위에 공 하나를 올려 발사를 기다린다.
function prepareBall(game) {
  game.status = 'ready';
  clearItems(game);
  game.balls = [{ x: 0, y: 0, vx: 0, vy: 0 }];
  followPaddle(game);
}

function followPaddle(game) {
  const [ball] = game.balls;
  ball.x = game.paddle.x + game.paddle.width / 2;
  ball.y = game.paddle.y - BALL.radius;
}

function launchBall(game) {
  const [ball] = game.balls;
  const angle = (game.random() * 2 - 1) * (LAUNCH.maxAngleDeg * Math.PI) / 180;
  const speed = LEVELS[game.level].ballSpeed;
  ball.vx = speed * Math.sin(angle);
  ball.vy = -speed * Math.cos(angle);
  game.status = 'playing';
}

// 다음 레벨을 준비한다. 점수와 목숨은 이어진다.
function startNextLevel(game) {
  game.level += 1;
  game.bricks = createBricks(game.level);
  prepareBall(game);
}

// 블록을 모두 깼을 때. 마지막 레벨이면 게임 클리어다.
function clearLevel(game, events) {
  game.status = game.level === LEVELS.length - 1 ? 'gameClear' : 'levelClear';
  game.balls = [];
  clearItems(game);
  events.push('levelClear');
}

// 공 준비와 플레이 중에만 멈출 수 있다.
export function pause(game) {
  if (game.status === 'ready' || game.status === 'playing') game.paused = true;
}

export function togglePause(game) {
  if (game.paused) game.paused = false;
  else pause(game);
}

// Space 또는 클릭: 게임 시작, 공 발사, 다음 레벨, 다시 시작, 일시정지 해제
export function confirm(game) {
  if (game.paused) {
    game.paused = false; // 이어하기만 하고 공은 발사하지 않는다.
  } else if (game.status === 'title') {
    game.status = 'ready';
  } else if (game.status === 'ready') {
    launchBall(game);
  } else if (game.status === 'levelClear') {
    startNextLevel(game);
  } else if (game.status === 'gameOver' || game.status === 'gameClear') {
    reset(game);
  }
}

function steerPaddle(game, dt, { direction = 0, pointerX = null }) {
  if (pointerX === null) movePaddle(game.paddle, direction, dt);
  else placePaddle(game.paddle, pointerX);
}

function stepBall(game, ball, dt, events) {
  moveBall(ball, dt * speedFactor(game));
  if (bouncePaddle(ball, game.paddle)) events.push('paddleHit');

  const hit = hitBrick(ball, game.bricks);
  if (hit?.destroyed) {
    game.score += BRICK.pointsByHits[hit.brick.maxHits];
    events.push('brickBreak');
    maybeDropItem(game, hit.brick);
  } else if (hit) {
    events.push('brickHit');
  }

  if (bounceWalls(ball)) events.push('wallHit');
}

function loseLife(game, events) {
  game.lives -= 1;
  events.push('lifeLost');
  if (game.lives > 0) {
    prepareBall(game);
  } else {
    game.status = 'gameOver';
    events.push('gameOver');
  }
}

// 게임을 dt초만큼 진행한다.
// input: { direction: -1 | 0 | 1, pointerX: 마우스가 움직였으면 그 위치, 아니면 null }
export function update(game, dt, input = {}) {
  const events = [];
  if (game.paused) return events;

  if (game.status === 'ready') {
    steerPaddle(game, dt, input);
    followPaddle(game);
  } else if (game.status === 'playing') {
    tickEffects(game, dt);
    steerPaddle(game, dt, input);
    for (const ball of game.balls) stepBall(game, ball, dt, events);
    game.balls = game.balls.filter((ball) => !isBallLost(ball));
    // 마지막 블록 파괴와 공 낙하가 겹치면 클리어가 먼저다.
    if (game.bricks.length === 0) clearLevel(game, events);
    else if (game.balls.length === 0) loseLife(game, events);
    else updateItems(game, dt, events);
  }

  return events;
}
