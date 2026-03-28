# 정각에 땡

한국 시간 정각에 딱 1명, 선착순으로 메시지를 남길 수 있는 앱인토스 미니앱입니다.

## 기능

- **정각에만 전송**: 00:00, 01:00, … 23:00 (KST)에만 메시지 전송 버튼 활성화
- **선착순 1명**: 같은 시간대에 여러 명이 눌러도 첫 번째만 등록
- **서버 시간 표시**: 시/분/초 및 밀리초 (HH:mm:ss.SSS)
- **토스 로그인**: 앱인토스 토스 로그인 연동
- **랭킹**: 메시지 수 랭킹, 시간대별 점유율 랭킹
- **디버그 모드**: 시계를 5번 연속 탭하면 정각 1분 전~정각 1분 후 UX를 2분간 체험 가능
- **첫 랜딩 안내**: 첫 방문 시 앱 소개/참여방법 랜딩을 먼저 보여준 뒤 시작하기로 메인 화면 진입

## 첫 랜딩 화면

- 최초 1회 랜딩이 노출됩니다.
- `시작하기`를 누르면 메인 채팅 화면으로 이동하고 이후에는 자동으로 스킵됩니다.
- 다시 보고 싶으면 브라우저/웹뷰 저장소에서 `message-o-clock-landing-seen` 값을 삭제하면 됩니다.

## 개발 환경

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수

`.env` 파일 생성 (`.env.example` 참고):

```
VITE_SUPABASE_URL=https://xynildkfgswxqgselxax.supabase.co
VITE_SUPABASE_ANON_KEY=your_publishable_key
```

### 3. Supabase 데이터베이스 설정

Supabase 프로젝트에 마이그레이션 적용:

```bash
# Supabase CLI 설치 후
supabase db push
# 또는 Supabase Dashboard > SQL Editor에서
# supabase/migrations/20250225000000_create_message_o_clock_tables.sql 실행
```

### 4. Realtime (선택)

메시지 목록 실시간 갱신: Supabase Dashboard > Database > Replication에서 `messages_message_o_clock` 테이블 Realtime 활성화

### 5. Edge Functions 배포

**사전에 한 번만 실행:**
```bash
npx supabase login   # 브라우저가 열리면 로그인 완료
```

**배포 실행:**
```bash
npm run deploy:functions
```

또는 개별 배포:
```bash
npx supabase functions deploy get-server-time --project-ref xynildkfgswxqgselxax
npx supabase functions deploy submit-message --project-ref xynildkfgswxqgselxax
npx supabase functions deploy toss-login --project-ref xynildkfgswxqgselxax
```

**toss-login Secrets** (Supabase Dashboard > Edge Functions > toss-login > Secrets 또는 CLI):

| Secret | 용도 | 예시 |
|--------|------|------|
| `TOSS_SANDBOX_BYPASS` | 샌드박스 데모 (mTLS 없이 테스트) | `true` |
| `TOSS_DECRYPT_KEY` | 토스 API 응답 복호화 키 (Base64) | 토스 콘솔 이메일 수신값 |
| `TOSS_DECRYPT_AAD` | 복호화 AAD | `TOSS` |

CLI로 등록 예시:
```bash
npx supabase secrets set TOSS_DECRYPT_KEY="ND2N/aYrGpW1ojEA4+RgPCTZkgPESx+ld2EmYy8GHUw=" --project-ref xynildkfgswxqgselxax
npx supabase secrets set TOSS_DECRYPT_AAD="TOSS" --project-ref xynildkfgswxqgselxax
```

### 6. 앱 실행

```bash
npm run dev
```

**ait dev가 동작하지 않을 때** (브라우저에서만 테스트):

```bash
npm run dev:vite
```

→ http://localhost:5173/ 에서 접속

### 7. 샌드박스에서 테스트 (실기기)

**공통 준비**
1. `npm run dev:vite` 실행 (개발 서버 포트 5173)
2. PC와 실기기가 **같은 Wi-Fi**에 연결
3. `granite.config.ts`(또는 `ait.config.ts`)의 `web.host`를 PC IP로 설정 (`ipconfig getifaddr en0`으로 확인)

**iOS 실기기 (Metro 서버 주소 세팅)**

1. **개발 서버 실행**: `npm run dev:vite` (포트 5173)
2. **PC IP 확인**: `ipconfig getifaddr en0` → 예: `192.168.200.176`
3. **샌드박스 앱** 실행 → "로컬 네트워크" 권한 **허용**
4. **Metro 서버 주소** 입력 (아래 형식 중 하나 시도):
   - `192.168.200.176:5173`
   - `http://192.168.200.176:5173`
   - `192.168.200.176` (일부 버전)
5. **저장** 후 **"Bedrock 열기"** 또는 **"스키마 열기"** 클릭
6. 스킴 입력: `intoss://only-at-o-clock-v1` → 접속
7. `Bundling {n}%...` 표시되면 연결 성공

**로컬 서버를 찾을 수 없을 때**
- `granite.config.ts`(또는 `ait.config.ts`)의 `web.host`를 PC IP와 동일하게 설정
- `web.commands.dev`에 `vite --host` 포함 확인
- 샌드박스 Metro 주소 = `[PC_IP]:5173` 또는 `http://[PC_IP]:5173`
- PC 방화벽에서 5173 포트 허용
- 설정 → 앱인토스 → 로컬 네트워크 ON

**Android 실기기 (USB 연결)**
1. USB로 PC에 연결
2. `adb reverse tcp:8081 tcp:8081` 및 `adb reverse tcp:5173 tcp:5173` 실행
3. 샌드박스에서 `intoss://only-at-o-clock-v1` 입력 후 접속

## 프로젝트 구조

```
message-o-clock-app/
├── granite.config.ts    # 앱인토스 설정
├── src/
│   ├── App.tsx         # 메인 UI
│   ├── hooks/          # useServerTime, useAuth, useMessages, useRanking
│   └── supabase.ts     # Supabase 클라이언트
├── supabase/
│   ├── migrations/     # DB 스키마
│   └── functions/      # Edge Functions
└── .env
```

## 테이블

- `messages_message_o_clock`: 메시지 (slot_date, hour_slot UNIQUE)
- `users_message_o_clock`: 사용자 및 랭킹 (user_key, message_count, hour_slots)
