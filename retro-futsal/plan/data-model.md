# data-model.md — 데이터 모델

> **역할:** 게임 안의 객체(Team, Player, Ball, Restart)와 설정 상수를 정의. 필드를 추가/변경하면 이 문서부터 고친다.

## 1. 좌표계와 경기장 상수
- 내부 해상도 640×360, 단위 px, 약 **8.5px = 1m** (40m×20m 코트, 2026-12-07 FR-HUD-21 로 처음 13.8px/m 의 61% 로 축소)

| 상수 | 값 | 의미 |
|---|---|---|
| `F` | x0 150, x1 489, y0 108, y1 273 | 터치라인/골라인 (339×165) |
| `CX, CY` | 320, 190 | 센터 마크 |
| `GH` / `GD` | 27 / 14 | 골대 반폭(약 4m 폭, 게임성 위해 확대) / 골 깊이 |
| `PR` | 51 | 페널티 에어리어 반경 (6m) |
| `PS` / `PS2` | 51 / 86 | 페널티 마크 6m / 제2 마크 10m |
| `CC` | 25 | 센터서클 반경 (3m) |
| `MAX_MODE` | 6 | 최대 모드(필드 5명 + GK). `capOf(mode) = clamp(mode-1, 1, 5)` = 팀당 사람 최대 (FR-MODE-08) |
| `FART_CD` | 2 | 방구 재사용 대기(초) (2026-12-03 9 → 2) |
| `FART_R` | back 52, front 20 | 방구 범위(px): 뒤·옆 / 정면. 그 사이 각도는 선형으로 줄어듦 (FR-ACT-04) |
| `CAM_ZOOM` | 2 | 카메라 확대 배율. 화면에 보이는 월드 = 320×180 (FR-HUD-15) |
| `PLAYER_SCALE` | 1 | 선수 스프라이트 월드 배율 (줌 2배와 합쳐 화면에선 2배, FR-HUD-12 유지) |
| `SEP_R` | 10 | 선수끼리 겹치지 않게 밀어내는 거리(px) |
| `SUPER` | fill 1/40, steal 0.2, speed 520, wave 46, waveHz 9, time 1.1 | 필살 게이지 충전(/s, 태클 탈취 보너스)·필살 슛 속도·흔들림 폭·주기·지속(초) (FR-ACT-09/10) |
| `PAL` | 색 객체 | 경기장·관중석·광고판 색 (FR-HUD-13) |

## 2. 설정 `cfg` (= 방 설정)
```js
{ mode: 2|3, half: 60|120|180|300, diff: 'easy'|'normal'|'hard' }   // diff = CPU 선수 난이도
```

## 2-1. 프로필 / 컨트롤러 / 네트워크 (F09, F10, ADR-005)
```js
profile    = { nick: '최대 8자', char: 'golem' }                       // localStorage 'rf.profile'
controller = { id, nick, char, team: 0|1, input, player, local: bool }   // 선수 하나를 조작하는 사람
input      = { k: 비트(1 위 2 아래 4 왼 8 오른 16 슛누름), c: [슛,패스,태클,방구,교체 누른 횟수], seen: [...] }
net        = { role: 'off'|'host'|'client', code, peer, conns, members, myId, room:{name,mode,half,diff} }
member     = { id, nick, char, team, host: bool }                         // 대기실 자리
```
### 메시지 (PeerJS DataConnection, JSON)
| 방향 | type | 내용 |
|---|---|---|
| 목록 조회→방장 | `info` | (내용 없음) 방 목록용. 답을 받으면 바로 연결을 끊음 (ADR-006) |
| 방장→목록 조회 | `info` | name, host(방장 닉네임), mode, half, diff, count, cap, started |
| 참가자→방장 | `hello` | nick, char |
| 참가자→방장 | `team` | 원하는 팀 |
| 참가자→방장 | `in` | k, c (입력 상태, 변할 때 + 10Hz) |
| 방장→참가자 | `welcome` / `deny` | 내 id / 거절 이유(full, started) |
| 방장→참가자 | `lobby` | room, members |
| 방장→참가자 | `start` | cfg, roster(선수별 팀·역할·캐릭터·이름·조작자 id) |
| 방장→참가자 | `s` | 스냅샷(30Hz): 선수 배열(숫자 축약), 공, 팀, state, clock, half, msg, shake, cheerT, clouds, puddles(토 웅덩이 `{x,y,t}`), restart 요약, 이벤트(효과음·알림) |
| 방장→참가자 | `over` | 경기 종료 → 결과 화면 |
| 참가자→방장 | `chat` | `{m}` 채팅 내용 (FR-NET-10) |
| 방장→참가자 | `chat` | `{id, nick, team, m}` 방장이 검사(길이·0.6초 간격)·닉네임을 붙여 모두에게 |

### LAN 중계 프로토콜 (ADR-007, WebSocket `/ws`, 텍스트 `|` 구분)
위 JSON 메시지는 LAN 모드에서 `msg` 의 마지막 칸에 그대로 실린다. `cid` 는 연결마다 여는 쪽이 만든 고유 문자열.

| 보냄 | 서버 응답/전달 |
|---|---|
| `reg|id` | 나에게 `reg|id`, 이미 쓰이는 ID 면 `err|unavailable-id|id` |
| `conn|to|cid` | `to` 에게 `conn|from|cid`, 나에게 `open|to|cid`. `to` 가 없으면 `err|peer-unavailable|to|cid` |
| `msg|to|cid|json` | `to` 에게 `msg|from|cid|json` (없으면 무시) |
| `close|to|cid` | `to` 에게 `close|from|cid` |
| (웹소켓 끊김) | 모든 접속자에게 `gone|id` → 그 피어와의 연결은 모두 close |

