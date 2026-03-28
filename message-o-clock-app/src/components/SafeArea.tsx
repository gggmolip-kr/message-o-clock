import { SafeAreaInsets } from "@apps-in-toss/web-framework";

interface SafeAreaProps {
  children: React.ReactNode;
  compact?: boolean;
}

export function SafeArea({ children, compact }: SafeAreaProps) {
  let top = 0;
  let bottom = 0;
  try {
    if (SafeAreaInsets?.get) {
      const i = SafeAreaInsets.get();
      top = Number(i?.top) || 0;
      bottom = Number(i?.bottom) || 0;
    }
  } catch {
    /* 브라우저/웹뷰 등에서 미지원 */
  }
  const pad = compact ? 4 : 8;

  return (
    <div
      className={`safe-area ${compact ? "safe-area--compact" : ""}`}
      style={{
        paddingTop: top + pad,
        paddingBottom: bottom + pad,
        minHeight: "100vh",
      }}
    >
      {children}
    </div>
  );
}
