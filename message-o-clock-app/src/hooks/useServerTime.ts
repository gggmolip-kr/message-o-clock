import { useEffect, useMemo, useState } from "react";
import { getAnonKey, getFunctionsUrl } from "@/supabase";

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const TICK_INTERVAL_MS = 100;

export type ClockPhase = "idle" | "last_minute" | "open";

export interface ServerTimeState {
  kst: string;
  hour: number;
  minute: number;
  second: number;
  millisecond: number;
  isOnTheHour: boolean;
  loading: boolean;
  error: string | null;
  phase: ClockPhase;
  secondsUntilNextHour: number;
  secondsRemainingInOpenWindow: number;
  /** 10초 이하 표기용 (소수점 포함) */
  secondsUntilNextHourFine: number;
  secondsRemainingInOpenWindowFine: number;
}

interface ClockParts {
  hour: number;
  minute: number;
  second: number;
  millisecond: number;
}

export function useServerTime(): ServerTimeState {
  const [offsetMs, setOffsetMs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, TICK_INTERVAL_MS);

    return () => window.clearInterval(id);
  }, []);

  const serverNowMs = nowMs + offsetMs;
  const parts = useMemo(() => toKstParts(serverNowMs), [serverNowMs]);
  const phase: ClockPhase = parts.minute === 0 ? "open" : parts.minute === 59 ? "last_minute" : "idle";
  const syncIntervalMs = phase === "idle" ? 10_000 : 1_000;

  useEffect(() => {
    let cancelled = false;

    const syncTime = async () => {
      const base = getFunctionsUrl();
      if (!base) {
        if (!cancelled) {
          setLoading(false);
          setError("Supabase URL not configured");
        }
        return;
      }

      const requestStartedAt = Date.now();

      try {
        const response = await fetch(`${base}/get-server-time`, {
          headers: { Authorization: `Bearer ${getAnonKey()}` },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch server time");
        }

        const data = await response.json();
        const requestCompletedAt = Date.now();
        const midpointMs = requestStartedAt + (requestCompletedAt - requestStartedAt) / 2;
        const serverResponseMs = new Date(data.iso).getTime();

        if (!cancelled) {
          setOffsetMs(serverResponseMs - midpointMs);
          setLoading(false);
          setError(null);
        }
      } catch (caughtError) {
        if (!cancelled) {
          setLoading(false);
          setError(caughtError instanceof Error ? caughtError.message : "Unknown error");
        }
      }
    };

    void syncTime();
    const id = window.setInterval(() => {
      void syncTime();
    }, syncIntervalMs);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [syncIntervalMs]);

  const kst = formatKst(parts);
  const secondsUntilNextHour = getSecondsUntilNextHour(parts);
  const secondsRemainingInOpenWindow = phase === "open" ? getSecondsRemainingInOpenWindow(parts) : 0;
  const secondsUntilNextHourFine = getSecondsUntilNextHourFine(parts);
  const secondsRemainingInOpenWindowFine = phase === "open" ? getSecondsRemainingInOpenWindowFine(parts) : 0;

  return {
    kst,
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second,
    millisecond: parts.millisecond,
    isOnTheHour: phase === "open",
    loading,
    error,
    phase,
    secondsUntilNextHour,
    secondsRemainingInOpenWindow,
    secondsUntilNextHourFine,
    secondsRemainingInOpenWindowFine,
  };
}

function toKstParts(serverNowMs: number): ClockParts {
  const kst = new Date(serverNowMs + KST_OFFSET_MS);

  return {
    hour: kst.getUTCHours(),
    minute: kst.getUTCMinutes(),
    second: kst.getUTCSeconds(),
    millisecond: kst.getUTCMilliseconds(),
  };
}

function formatKst(parts: ClockParts): string {
  return `${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}:${String(parts.second).padStart(2, "0")}.${String(parts.millisecond).padStart(3, "0")}`;
}

function getSecondsUntilNextHour(parts: ClockParts): number {
  const elapsedMs = ((parts.minute * 60) + parts.second) * 1000 + parts.millisecond;
  return Math.max(0, Math.ceil((60 * 60 * 1000 - elapsedMs) / 1000));
}

function getSecondsRemainingInOpenWindow(parts: ClockParts): number {
  const elapsedMs = (parts.second * 1000) + parts.millisecond;
  return Math.max(0, Math.ceil((60 * 1000 - elapsedMs) / 1000));
}

function getSecondsUntilNextHourFine(parts: ClockParts): number {
  const elapsedMs = ((parts.minute * 60) + parts.second) * 1000 + parts.millisecond;
  return Math.max(0, (60 * 60 * 1000 - elapsedMs) / 1000);
}

function getSecondsRemainingInOpenWindowFine(parts: ClockParts): number {
  const elapsedMs = (parts.second * 1000) + parts.millisecond;
  return Math.max(0, (60 * 1000 - elapsedMs) / 1000);
}
