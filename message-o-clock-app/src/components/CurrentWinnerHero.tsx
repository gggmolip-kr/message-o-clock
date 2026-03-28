import type { MessageRow } from "@/hooks/useMessages";
import type { ClockPhase } from "@/hooks/useServerTime";
import { formatCountdown, formatSlot } from "@/messageClock";

interface CurrentWinnerHeroProps {
  isMine: boolean;
  loading: boolean;
  message: MessageRow | null;
  phase: ClockPhase;
  secondsUntilNextHour: number;
  secondsUntilNextHourFine?: number;
}

export function CurrentWinnerHero({
  isMine,
  loading,
  message,
  phase,
  secondsUntilNextHour,
  secondsUntilNextHourFine = secondsUntilNextHour,
}: CurrentWinnerHeroProps) {
  const showCountdownMs = secondsUntilNextHourFine <= 10 && secondsUntilNextHourFine > 0;
  const countdownLabel = showCountdownMs
    ? formatCountdown(secondsUntilNextHourFine, true)
    : formatCountdown(secondsUntilNextHour);
  const slotLabel = message
    ? (message.id === "practice" ? "연습 중" : formatSlot(message.slot_date, message.hour_slot))
    : "";
  const heroClassName = [
    "winner-hero",
    `winner-hero--${phase}`,
    loading ? "winner-hero--loading" : "",
    !message ? "winner-hero--empty" : "",
    isMine ? "winner-hero--mine" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section className={heroClassName} aria-live="polite">
      <div className="winner-hero__surface" />
      <div className="winner-hero__content">
        <div className="winner-hero__eyebrow-row">
          <span className="winner-hero__eyebrow">
            {message ? "지금 전면 노출 중" : "다음 헤드라인 대기 중"}
          </span>
          {isMine && <span className="winner-hero__badge">MY</span>}
        </div>

        {loading ? (
          <div className="winner-hero__loading">
            <div className="winner-hero__skeleton winner-hero__skeleton--short" />
            <div className="winner-hero__skeleton" />
            <div className="winner-hero__skeleton" />
          </div>
        ) : message ? (
          <>
            <p className="winner-hero__headline-label">이번 시간 헤드라인</p>
            <h2 className="winner-hero__message">{message.message}</h2>
            <div className="winner-hero__meta">
              <span className="winner-hero__author">{message.user_display_name}</span>
              <span className="winner-hero__slot">{slotLabel}</span>
            </div>
            <div className="winner-hero__countdown">
              <span>교체까지</span>
              <strong>{countdownLabel}</strong>
            </div>
          </>
        ) : (
          <>
            <p className="winner-hero__headline-label">첫 헤드라인을 기다리는 중</p>
            <h2 className="winner-hero__message">아직 전면 노출 중인 메시지가 없어요.</h2>
            <p className="winner-hero__empty-copy">
              첫 정각을 차지하면 내 문구가 메인 상단을 차지합니다.
            </p>
            <div className="winner-hero__countdown">
              <span>다음 교체까지</span>
              <strong>{countdownLabel}</strong>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
