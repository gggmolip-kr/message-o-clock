import { useEffect, useRef } from "react";
import type { User } from "@/hooks/useAuth";
import type { ClockPhase } from "@/hooks/useServerTime";
import { formatCountdown } from "@/messageClock";

type SubmitResult = "success" | "taken" | "error" | "practice_success" | null;

interface ComposerCardProps {
  authError: string | null;
  authLoading: boolean;
  messageValue: string;
  onLogout: () => void;
  onMessageChange: (value: string) => void;
  onPrimaryAction: () => void;
  openWindowRemaining: number;
  openWindowRemainingFine?: number;
  phase: ClockPhase;
  primaryButtonDisabled: boolean;
  primaryButtonLabel: string;
  primaryButtonVariant: "login" | "locked" | "live";
  secondsUntilNextHour: number;
  secondsUntilNextHourFine?: number;
  submitErrorDetail: string | null;
  submitResult: SubmitResult;
  user: User | null;
}

export function ComposerCard({
  authError,
  authLoading,
  messageValue,
  onLogout,
  onMessageChange,
  onPrimaryAction,
  openWindowRemaining,
  openWindowRemainingFine = openWindowRemaining,
  phase,
  primaryButtonDisabled,
  primaryButtonLabel,
  primaryButtonVariant,
  secondsUntilNextHour,
  secondsUntilNextHourFine = secondsUntilNextHour,
  submitErrorDetail,
  submitResult,
  user,
}: ComposerCardProps) {
  const openCountdown = (phase === "open" && openWindowRemainingFine <= 10 && openWindowRemainingFine > 0)
    ? formatCountdown(openWindowRemainingFine, true)
    : formatCountdown(openWindowRemaining);
  const nextCountdown = (phase !== "open" && secondsUntilNextHourFine <= 10 && secondsUntilNextHourFine > 0)
    ? formatCountdown(secondsUntilNextHourFine, true)
    : formatCountdown(secondsUntilNextHour);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = "0px";
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 240)}px`;
  }, [messageValue]);

  return (
    <section className={`composer-card composer-card--${phase}`}>
      <div className="composer-card__header">
        <div>
          <p className="composer-card__eyebrow">다음 정각 도전</p>
          <h2 className="composer-card__title">
            {phase === "open" ? "지금 전면 노출에 도전하세요" : "미리 문구를 준비해두세요"}
          </h2>
        </div>
        <div className="composer-card__clock">
          {phase === "open" ? (
            <>
              <span>오픈 종료까지</span>
              <strong>{openCountdown}</strong>
            </>
          ) : (
            <>
              <span>다음 오픈까지</span>
              <strong>{nextCountdown}</strong>
            </>
          )}
        </div>
      </div>

      <div className="composer-card__account">
        {user ? (
          <>
            <div>
              <p className="composer-card__account-label">참여 계정</p>
              <strong className="composer-card__account-name">{user.display_name}</strong>
            </div>
            <button type="button" className="composer-card__link" onClick={onLogout}>
              로그아웃
            </button>
          </>
        ) : (
          <div className="composer-card__account-copy">
            로그인하면 정각에 실제 전송할 수 있어요.
          </div>
        )}
      </div>

      <label className="composer-card__label" htmlFor="headline-message">
        노출될 문구
      </label>
      <textarea
        id="headline-message"
        ref={textareaRef}
        className="composer-card__textarea"
        maxLength={140}
        placeholder="한눈에 읽히는 문구로, 메인 상단을 차지해 보세요."
        rows={1}
        value={messageValue}
        onChange={(event) => onMessageChange(event.target.value)}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && !primaryButtonDisabled) {
            event.preventDefault();
            onPrimaryAction();
          }
        }}
      />

      <div className="composer-card__footer">
        <p className="composer-card__benefit">이기면 다음 정각까지 메인 상단에 노출됩니다.</p>
        <span className="composer-card__count">{messageValue.length}/140</span>
      </div>

      {authError && <p className="composer-card__banner composer-card__banner--error">{authError}</p>}
      {submitResult === "success" && (
        <p className="composer-card__banner composer-card__banner--success">
          이번 시간 헤드라인을 차지했습니다. 다음 정각까지 전면 노출됩니다.
        </p>
      )}
      {submitResult === "practice_success" && (
        <p className="composer-card__banner composer-card__banner--success">
          연습 완료! 본인에게만 전면 노출됩니다.
        </p>
      )}
      {submitResult === "taken" && (
        <p className="composer-card__banner composer-card__banner--warning">
          선착순 실패! 다음 정각을 노려보세요.
        </p>
      )}
      {submitResult === "error" && (
        <p className="composer-card__banner composer-card__banner--error">
          전송에 실패했습니다. {submitErrorDetail ?? "잠시 후 다시 시도해주세요."}
        </p>
      )}

      <button
        type="button"
        className={`composer-card__primary composer-card__primary--${primaryButtonVariant}`}
        disabled={primaryButtonDisabled}
        onClick={onPrimaryAction}
      >
        {authLoading ? "로그인 중..." : primaryButtonLabel}
      </button>
    </section>
  );
}
