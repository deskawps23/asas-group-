import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const fallbackConfig = {
  url: "https://bncbcxzqpxuruxrjsair.supabase.co",
  anonKey: "sb_publishable_cPPewdHDI8uFUn8huZhzHg_j0TZegUy"
};

const runtimeConfig =
  (typeof window !== "undefined" && window.__SUPABASE_CONFIG__) || fallbackConfig;

if (!runtimeConfig.url || !runtimeConfig.anonKey) {
  console.warn(
    "[Supabase] Project URL atau anon key belum diisi pada window.__SUPABASE_CONFIG__."
  );
}

export const supabase = createClient(
  runtimeConfig.url,
  runtimeConfig.anonKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);
