import { useCallback, useEffect, useRef, useState } from "react";
import { Analytics } from "@apps-in-toss/web-framework";
import confetti from "canvas-confetti";
import { CurrentWinnerHero } from "@/components/CurrentWinnerHero";
import { ComposerCard } from "@/components/ComposerCard";
import { RankingSheet } from "@/components/RankingSheet";
import { RecentWinnersRail } from "@/components/RecentWinnersRail";
import { SafeArea } from "@/components/SafeArea";
import { TopBar } from "@/components/TopBar";
import { useAuth } from "@/hooks/useAuth";
import { useMessages } from "@/hooks/useMessages";
import { ClockPhase, useServerTime } from "@/hooks/useServerTime";
import { useHourSlotRanking, useMessageCountRanking } from "@/hooks/useRanking";
import { formatHourSlotLabel } from "@/messageClock";
import { getAnonKey, getFunctionsUrl } from "@/supabase";

const PRACTICE_MODE_DURATION_MS = 2 * 60 * 1000;
const DRAFT_STORAGE_KEY = "message-o-clock-draft";
const LANDING_STORAGE_KEY = "message-o-clock-landing-seen";
const MAX_MESSAGE_LENGTH = 140;
const ONE_MINUTE_BEFORE_MESSAGES = [
  "곧 정각. 이번 슬롯의 메인 상단은 누구 문구가 차지할까요?",
  "다음 헤드라인 자리가 곧 열립니다.",
  "한 줄만 먼저 도착하면 메인 상단이 내 광고판이 됩니다.",
  "정각 1등 문구는 모두가 가장 먼저 보게 돼요.",
  "이번 슬롯을 잡으면 내 메시지가 메인 상단에 걸립니다.",
  "60초 뒤면 새로운 헤드라인 경쟁이 시작됩니다.",
];

