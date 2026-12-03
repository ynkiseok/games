// Canvas 그리기. 기준: plans/game-design.md 5장·7장

import { SCREEN, BALL, ITEM } from './config.js';
import { LEVELS } from './levels.js';

const COLORS = {
  background: '#151a2b',
  hud: '#0f1321',
  text: '#eef1fb',
  muted: '#9aa3c2',
  paddle: '#e8ecfa',
  ball: '#ffffff',
  crack: 'rgba(10, 12, 22, 0.75)',
  overlay: 'rgba(11, 14, 23, 0.82)',
};
// 남은 타격 수에 따른 블록 색
const BRICK_COLORS = { 1: '#4cc9a6', 2: '#f2b84b', 3: '#e8636f' };
const ITEM_STYLES = {
  expand: { color: '#6ea8fe', symbol: 'W' },
  multiBall: { color: '#c792ea', symbol: 'M' },
  slow: { color: '#7ee0f0', symbol: 'S' },
  extraLife: { color: '#ff8fa3', symbol: '+1' },
};
const FONT = "'Malgun Gothic', sans-serif";

function text(ctx, value, x, y, { size = 18, color = COLORS.text, align = 'center', bold = false } = {}) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function drawBrick(ctx, brick) {
  const { x, y, width, height, hits, maxHits } = brick;
  ctx.fillStyle = BRICK_COLORS[hits];
  ctx.fillRect(x, y, width, height);

  // 맞은 횟수만큼 균열을 그린다.
  ctx.strokeStyle = COLORS.crack;
  ctx.lineWidth = 2;
  for (let i = 0; i < maxHits - hits; i += 1) {
    const start = x + width * (i === 0 ? 0.28 : 0.68);
    ctx.beginPath();
    ctx.moveTo(start, y);
    ctx.lineTo(start + 8, y + height * 0.4);
    ctx.lineTo(start - 3, y + height * 0.65);
    ctx.lineTo(start + 5, y + height);
    ctx.stroke();
  }
}

function drawItem(ctx, item) {
  const style = ITEM_STYLES[item.type];
  ctx.fillStyle = style.color;
  ctx.beginPath();
  ctx.arc(item.x, item.y, ITEM.size / 2, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, style.symbol, item.x, item.y + 1, { size: 14, color: '#10131f', bold: true });
}

function drawHud(ctx, game, highScore) {
  ctx.fillStyle = COLORS.hud;
  ctx.fillRect(0, 0, SCREEN.width, SCREEN.hudHeight);
  const y = SCREEN.hudHeight / 2;
  text(ctx, `점수 ${game.score}`, 20, y, { align: 'left', bold: true });
  text(ctx, `최고 점수 ${highScore}`, 230, y, { align: 'left', color: COLORS.muted });
  text(ctx, `레벨 ${game.level + 1} / ${LEVELS.length}`, 530, y, { align: 'left' });
  text(ctx, `목숨 ${game.lives}`, SCREEN.width - 20, y, { align: 'right', bold: true });
}

function drawPlayfield(ctx, game) {
  for (const brick of game.bricks) drawBrick(ctx, brick);
  for (const item of game.items) drawItem(ctx, item);

  const { x, y, width, height } = game.paddle;
  ctx.fillStyle = COLORS.paddle;
  ctx.fillRect(x, y, width, height);

  ctx.fillStyle = COLORS.ball;
  for (const ball of game.balls) {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// 화면 전체를 덮는 안내. lines: [글자, 스타일]
function drawPanel(ctx, title, lines) {
  ctx.fillStyle = COLORS.overlay;
  ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
  const center = SCREEN.width / 2;
  text(ctx, title, center, 200, { size: 48, bold: true });
  lines.forEach(([value, style], i) => text(ctx, value, center, 290 + i * 44, style));
}

export function render(ctx, game, highScore) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);

  if (game.status === 'title') {
    drawPanel(ctx, 'BLOCK BREAKER', [
      [`최고 점수 ${highScore}`, { size: 24 }],
      ['← → 또는 마우스: 패들 이동', { color: COLORS.muted }],
      ['Space 또는 클릭: 시작, 공 발사', { color: COLORS.muted }],
    ]);
    return;
  }

  drawPlayfield(ctx, game);
  drawHud(ctx, game, highScore);

  if (game.status === 'ready') {
    text(ctx, 'Space 또는 클릭으로 공 발사', SCREEN.width / 2, 420, { color: COLORS.muted });
  } else if (game.status === 'levelClear') {
    drawPanel(ctx, `레벨 ${game.level + 1} 클리어`, [
      [`현재 점수 ${game.score}`, { size: 24 }],
      ['Space 또는 클릭: 다음 레벨', { color: COLORS.muted }],
    ]);
  } else if (game.status === 'gameOver' || game.status === 'gameClear') {
    drawPanel(ctx, game.status === 'gameOver' ? '게임 오버' : '게임 클리어', [
      [`최종 점수 ${game.score}`, { size: 24 }],
      [`최고 점수 ${highScore}`, { size: 24 }],
      ['Space 또는 클릭: 다시 시작', { color: COLORS.muted }],
    ]);
  }
}
