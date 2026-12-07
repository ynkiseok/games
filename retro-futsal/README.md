# RETRO FUTSAL (가칭)

2:2 ~ 6:6(필드 최대 5명) 레트로 픽셀 풋살 게임. `src/index.html` 을 브라우저로 열면 바로 실행됩니다.

**▶ 바로 플레이: https://ynkiseok.github.io/games/retro-futsal/** (GitHub Pages, `ynkiseok/games` 저장소의 `retro-futsal/` 폴더)

이 저장소는 **SDD(Spec-Driven Development, 명세 주도 개발)** 방식으로 관리합니다.
코드보다 명세가 먼저이고, 모든 구현은 명세 → 설계 → 작업 순서를 거칩니다.

## 폴더 구조와 역할

```
.
├── CLAUDE.md                  프로젝트 규칙 (일하는 방식, ID·코드·검증 규칙)
├── README.md                  이 문서: 프로젝트 소개 + 폴더 안내
├── index.html                 플레이 링크 입구 (src/index.html 로 이동)
│
├── spec/                      ① 명세 — "무엇을, 왜 만드는가" (구현 방법은 쓰지 않음)
│   ├── Spec.md                  핵심 명세: 목표, 범위, 사용자, 기능 목록(FR) 요약, 비기능 요구사항
│   ├── glossary.md              용어집 (킥인, 골클리어런스, 4초 룰 …)
│   └── features/                기능별 상세 명세 (FR + 인수 기준 AC)
│       ├── F01-match-modes.md     경기 모드 / 팀 구성 / 경기 시간
│       ├── F02-controls.md        키보드 조작
│       ├── F03-actions.md         슛·패스·태클·방구·선수 교체
│       ├── F04-rules.md           풋살 규칙 (아웃, 반칙, PK, 누적 파울, 4초 룰 …)
│       ├── F05-hud-ui.md          화면 구성, 스코어보드, 메뉴/결과 화면
│       ├── F06-ai.md              CPU 필드 플레이어 / 골키퍼 AI
│       └── F07-fx-sound.md        연출, 효과음
│
├── plan/                      ② 설계·기획 — "어떻게 만드는가"
│   ├── Plan.md                  설계 개요: 기술 선택, 모듈 구성, 명세→설계 매핑
│   ├── architecture.md          게임 루프, 상태 머신, 모듈(함수 그룹) 구조
│   ├── data-model.md            Team / Player / Ball / Restart 데이터 구조와 상수
│   ├── ui-design.md             화면 레이아웃 좌표, 색상, 픽셀 아트 가이드
│   ├── roadmap.md               마일스톤 (M1 MVP 완료 → M2 이후)
│   └── decisions/               ADR: 되돌리기 어려운 설계 결정 기록
│       ├── ADR-001-single-html-canvas.md
│       ├── ADR-002-3v3-control-scheme.md
│       └── ADR-003-keycode-input.md
│
├── tasks/                     ③ 세부 작업 — "지금 무엇을 하는가"
│   └── Tasks.md                 Task 보드 (ID, 상태, 연결 FR, 완료 로그)
│
├── tests/                     ④ 검증 — 명세(AC)를 만족하는지 확인
│   ├── README.md                검증 방법 (콘솔 시뮬레이션, 수동 체크)
│   ├── acceptance-checklist.md  AC 단위 체크리스트
│   └── sim.js                   브라우저 콘솔용 CPU vs CPU 자동 시뮬레이션 스크립트
│
└── src/                       ⑤ 구현
    └── index.html               게임 본체 (HTML + CSS + JS 단일 파일)
```

## 문서 간 관계

```
CLAUDE.md (규칙: 모든 단계에 적용)
   │
spec/Spec.md ──▶ spec/features/F0x (FR, AC)
   │                    │
   ▼                    ▼
plan/Plan.md ──▶ architecture / data-model / ui-design / ADR
   │
   ▼
tasks/Tasks.md (T-xxx → FR-xxx)
   │
   ▼
src/index.html ──▶ tests/ (AC-xxx 검증)
```

| 질문 | 볼 문서 |
|---|---|
| 이 게임은 무엇이고 어디까지 만드나? | `spec/Spec.md` |
| 태클 반칙 조건이 정확히 뭐지? | `spec/features/F03-actions.md`, `F04-rules.md` |
| 상태(`play`, `restart` …)는 어떻게 바뀌지? | `plan/architecture.md` |
| 왜 3:3에서 팀당 한 명만 조작하지? | `plan/decisions/ADR-002` |
| 다음에 할 일은? | `tasks/Tasks.md` |
| 잘 동작하는지 어떻게 확인하지? | `tests/README.md` |

## 실행
`src/index.html` 을 크롬/엣지에서 열기. 설치·빌드·서버 불필요. (인터넷 온라인 대전은 배포 주소에서)

### 같은 네트워크(회사·학교)에서 같이 하기 — ADR-007
1. 한 사람이 이 폴더를 PC 에 받는다 (GitHub → Code → Download ZIP 후 압축 풀기).
2. Windows: `lan/start-lan-server.bat` 더블클릭 / Mac·Linux: `python3 lan/lan_server.py`
3. 창에 나온 `http://192.168.x.x:8080` 주소를 같은 와이파이·사내망 사람들에게 알려 준다. (방화벽 허용 창이 뜨면 "허용")
4. 모두 그 주소로 접속 → 방 만들기 / 방 들어가기. 서버 창은 끝날 때까지 켜 둔다.
