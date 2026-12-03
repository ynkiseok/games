// tests/sim.js — CPU vs CPU 자동 시뮬레이션 (브라우저 콘솔에 붙여넣어 실행)
// src/index.html 의 전역 함수(newMatch, step 등)를 사용한다. 소리는 끄고, 결과 화면은 닫는다.
(() => {
  const prevMuted = muted; muted = true;
  const rows = [];
  for (const diff of ['easy', 'normal', 'hard']) for (const mode of [2, 3]) {
    cfgActive = { mode, c0: 'cpu', c1: 'cpu', half: 180, diff };
    newMatch(cfgActive, false);
    let i = 0, prev = null, stuck = 0, maxStuck = 0, nan = false;
    const restarts = {};
    for (; i < 60 * 60 * 15; i++) {
      const before = restart;
      step(1 / 60);
      if (restart && restart !== before) restarts[restart.type] = (restarts[restart.type] || 0) + 1;
      if (restart && restart === prev) { stuck++; maxStuck = Math.max(maxStuck, stuck); } else stuck = 0;
      prev = restart;
      if (!isFinite(ball.x) || !isFinite(ball.y)) { nan = true; break; }
      if (state === 'over') break;
    }
    rows.push({
      diff, mode: mode + ':' + mode, state, nan, simSec: (i / 60) | 0,
      goals: teams[0].score + teams[1].score, score: teams[0].score + '-' + teams[1].score,
      shots: teams[0].shots + '/' + teams[1].shots, supers: teams[0].supers + '/' + teams[1].supers, fouls: teams[0].foulsTotal + '/' + teams[1].foulsTotal,
      maxStuckSec: +(maxStuck / 60).toFixed(1), restarts: JSON.stringify(restarts),
    });
  }
  muted = prevMuted;
  document.getElementById('result').classList.add('hidden');
  console.table(rows);
  toMenu();
  return rows;
})();
