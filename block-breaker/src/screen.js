// 창 크기에 맞춘 화면 해상도. 기준: plans/game-design.md 3장
// 표시 크기는 style.css가 정하고, 여기서는 선명하게 그리도록 화소 수와 배율을 맞춘다.

import { SCREEN } from './config.js';

// 표시 너비(CSS 픽셀)와 기기 화소 비율로 canvas의 크기와 그리기 배율을 구한다.
export function backingSize(cssWidth, pixelRatio = 1) {
  const width = Math.max(1, Math.round(cssWidth * pixelRatio));
  const height = Math.max(1, Math.round((width * SCREEN.height) / SCREEN.width));
  return { width, height, scaleX: width / SCREEN.width, scaleY: height / SCREEN.height };
}

// 그리기 좌표는 항상 800 x 600을 쓴다.
export function fitCanvas(canvas, ctx, pixelRatio) {
  const size = backingSize(canvas.getBoundingClientRect().width, pixelRatio);
  // 크기를 바꾸면 화면이 지워지므로 달라졌을 때만 바꾼다.
  if (canvas.width !== size.width || canvas.height !== size.height) {
    canvas.width = size.width;
    canvas.height = size.height;
  }
  ctx.setTransform(size.scaleX, 0, 0, size.scaleY, 0, 0);
  ctx.imageSmoothingQuality = 'high';
}
