// 키보드, 마우스 입력. 기준: plans/game-design.md 4장
// 이벤트 대상은 밖에서 넣어 Node에서 테스트한다.

import { SCREEN } from './config.js';

export function createInput({ target, canvas }) {
  const held = []; // 누르고 있는 방향키. 마지막에 누른 키가 우선한다.
  let pointerX = null;
  let confirms = 0;
  let pauses = 0;

  const release = (code) => {
    const index = held.indexOf(code);
    if (index >= 0) held.splice(index, 1);
  };

  target.addEventListener('keydown', (event) => {
    if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
      event.preventDefault();
      if (!held.includes(event.code)) held.push(event.code);
      pointerX = null;
    } else if (event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) confirms += 1;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      event.preventDefault();
      if (!event.repeat) pauses += 1;
    }
  });
  target.addEventListener('keyup', (event) => release(event.code));
  // 창을 벗어나면 키를 뗀 것으로 본다.
  target.addEventListener('blur', () => held.splice(0));

  target.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointerX = ((event.clientX - rect.left) * SCREEN.width) / rect.width;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    confirms += 1;
  });

  return {
    // 이번 갱신에 쓸 이동 입력. 마우스 위치는 한 번만 전달한다.
    read() {
      const last = held.at(-1);
      let direction = 0;
      if (last === 'ArrowLeft') direction = -1;
      else if (last === 'ArrowRight') direction = 1;
      const state = { direction, pointerX };
      pointerX = null;
      return state;
    },
    // 대기 중인 확인 입력(Space, 클릭)이 있으면 하나를 꺼낸다.
    takeConfirm() {
      if (confirms === 0) return false;
      confirms -= 1;
      return true;
    },
    // 대기 중인 일시정지 입력(P, Esc)이 있으면 하나를 꺼낸다.
    takePause() {
      if (pauses === 0) return false;
      pauses -= 1;
      return true;
    },
  };
}
