// 배경 그림. 기준: plans/game-design.md 7장

import { SCREEN } from './config.js';

const SOURCE = new URL('../assets/christmas-bg.jpg', import.meta.url).href;
const FALLBACK = '#151a2b';
const SHADE = Object.freeze({ top: 'rgba(8, 10, 20, 0.35)', bottom: 'rgba(8, 10, 20, 0.6)' });

// 비율을 유지하며 화면을 채울 때, 그림에서 가운데를 기준으로 잘라 쓸 영역
export function coverRect(imageWidth, imageHeight, width = SCREEN.width, height = SCREEN.height) {
  const scale = Math.max(width / imageWidth, height / imageHeight);
  const sw = width / scale;
  const sh = height / scale;
  return { sx: (imageWidth - sw) / 2, sy: (imageHeight - sh) / 2, sw, sh };
}

// 그림을 불러온다. 다 불러오기 전이나 실패하면 image는 null이다.
export function loadBackground(ImageClass = globalThis.Image) {
  const background = { image: null };
  const image = new ImageClass();
  image.onload = () => {
    background.image = image;
  };
  image.src = SOURCE;
  return background;
}

export function drawBackground(ctx, image) {
  if (!image) {
    ctx.fillStyle = FALLBACK;
    ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
    return;
  }
  const { sx, sy, sw, sh } = coverRect(image.naturalWidth, image.naturalHeight);
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, SCREEN.width, SCREEN.height);

  // 공과 패들이 보이도록 아래로 갈수록 짙은 막을 덮는다.
  const shade = ctx.createLinearGradient(0, 0, 0, SCREEN.height);
  shade.addColorStop(0, SHADE.top);
  shade.addColorStop(1, SHADE.bottom);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
}
