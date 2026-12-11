import { createBrowserClient } from "@supabase/ssr";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

/**
 * Browser Supabase client. Only call this after checking
 * `isSupabaseConfigured` — until NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY are set in .env.local, the app runs on the
 * mock/cookie-based auth in src/lib/auth.ts instead.
 */
export function createClient() {
  if (!url || !anonKey) {
    throw new Error(
      "Supabase yapılandırılmadı: NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY .env.local dosyasına eklenmeli.",
    );
  }
  return createBrowserClient(url, anonKey);
}
