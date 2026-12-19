import { bildirimDogrula, isPaytrConfigured } from "@/lib/paytr";
import { siparisGetir, siparisSonuclandir } from "@/lib/paytr-store";
import { getKayitByEmail, activateKayitLicense, recordOdeme } from "@/lib/kullanicilar-store";
import { isKayitRolu } from "@/lib/roles";
import { sistemLoguYaz } from "@/lib/sistem-log-store";

/**
 * PayTR "Bildirim URL" (callback) — PayTR Mağaza Paneli > Destek & Kurulum >
 * Ayarlar > Bildirim URL alanına https://gelirler.net/api/odeme/paytr/bildirim
 * yazılmalıdır. Oturum gerektirmez; güvenlik hash doğrulamasıyla sağlanır.
 * Yanıt gövdesi yalnızca "OK" olmalıdır, aksi halde PayTR tekrar dener.
 */
export const dynamic = "force-dynamic";

const ok = () => new Response("OK", { status: 200, headers: { "Content-Type": "text/plain" } });

export async function POST(req: Request) {
  if (!isPaytrConfigured) return new Response("PAYTR not configured", { status: 503 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("bad request", { status: 400 });
  const b = {
    merchant_oid: String(form.get("merchant_oid") ?? ""),
    status: String(form.get("status") ?? ""),
    total_amount: String(form.get("total_amount") ?? ""),
    hash: String(form.get("hash") ?? ""),
    failed_reason_code: String(form.get("failed_reason_code") ?? ""),
    failed_reason_msg: String(form.get("failed_reason_msg") ?? ""),
    payment_type: String(form.get("payment_type") ?? ""),
  };
  if (!bildirimDogrula(b)) {
    console.error("[paytr] bildirim hash doğrulanamadı", b.merchant_oid);
    return new Response("PAYTR notification failed: bad hash", { status: 400 });
  }

  const siparis = await siparisGetir(b.merchant_oid);
  // Bilinmeyen sipariş: PayTR'nin tekrar tekrar denememesi için yine OK
  if (!siparis) {
    console.error("[paytr] bilinmeyen sipariş", b.merchant_oid);
    return ok();
  }
  if (siparis.durum !== "bekliyor") return ok();

  if (b.status !== "success") {
    await siparisSonuclandir(b.merchant_oid, {
      durum: "basarisiz",
      hata: `${b.failed_reason_code} ${b.failed_reason_msg}`.trim().slice(0, 300) || "Ödeme başarısız",
    });
    return ok();
  }

  const odenen = (Number(b.total_amount) || 0) / 100;
  const sonuclanan = await siparisSonuclandir(b.merchant_oid, { durum: "odendi", odenenTutar: odenen, odemeTipi: b.payment_type || "card" });
  if (!sonuclanan) return ok(); // aynı anda gelen ikinci bildirim

  // Lisans: mevcut lisans hâlâ geçerliyse onun sonuna eklenir
  const kayit = await getKayitByEmail(siparis.email);
  const simdi = Date.now();
  const taban = kayit?.licenseUntil && new Date(kayit.licenseUntil).getTime() > simdi ? new Date(kayit.licenseUntil) : new Date(simdi);
  const bitis = new Date(taban);
  if (siparis.donem === "yillik") bitis.setFullYear(bitis.getFullYear() + 1);
  else bitis.setMonth(bitis.getMonth() + 1);
  const rol = isKayitRolu(siparis.rol) ? siparis.rol : (kayit?.rol ?? "mukellef");
  await activateKayitLicense(siparis.email, { rol, plan: siparis.plan, licenseUntil: bitis.toISOString() });
  await recordOdeme({
    email: siparis.email,
    plan: siparis.plan,
    tutar: odenen || siparis.tutar,
    yontem: siparis.testMode ? "PayTR (TEST)" : b.payment_type === "eft" ? "PayTR Havale/EFT" : "PayTR Kredi Kartı",
    donem: siparis.donem,
  });
  try {
    await sistemLoguYaz({ email: siparis.email, panel: rol, kullaniciTipi: "Sistem" }, [
      { modul: "Lisans", islem: "Ödeme alındı", islemId: siparis.merchantOid, aciklama: `${siparis.plan} · ${siparis.donem === "yillik" ? "yıllık" : "aylık"} · ${odenen.toLocaleString("tr-TR")} ₺` },
    ]);
  } catch {
    /* günlük yazılamasa da OK dönülür */
  }
  return ok();
}
