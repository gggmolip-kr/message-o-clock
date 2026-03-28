import { TDSMobileAITProvider } from "@toss/tds-mobile-ait";
import App from "./App";

/**
 * TDSMobileAITProvider는 앱인토스 샌드박스 WebView 내에서만 정상 동작합니다.
 * 브라우저에서 localhost로 직접 접속 시 "deploymentId is not a constant handler" 에러가 발생할 수 있어
 * 인토스 환경이 아닐 때는 App만 렌더링합니다.
 */
function isInTossWebView(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as Window & { __MICRO_FRONTEND__?: unknown; __appsInToss?: unknown };
  return !!(w.__MICRO_FRONTEND__ ?? w.__appsInToss);
}

export function AppWithTossProvider() {
  if (isInTossWebView()) {
    return (
      <TDSMobileAITProvider>
        <App />
      </TDSMobileAITProvider>
    );
  }
  return <App />;
}
