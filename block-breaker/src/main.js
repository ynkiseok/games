// 시작점, 게임 루프. 기준: plans/technical-plan.md 4장

import { LOOP } from './config.js';
import { createGame, confirm, update } from './game.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { createAudio } from './audio.js';
import { browserStorage, createHighScore } from './storage.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = createGame();
const input = createInput({ target: window, canvas });
const audio = createAudio();
const highScore = createHighScore(browserStorage());

window.addEventListener('keydown', () => audio.unlock());
window.addEventListener('mousedown', () => audio.unlock());

let previous = null;
let pending = 0; // 아직 로직에 반영하지 않은 시간

function frame(now) {
  const elapsed = previous === null ? 0 : (now - previous) / 1000;
  previous = now;
  pending += Math.min(elapsed, LOOP.maxFrameTime);

  while (input.takeConfirm()) confirm(game);

  const events = [];
  while (pending >= LOOP.step) {
    events.push(...update(game, LOOP.step, input.read()));
    pending -= LOOP.step;
  }

  highScore.submit(game.score);
  audio.play(events);
  render(ctx, game, highScore.value);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
