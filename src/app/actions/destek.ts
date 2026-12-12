"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession, type Session } from "@/lib/auth";
import { getKayitByEmail } from "@/lib/kullanicilar-store";
import { sendBilgilendirmeEmail } from "@/lib/bildirim";
import {
  DESTEK_DURUMLARI,
  DESTEK_KATEGORILERI,
  DESTEK_PANEL_ADLARI,
  DESTEK_ONCELIKLERI,
  MESAJ_MAX_UZUNLUK,
  destekYolu,
  isDestekPaneli,
  type DestekDurum,
  type DestekPaneli,
  type DestekOncelik,
  type DestekTalebi,
} from "@/lib/destek";
import {
  addMesaj,
  createTalep,
  deleteMesaj,
  deleteTalep,
  ekleriDogrula,
  ekleriKaydet,
  getTalepById,
  isDestekConfigured,
  setDurum,
  sonBirSaatSayilari,
} from "@/lib/destek-store";

export type DestekFormDurumu = { ok: boolean; hata?: string; zaman?: number };

const YONETICI_YOLU = "/kurucu/destek";
const DESTEK_EKIBI_AD = "gelirler.net Destek Ekibi";
const MAX_TALEP_SAATLIK = 10;
const MAX_MESAJ_SAATLIK = 30;

function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://gelirler.net").replace(/\/$/, "");
}

/** Yeni talep / müşteri yanıtı bildirimlerinin gideceği yönetici adresleri
 * (virgülle ayrılmış). Tanımlı değilse yöneticiye e-posta gönderilmez —
 * talepler yine yönetici panelinde görünür. */
