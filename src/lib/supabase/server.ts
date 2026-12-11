import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

/**
 * Server-side Supabase client (Server Components / Actions / Route Handlers).
 * Only call this after checking `isSupabaseConfigured`. Phase 1 of
 * gelirler.net runs on the mock/cookie-based auth in src/lib/auth.ts;
 * this client is wired up so real auth + data can be swapped in per table
 * without restructuring the app.
 */
export async function createClient() {
  if (!url || !anonKey) {
    throw new Error(
      "Supabase yapılandırılmadı: NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY .env.local dosyasına eklenmeli.",
    );
  }
  const cookieStore = await cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component — safe to ignore when middleware
          // is also refreshing the session.
        }
      },
    },
  });
}
