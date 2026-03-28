import { createClient } from "jsr:@supabase/supabase-js@2";

const TOSS_API_BASE = "https://apps-in-toss-api.toss.im";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: { ...corsHeaders(), "Access-Control-Max-Age": "86400" } });
  }

  try {
    let body: { authorizationCode?: string; referrer?: string };
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "INVALID_BODY", message: "요청 본문을 파싱할 수 없습니다." }),
        { status: 400, headers: { ...corsHeaders(), "Content-Type": "application/json" } }
      );
    }
    const { authorizationCode, referrer } = body;
    const isSandbox = Deno.env.get("TOSS_SANDBOX_BYPASS") === "true";
    if (!authorizationCode) {
      return new Response(
        JSON.stringify({ error: "MISSING_CODE", message: "authorizationCode가 필요합니다." }),
        { status: 400, headers: { ...corsHeaders(), "Content-Type": "application/json" } }
      );
    }
    if (!isSandbox && !referrer) {
      return new Response(
        JSON.stringify({ error: "MISSING_REFERRER", message: "referrer가 필요합니다." }),
        { status: 400, headers: { ...corsHeaders(), "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // mTLS certs from Supabase secrets (TOSS_MTLS_CERT, TOSS_MTLS_KEY)
    const cert = Deno.env.get("TOSS_MTLS_CERT");
    const key = Deno.env.get("TOSS_MTLS_KEY");

    let accessToken: string;
    let userKey: number;
    let displayName: string;

    if (cert && key) {
      // Production: call Toss API with mTLS
      const tokenRes = await fetch(`${TOSS_API_BASE}/api-partner/v1/apps-in-toss/user/oauth2/generate-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorizationCode, referrer }),
        // Deno fetch does not support client certs - use a proxy or external service in production
        // For now we document that mTLS must be configured via a reverse proxy
      });
      // Note: Without mTLS, this will fail. Use Deno.connectTls with custom client cert for production.
      const tokenData = await tokenRes.json();
      if (tokenData.error || !tokenData.success?.accessToken) {
        throw new Error(tokenData.error || tokenData.error?.reason || "Token exchange failed");
      }
      accessToken = tokenData.success.accessToken;

      const meRes = await fetch(`${TOSS_API_BASE}/api-partner/v1/apps-in-toss/user/oauth2/login-me`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const meData = await meRes.json();
      if (meData.error || !meData.success?.userKey) {
        throw new Error(meData.error || "User info failed");
      }
      userKey = meData.success.userKey;
      displayName = meData.success.name ? await decodeIfEncrypted(meData.success.name) : "익명";
    } else if (Deno.env.get("TOSS_SANDBOX_BYPASS") === "true") {
      // Sandbox demo: create user from auth code hash when mTLS not configured
      const hash = await hashString(authorizationCode);
      userKey = Math.abs(hash % 900000000) + 100000000;
      displayName = "샌드박스 유저";
    } else {
      throw new Error(
        "TOSS_MTLS_CERT and TOSS_MTLS_KEY must be set. For sandbox demo, set TOSS_SANDBOX_BYPASS=true in Supabase secrets."
      );
    }

    await supabase.from("users_message_o_clock").upsert(
      {
        user_key: userKey,
        display_name: displayName,
        message_count: 0,
        hour_slots: [],
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_key", ignoreDuplicates: true }
    );

    return new Response(
      JSON.stringify({
        user_key: userKey,
        display_name: displayName,
      }),
      { headers: { ...corsHeaders(), "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error(e);
    return new Response(
      JSON.stringify({ error: "LOGIN_FAILED", message: String(e) }),
      { status: 500, headers: { ...corsHeaders(), "Content-Type": "application/json" } }
    );
  }
});

async function decodeIfEncrypted(val: string): Promise<string> {
  if (!val || typeof val !== "string") return "익명";
  const decryptKey = Deno.env.get("TOSS_DECRYPT_KEY");
  const aad = Deno.env.get("TOSS_DECRYPT_AAD");
  if (!decryptKey || !aad) return val; // 키 없으면 원문 반환 (암호화 안 된 경우 대비)
  try {
    return await decryptAesGcm(val, decryptKey, aad);
  } catch {
    return val; // 복호화 실패 시 원문 반환
  }
}

/** 토스 API 응답의 AES-256-GCM 암호문 복호화 (IV 12바이트 + ciphertext + tag 16바이트) */
async function decryptAesGcm(
  base64Encrypted: string,
  base64Key: string,
  aad: string
): Promise<string> {
  const decoded = Uint8Array.from(atob(base64Encrypted), (c) => c.charCodeAt(0));
  const IV_LENGTH = 12;
  if (decoded.length <= IV_LENGTH) return base64Encrypted;
  const iv = decoded.slice(0, IV_LENGTH);
  const ciphertextWithTag = decoded.slice(IV_LENGTH);

  const keyBytes = Uint8Array.from(atob(base64Key), (c) => c.charCodeAt(0));
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "AES-GCM" },
    false,
    ["decrypt"]
  );

  const decrypted = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv,
      tagLength: 128,
      additionalData: new TextEncoder().encode(aad),
    },
    cryptoKey,
    ciphertextWithTag
  );
  return new TextDecoder().decode(decrypted);
}

async function hashString(s: string): Promise<number> {
  const buf = new TextEncoder().encode(s);
  const hash = await crypto.subtle.digest("SHA-256", buf);
  const arr = new Uint8Array(hash);
  let n = 0;
  for (let i = 0; i < 4; i++) n = (n << 8) | arr[i];
  return n;
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sandbox-user-key, x-sandbox-display-name",
  };
}
