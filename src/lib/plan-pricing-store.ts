import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { planPricingInitial, type PlanPricing } from "@/lib/mock-data";

/**
 * Abonelik fiyatlarının kalıcı deposu — yalnızca sunucu tarafında çalışır,
 * bu yüzden yalnızca Server Component'lerden (örn. /fiyatlandirma sayfası)
 * ve Route Handler'lardan (örn. /api/kurucu/fiyatlandirma) import
 * edilmelidir; bir "use client" bileşenine import edilmemelidir.
 *
 * Önceki sürümde burası basit bir JSON dosyasına (src/data/plan-pricing.json)
 * yazıp okuyordu — artık gerçek bir Supabase tablosuna (public.plan_pricing)
 * bağlı. Kurucu Paneli > Abonelik & Faturalama > Planlar sekmesinde yapılan
 * bir fiyat değişikliği bu tabloya yazılır ve public /fiyatlandirma sayfası
 * her istekte buradan okuyarak güncel fiyatı gösterir.
 *
 * Supabase henüz yapılandırılmamışsa (SUPABASE_SECRET_KEY .env.local'de
 * yoksa) okuma işlemi sessizce mock varsayılan değerlere (planPricingInitial)
 * düşer, yazma işlemi ise açıkça hata fırlatır — admin panelinde "kaydedildi"
 * yanılsaması yaratmamak için.
 */

interface PlanPricingRow {
  plan: string;
  monthly: number | string;
  yearly_monthly: number | string;
  custom: boolean | null;
}

export async function readPlanPricing(): Promise<PlanPricing[]> {
  if (!isSupabaseAdminConfigured) return planPricingInitial;

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("plan_pricing")
      .select("plan, monthly, yearly_monthly, custom")
      .order("sort_order", { ascending: true });

    if (error || !data || data.length === 0) return planPricingInitial;

    return (data as PlanPricingRow[]).map((row) => ({
      plan: row.plan,
      monthly: Number(row.monthly),
      yearlyMonthly: Number(row.yearly_monthly),
      custom: row.custom ? true : undefined,
    }));
  } catch {
    // Supabase'e ulaşılamadı (ağ sorunu, proje duraklatılmış vb.) — sayfanın
    // tamamen çökmesi yerine varsayılan fiyatları göster.
    return planPricingInitial;
  }
}

export async function writePlanPricing(plans: PlanPricing[]): Promise<void> {
  if (!isSupabaseAdminConfigured) {
    throw new Error(
      "Supabase yapılandırılmadı: SUPABASE_SECRET_KEY .env.local dosyasına eklenmeden fiyat güncellemesi kaydedilemez.",
    );
  }

  const supabase = createAdminClient();

  // Not: önceki sürüm burada "hepsini sil, yeniden ekle" yapıyordu. Bu,
  // React Strict Mode'un geliştirme ortamında state updater fonksiyonlarını
  // (ve içindeki fetch çağrısını) bilerek iki kez çalıştırması gibi durumlarda
  // iki eşzamanlı yazma isteği tetiklendiğinde yarış durumuna yol açıyordu:
  // biri tabloyu silip yeniden dolduruyor, diğeri (aynı anda) kendi silme +
  // ekleme adımlarını çalıştırmaya çalışınca "duplicate key value violates
  // unique constraint" hatası alıp başarısız oluyordu — veri aslında doğru
  // şekilde kaydedilmiş olsa bile kullanıcıya "sunucuya kaydedilemedi" uyarısı
  // gösteriliyordu. Bunun yerine `upsert` (plan adına göre ON CONFLICT)
  // kullanıyoruz: aynı veriyle art arda/eşzamanlı çağrılar güvenli bir
  // şekilde birbirinin üzerine yazar, hataya yol açmaz.
  const rows = plans.map((p, index) => ({
    plan: p.plan,
    monthly: p.monthly,
    yearly_monthly: p.yearlyMonthly,
    custom: p.custom ?? false,
    sort_order: index + 1,
  }));

  const { error: upsertError } = await supabase
    .from("plan_pricing")
    .upsert(rows, { onConflict: "plan" });
  if (upsertError) throw upsertError;

  // Artık listede olmayan (örn. yeniden adlandırılmış/silinmiş) planları
  // temizle — bu normal akışta hiçbir satırı etkilemez.
  const planNames = plans.map((p) => p.plan);
  const { error: deleteStaleError } = await supabase
    .from("plan_pricing")
    .delete()
    .not("plan", "in", `(${planNames.map((name) => `"${name}"`).join(",")})`);
  if (deleteStaleError) throw deleteStaleError;
}
