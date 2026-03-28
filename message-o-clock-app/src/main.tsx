import { createRoot } from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { AppWithTossProvider } from "./AppWithTossProvider";
import "./index.css";

// 핀치 줌 제스처 차단 (iOS Safari gesturestart + 멀티터치 touchmove)
document.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: false });
document.addEventListener("gesturechange", (e) => e.preventDefault(), { passive: false });
document.addEventListener("gestureend", (e) => e.preventDefault(), { passive: false });
document.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches.length > 1) e.preventDefault();
  },
  { passive: false },
);

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary fallback={<App />}>
    <AppWithTossProvider />
  </ErrorBoundary>
);