HTTP: `/`, `/index.html`, `/src/`, `/src/index.html` → 게임(`Cache-Control: no-store`), `/lan.json` → `{"lan":true,"urls":["http://IP:포트", ...]}`, 그 외 404.

## 2-2. 캐릭터 `CHARS[]` (F08)
| 필드 | 설명 |
|---|---|
| id | 영문 id (`golem`, `dasan`, `hanjeong`, `peony`, `bulgogi`, `ninja`, `mudfish`, `ghost`, `chef`, `scarecrow`) |
| name, desc | 한글 이름, 한 줄 소개 (HTML 화면에서만 사용) |
| pal | 픽셀맵 글자 → 색 |
| map | 11줄 × 11글자 문자열. `.` = 투명 |
| fire | 필살 슛 꼬리 색 4개 |
| img / imgL | 미리 그린 몸통 캔버스(오른쪽 / 좌우반전) |

## 3. 난이도 `DIFFS[diff]`
| 키 | 의미 | easy | normal | hard |
|---|---|---|---|---|
| speed | 필드 이동 속도(px/s) | 74 | 85 | 94 |
| shootRange | 슈팅 시도 거리 | 150 | 180 | 210 |
| err | 슈팅 조준 오차(px) | 16 | 10 | 6 |
| tackle | 태클 시도 빈도(/s) | 2.2 | 3.8 | 5.5 |
| fart | 방구 빈도(/s) (쿨타임 2초 적용하며 하향) | 0.15 | 0.25 | 0.4 |
| gkSpeed / gkDive | GK 이동 / 다이빙 속도 | 72/125 | 82/152 | 90/175 |
| gkReact | GK 반응 주기(s) | 0.26 | 0.16 | 0.10 |
| gkCatch | GK가 잡을 수 있는 최대 공 속도 | 340 | 390 | 420 |

※ 사람 선수 속도 96 (드리블 88). 사람이 있는 팀의 GK·AI 동료는 항상 normal, 사람이 없는 팀은 방 설정 난이도.

## 4. Team
| 필드 | 타입 | 설명 |
|---|---|---|
| id, name | 0/1, 'BLUE'/'RED' | |
| shirt, shirt2, shorts, hair, gk, ui | 색상 문자열 | 유니폼·UI 색 |
| side | 0/1 | 0 = 왼쪽 골 수비(오른쪽 공격). 하프타임에 반전 |
| ctrl | 'human'/'cpu' | |
| humans | number | 이 팀 사람 수 (HUD 표시용) |
| score, fouls, foulsTotal, shots | number | fouls는 반별 누적 |
| power | 0~1 | 필살(SUPER) 게이지. 1이면 필살 슛 가능 |
| supers | number | 필살 슛 사용 횟수(검증·통계용) |

## 5. Player
| 필드 | 설명 |
|---|---|
| team, role('gk'/'fp'), idx | 소속, 역할, 팀 내 번호 |
| ch | 캐릭터 (`CHARS` 원소) |
| name, me, ctl | 이름표 이름, 이 화면 사용자 본인 선수 여부, 조작 컨트롤러(없으면 AI) |
| goals, og | 득점, 자책골 (FR-HUD-18) |
| x, y, vx, vy | 위치(발 기준), 속도 |
| tvx, tvy | 이번 스텝 목표 속도 (조작/AI가 설정) |
| fx, fy | 바라보는 방향 단위벡터 |
| stun, knock, gassed | 기절 남은 시간, 넘어짐 표시, 방구 맞음 표시 |
| lungeT, lungeCD, lungeHit | 태클 진행 시간, 쿨다운, 이번 태클에서 공을 건드렸는지 |
| pickupCD | 공 다시 잡기 금지 시간 |
| fartCD | 방구 쿨다운 |
| gasHits, vomit, boost | 방구 맞은 횟수(3이면 토함), 토하는 남은 시간, 부스터 남은 시간 (FR-ACT-11/12) |
| charging, charge | 슛 차지 중 여부, 누른 시간 |
| gkHold, holdT, holdWait | GK가 손으로 들고 있음, 들고 있던 시간, 배급까지 대기 |
| thinkT, plan | GK 계획 갱신 타이머, 현재 목표 |
| anim | 달리기 애니메이션 위상 |

## 6. Ball
| 필드 | 설명 |
|---|---|
| x, y, vx, vy | 위치, 속도 (높이 없음) |
| owner | 소유 Player / null |
| lastTouch | 마지막으로 건드린 Team (아웃 판정) |
| lastKicker | 마지막으로 찬 Player (블록 예외) |
| inGoal | 득점 후 골망 안 |
| rot | 회전 표시용 |
| special | 필살 슛 진행 정보 `{t, nx, ny, team, hit:Set}` / null. `t` 경과, `(nx,ny)` 흔들림 방향(진행 방향의 수직), `hit` 이미 쓰러뜨린 선수 |

## 7. Restart
```js
{ type: 'kickoff'|'kickin'|'corner'|'goalclear'|'free'|'penalty',
  team, taker, t /*경과*/, x, y /*공 위치*/, aiWait /*CPU 키커 대기*/ }
```
