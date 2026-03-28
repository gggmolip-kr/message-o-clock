# 토스 로그인 구현 가이드 (정각에 땡)

앱인토스 문서와 예제를 참고한 토스 로그인 구현 가이드입니다.

---

## 1. 전체 흐름

```
[클라이언트]                    [서버: toss-login Edge Function]
     │                                      │
     │  1. appLogin() 호출                  │
     │  ← authorizationCode, referrer      │
     │                                      │
     │  2. POST /toss-login                 │
     │  { authorizationCode, referrer } ──→│
     │                                      │  3. 토스 API 호출
     │                                      │  (generate-token → login-me)
     │                                      │
     │  ← { user_key, display_name }       │
     │  4. 로그인 완료                       │
```

- **클라이언트**: `appLogin()`으로 인가 코드만 받음
- **서버**: 인가 코드로 토큰 교환 → 사용자 정보 조회 → `user_key`, `display_name` 반환

---

## 2. 클라이언트 구현 (이미 적용됨)

### 2.1 SDK import

```ts
import { appLogin } from "@apps-in-toss/web-framework";
```

### 2.2 로그인 함수

```ts
const login = useCallback(async () => {
  setLoading(true);
  setError(null);
  try {
    const { authorizationCode, referrer } = await appLogin();

    const res = await fetch(`${base}/toss-login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getAnonKey()}`,
      },
      body: JSON.stringify({ authorizationCode, referrer }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "로그인 실패");

    setUser({ user_key: data.user_key, display_name: data.display_name });
  } catch (e) {
    setError(e instanceof Error ? e.message : "로그인에 실패했어요.");
  } finally {
    setLoading(false);
  }
}, []);
```

### 2.3 appLogin 반환값

| 필드 | 설명 |
|------|------|
| `authorizationCode` | 인가 코드 (유효 10분, 일회성) |
| `referrer` | `DEFAULT`(토스앱) 또는 `SANDBOX`(샌드박스) |

### 2.4 주의사항

- 인가 코드는 **클라이언트에 오래 두지 말 것**
- **서버에서만** 토큰 교환 수행
- `authorizationCode`는 재사용 불가

---

## 3. 서버 구현 (toss-login Edge Function)

### 3.1 샌드박스 (개발/테스트)

**Supabase Edge Function Secrets 설정**

- `TOSS_SANDBOX_BYPASS=true` 추가

이렇게 하면 mTLS 없이 `authorizationCode` 해시로 `user_key`를 만들어 테스트할 수 있습니다.

### 3.2 프로덕션 (실서비스)

**필요한 설정**

1. **앱인토스 콘솔**에서 토스 로그인 연동
2. **cert.support@toss.im**으로 아래 정보 전달:
   - 웹/앱 여부
   - 회원 관리 키 (CI, 이메일 등)
   - 사용자 권한 목록
   - 로고, 약관, redirect_uri 등

3. **발급받을 정보**
   - `clientId`
   - `clientSecret`
   - 복호화 키

4. **Supabase Edge Function Secrets**
   - `TOSS_MTLS_CERT`: mTLS 인증서
   - `TOSS_MTLS_KEY`: mTLS 개인키
   - `TOSS_DECRYPT_KEY`: 복호화 키 (Base64, 토스 콘솔 이메일로 수신)
   - `TOSS_DECRYPT_AAD`: AAD (예: `TOSS`)

### 3.3 토스 API 호출 (프로덕션)

```
POST https://apps-in-toss-api.toss.im/api-partner/v1/apps-in-toss/user/oauth2/generate-token
Body: { authorizationCode, referrer }
→ accessToken, refreshToken

GET .../user/oauth2/login-me
Header: Authorization: Bearer {accessToken}
→ userKey, name 등
```

---

## 4. 앱인토스 콘솔 설정

1. **앱 등록**: `message-o-clock` 앱 등록
2. **토스 로그인 연동**: 콘솔에서 토스 로그인 활성화
3. **약관/동의**: 필수·선택 약관 등록 → **[TERMS_CONSENT_GUIDE.md](./TERMS_CONSENT_GUIDE.md)** 참고
4. **로고**: 원형 600x600px 권장

---

## 5. 테스트 방법

### 5.1 샌드박스

1. 앱인토스 샌드박스 앱 설치
2. `intoss://message-o-clock` 스킴으로 접속
3. "토스 로그인" 버튼 클릭
4. `TOSS_SANDBOX_BYPASS=true` 시: 별도 인증 없이 "샌드박스 유저"로 로그인

### 5.2 실기기 (토스앱 내)

1. 앱인토스 콘솔에서 앱 배포
2. 토스앱에서 해당 미니앱 실행
3. "토스 로그인" 클릭 → 토스 로그인 화면 → 동의 후 로그인

---

## 6. 현재 구현 상태

| 항목 | 상태 |
|------|------|
| 클라이언트 appLogin | ✅ 구현됨 |
| toss-login Edge Function | ✅ 구현됨 |
| 샌드박스 테스트 | ✅ TOSS_SANDBOX_BYPASS로 가능 |
| 프로덕션 mTLS | ⚠️ 인증서 설정 필요 |

---

## 7. 참고 문서

- [앱인토스 콘솔 약관/동의 설정 가이드](./TERMS_CONSENT_GUIDE.md) – 동의서 URL, 약관 등록 상세
- [토스 로그인 개발하기](https://developers-apps-in-toss.toss.im/login/develop.md)
- [appLogin API](https://developers-apps-in-toss.toss.im/bedrock/reference/framework/로그인/appLogin.md)
- [with-app-login 예제](https://github.com/toss/apps-in-toss-examples/tree/main/with-app-login)
