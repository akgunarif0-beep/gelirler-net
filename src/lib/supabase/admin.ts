import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;

export const isSupabaseAdminConfigured = Boolean(url && secretKey);

/**
 * Sunucu-ONLY Supabase istemcisi — "secret" (eski adıyla service_role)
 * anahtarını kullanır ve Row Level Security'yi (RLS) atlar.
 *
 * ASLA bir "use client" bileşenine veya tarayıcıya gidebilecek herhangi bir
 * koda import edilmemeli. Yalnızca Server Component, Server Action veya
 * Route Handler içinden, ve yalnızca uygulama katmanında (src/lib/auth.ts)
 * zaten bir yetki kontrolü yapılmış işlemler için kullanılmalıdır — bu
 * istemci RLS'yi tamamen devre dışı bıraktığı için, "kim bu isteği attı"
 * sorusunun cevaplanması çağıran kodun sorumluluğundadır.
 *
 * SUPABASE_SECRET_KEY, NEXT_PUBLIC_ önekine sahip DEĞİLDİR — bu kasıtlıdır,
 * Next.js bu değeri asla istemci paketine (client bundle) dahil etmez.
 */
export function createAdminClient() {
  if (!url || !secretKey) {
    throw new Error(
      "Supabase admin istemcisi yapılandırılmadı: NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SECRET_KEY .env.local dosyasına eklenmeli.",
    );
  }
  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
