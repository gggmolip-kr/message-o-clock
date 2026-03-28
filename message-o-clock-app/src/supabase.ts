import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.warn("VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set");
}

export const supabase = createClient(url || "", anonKey || "");

export function getFunctionsUrl(): string {
  const base = import.meta.env.VITE_SUPABASE_URL;
  if (!base) return "";
  return `${base}/functions/v1`;
}

export function getAnonKey(): string {
  return import.meta.env.VITE_SUPABASE_ANON_KEY || "";
}
