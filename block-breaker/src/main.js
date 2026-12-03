// 시작점, 게임 루프. 기준: plans/technical-plan.md 4장

import { LOOP } from './config.js';
import { createGame, confirm, pause, togglePause, update } from './game.js';
import { fitCanvas } from './screen.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { createAudio } from './audio.js';
import { browserStorage, createHighScore } from './storage.js';
import { loadBackground } from './background.js';
import { createSnow, updateSnow } from './snow.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = createGame();
const input = createInput({ target: window, canvas });
const audio = createAudio();
const highScore = createHighScore(browserStorage());
const background = loadBackground();
const flakes = createSnow();

window.addEventListener('keydown', () => audio.unlock());
window.addEventListener('mousedown', () => audio.unlock());

// 다른 창이나 탭으로 이동하면 멈춘다.
window.addEventListener('blur', () => pause(game));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause(game);
});

let previous = null;
let pending = 0; // 아직 로직에 반영하지 않은 시간

function frame(now) {
  const elapsed = previous === null ? 0 : (now - previous) / 1000;
  previous = now;
  const step = Math.min(elapsed, LOOP.maxFrameTime);
  pending += step;
  updateSnow(flakes, step); // 눈은 모든 화면에서 내린다.

  if (game.paused) input.read(); // 멈춘 동안의 마우스 이동은 버린다.
  while (input.takePause()) togglePause(game);
  while (input.takeConfirm()) confirm(game);

  const events = [];
  while (pending >= LOOP.step) {
    events.push(...update(game, LOOP.step, input.read()));
    pending -= LOOP.step;
  }

  highScore.submit(game.score);
  audio.play(events);
  fitCanvas(canvas, ctx, window.devicePixelRatio);
  render(ctx, game, highScore.value, { background: background.image, flakes });
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
