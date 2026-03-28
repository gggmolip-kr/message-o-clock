const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

function toKST(isoString: string): { h: number; m: number; s: number; ms: number } {
  const d = new Date(isoString);
  const kst = new Date(d.getTime() + KST_OFFSET_MS);
  return {
    h: kst.getUTCHours(),
    m: kst.getUTCMinutes(),
    s: kst.getUTCSeconds(),
    ms: kst.getUTCMilliseconds(),
  };
}

function formatKST(isoString: string): string {
  const { h, m, s, ms } = toKST(isoString);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: { ...corsHeaders(), "Access-Control-Max-Age": "86400" } });
  }

  const now = new Date();
  const iso = now.toISOString();
  const kst = toKST(iso);
  const formatted = formatKST(iso);

  return new Response(
    JSON.stringify({
      iso,
      kst: formatted,
      hour: kst.h,
      minute: kst.m,
      second: kst.s,
      millisecond: kst.ms,
      isOnTheHour: kst.m === 0,
    }),
    {
      headers: { ...corsHeaders(), "Content-Type": "application/json" },
    }
  );
});

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };
}
