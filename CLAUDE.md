# 같이타요 (gachitayo) — 작업 인계 노트

세명대학교·제천 **택시 동승 예약** 웹앱. 평생교육방법론 **리빙랩 2조 프로토타입(시범 운영)**.
- 사이트: https://ko0428ys.github.io/gachitayo/ (GitHub Pages, `main` 브랜치 루트)
- 저장소: https://github.com/ko0428ys/gachitayo
- 문의 메일: leedh2198@semyung.ac.kr
- 마지막 정리: 2026-11-29

## 지금 상태 (한 줄)
실제 운영 중. QR(포스터) → 사이트 → 구글 로그인 → 방 만들기/참여가 여러 폰에서 실시간으로 됨. Firebase(무료 Spark) 설정 완료.

## 구조
- `index.html` — 앱 전체 한 파일(HTML+CSS+JS, 약 110KB). 바닐라 JS IIFE, 빌드 과정 없음. 고치고 `main`에 push하면 1~2분 뒤 사이트 반영.
- `firestore.rules` — Firestore 보안 규칙. **콘솔에 직접 붙여넣어야 적용됨**(파일만 고치면 반영 안 됨).
- `android/` — APK 소스(apktool 형식, smali). `android/build.sh`로 빌드. 지금 APK는 `file://`로 앱을 띄워서 체험 모드만 됨(Firebase 로그인 안 됨) → 진짜 방은 사이트 링크로 안내.
- `README.md` — 저장소 첫 화면 소개.

### 데이터 백엔드 3가지 (boot 순서)
1. `location.protocol === "file:"` (APK) → `startLocal()` 체험 모드(localStorage + 예시 데이터)
2. `window.claude` 있음 (Claude 아티팩트로 열었을 때) → Claude `db`/`user` 기능
3. 그 외(GitHub Pages) → `bootFirebase()`: Firebase JS SDK 10.12.2를 gstatic CDN에서 동적 import
   - 로그인 안 함 → 로그인 창(`#gate`) → "둘러보기" 누르면 체험 모드(sessionStorage `gachitayo-browse`)
   - 로그인 → `onSnapshot`으로 6개 컬렉션 전체 구독, `writeMine()`이 `setDoc`

### Firebase
- 프로젝트 ID `gachitayo-24dde`, Firestore 위치 asia-northeast3(서울), Auth는 Google 로그인만, 승인된 도메인에 `ko0428ys.github.io`.
- `FB_CONFIG`는 index.html에 그대로 있음(공개돼도 되는 값, 보안은 규칙이 담당).
- 데이터: 사람마다 문서 1개(남의 문서는 못 씀 → 위조 방지)
  - `profiles/<uid>` `{name, avatarUrl, at}` (구글 이름·사진)
  - `rides/<uid>` `{list:{rid: ride}}` — ride: from,to,(fromLabel,toLabel),departAt,seats,meet,chat,fare,createdAt
  - `joins/<uid>` `{list:{rideKey: ts}}` (rideKey = host + "~" + rid)
  - `checkins/<uid>` `{at:{key: ts}, obj:{key: ts}}` (도착 체크 / 이의 제기)
  - `votes/<uid>` `{list:{key: [노쇼라고 표시한 uid]}}`
  - `surveys/<uid>` `{list:{key:{again, issues, note, at, skipped}}}`
- 규칙: 로그인한 사람은 모두 읽기, 쓰기는 `request.auth.uid == uid`인 자기 문서만. profiles는 필드/길이/https 사진만 허용.
- **⚠ 무료 한도**: 읽기 하루 5만. 앱을 열 때마다 모든 문서를 읽음(≈ 누적 가입자 × 3). 누적 50명까지는 넉넉, 100명 넘으면 빠듯. 초과 시 한국시간 다음 날 오후 4~5시에 풀림. 대책 후보: Blaze 전환+예산 알림, persistent cache, 데이터 구조 바꾸기(최근 방만 쿼리).

