import { createClient } from "jsr:@supabase/supabase-js@2";

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

function getKSTDate(): { date: string; hour: number } {
  const now = new Date();
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(kst.getUTCDate()).padStart(2, "0");
  return {
    date: `${y}-${m}-${d}`,
    hour: kst.getUTCHours(),
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: { ...corsHeaders(), "Access-Control-Max-Age": "86400" } });
  }

  try {
    const { message, user_key, user_display_name } = await req.json();
    if (!message || !user_key || !user_display_name) {
      return new Response(
        JSON.stringify({ error: "message, user_key, user_display_name required" }),
        { status: 400, headers: { ...corsHeaders(), "Content-Type": "application/json" } }
      );
    }

    const { date, hour } = getKSTDate();
    const uk = Number(user_key);
    const displayName = String(user_display_name).slice(0, 50);
    const normalizedMessage = String(message).trim();

    if (!normalizedMessage) {
      return new Response(
        JSON.stringify({ error: "INVALID_MESSAGE", message: "메시지를 입력해주세요." }),
        { status: 400, headers: { ...corsHeaders(), "Content-Type": "application/json" } }
      );
    }

    if (normalizedMessage.length > 140) {
      return new Response(
        JSON.stringify({ error: "MESSAGE_TOO_LONG", message: "메시지는 140자 이하로 입력해주세요." }),
        { status: 400, headers: { ...corsHeaders(), "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Ensure user exists (upsert display_name only)
    await supabase.from("users_message_o_clock").upsert(
      { user_key: uk, display_name: displayName, message_count: 0, hour_slots: [] },
      { onConflict: "user_key", ignoreDuplicates: true }
    );

    // Insert message - UNIQUE(slot_date, hour_slot) ensures first-come wins
    const { data: inserted, error } = await supabase
      .from("messages_message_o_clock")
      .insert({
        hour_slot: hour,
        slot_date: date,
        message: normalizedMessage,
        user_key: uk,
        user_display_name: displayName,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return new Response(
          JSON.stringify({ error: "ALREADY_TAKEN", message: "이 시간대는 이미 선착순으로 등록되었어요." }),
          { status: 409, headers: { ...corsHeaders(), "Content-Type": "application/json" } }
        );
      }
      throw error;
    }

    // Atomic increment user stats
    await supabase.rpc("increment_user_stats_message_o_clock", { p_user_key: uk, p_hour: hour });

    return new Response(JSON.stringify({ success: true, data: inserted }), {
      headers: { ...corsHeaders(), "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(
      JSON.stringify({ error: "INTERNAL_ERROR", message: String(e) }),
      { status: 500, headers: { ...corsHeaders(), "Content-Type": "application/json" } }
    );
  }
});

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };
}
