// 효과음. 기준: plans/game-design.md 7장
// 음원 파일 없이 Web Audio API로 만든다.

// 사건별 소리: [주파수(Hz), 길이(초)]를 차례로 낸다.
export const SOUNDS = Object.freeze({
  wallHit: [[220, 0.05]],
  paddleHit: [[220, 0.05]],
  brickHit: [[440, 0.05]],
  brickBreak: [[880, 0.06]],
  itemCatch: [[520, 0.08], [780, 0.1]],
  lifeLost: [[330, 0.12], [196, 0.2]],
  levelClear: [[523, 0.1], [659, 0.1], [784, 0.2]],
  gameOver: [[392, 0.25], [294, 0.25], [196, 0.5]],
});

const VOLUME = 0.12;
const duration = (notes) => notes.reduce((sum, [, length]) => sum + length, 0);

export function createAudio(AudioContextClass = globalThis.AudioContext) {
  let context = null;

  function playNotes(notes, startAt) {
    let time = startAt;
    for (const [frequency, length] of notes) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'square';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(VOLUME, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + length);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(time);
      oscillator.stop(time + length);
      time += length;
    }
  }

  return {
    // 브라우저 자동 재생 제한 때문에 첫 키 입력이나 클릭 때 부른다.
    unlock() {
      if (!AudioContextClass) return;
      context ??= new AudioContextClass();
      if (context.state === 'suspended') context.resume();
    },
    play(events) {
      if (!context) return;
      const now = context.currentTime;
      for (const name of new Set(events)) {
        // 게임 오버 소리는 목숨 감소 소리가 끝난 뒤에 낸다.
        const delay = name === 'gameOver' && events.includes('lifeLost')
          ? duration(SOUNDS.lifeLost) : 0;
        playNotes(SOUNDS[name], now + delay);
      }
    },
  };
}
