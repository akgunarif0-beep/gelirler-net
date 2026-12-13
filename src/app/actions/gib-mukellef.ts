"use server";

import { getSession } from "@/lib/auth";
import { mukellefAra } from "@/lib/gib-mukellef";
import { numaraTipiVeGecerliligi, type GibSorguSonucu } from "@/lib/gib-numara";

/** Listenin toplu olarak çekilmesini önlemek için kullanıcı başına dakikalık sınır */
const DAKIKALIK_SINIR = 30;
const sayaclar = new Map<string, { dakika: number; sayi: number }>();

function sinirAsildi(anahtar: string): boolean {
  const dakika = Math.floor(Date.now() / 60_000);
  const s = sayaclar.get(anahtar);
  if (!s || s.dakika !== dakika) {
    sayaclar.set(anahtar, { dakika, sayi: 1 });
    if (sayaclar.size > 5000) sayaclar.clear();
    return false;
  }
  s.sayi += 1;
  return s.sayi > DAKIKALIK_SINIR;
}

/**
 * VKN / TCKN'yi GİB e-Fatura / e-İrsaliye kayıtlı kullanıcı listesinde arar.
 * Yalnızca oturum açmış kullanıcılar kullanabilir.
 */
export async function gibMukellefSorgulaAction(numaraHam: string): Promise<GibSorguSonucu> {
  const session = await getSession();
  if (!session) return { ok: false, hata: "Oturumunuz sona ermiş. Lütfen tekrar giriş yapın." };

  const { tip, gecerli, temiz } = numaraTipiVeGecerliligi(String(numaraHam ?? ""));
  if (!tip) return { ok: false, hata: "Numara 11 haneli T.C. Kimlik No veya 10 haneli Vergi Kimlik No olmalıdır." };
  if (!gecerli) {
    return {
      ok: false,
      hata:
        tip === "tckn"
          ? "Geçersiz T.C. Kimlik No (kontrol basamağı hatalı)."
          : "Geçersiz Vergi Kimlik No (kontrol basamağı hatalı).",
    };
  }
  if (sinirAsildi(session.email)) {
    return { ok: false, hata: "Çok fazla sorgu yapıldı. Lütfen bir dakika sonra tekrar deneyin." };
  }

  let sonuc: Awaited<ReturnType<typeof mukellefAra>>;
  try {
    sonuc = await mukellefAra(temiz);
  } catch {
    return { ok: false, hata: "Mükellef sorgusu yapılamadı. Lütfen daha sonra tekrar deneyin." };
  }
  if (sonuc.durum === "servis-hatasi") return { ok: false, hata: sonuc.hata };
  if (sonuc.durum === "liste-yok") {
    return {
      ok: false,
      hata: "GİB mükellef sorgusu henüz etkin değil (entegratör bağlantısı kurulmadı). Bilgileri şimdilik elle girebilirsiniz.",
    };
  }

  const k = sonuc.durum === "bulundu" ? sonuc.kayit : null;
  return {
    ok: true,
    data: {
      tip: tip === "tckn" ? "gercek" : "tuzel",
      numara: temiz,
      kayitli: Boolean(k),
      adSoyadVeyaUnvan: k?.unvan ?? "",
      kurumTuru: k?.tur ?? "",
      eFaturaMukellefi: k?.eFatura ?? false,
      eIrsaliyeMukellefi: k?.eIrsaliye ?? false,
      ilkKayitTarihi: k?.ilkKayit ?? "",
      pkEtiketleri: k?.pkEtiketleri ?? [],
      gbEtiketleri: k?.gbEtiketleri ?? [],
      listeTarihi: sonuc.listeTarihi,
      sorguZamani: new Date().toISOString(),
    },
  };
}
