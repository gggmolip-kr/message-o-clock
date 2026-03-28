# Message-First Billboard Redesign Handoff

## 목적

이번 변경은 메인 화면의 중심을 `시계/채팅`에서 `현재 전면 노출 중인 메시지`로 옮기는 작업이다.

제품 목표는 아래 2가지다.

1. 정각 경쟁심을 강하게 만든다.
2. 이긴 메시지가 메인 상단에서 광고처럼 보이게 만든다.

핵심 프레이밍은 다음과 같다.

- `정각에 메시지를 남긴다`가 아니라
- `정각을 이기면 내 문구가 다음 정각까지 메인 상단을 차지한다`

## 이번 구현에서 확정된 제품 규칙

- 메인 화면 첫 인상은 `현재 우승 메시지 히어로`가 담당한다.
- 작성창은 정각 전에도 항상 수정 가능하다.
- 실제 전송 가능 시간은 기존 규칙대로 `매시 00:00 ~ 00:59` 전체 1분이다.
- 메시지 길이 제한은 클라이언트/서버 모두 `140자`다.
- 메인 화면 하단은 `최근 우승 문구`가 우선이고, 랭킹은 메인에서 분리된 보조 정보다.
- 빈 상태에서는 샘플 메시지를 보여주지 않는다.

## 화면 구조

현재 메인 화면 정보 구조는 아래와 같다.

1. `TopBar`
2. `CurrentWinnerHero`
3. `ComposerCard`
4. `RecentWinnersRail`
5. `RankingSheet`

### 1. TopBar

- 앱명
- 서버 시간 칩
- 이용 안내 버튼
- 랭킹 버튼
- 디버그 뱃지

서버 시간 칩은 디버그 모드 진입 트리거도 겸한다.

### 2. CurrentWinnerHero

- 현재 전면 노출 중인 메시지를 가장 크게 보여준다.
- 포함 정보:
  - 상태 라벨
  - 메시지 본문
  - 작성자
  - 획득 슬롯
  - 다음 교체까지 남은 시간
- 실제 메시지가 없으면 빈 상태 카피를 보여준다.
- 마지막 1분에는 긴장감, 오픈 중에는 활성 상태가 강조된다.

### 3. ComposerCard

- 항상 편집 가능한 `textarea` 기반 작성 영역이다.
- 로그인 상태, 남은 시간, 문자 수, 혜택 카피, 성공/실패 배너를 함께 보여준다.
- CTA 규칙:
  - 비로그인: `로그인하고 도전하기`
  - 로그인 + 잠김: `HH:00에 전송 열림`
  - 오픈 중: `지금 전면 노출 도전`
  - 전송 중: `전송 중...`
- 초안은 `localStorage`에 저장되고 성공 시에만 비워진다.

### 4. RecentWinnersRail

- 최신 우승 메시지 다음 6개를 가로 레일로 보여준다.
- 채팅 피드가 아니라 `지난 헤드라인 모음` 성격이다.
- 최신순 그대로 사용하며 reverse 하지 않는다.

### 5. RankingSheet

- 중앙 모달이 아니라 모바일 바텀시트로 구현되었다.
- 오버레이 클릭, 닫기 버튼, `Escape`로 닫힌다.
- 메인 화면 정보 위계에 영향을 주지 않도록 보조 정보로 유지한다.

## 상태 모델

`useServerTime`가 아래 상태를 제공한다.

- `phase: "idle" | "last_minute" | "open"`
- `secondsUntilNextHour`
- `secondsRemainingInOpenWindow`

의미는 다음과 같다.

- `idle`: 일반 대기 상태
- `last_minute`: `59:00 ~ 59:59`
- `open`: `00:00 ~ 00:59`

디버그 모드가 켜지면 실제 서버 상태 대신 디버그 phase가 우선한다.

## 이번에 바뀐 핵심 파일

### 메인 조립

- `src/App.tsx`
  - 메인 레이아웃 전면 재구성
  - 샘플 메시지 제거
  - 드래프트 저장/복원
  - 성공/실패 후 hero 및 랭킹 refetch 연결

### 새 프레젠테이션 컴포넌트

- `src/components/TopBar.tsx`
- `src/components/CurrentWinnerHero.tsx`
- `src/components/ComposerCard.tsx`
- `src/components/RecentWinnersRail.tsx`
- `src/components/RankingSheet.tsx`

### 시간 처리

- `src/hooks/useServerTime.ts`
  - 서버 시간 오프셋 기반 하이브리드 시계로 변경
  - 평시 10초, 마지막 1분/오픈 중 1초 단위 재동기화
  - UI는 100ms 단위로 갱신

### 랭킹 처리

- `src/hooks/useRanking.ts`
  - `refetch` 반환 추가
  - 랭킹 시트 오픈 및 제출 성공 후 재호출 가능

### 공용 포맷 함수

- `src/messageClock.ts`
  - 슬롯 라벨 및 카운트다운 포맷 유틸

### 스타일

- `src/index.css`
  - 메시지 중심 빌보드 스타일로 전면 재작성
  - hero / composer / rail / sheet / landing 포함
  - `prefers-reduced-motion` 대응 포함

### 서버 검증

- `supabase/functions/submit-message/index.ts`
  - 공백 메시지 거부
  - 140자 초과 거부
  - 저장 메시지 trim 처리

## 중요한 구현 디테일

- `messages[0]`이 현재 hero 메시지다.
- `messages.slice(1, 7)`이 최근 우승 레일 데이터다.
- 내 메시지 여부는 `display_name`이 아니라 `user_key`로 판단한다.
- 자동 스크롤 로직은 제거했다.
- 랭킹은 메인에 상시 노출하지 않는다.
- landing 문구도 새 제품 프레이밍에 맞게 수정했다.

## 검증 결과

실행한 검증:

- `npm exec tsc --noEmit`
- `./node_modules/.bin/vite build --outDir /tmp/message-o-clock-app-build-2`

둘 다 통과했다.

## 현재 남아 있는 이슈 / 후속 후보

### 1. 번들 크기 경고

`vite build`는 성공하지만 JS 청크가 커서 chunk size warning이 뜬다.

후속으로 고려할 수 있는 것:

- `canvas-confetti` 동적 import
- 랭킹 시트 동적 import
- manual chunk 분리

### 2. 시각 디테일 미세조정

실기기에서 아래 항목은 추가 튜닝 여지가 있다.

- hero 높이
- rail 카드 폭
- textarea 최소 높이
- idle / last_minute / open 상태 간 대비 강도

### 3. 인증 신뢰 모델

이번 작업에서는 UX/UI 중심으로만 수정했고, auth hardening은 하지 않았다.

즉 아래는 그대로다.

- `submit-message`가 본문 `user_key`, `user_display_name`를 사용
- Edge Function 배포 설정의 JWT 검증 문제는 손대지 않음

## 다른 에이전트가 이어서 작업할 때 주의할 점

- 메인 화면의 우선순위를 다시 `시계 중심`으로 되돌리지 말 것
- 최근 우승 레일을 세로 피드로 되돌리지 말 것
- 빈 상태에서 샘플 메시지를 다시 넣지 말 것
- 메시지 길이 제한은 클라이언트와 서버가 반드시 같이 움직여야 함
- `useServerTime` 인터페이스 변경에 맞춰 새 화면 상태를 해석해야 함

## 추천 다음 작업

1. 모바일 실기기에서 spacing, hero 높이, rail 밀도 미세조정
2. 번들 분할로 build warning 제거
3. 필요하면 hero 상단에 `이번 슬롯 승자` 배지를 더 강하게 추가
