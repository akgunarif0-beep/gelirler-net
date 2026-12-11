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

/**
 * Fiyatlar nadiren değişir ama anasayfa, /fiyatlandirma, /odeme ve
 * /lisans-satin-al her istekte okur. Her seferinde İrlanda'daki Supabase'e
 * gitmek yerine sonucu süreç belleğinde tutuyoruz:
 *
 * - Kurucu panelinden yapılan değişiklik (writePlanPricing) önbelleği anında
 *   günceller — fiyat değişikliği hemen yansır.
 * - Supabase panelinden doğrudan yapılan bir değişiklik en geç
 *   PRICING_CACHE_TTL_MS sonra yansır.
 * - Önbellek globalThis'te tutulur: Next.js her rotayı ayrı paketleyebildiği
 *   için modül düzeyindeki bir değişken, API rotası ile sayfalar arasında
 *   paylaşılmayabilirdi. Uygulama sunucuda tek bir süreç olarak çalıştığı
 *   (PM2, fork modu) için globalThis tüm rotalar arasında ortaktır.
 */
const PRICING_CACHE_TTL_MS = 5 * 60 * 1000;
/** Supabase'e ulaşılamadığında her istekte yeniden denemeyelim diye kısa süre. */
const PRICING_ERROR_RETRY_MS = 30 * 1000;

interface PricingCache {
  value: PlanPricing[];
  expiresAt: number;
  inflight?: Promise<PlanPricing[]>;
}

const pricingGlobal = globalThis as typeof globalThis & {
  __gelirlerPlanPricingCache?: PricingCache;
  /** Her yazmada artar. Yazmadan ÖNCE başlamış bir okuma, bittiğinde eski
   * veriyi önbelleğe yazıp yeni fiyatların üzerine geçmesin diye kullanılır. */
  __gelirlerPlanPricingGen?: number;
};

function currentGen() {
  return pricingGlobal.__gelirlerPlanPricingGen ?? 0;
}

function setPricingCache(value: PlanPricing[], ttlMs: number, gen = currentGen()) {
  if (gen !== currentGen()) return;
  pricingGlobal.__gelirlerPlanPricingCache = { value, expiresAt: Date.now() + ttlMs };
}

export async function readPlanPricing(): Promise<PlanPricing[]> {
  if (!isSupabaseAdminConfigured) return planPricingInitial;

  const cached = pricingGlobal.__gelirlerPlanPricingCache;
  if (cached && cached.expiresAt > Date.now()) return cached.value;
  // Aynı anda gelen istekler tek bir veritabanı sorgusunu paylaşsın.
  if (cached?.inflight) return cached.inflight;

  const inflight = fetchPlanPricing(cached?.value, currentGen()).finally(() => {
    const current = pricingGlobal.__gelirlerPlanPricingCache;
    if (current?.inflight === inflight) delete current.inflight;
  });
  pricingGlobal.__gelirlerPlanPricingCache = {
    value: cached?.value ?? planPricingInitial,
    expiresAt: cached?.expiresAt ?? 0,
    inflight,
  };
  return inflight;
}

async function fetchPlanPricing(stale: PlanPricing[] | undefined, gen: number): Promise<PlanPricing[]> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("plan_pricing")
      .select("plan, monthly, yearly_monthly, custom")
      .order("sort_order", { ascending: true });

    if (error || !data) {
      const fallback = stale ?? planPricingInitial;
      setPricingCache(fallback, PRICING_ERROR_RETRY_MS, gen);
      return fallback;
    }
    if (data.length === 0) {
      setPricingCache(planPricingInitial, PRICING_CACHE_TTL_MS, gen);
      return planPricingInitial;
    }

    const plans = (data as PlanPricingRow[]).map((row) => ({
      plan: row.plan,
      monthly: Number(row.monthly),
      yearlyMonthly: Number(row.yearly_monthly),
      custom: row.custom ? true : undefined,
    }));
    setPricingCache(plans, PRICING_CACHE_TTL_MS, gen);
    return plans;
  } catch {
    // Supabase'e ulaşılamadı (ağ sorunu, proje duraklatılmış vb.) — sayfanın
    // tamamen çökmesi yerine son bilinen (yoksa varsayılan) fiyatları göster.
    const fallback = stale ?? planPricingInitial;
    setPricingCache(fallback, PRICING_ERROR_RETRY_MS, gen);
    return fallback;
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

  // Yeni fiyatlar sitede hemen görünsün.
  pricingGlobal.__gelirlerPlanPricingGen = currentGen() + 1;
  setPricingCache(
    plans.map((p) => ({ ...p, custom: p.custom ? true : undefined })),
    PRICING_CACHE_TTL_MS,
  );
}
