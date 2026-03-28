# 샌드박스 데모 가이드

## 사전 준비

1. **앱인토스 콘솔** (https://apps-in-toss.toss.im)에서 `message-o-clock` 앱 등록
2. **Supabase** 프로젝트에 마이그레이션 적용
3. **Edge Functions** 배포 및 `TOSS_SANDBOX_BYPASS=true` 설정

## 실행 순서

### 1. 로컬 서버 실행

```bash
cd message-o-clock-app
npm run dev
```

Metro + Vite 서버가 실행됩니다 (포트 8081, 5173).

### 2. 샌드박스 앱에서 접속

**중요: 샌드박스 앱에서 "서버 주소"를 먼저 입력해야 합니다.**

1. **앱인토스 샌드박스 앱** 실행
2. **서버 주소 입력** 화면에서 주소 입력:
   - **iOS 시뮬레이터/실기기**: PC IP `192.168.200.110` (granite.config host와 동일)
   - **iOS 실기기**: PC IP (예: `192.168.200.110`) - `ipconfig getifaddr en0`로 확인
3. 저장 후 **스킴 입력**: `intoss://message-o-clock` → **스키마 열기** 또는 **Bedrock 열기**

**기기별 추가 설정:**
- **iOS 시뮬레이터**: host를 `localhost`로 변경해도 됨
- **iOS 실기기**: PC와 같은 Wi-Fi 연결, "로컬 네트워크" 권한 허용
- **Android 에뮬레이터**: `adb reverse tcp:8081 tcp:8081` 및 `adb reverse tcp:5173 tcp:5173` 실행

### 3. 테스트 시나리오

1. **토스 로그인**: "토스 로그인" 버튼 클릭 시 앱인토스 인증 화면 표시 (TOSS_SANDBOX_BYPASS=true 시 자동 생성)
2. **서버 시간 확인**: 상단에 HH:mm:ss.SSS 형식으로 표시
3. **정각 전송**: 한국 시간 정각(00:00, 01:00, …)에 메시지 입력 후 "메시지 전송" 클릭
4. **선착순 확인**: 동일 시간대에 두 명이 동시 전송 시 1명만 성공

**정각 테스트 팁**: 서버 시간이 정각에 가까워질 때까지 대기 후 전송 버튼이 활성화되면 클릭

---

## 트러블슈팅: -1004 (서버에 연결할 수 없습니다)

1. **서버 주소**: 샌드박스 앱에 `192.168.200.110` 입력 (granite.config.ts host와 동일)
2. **같은 Wi-Fi**: Mac과 폰이 동일 네트워크에 연결
3. **방화벽**: Mac 시스템설정 > 방화벽에서 Node 허용
4. **서버 실행 확인**: `npm run dev` 실행 후 터미널에 `http://192.168.200.110:5173` 등 표시되는지 확인
5. **IP 변경 시**: Wi-Fi 바꾸면 `ipconfig getifaddr en0`로 새 IP 확인 후 granite.config.ts와 샌드박스 서버 주소 모두 수정
