// 눈 내리는 효과. 기준: plans/game-design.md 7장
// 게임 진행과는 무관한 장식이다.

import { SCREEN, SNOW } from './config.js';

const between = (random, min, max) => min + random() * (max - min);

export function createSnow(random = Math.random) {
  return Array.from({ length: SNOW.count }, () => ({
    x: between(random, 0, SCREEN.width),
    y: between(random, 0, SCREEN.height),
    radius: between(random, SNOW.minRadius, SNOW.maxRadius),
    alpha: between(random, SNOW.minAlpha, SNOW.maxAlpha),
    speed: between(random, SNOW.minSpeed, SNOW.maxSpeed),
    phase: between(random, 0, Math.PI * 2),
  }));
}

export function updateSnow(flakes, dt, random = Math.random) {
  for (const flake of flakes) {
    flake.phase += dt;
    flake.y += flake.speed * dt;
    flake.x += Math.sin(flake.phase) * SNOW.sway * dt;
    // 아래로 벗어나면 위에서 다시 내리고, 옆으로 벗어나면 반대편에서 나온다.
    if (flake.y - flake.radius > SCREEN.height) {
      flake.y = -flake.radius;
      flake.x = between(random, 0, SCREEN.width);
    }
    flake.x = (flake.x + SCREEN.width) % SCREEN.width;
  }
}