function App() {
  const {
    error: timeError,
    hour,
    kst,
    loading: timeLoading,
    minute,
    phase,
    second,
    secondsRemainingInOpenWindow,
    secondsRemainingInOpenWindowFine,
    secondsUntilNextHour,
    secondsUntilNextHourFine,
  } = useServerTime();

  // 정각 10초 전~정각: 소수점 3자리(밀리초) 표기
  const showMilliseconds = (minute === 59 && second >= 50) || (minute === 0);
  const { error: authError, loading: authLoading, login, logout, user } = useAuth();
  const { loading: messagesLoading, messages, refetch } = useMessages();
  const {
    loading: messageRankingLoading,
    ranking: messageRanking,
    refetch: refetchMessageRanking,
  } = useMessageCountRanking(5);
  const {
    loading: slotRankingLoading,
    ranking: slotRanking,
    refetch: refetchSlotRanking,
  } = useHourSlotRanking(5);

  const [messageInput, setMessageInput] = useState(() => {
    if (typeof window === "undefined") return "";
    return window.localStorage.getItem(DRAFT_STORAGE_KEY) ?? "";
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<"success" | "taken" | "error" | "practice_success" | null>(null);
  const [submitErrorDetail, setSubmitErrorDetail] = useState<string | null>(null);
  const [showRanking, setShowRanking] = useState(false);
  const [hasSeenLanding, setHasSeenLanding] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(LANDING_STORAGE_KEY) === "true";
  });
  const [practiceStartTime, setPracticeStartTime] = useState<number | null>(null);
  const [practiceElapsed, setPracticeElapsed] = useState(0);
  const [practiceMessage, setPracticeMessage] = useState<{ message: string; display_name: string } | null>(null);
  const [oneMinuteMessageIndex, setOneMinuteMessageIndex] = useState(0);
  const tapCountRef = useRef(0);
  const tapTimeoutRef = useRef<number | null>(null);

  const isPracticeMode = practiceStartTime !== null && practiceElapsed < PRACTICE_MODE_DURATION_MS / 1000;
  const practicePhase: ClockPhase | null = isPracticeMode
    ? practiceElapsed < 60
      ? "last_minute"
      : "open"
    : null;
  const effectivePhase = practicePhase ?? phase;
  const effectiveSecondsUntilNextHour = isPracticeMode
    ? Math.max(0, Math.ceil(practicePhase === "last_minute" ? 60 - practiceElapsed : 120 - practiceElapsed))
    : secondsUntilNextHour;
  const effectiveSecondsUntilNextHourFine = isPracticeMode
    ? Math.max(0, practicePhase === "last_minute" ? 60 - practiceElapsed : 120 - practiceElapsed)
    : secondsUntilNextHourFine;
  const effectiveSecondsRemainingInOpenWindow = isPracticeMode && practicePhase === "open"
    ? Math.max(0, Math.ceil(120 - practiceElapsed))
    : effectivePhase === "open"
      ? secondsRemainingInOpenWindow
      : 0;
  const effectiveSecondsRemainingInOpenWindowFine = isPracticeMode && practicePhase === "open"
    ? Math.max(0, 120 - practiceElapsed)
    : effectivePhase === "open"
      ? secondsRemainingInOpenWindowFine
      : 0;

  const heroMessage = messages[0] ?? null;
  const recentWinners = messages.slice(1, 7);
  const displayHeroMessage = isPracticeMode && practiceMessage
    ? {
        id: "practice",
        message: practiceMessage.message,
        user_display_name: practiceMessage.display_name,
        user_key: user?.user_key ?? 888888888,
        slot_date: new Date().toISOString().slice(0, 10),
        hour_slot: hour,
        created_at: "",
      }
    : heroMessage;
  const isHeroMine = Boolean(
    (user && displayHeroMessage && user.user_key === (displayHeroMessage as { user_key?: number }).user_key) ||
    (isPracticeMode && practiceMessage)
  );
  const practiceUser = isPracticeMode ? { user_key: 888888888, display_name: "연습 모드 유저" } : null;
  const activeUser = user ?? practiceUser;
  const timeLabel = timeLoading ? "--:--:--" : showMilliseconds ? kst : (kst.split(".")[0] ?? "--:--:--");
  const nextOpenLabel = formatHourSlotLabel((hour + 1) % 24);
  const hasDraft = messageInput.trim().length > 0;

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (messageInput) {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, messageInput);
    } else {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    }
  }, [messageInput]);

  useEffect(() => {
    if (showRanking) {
      Analytics.impression({ screen_name: "ranking_sheet", log_name: "ranking_sheet_open" });
      void refetchMessageRanking();
      void refetchSlotRanking();
    }
  }, [refetchMessageRanking, refetchSlotRanking, showRanking]);

  const hasLoggedLandingRef = useRef(false);
  const hasLoggedMainRef = useRef(false);
  useEffect(() => {
    if (!hasSeenLanding && !hasLoggedLandingRef.current) {
      hasLoggedLandingRef.current = true;
      Analytics.impression({ screen_name: "landing", log_name: "landing_screen" });
    }
  }, [hasSeenLanding]);
  useEffect(() => {
    if (hasSeenLanding && !hasLoggedMainRef.current) {
      hasLoggedMainRef.current = true;
      Analytics.screen({ log_name: "main_screen" });
    }
  }, [hasSeenLanding]);

  useEffect(() => {
    if (!practiceStartTime) return;

    const id = window.setInterval(() => {
      const elapsed = (Date.now() - practiceStartTime) / 1000;
      setPracticeElapsed(elapsed);

      if (elapsed >= PRACTICE_MODE_DURATION_MS / 1000) {
        setPracticeStartTime(null);
        setPracticeElapsed(0);
        setPracticeMessage(null);
      }
    }, 100);

    return () => window.clearInterval(id);
  }, [practiceStartTime]);

  useEffect(() => {
    return () => {
      if (tapTimeoutRef.current) {
        window.clearTimeout(tapTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (effectivePhase !== "last_minute") return;

    setOneMinuteMessageIndex(0);
    const id = window.setInterval(() => {
      setOneMinuteMessageIndex((currentIndex) => (currentIndex + 1) % ONE_MINUTE_BEFORE_MESSAGES.length);
    }, 4000);

    return () => window.clearInterval(id);
  }, [effectivePhase]);

  const handleTimeChipClick = useCallback(() => {
    tapCountRef.current += 1;

    if (tapTimeoutRef.current) {
      window.clearTimeout(tapTimeoutRef.current);
    }

    if (tapCountRef.current >= 5) {
      Analytics.click({ button_name: "practice_mode_enter", log_name: "practice_mode_enter" });
      tapCountRef.current = 0;
      setPracticeStartTime(Date.now());
      setPracticeMessage(null);
      return;
    }

    tapTimeoutRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 2000);
  }, []);

  const handleMessageChange = useCallback((value: string) => {
    setMessageInput(value);

    if (submitResult) {
      setSubmitResult(null);
      setSubmitErrorDetail(null);
    }
  }, [submitResult]);

  const startFromLanding = useCallback(() => {
    Analytics.click({ button_name: "landing_start_cta", log_name: "landing_start" });
    setHasSeenLanding(true);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LANDING_STORAGE_KEY, "true");
    }
  }, []);

  const handleLogout = useCallback(() => {
    Analytics.click({ button_name: "logout", log_name: "logout" });
    logout();
    setSubmitResult(null);
    setSubmitErrorDetail(null);
  }, [logout]);

  const showOnboardingAgain = useCallback(() => {
    Analytics.click({ button_name: "guide_open", log_name: "guide_open" });
    setHasSeenLanding(false);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(LANDING_STORAGE_KEY);
    }
  }, []);

  const exitPracticeMode = useCallback(() => {
    Analytics.click({ button_name: "practice_mode_exit", log_name: "practice_mode_exit" });
    setPracticeStartTime(null);
    setPracticeElapsed(0);
    setPracticeMessage(null);
  }, []);

  const handleSubmit = useCallback(async () => {
    const trimmedMessage = messageInput.trim();

    if (!trimmedMessage || effectivePhase !== "open" || !activeUser) return;

    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      setSubmitResult("error");
      setSubmitErrorDetail(`메시지는 ${MAX_MESSAGE_LENGTH}자 이하로 입력해주세요.`);
      return;
    }

    if (isPracticeMode) {
      Analytics.click({ button_name: "practice_send", log_name: "practice_send", submit_result: "success" });
      setPracticeMessage({ message: trimmedMessage, display_name: activeUser.display_name });
      setMessageInput("");
      setSubmitResult("practice_success");
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.55 },
        colors: ["#ff3b5f", "#fff4de", "#3f86ff"],
      });
      return;
    }

    setSubmitting(true);
    setSubmitResult(null);
    setSubmitErrorDetail(null);

    try {
      const base = getFunctionsUrl();
      const response = await fetch(`${base}/submit-message`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getAnonKey()}`,
        },
        body: JSON.stringify({
          message: trimmedMessage,
          user_key: activeUser.user_key,
          user_display_name: activeUser.display_name,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok && data.success) {
        Analytics.click({ button_name: "send_message", log_name: "send_message", submit_result: "success" });
        await Promise.all([refetch(), refetchMessageRanking(), refetchSlotRanking()]);
        setSubmitResult("success");
        setMessageInput("");
        confetti({
          particleCount: 90,
          spread: 72,
          origin: { y: 0.55 },
          colors: ["#ff3b5f", "#fff4de", "#3f86ff"],
        });
      } else if (response.status === 409) {
        Analytics.click({ button_name: "send_message", log_name: "send_message", submit_result: "taken" });
        await refetch();
        setSubmitResult("taken");
        console.warn("[전송 실패 - 선착순]", { status: response.status, body: data });
      } else {
        Analytics.click({ button_name: "send_message", log_name: "send_message", submit_result: "error" });
        const errorMessage = data?.message || data?.error || `HTTP ${response.status}`;
        setSubmitErrorDetail(errorMessage);
        setSubmitResult("error");
        console.error("[전송 실패]", {
          status: response.status,
          statusText: response.statusText,
          error: data?.error,
          message: data?.message,
          body: data,
        });
      }
    } catch (caughtError) {
      Analytics.click({ button_name: "send_message", log_name: "send_message", submit_result: "error" });
      const errMsg = caughtError instanceof Error ? caughtError.message : String(caughtError);
      setSubmitErrorDetail(errMsg);
      setSubmitResult("error");
      console.error("[전송 실패 - 예외]", caughtError);
    } finally {
      setSubmitting(false);
    }
  }, [
    activeUser,
    effectivePhase,
    isPracticeMode,
    messageInput,
    refetch,
    refetchMessageRanking,
    refetchSlotRanking,
  ]);

  const handlePrimaryAction = useCallback(async () => {
    if (!user && !(isPracticeMode && effectivePhase === "open")) {
      Analytics.click({ button_name: "login_cta", log_name: "login_cta" });
      await login();
      return;
    }

    await handleSubmit();
  }, [effectivePhase, handleSubmit, isPracticeMode, login, user]);

  const primaryButtonVariant = !user && !(isPracticeMode && effectivePhase === "open")
    ? "login"
    : effectivePhase === "open"
      ? "live"
      : "locked";
  const primaryButtonLabel = authLoading
    ? "로그인 중..."
    : !user && isPracticeMode && effectivePhase === "open"
      ? "연습 모드로 전면 노출 체험"
      : !user
        ? "로그인하고 도전하기"
        : submitting
          ? "전송 중..."
          : effectivePhase === "open"
            ? "지금 전면 노출 도전"
            : `${nextOpenLabel}에 전송 열림`;
  const primaryButtonDisabled = authLoading || submitting || (
    !user && !(isPracticeMode && effectivePhase === "open")
      ? false
      : effectivePhase !== "open" || !hasDraft
  );

  const landingStatusText = timeError
    ? "서버 시간 동기화 확인 중"
    : effectivePhase === "open"
      ? "지금 헤드라인 교체 경쟁 중"
      : effectivePhase === "last_minute"
        ? ONE_MINUTE_BEFORE_MESSAGES[oneMinuteMessageIndex]
        : "다음 헤드라인까지 대기 중";

  if (!hasSeenLanding) {
    return (
      <SafeArea compact>
        <div className="landing-screen">
          <div className="landing-card">
            <p className="landing-eyebrow">정각 헤드라인 경쟁</p>
            <h1 className="landing-title">정각에 땡</h1>
            <p className="landing-subtitle">
              정각마다 선착순 1명, 내 문구가 <strong>다음 정각까지 메인 상단</strong>을 차지합니다.
              <span className="landing-subtitle-hint">사람들이 가장 먼저 보게 되는 한 줄을 남겨보세요.</span>
            </p>
            <div className="landing-status">
              <span className="landing-status-label">현재 상태</span>
              <span className="landing-status-value">{landingStatusText}</span>
              <span className="landing-status-time">{timeLabel}</span>
            </div>
            <button type="button" className="landing-cta" onClick={startFromLanding}>
              헤드라인 도전 시작
            </button>
            <p className="landing-tip">
              메인 상단 서버 시간 칩을 5번 탭하면 연습 모드를 열 수 있어요.
            </p>
          </div>
        </div>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <div className="billboard-shell">
        <TopBar
          isPracticeMode={isPracticeMode}
          onExitPractice={exitPracticeMode}
          onOpenGuide={showOnboardingAgain}
          onOpenRanking={() => {
            Analytics.click({ button_name: "ranking_open", log_name: "ranking_open" });
            setShowRanking(true);
          }}
          onTimeChipClick={handleTimeChipClick}
          phase={effectivePhase}
          timeError={timeError}
          timeLabel={timeLabel}
        />

        <main className="billboard-main">
          <CurrentWinnerHero
            isMine={isHeroMine}
            loading={messagesLoading && !isPracticeMode}
            message={displayHeroMessage}
            phase={effectivePhase}
            secondsUntilNextHour={effectiveSecondsUntilNextHour}
            secondsUntilNextHourFine={effectiveSecondsUntilNextHourFine}
          />

          <ComposerCard
            authError={authError}
            authLoading={authLoading}
            messageValue={messageInput}
            onLogout={handleLogout}
            onMessageChange={handleMessageChange}
            onPrimaryAction={() => {
              void handlePrimaryAction();
            }}
            openWindowRemaining={effectiveSecondsRemainingInOpenWindow}
            openWindowRemainingFine={effectiveSecondsRemainingInOpenWindowFine}
            phase={effectivePhase}
            primaryButtonDisabled={primaryButtonDisabled}
            primaryButtonLabel={primaryButtonLabel}
            primaryButtonVariant={primaryButtonVariant}
            secondsUntilNextHour={effectiveSecondsUntilNextHour}
            secondsUntilNextHourFine={effectiveSecondsUntilNextHourFine}
            submitErrorDetail={submitErrorDetail}
            submitResult={submitResult}
            user={user}
          />

          <RecentWinnersRail
            currentUserKey={user?.user_key ?? null}
            loading={messagesLoading}
            messages={recentWinners}
          />
        </main>

        <RankingSheet
          messageLoading={messageRankingLoading}
          messageRanking={messageRanking}
          onClose={() => setShowRanking(false)}
          open={showRanking}
          slotLoading={slotRankingLoading}
          slotRanking={slotRanking}
        />
      </div>
    </SafeArea>
  );
}

export default App;
