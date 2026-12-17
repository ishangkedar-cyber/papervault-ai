import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

let client = null;
if (
  supabaseUrl.startsWith("http://") ||
  supabaseUrl.startsWith("https://")
) {
  if (supabaseAnonKey) {
    try {
      client = createClient(supabaseUrl, supabaseAnonKey);
    } catch (err) {
      console.error("Supabase init error:", err);
      client = null;
    }
  }
}

export const supabase = client;
