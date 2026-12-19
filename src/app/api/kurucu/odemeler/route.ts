import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listOdemeler } from "@/lib/kullanicilar-store";

/**
 * Kurucu Paneli > Abonelik & Faturalama > Ödemeler sekmesinin gerçek
 * tahsilatları (lisans satın alma akışında activateLicense() tarafından
 * yazılan ödemeler) okuyabilmesi için — bkz. src/lib/kurucu-store.tsx.
 */
export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "kurucu" || !session.isKurucu) {
    return NextResponse.json({ error: "Bu işlem için kurucu yetkisi gerekir." }, { status: 403 });
  }
  const odemeler = await listOdemeler();
  return NextResponse.json({ odemeler });
}
