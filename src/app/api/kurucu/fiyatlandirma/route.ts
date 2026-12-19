import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readPlanPricing, writePlanPricing } from "@/lib/plan-pricing-store";
import type { PlanPricing } from "@/lib/mock-data";

/**
 * Kurucu Paneli > Abonelik & Faturalama > Planlar sekmesindeki fiyat
 * editörünün yazdığı uç nokta. GET herkese açıktır (gerekirse ileride
 * başka bir istemci tarafından da okunabilsin diye), POST yalnızca kurucu
 * oturumuyla çalışır — bu da admin-only bir mutasyon uç noktasını
 * korumasız bırakmama ilkesiyle tutarlıdır (bkz. bu projedeki diğer
 * güvenlik sertleştirmeleri).
 */

export async function GET() {
  const plans = await readPlanPricing();
  return NextResponse.json({ plans });
}

function sanitizePlans(input: unknown): PlanPricing[] | null {
  if (!Array.isArray(input)) return null;
  const plans: PlanPricing[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== "object") return null;
    const plan = String((raw as Record<string, unknown>).plan ?? "").trim();
    const monthly = Number((raw as Record<string, unknown>).monthly);
    const yearlyMonthly = Number((raw as Record<string, unknown>).yearlyMonthly);
    if (!plan || !Number.isFinite(monthly) || !Number.isFinite(yearlyMonthly)) return null;
    plans.push({
      plan,
      monthly,
      yearlyMonthly,
      custom: Boolean((raw as Record<string, unknown>).custom) || undefined,
    });
  }
  return plans.length > 0 ? plans : null;
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "kurucu" || !session.isKurucu) {
    return NextResponse.json({ error: "Bu işlem için kurucu yetkisi gerekir." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const plans = sanitizePlans(body && (body as Record<string, unknown>).plans);
  if (!plans) {
    return NextResponse.json({ error: "Geçersiz istek gövdesi." }, { status: 400 });
  }

  await writePlanPricing(plans);
  return NextResponse.json({ ok: true, plans });
}
