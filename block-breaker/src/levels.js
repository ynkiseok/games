// 레벨 배치. 기준: plans/game-design.md 6장
// 1, 2, 3은 필요한 타격 수, .은 빈칸이다.

import { BRICK } from './config.js';

function level(ballSpeed, rows) {
  return Object.freeze({ ballSpeed, rows: Object.freeze(rows) });
}

export const LEVELS = Object.freeze([
  level(360, [
    '1111111111',
    '1111111111',
    '1111111111',
    '1111111111',
  ]),
  level(390, [
    '2222222222',
    '1111111111',
    '1111111111',
    '2222222222',
    '1111111111',
  ]),
  level(420, [
    '3333333333',
    '2222222222',
    '1111111111',
    '2222222222',
    '1111111111',
    '1111111111',
  ]),
  level(450, [
    '3.3.33.3.3',
    '2222..2222',
    '11.1111.11',
    '2.222222.2',
    '111....111',
    '2222222222',
  ]),
  level(480, [
    '3333333333',
    '3222222223',
    '32.3333.23',
    '32.3333.23',
    '3222222223',
    '2222222222',
  ]),
]);

// 레벨(0부터 시작)의 블록 목록을 새로 만든다.
export function createBricks(levelIndex) {
  const data = LEVELS[levelIndex];
  if (!data) {
    throw new RangeError(`없는 레벨입니다: ${levelIndex}`);
  }
  return data.rows.flatMap((row, r) =>
    [...row].flatMap((cell, c) => {
      if (cell === '.') return [];
      const hits = Number(cell);
      return [{
        x: BRICK.left + c * (BRICK.width + BRICK.gap),
        y: BRICK.top + r * (BRICK.height + BRICK.gap),
        width: BRICK.width,
        height: BRICK.height,
        hits,
        maxHits: hits,
      }];
    }),
  );
}