## 기능 목록
- **로그인 창**: "같이 가요! 세명대"(한 색으로 통일), 등장 애니메이션(택시 주행 → 글자 순서대로), 사용법 3단계, "Google로 시작하기" / "로그인 없이 먼저 둘러보기", 프로토타입 배지. `prefers-reduced-motion`이면 애니메이션 없음.
- **인앱 브라우저 대응**: 카톡·에타 등(`IN_APP` UA 검사)에서는 구글 로그인이 막혀서 "브라우저로 열기"(카톡 `kakaotalk://web/openExternal`, 안드로이드 `intent://`… 크롬).
- **방 만들기**: 출발/도착 목록 = 맨 위 "직접 입력" + 학교 안 13곳(후문·정문 입구, 세명·청풍·청룡·인성·예지·비룡학사, 인문학관, 사회과학관, 첨단정보학관, 이공학관, 도서관 — 좌표는 지도 검색값, 정문·후문은 대략). 시내 장소(제천역 등)는 `LEGACY_PLACES`로 예전 방·예시 데이터에서만 씀. 도착 기본값 = 직접 입력. 필터 "세명대에서 출발/로 가기"는 `onCampus()`(학교 장소이거나 좌표가 캠퍼스 0.9km 안). ⇅ 바꾸기, 달력(60일), 시간, 좌석 2~4, 만날 곳, **카카오 오픈채팅 링크 필수**(`https://open.kakao.com/o/...` 검사).
- **지도에서 고르기**(카카오맵 JS SDK, 키 `KAKAO_KEY`, 도메인 `https://ko0428ys.github.io` 등록됨): 출발/도착 칸 옆 "지도" 버튼 → 전체 화면 지도(고르면 select에 "지도: 이름" 옵션 추가, 버튼 파랗게), 가운데 핀 고정, 역지오코딩(건물명/도로명), 장소 검색(제천 반경 20km), 내 위치. 고른 좌표는 ride.fromPos/toPos로 저장 → 요금 계산 + 방 카드 장소를 누르면 카카오맵 링크. `MAP_OK`는 ko0428ys.github.io/localhost에서만 켜짐. (`openMapPicker`, `mapIdle`, `stopEl`)
- **예상 요금**: 충북 택시 기본 4,000원/2km, 이후 132m당 100원(비공식 출처). 거리 = 직선(haversine) × 1.35. 1인당 = 100원 단위 올림. 세명대→제천역 ≈ 7,800원 / 4명 1인 2,000원.
- **참여/나가기/대기**, 참여자에게 "오픈채팅 들어가기" 버튼.
- **필터**: 전체 / 세명대에서 출발 / 세명대로 가기 / 내가 탄 방.
- **노쇼 방지** (보증금은 2026-11-25에 뺌 — 진짜 돈은 PG 계약·사업자등록 필요해서 시제품에선 안 함. 앱은 돈을 받거나 맡지 않음)
  - 출발 10분 전부터 나가기 잠금
  - 출발 20분 전~30분 후 "도착했어요" 체크인
  - 출발 후 24시간 안에 체크인한 사람끼리 노쇼 투표(본인 제외 과반)
  - 체크인했거나 이의 제기 → "분쟁"(벌점 아님), 이의 제기는 30일에 1번
  - 노쇼 2회 = 방 만들기/참여 정지
- **탑승 온도**(당근 매너온도 방식): 처음 36.5℃, 정상 탑승 +0.5℃, 방장 운행 +0.2℃ 추가, 노쇼 −5℃. 탑승 결과(`verdict`)로 계산하므로 조작 불가. 기록 영구 보관, 출발 후 같이 탄 방은 삭제 불가. 방 카드 방장 옆 + 자리 툴팁 + 내 기록 게이지. (`computeTemps`, `tchip`, `tempColor`)
- **내 기록**: 탑승 온도, 노쇼 횟수, 같이 탄 횟수, 아낀 택시비(혼자 요금 − 내 1인분), 방장 운행 횟수(`myStats`).
- **탑승 후 한 줄 설문**(3일 안): 또 탈래요/글쎄요/아니요 + 불편 사항 + 한 줄.
- **이용 통계 탭**: 요약 4개, 노선별 막대, 요일×시간대 히트맵, 설문 결과 막대·후기.
- **이용 안내**: 방장/같이 타는 사람 탭, 시간순 타임라인(아이콘+짧은 문장), 매너 4칸 카드.
- **하단 안내**: 프로토타입 고지, 문의·기록 삭제 요청 메일.
- 다크 모드(시스템 설정 따라감).

## 디자인
- 토큰: --bg #F2F3F5, --ink #15171C, --accent #F0B01E(택시 노랑), --led #E0352B, --ok #1B8F5A, --blue #1D4ED8(다크 #7AA7FF). 폰트 Do Hyeon(제목) + IBM Plex Sans KR.
- 아이콘은 인라인 SVG(이모지 안 씀).

## 포스터 / QR
- QR → https://ko0428ys.github.io/gachitayo/ (크롬 "QR 코드 만들기"로 생성)
- 포스터는 Claude Design 아티팩트(A4 2종): 노란 버전, 조원 포스터와 합친 남색 버전("같이 가요! 세명대", 프로토타입 배지, 문의 메일). A4 비율이라 B4/A3로 확대 출력 가능.

## 작업할 때 주의
- 고치기 전 `git pull`. 한 파일이라 충돌 나기 쉬우니 작게 자주 커밋.
- push = 바로 실서비스 반영. 큰 변경은 로컬에서 `index.html`을 브라우저로 열어 체험 모드로 먼저 확인.
- 클래스 이름 충돌 주의(예전에 `.stack`이 통계 막대와 장소 칸에 같이 쓰여 칸이 잘렸음).
- 남이 쓴 값(이름·방 메모·채팅 링크)은 항상 `textContent`/`h()`로 넣기(innerHTML 금지). 링크는 `https://`만.
- 예시 데이터 오픈채팅 링크는 가짜(`sExample0`).

## 남은 일 / 아이디어
- 포스터 출력(화요일 4:30 이후, 학교 복사실 또는 시내 인쇄소) + 학교 게시 승인, 에타 홍보게시판.
- 3~4명이 투표·이의 제기까지 한 바퀴 실제 테스트.
- 읽기 한도 대책(위 참고).
- 송금 링크(카카오페이/토스) 버튼 + "송금했어요" 체크 — 서버 없이 가능.
- 출발 전 재확인 → 미확인 시 자리 자동 반납.
- 학교 계정(@semyung.ac.kr)만 로그인 허용 여부 결정.
- APK를 사이트 주소로 띄우게 바꾸기(로그인은 외부 브라우저로).
