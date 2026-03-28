import type { ClockPhase } from "@/hooks/useServerTime";

interface TopBarProps {
  isPracticeMode: boolean;
  onExitPractice: () => void;
  onOpenGuide: () => void;
  onOpenRanking: () => void;
  onTimeChipClick: () => void;
  phase: ClockPhase;
  timeError: string | null;
  timeLabel: string;
}

export function TopBar({
  isPracticeMode,
  onExitPractice,
  onOpenGuide,
  onOpenRanking,
  onTimeChipClick,
  phase,
  timeError,
  timeLabel,
}: TopBarProps) {
  return (
    <header className="top-bar">
      <div className="top-bar__row">
        <div className="top-bar__brand">
          <p className="top-bar__eyebrow">정각 헤드라인 경쟁</p>
          <h1 className="top-bar__title">정각에 땡</h1>
        </div>
        {isPracticeMode && (
          <button
            type="button"
            className="top-bar__practice-exit"
            onClick={onExitPractice}
            aria-label="연습모드 해제"
          >
            연습모드 해제
          </button>
        )}
        {isPracticeMode && <span className="top-bar__practice-badge">연습모드</span>}
      </div>
      <div className="top-bar__actions">
        <button
          type="button"
          className={`time-chip time-chip--${phase} ${timeError ? "time-chip--error" : ""}`}
          onClick={onTimeChipClick}
          aria-label="서버 시간"
          title={timeError ?? "서버 시간"}
        >
          <span className="time-chip__label">서버 시간</span>
          <strong className="time-chip__value">{timeLabel}</strong>
        </button>
        <button type="button" className="top-bar__ghost-button" onClick={onOpenGuide}>
          이용 안내
        </button>
        <button type="button" className="top-bar__solid-button" onClick={onOpenRanking}>
          랭킹
        </button>
      </div>
    </header>
  );
}
