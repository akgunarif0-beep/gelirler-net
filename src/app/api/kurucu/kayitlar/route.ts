import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listKayitlar } from "@/lib/kullanicilar-store";

/**
 * Kurucu Paneli > Kullanıcılar / Lisanslar bölümlerinin gerçek (Supabase'e
 * kayıtlı) kullanıcıları okuyabilmesi için — bkz. src/lib/kurucu-store.tsx.
 * Bu uç nokta e-posta/VKN/telefon gibi kişisel veri döndürdüğü için yalnızca
 * kurucu oturumuyla erişilebilir (bkz. /api/kurucu/fiyatlandirma'nın aksine
 * burada GET de korumalıdır).
 */
export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "kurucu" || !session.isKurucu) {
    return NextResponse.json({ error: "Bu işlem için kurucu yetkisi gerekir." }, { status: 403 });
  }
  const kayitlar = await listKayitlar();
  return NextResponse.json({ kayitlar });
}
