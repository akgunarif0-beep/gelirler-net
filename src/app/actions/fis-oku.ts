"use server";

import { getSession } from "@/lib/auth";
import { DESTEKLENEN_TURLER, FisOkumaHatasi, fisHataMesaji, fisOku, fisOkuyucuHazirMi, type FisOkumaSonucu } from "@/lib/fis-okuyucu";

/** Kullanıcı başına günlük okuma sınırı (API maliyetini korumak için) */
const GUNLUK_SINIR = 300;
const sayaclar = new Map<string, { gun: string; sayi: number }>();

export async function fisOkuyucuDurumu(): Promise<{ hazir: boolean }> {
  return { hazir: fisOkuyucuHazirMi() };
}

export async function fisOkuAction(girdi: {
  turu: string;
  base64: string;
}): Promise<{ ok: true; sonuc: FisOkumaSonucu } | { ok: false; hata: string; yapilandirilmadi?: boolean }> {
  const session = await getSession();
  if (!session || session.role !== "mukellef") return { ok: false, hata: "Oturum bulunamadı." };
  if (!fisOkuyucuHazirMi()) {
    return { ok: false, yapilandirilmadi: true, hata: "Yapay zeka ile fiş okuma henüz etkin değil; bilgileri elle girebilirsiniz." };
  }
  if (!DESTEKLENEN_TURLER.has(girdi?.turu)) return { ok: false, hata: "Desteklenmeyen dosya türü (JPG, PNG, WEBP veya PDF yükleyin)." };
  if (typeof girdi.base64 !== "string" || girdi.base64.length > 11_000_000) {
    return { ok: false, hata: "Dosya çok büyük (en fazla ~8 MB)." };
  }
  const gun = new Date().toISOString().slice(0, 10);
  const s = sayaclar.get(session.email);
  if (s && s.gun === gun && s.sayi >= GUNLUK_SINIR) {
    return { ok: false, hata: `Günlük ${GUNLUK_SINIR} fiş okuma sınırına ulaşıldı.` };
  }
  sayaclar.set(session.email, { gun, sayi: s && s.gun === gun ? s.sayi + 1 : 1 });

  try {
    return { ok: true, sonuc: await fisOku(girdi) };
  } catch (e) {
    const kod = e instanceof FisOkumaHatasi ? e.kod : e instanceof Error ? e.message : "";
    // Yapılandırma sorunlarında (anahtar/kredi/model) sayaç boşa harcanmasın.
    if (["anahtar", "yetki", "kredi", "model", "baglanti"].includes(kod)) {
      const s2 = sayaclar.get(session.email);
      if (s2 && s2.sayi > 0) s2.sayi--;
    }
    return { ok: false, hata: fisHataMesaji(kod) };
  }
}
