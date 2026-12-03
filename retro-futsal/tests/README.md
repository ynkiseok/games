# tests/ — 검증 방법

> **역할:** 구현이 명세(AC)를 만족하는지 확인하는 방법과 도구. 빌드 도구가 없으므로 브라우저 콘솔 + 수동 체크로 검증한다.

| 파일 | 역할 |
|---|---|
| `README.md` | 이 문서: 검증 절차 |
| `acceptance-checklist.md` | AC 항목별 체크리스트 (수동/자동 표시) |
| `sim.js` | CPU vs CPU 경기를 빠르게 돌려 오류·정체·득점 통계를 출력하는 콘솔 스크립트 |

## 1. 자동 시뮬레이션 (변경 후 매번)
1. `src/index.html` 을 크롬/엣지로 연다.
2. F12 → Console 탭.
3. `tests/sim.js` 내용을 붙여넣고 Enter.
4. 결과 표에서 확인:
   - `state` 가 모두 `over` (FULL TIME까지 진행) → AC-AI-02, 상태 머신 정상
   - `nan` 이 없음 (공 좌표 오류 없음)
   - `maxStuckSec` < 5 (세트피스가 멈추지 않음) → AC-AI-02
   - `shots` 양 팀 > 0 → AC-AI-01
   - `goals` 대략 2~10 (3분 기준) → AC-AI-04
5. 콘솔에 빨간 에러가 없는지 확인.

## 2. 수동 체크 (기능 변경 시 해당 영역만)
`acceptance-checklist.md` 의 해당 F0x 섹션을 실제로 플레이하며 체크.

## 3. 결과 기록
- 검증 결과는 `tasks/Tasks.md` 완료 로그에 한 줄로 남긴다.
- 확인 못 한 항목은 "미검증"으로 적는다 (CLAUDE.md §6).
