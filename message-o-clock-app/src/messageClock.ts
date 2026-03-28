export function formatSlot(date: string, hourSlot: number): string {
  const parts = date.split("-");
  const monthDay = parts.length === 3 ? `${parts[1]}.${parts[2]}` : date;
  return `${monthDay} ${String(hourSlot).padStart(2, "0")}:00`;
}

export function formatHourSlotLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

/** 10초 이하일 때 소수점 3자리(밀리초) 표기 */
export function formatCountdown(totalSeconds: number, showMilliseconds = false): string {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(safeSeconds / 60);
  const secPart = safeSeconds % 60;
  if (showMilliseconds || (safeSeconds <= 10 && safeSeconds > 0)) {
    const sec = Math.floor(secPart);
    const ms = Math.round((secPart - sec) * 1000);
    return `${String(minutes).padStart(2, "0")}:${String(sec).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(Math.floor(secPart)).padStart(2, "0")}`;
}
