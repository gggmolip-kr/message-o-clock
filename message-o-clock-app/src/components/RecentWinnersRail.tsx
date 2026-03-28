import type { MessageRow } from "@/hooks/useMessages";
import { formatSlot } from "@/messageClock";

interface RecentWinnersRailProps {
  currentUserKey: number | null;
  loading: boolean;
  messages: MessageRow[];
}

export function RecentWinnersRail({
  currentUserKey,
  loading,
  messages,
}: RecentWinnersRailProps) {
  return (
    <section className="recent-winners">
      <div className="recent-winners__header">
        <div>
          <p className="recent-winners__eyebrow">지난 헤드라인</p>
          <h2 className="recent-winners__title">최근 우승 문구</h2>
        </div>
      </div>

      {loading ? (
        <div className="recent-winners__loading">
          <div className="recent-winners__skeleton" />
          <div className="recent-winners__skeleton" />
          <div className="recent-winners__skeleton" />
        </div>
      ) : messages.length === 0 ? (
        <div className="recent-winners__empty">
          아직 이전 헤드라인이 없어요. 첫 우승 문구가 이곳부터 채워집니다.
        </div>
      ) : (
        <div className="recent-winners__list" role="list">
          {messages.map((message) => {
            const isMine = currentUserKey !== null && currentUserKey === message.user_key;

            return (
              <article
                key={message.id}
                className={`recent-winner-card ${isMine ? "recent-winner-card--mine" : ""}`}
                role="listitem"
              >
                <div className="recent-winner-card__meta">
                  <span>{formatSlot(message.slot_date, message.hour_slot)}</span>
                  {isMine && <span className="recent-winner-card__badge">MY</span>}
                </div>
                <p className="recent-winner-card__message">{message.message}</p>
                <p className="recent-winner-card__author">{message.user_display_name}</p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
