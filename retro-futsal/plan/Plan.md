# Plan.md — 설계·기획 개요

> **역할:** `spec/Spec.md` 의 요구사항을 *어떤 기술과 구조로* 구현할지 정리하는 설계 최상위 문서.
> 세부는 하위 문서로 나눈다: 구조 → `architecture.md`, 데이터 → `data-model.md`, 화면 → `ui-design.md`, 일정 → `roadmap.md`, 결정 근거 → `decisions/`.

| 항목 | 내용 |
|---|---|
| 문서 상태 | Draft v0.1 (M1 구현 기준) |
| 대상 명세 | Spec.md v0.1 |

## 1. 기술 선택
| 항목 | 선택 | 근거 |
|---|---|---|
| 런타임 | 브라우저, HTML5 Canvas 2D | 설치 없음 (G1, NFR-02) → ADR-001 |
| 언어 | 바닐라 JavaScript (ES2020, 빌드 없음) | 단일 파일 유지 |
| 배포 형태 | `src/index.html` 단일 파일 | 더블클릭으로 실행 |
| 그래픽 | 640×360 내부 캔버스, 코드로 그린 픽셀 스프라이트 | 이미지 에셋 없이 레트로 느낌, 16:9 (NFR-01) |
| 사운드 | Web Audio API 오실레이터/노이즈 합성 | 에셋 파일 없음, 칩튠 |
| 입력 | `KeyboardEvent.code` | IME 무관 (NFR-04) → ADR-003 |
| 시뮬레이션 | 고정 스텝 60Hz + 누적기 | 프레임레이트 무관 (NFR-05) |

## 2. 모듈 구성 (단일 파일 내부 섹션)
| 섹션 | 책임 | 관련 명세 |
|---|---|---|
| 기본 설정 | 경기장 치수, 난이도 상수, 팀 색, 키 매핑 | F01, F02 |
| 픽셀 폰트 | 3×5 비트맵 폰트 `txt()` | F05 |
| 사운드 | `SFX.*` 칩튠 합성 | F07 |
| 입력 | keys/pressed 집합, `held()`/`tap()` | F02 |
| 게임 상태 | `newMatch`, 팀/선수 생성, 헬퍼(`inArea` 등) | F01 |
| 세트피스/재개 | `startRestart`, `restartUpdate`, `deadBall`, 4초 룰 | F04 |
| 공 액션 | `kick`, `tryShoot`, `tryPass`, `lunge`, `fart` | F03 |
| 사람 조작 | `humanControl` | F02, F03 |
| AI | `aiField`, `aiGK`, `gkPlan`, `bestPass` | F06 |
| 물리 | `movePlayer`, `separate`, `updateBall`, 접촉/태클/반칙 판정 | F03, F04 |
| 메인 스텝 | `step(dt)` | 전체 |
| 렌더링 | 관중·경기장 사전 렌더, 선수/공/HUD/메시지 | F05, F07 |
| UI | 메뉴·일시정지·결과 HTML 오버레이 | F05 |

## 3. 명세 → 설계 매핑
| FR | 설계 요소 |
|---|---|
| FR-CTL-01 연속 이동 | 키 상태 집합(`keys`) 기반 → 목표 속도 → 가속 보간 (`movePlayer`) |
| FR-ACT-03 태클 반칙 | 런지 중 공 판정 반경 12px을 몸 판정 8.5px보다 먼저 검사 → 공 소유자 앞에 공이 있으므로 정면=정당, 뒤=반칙이 자연스럽게 발생 |
| FR-RULE-06 4초 룰 | `restart.t` 타이머, 0.4초 준비 후 4초 |
| FR-RULE-10 시계 정지 | `state === 'play'` 일 때만 `clock` 감소 |
| FR-AI-05 GK 반응 지연 | `gkPlan` 을 `gkReact` 주기로만 갱신 |
| FR-HUD-01 16:9 | CSS `aspect-ratio:16/9` + `min(100vw, 100vh*16/9)` |

## 4. 위험과 대응
| 위험 | 대응 |
|---|---|
| 단일 파일이 커져 유지보수 어려움 (현재 약 1,000줄) | M3에서 ES 모듈 분리 검토 (빌드 없이 `<script type="module">`) — 단, `file://` 실행 제약 확인 필요 |
| 온라인 연결 실패(대칭형 NAT, 시그널링 서버 장애) | 실패 이유를 화면에 표시, 혼자 연습은 오프라인으로 항상 가능. 필요 시 TURN/전용 서버 (ADR-005) |
| 방장 PC 성능·네트워크에 모두가 의존 | 스냅샷 30Hz·필드 축약으로 대역폭 절감, 방장 시뮬레이션은 Worker 타이머로 백그라운드에서도 유지 |
| AI 밸런스 | `tests/sim.js` 로 대량 시뮬레이션 후 득점/슈팅 통계로 튜닝 |