function yoneticiAdresleri(): string[] {
  return (process.env.DESTEK_BILDIRIM_EMAIL ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
}

function hata(kod: string): DestekFormDurumu {
  return { ok: false, hata: kod, zaman: Date.now() };
}

/** Destek talebi açabilen müşteri panelleri (mükellef, SMMM). Kurucu bir
 * müşteri panelini önizlerken de o panelin adına talep açabilir. */
async function musteriOturumu(): Promise<{ session: Session; panel: DestekPaneli } | null> {
  const s = await getSession();
  if (!s || !isDestekPaneli(s.role)) return null;
  return { session: s, panel: s.role };
}

async function yoneticiOturumu(): Promise<Session | null> {
  const s = await getSession();
  if (!s || s.role !== "kurucu" || !s.isKurucu) return null;
  return s;
}

function dosyalariAl(formData: FormData): File[] {
  return formData.getAll("dosyalar").filter((f): f is File => typeof f === "object" && f !== null && "size" in f);
}

function musteriLinki(t: DestekTalebi) {
  return `${siteUrl()}${destekYolu(t.panel)}?talep=${t.kod}`;
}

function yoneticiLinki(t: DestekTalebi) {
  return `${siteUrl()}${YONETICI_YOLU}?talep=${t.kod}`;
}

function epostaGonderSonra(fn: () => Promise<unknown>) {
  after(async () => {
    try {
      await fn();
    } catch (err) {
      console.error("[destek] bildirim e-postası gönderilemedi", err);
    }
  });
}

/* ------------------------------------------------------------------ */
/* Müşteri                                                             */
/* ------------------------------------------------------------------ */

export async function destekTalebiOlustur(_: DestekFormDurumu, formData: FormData): Promise<DestekFormDurumu> {
  const oturum = await musteriOturumu();
  if (!oturum) return hata("oturum");
  const { session, panel } = oturum;
  if (!isDestekConfigured) return hata("sunucu");

  const konu = String(formData.get("konu") ?? "").trim();
  const kategori = String(formData.get("kategori") ?? "");
  const oncelik = String(formData.get("oncelik") ?? "Orta") as DestekOncelik;
  const mesaj = String(formData.get("mesaj") ?? "").trim();

  if (konu.length < 3 || konu.length > 150) return hata("konu");
  if (!(DESTEK_KATEGORILERI as readonly string[]).includes(kategori)) return hata("kategori");
  if (!(DESTEK_ONCELIKLERI as readonly string[]).includes(oncelik)) return hata("oncelik");
  if (mesaj.length < 10) return hata("mesaj-kisa");
  if (mesaj.length > MESAJ_MAX_UZUNLUK) return hata("mesaj-uzun");

  const ekler = await ekleriDogrula(dosyalariAl(formData));
  if (!ekler.ok) return hata(ekler.hata);

  const sayac = await sonBirSaatSayilari(session.email);
  if (sayac.talep >= MAX_TALEP_SAATLIK) return hata("cok-fazla");

  const kayit = await getKayitByEmail(session.email).catch(() => null);
  const musteriAd = kayit?.adSoyadUnvan ?? session.name;

  const talep = await createTalep({ musteriEmail: session.email, musteriAd, panel, konu, kategori, oncelik });
  if (!talep) return hata("sunucu");

  const mesajId = await addMesaj({ talepId: talep.id, gonderen: "musteri", gonderenAd: musteriAd, mesaj });
  if (!mesajId || !(await ekleriKaydet(talep.id, mesajId, ekler.dosyalar))) {
    await deleteTalep(talep.id);
    return hata(mesajId ? "ek-yukleme" : "sunucu");
  }

  epostaGonderSonra(async () => {
    await sendBilgilendirmeEmail(session.email, {
      konu: `Destek talebiniz alındı [${talep.kod}]`,
      baslik: "Destek talebiniz alındı",
      paragraflar: [
        `"${talep.konu}" konulu ${talep.kod} numaralı destek talebiniz ${talep.kategori} birimine iletildi.`,
        "Talebiniz yanıtlandığında size e-posta ile haber vereceğiz. Talebinizin durumunu panelinizden takip edebilirsiniz.",
      ],
      link: musteriLinki(talep),
      linkMetni: "Talebi görüntüle",
    });
    const yoneticiler = yoneticiAdresleri();
    if (yoneticiler.length) {
      await sendBilgilendirmeEmail(yoneticiler, {
        konu: `Yeni destek talebi [${talep.kod}] ${talep.konu}`,
        baslik: `Yeni destek talebi: ${talep.kod}`,
        paragraflar: [
          `Müşteri: ${musteriAd} (${session.email})`,
          `Panel: ${DESTEK_PANEL_ADLARI[talep.panel]} · Kategori: ${talep.kategori} · Öncelik: ${talep.oncelik}`,
          `Konu: ${talep.konu}`,
        ],
        link: yoneticiLinki(talep),
        linkMetni: "Talebi yönetici panelinde aç",
      });
    }
  });

  revalidatePath(destekYolu(panel));
  revalidatePath(YONETICI_YOLU);
  redirect(`${destekYolu(panel)}?talep=${talep.kod}`);
}

export async function destekTalebineYanitYaz(_: DestekFormDurumu, formData: FormData): Promise<DestekFormDurumu> {
  const oturum = await musteriOturumu();
  if (!oturum) return hata("oturum");
  const { session, panel } = oturum;
  if (!isDestekConfigured) return hata("sunucu");

  const talep = await getTalepById(String(formData.get("talepId") ?? ""));
  if (!talep || talep.musteriEmail !== session.email.toLowerCase() || talep.panel !== panel) return hata("bulunamadi");
  if (talep.durum === "Kapalı") return hata("talep-kapali");

  const mesaj = String(formData.get("mesaj") ?? "").trim();
  const ekler = await ekleriDogrula(dosyalariAl(formData));
  if (!ekler.ok) return hata(ekler.hata);
  if (!mesaj && ekler.dosyalar.length === 0) return hata("mesaj-bos");
  if (mesaj.length > MESAJ_MAX_UZUNLUK) return hata("mesaj-uzun");

  const sayac = await sonBirSaatSayilari(session.email);
  if (sayac.mesaj >= MAX_MESAJ_SAATLIK) return hata("cok-fazla");

  const mesajId = await addMesaj({
    talepId: talep.id,
    gonderen: "musteri",
    gonderenAd: talep.musteriAd ?? session.name,
    mesaj,
  });
  if (!mesajId) return hata("sunucu");
  if (!(await ekleriKaydet(talep.id, mesajId, ekler.dosyalar))) {
    await deleteMesaj(mesajId);
    return hata("ek-yukleme");
  }
  await setDurum(talep.id, "Açık");

  const yoneticiler = yoneticiAdresleri();
  if (yoneticiler.length) {
    epostaGonderSonra(() =>
      sendBilgilendirmeEmail(yoneticiler, {
        konu: `Müşteri yanıtı [${talep.kod}] ${talep.konu}`,
        baslik: `${talep.kod} numaralı talebe müşteri yanıt yazdı`,
        paragraflar: [`Müşteri: ${talep.musteriAd ?? ""} (${talep.musteriEmail})`, `Konu: ${talep.konu}`],
        link: yoneticiLinki(talep),
        linkMetni: "Talebi yönetici panelinde aç",
      }),
    );
  }

  revalidatePath(destekYolu(talep.panel));
  revalidatePath(YONETICI_YOLU);
  return { ok: true, zaman: Date.now() };
}

/* ------------------------------------------------------------------ */
/* Yönetici (Kurucu)                                                   */
/* ------------------------------------------------------------------ */

const DURUM_EPOSTALARI: Partial<Record<DestekDurum, { konu: string; baslik: string; metin: string }>> = {
  İşlemde: {
    konu: "Destek talebiniz işleme alındı",
    baslik: "Destek talebiniz işleme alındı",
    metin: "numaralı destek talebiniz ilgili birimimiz tarafından işleme alındı. Yanıtlandığında size tekrar haber vereceğiz.",
  },
  Kapalı: {
    konu: "Destek talebiniz kapatıldı",
    baslik: "Destek talebiniz kapatıldı",
    metin: "numaralı destek talebiniz sonuçlandırılarak kapatıldı. Başka bir konuda yardıma ihtiyacınız olursa panelinizden yeni bir talep oluşturabilirsiniz.",
  },
};

function durumEpostasiGonder(talep: DestekTalebi, durum: DestekDurum) {
  const e = DURUM_EPOSTALARI[durum];
  if (!e) return;
  epostaGonderSonra(() =>
    sendBilgilendirmeEmail(talep.musteriEmail, {
      konu: `${e.konu} [${talep.kod}]`,
      baslik: e.baslik,
      paragraflar: [`"${talep.konu}" konulu ${talep.kod} ${e.metin}`],
      link: musteriLinki(talep),
      linkMetni: "Talebi görüntüle",
    }),
  );
}

export async function destekYoneticiYaniti(_: DestekFormDurumu, formData: FormData): Promise<DestekFormDurumu> {
  const session = await yoneticiOturumu();
  if (!session) return hata("oturum");
  if (!isDestekConfigured) return hata("sunucu");

  const talep = await getTalepById(String(formData.get("talepId") ?? ""));
  if (!talep) return hata("bulunamadi");

  const mesaj = String(formData.get("mesaj") ?? "").trim();
  const kapat = formData.get("kapat") === "1";
  const ekler = await ekleriDogrula(dosyalariAl(formData));
  if (!ekler.ok) return hata(ekler.hata);
  if (!mesaj && ekler.dosyalar.length === 0) return hata("mesaj-bos");
  if (mesaj.length > MESAJ_MAX_UZUNLUK) return hata("mesaj-uzun");

  const mesajId = await addMesaj({ talepId: talep.id, gonderen: "destek", gonderenAd: DESTEK_EKIBI_AD, mesaj });
  if (!mesajId) return hata("sunucu");
  if (!(await ekleriKaydet(talep.id, mesajId, ekler.dosyalar))) {
    await deleteMesaj(mesajId);
    return hata("ek-yukleme");
  }
  await setDurum(talep.id, kapat ? "Kapalı" : "Cevaplandı");

  epostaGonderSonra(() =>
    sendBilgilendirmeEmail(talep.musteriEmail, {
      konu: `Destek talebiniz cevaplandı [${talep.kod}]`,
      baslik: "Açık destek talebiniz cevaplandı",
      paragraflar: [
        `"${talep.konu}" konulu ${talep.kod} numaralı destek talebinize ${talep.kategori} biriminden yanıt geldi.`,
        kapat
          ? "Talebiniz bu yanıtla birlikte kapatıldı. Yanıtı okumak için aşağıdaki bağlantıya tıklayın."
          : "Yanıtı okumak ve gerekirse cevap yazmak için aşağıdaki bağlantıya tıklayın.",
      ],
      link: musteriLinki(talep),
      linkMetni: "Yanıtı oku",
    }),
  );

  revalidatePath(destekYolu(talep.panel));
  revalidatePath(YONETICI_YOLU);
  return { ok: true, zaman: Date.now() };
}

export async function destekDurumGuncelle(_: DestekFormDurumu, formData: FormData): Promise<DestekFormDurumu> {
  const session = await yoneticiOturumu();
  if (!session) return hata("oturum");
  if (!isDestekConfigured) return hata("sunucu");

  const durum = String(formData.get("durum") ?? "") as DestekDurum;
  if (!(DESTEK_DURUMLARI as readonly string[]).includes(durum)) return hata("durum");
  const talep = await getTalepById(String(formData.get("talepId") ?? ""));
  if (!talep) return hata("bulunamadi");
  if (talep.durum === durum) return { ok: true, zaman: Date.now() };

  if (!(await setDurum(talep.id, durum))) return hata("sunucu");
  durumEpostasiGonder(talep, durum);

  revalidatePath(destekYolu(talep.panel));
  revalidatePath(YONETICI_YOLU);
  return { ok: true, zaman: Date.now() };
}
