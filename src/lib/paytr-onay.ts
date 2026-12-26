import { siparisSonuclandir, type PaytrSiparisi } from "@/lib/paytr-store";
import { getKayitByEmail, activateKayitLicense, recordOdeme } from "@/lib/kullanicilar-store";
import { isKayitRolu } from "@/lib/roles";
import { sistemLoguYaz } from "@/lib/sistem-log-store";

/**
 * Ödenen siparişi sonuçlandırır ve lisansı tanımlar. Hem PayTR bildirimi hem de Kurucu'nun "PayTR'den sorgula"
 * mutabakatı bunu kullanır; sipariş yalnızca "bekliyor" durumundaysa işlenir (iki kez lisans verilmez).
 * Mevcut lisans hâlâ geçerliyse süre onun sonuna eklenir.
 */
export async function odemeyiOnayla(
  siparis: PaytrSiparisi,
  odenen: number,
  odemeTipi: string,
  kaynak: "bildirim" | "mutabakat",
): Promise<boolean> {
  const sonuclanan = await siparisSonuclandir(siparis.merchantOid, { durum: "odendi", odenenTutar: odenen, odemeTipi: odemeTipi || "card" });
  if (!sonuclanan) return false;

  // Test modunda alınan ödeme gerçek değildir: lisans süresi ve gelir kayıtları değiştirilmez (yalnızca günlüğe yazılır)
  if (siparis.testMode) {
    try {
      await sistemLoguYaz({ email: siparis.email, panel: siparis.rol || "mukellef", kullaniciTipi: "Sistem" }, [
        { modul: "Lisans", islem: "Test ödemesi alındı (lisans değişmedi)", islemId: siparis.merchantOid, aciklama: `${siparis.plan} · ${odenen.toLocaleString("tr-TR")} ₺ · PayTR test modu` },
      ]);
    } catch {
      /* günlük yazılamasa da işlem geçerli */
    }
    return true;
  }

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
    yontem: siparis.testMode ? "PayTR (TEST)" : /eft/i.test(odemeTipi) ? "PayTR Havale/EFT" : "PayTR Kredi Kartı",
    donem: siparis.donem,
  });
  try {
    await sistemLoguYaz({ email: siparis.email, panel: rol, kullaniciTipi: "Sistem" }, [
      {
        modul: "Lisans",
        islem: kaynak === "bildirim" ? "Ödeme alındı" : "Ödeme alındı (PayTR sorgusuyla)",
        islemId: siparis.merchantOid,
        aciklama: `${siparis.plan} · ${siparis.donem === "yillik" ? "yıllık" : "aylık"} · ${odenen.toLocaleString("tr-TR")} ₺`,
      },
    ]);
  } catch {
    /* günlük yazılamasa da işlem geçerli */
  }
  return true;
}
