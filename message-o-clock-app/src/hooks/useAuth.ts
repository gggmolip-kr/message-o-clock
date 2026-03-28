import { useState, useCallback, useEffect } from "react";
import { Analytics, appLogin, getIsTossLoginIntegratedService } from "@apps-in-toss/web-framework";
import { getFunctionsUrl, getAnonKey } from "@/supabase";

function isInTossWebView(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as Window & { __MICRO_FRONTEND__?: unknown; __appsInToss?: unknown };
  return !!(w.__MICRO_FRONTEND__ ?? w.__appsInToss);
}

export interface User {
  user_key: number;
  display_name: string;
}

const AUTH_STORAGE_KEY = "message-o-clock-auth";

function loadStoredUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { user_key?: number; display_name?: string };
    if (typeof parsed?.user_key === "number" && typeof parsed?.display_name === "string") {
      return { user_key: parsed.user_key, display_name: parsed.display_name };
    }
  } catch {
    /* ignore */
  }
  return null;
}

function saveStoredUser(user: User | null) {
  if (typeof window === "undefined") return;
  if (user) {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  } else {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  }
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(loadStoredUser);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    saveStoredUser(user);
  }, [user]);

  // 토스 앱에서 로그인 연결 끊기 시 로컬 사용자 데이터 삭제 (가이드 준수)
  const verifyTossIntegration = useCallback(() => {
    if (!user || !isInTossWebView()) return;

    getIsTossLoginIntegratedService()
      .then((integrated) => {
        if (integrated === false) {
          setUser(null);
        }
      })
      .catch(() => {
        /* API 미지원(브라우저 등) 시 무시 */
      });
  }, [user]);

  useEffect(() => {
    verifyTossIntegration();
  }, [verifyTossIntegration]);

  useEffect(() => {
    if (!user || !isInTossWebView()) return;

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        verifyTossIntegration();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [user, verifyTossIntegration]);

  const login = useCallback(async () => {
    setLoading(true);
    setError(null);

    const maxRetries = 3;
    let lastError: Error | null = null;

    try {
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          const { authorizationCode, referrer } = await appLogin();
          const base = getFunctionsUrl();
          if (!base) throw new Error("Supabase URL not configured");

          const res = await fetch(`${base}/toss-login`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${getAnonKey()}`,
            },
            body: JSON.stringify({ authorizationCode, referrer }),
          });

          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.message || data.error || "로그인 실패");

          Analytics.click({ button_name: "login_success", log_name: "login_success" });
          setUser({ user_key: data.user_key, display_name: data.display_name });
          return;
        } catch (e) {
          lastError = e instanceof Error ? e : new Error(String(e));
          const isRetryable =
            lastError.message.includes("Failed to fetch") ||
            lastError.message.includes("network") ||
            lastError.message.includes("timeout");

          if (attempt < maxRetries && isRetryable) {
            const delayMs = Math.min(1000 * 2 ** attempt, 8000);
            await new Promise((r) => setTimeout(r, delayMs));
          } else {
            break;
          }
        }
      }

      setError(lastError instanceof Error ? lastError.message : "로그인에 실패했어요.");
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  return { user, loading, error, login, logout };
}
