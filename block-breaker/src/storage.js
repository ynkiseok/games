// 최고 점수 저장. 기준: plans/technical-plan.md 3장
// 저장소를 쓸 수 없어도 게임은 계속된다.

import { STORAGE_KEY } from './config.js';

// 브라우저 저장소. 접근이 막혀 있으면 null
export function browserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function load(storage) {
  try {
    const value = Number(storage.getItem(STORAGE_KEY));
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function createHighScore(storage) {
  let best = load(storage);
  return {
    get value() {
      return best;
    },
    // 점수가 최고 점수를 넘으면 바로 저장한다.
    submit(score) {
      if (score <= best) return;
      best = score;
      try {
        storage.setItem(STORAGE_KEY, String(best));
      } catch {
        // 저장에 실패해도 이번 실행 동안은 최고 점수를 유지한다.
      }
    },
  };
}
