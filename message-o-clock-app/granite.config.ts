import { defineConfig } from "@apps-in-toss/web-framework/config";

export default defineConfig({
  appName: "only-at-o-clock-v1",
  brand: {
    displayName: "정각에 땡",
    primaryColor: "#3182F6",
    // 600x600 브랜드 로고. AppsInToss 콘솔 업로드 후 static.toss.im CDN URL 사용
    icon: "https://static.toss.im/appsintoss/24295/ff58fcea-1424-46d3-b77e-b9511ac258cb.png",
    bridgeColorMode: "basic",
  },
  web: {
    host: "192.168.200.176", // PC IP - iOS 실기기 Metro/서버 주소 (ipconfig getifaddr en0)
    port: 5173,
    commands: {
      dev: "vite --host",
      build: "vite build",
    },
  },
  native: false, // WebView 전용 - Metro/RN 인식 방지
  permissions: [],
  outdir: "dist",
  webViewProps: {
    type: "partner",
  },
});
