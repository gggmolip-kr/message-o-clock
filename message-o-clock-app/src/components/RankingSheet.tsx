import { useEffect, useRef } from "react";
import type { RankingUser } from "@/hooks/useRanking";

interface RankingSheetProps {
  messageLoading: boolean;
  messageRanking: RankingUser[];
  onClose: () => void;
  open: boolean;
  slotLoading: boolean;
  slotRanking: RankingUser[];
}

export function RankingSheet({
  messageLoading,
  messageRanking,
  onClose,
  open,
  slotLoading,
  slotRanking,
}: RankingSheetProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const previousActiveElement = document.activeElement as HTMLElement | null;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
      previousActiveElement?.focus();
    };
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div className="ranking-sheet" role="presentation">
      <button type="button" className="ranking-sheet__overlay" onClick={onClose} aria-label="랭킹 닫기" />
      <section
        className="ranking-sheet__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ranking-sheet-title"
      >
        <div className="ranking-sheet__handle" aria-hidden />
        <div className="ranking-sheet__header">
          <div>
            <p className="ranking-sheet__eyebrow">경쟁 현황</p>
            <h2 id="ranking-sheet-title" className="ranking-sheet__title">
              랭킹
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="ranking-sheet__close"
            onClick={onClose}
          >
            닫기
          </button>
        </div>

        <div className="ranking-sheet__content">
          <RankingSection
            items={messageRanking}
            loading={messageLoading}
            title="메시지 수 랭킹"
            valueFormatter={(item) => `${item.message_count}회`}
          />
          <RankingSection
            items={slotRanking}
            loading={slotLoading}
            title="시간대별 랭킹"
            valueFormatter={(item) => `${item.slotCount ?? item.hour_slots.length}개`}
          />
        </div>
      </section>
    </div>
  );
}

interface RankingSectionProps {
  items: RankingUser[];
  loading: boolean;
  title: string;
  valueFormatter: (item: RankingUser) => string;
}

function RankingSection({ items, loading, title, valueFormatter }: RankingSectionProps) {
  return (
    <section className="ranking-block">
      <div className="ranking-block__header">
        <h3 className="ranking-block__title">{title}</h3>
      </div>
      {loading ? (
        <p className="ranking-block__empty">랭킹을 불러오는 중이에요.</p>
      ) : items.length === 0 ? (
        <p className="ranking-block__empty">아직 집계된 기록이 없어요.</p>
      ) : (
        <ol className="ranking-block__list">
          {items.map((item, index) => (
            <li key={item.user_key} className="ranking-block__item">
              <span className="ranking-block__rank">{index + 1}</span>
              <span className="ranking-block__name">{item.display_name}</span>
              <span className="ranking-block__value">{valueFormatter(item)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
