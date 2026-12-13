import { genericModuleRows } from "@/lib/mock-data";
import type { BordroKepKaydi } from "@/lib/mukellef-store";

/** Bordro modülündeki tüm ekranların (Bordrolar, Ücret Hesap Pusulası, KEP
 * ile Gönderim) aynı personel listesini görmesi için PersonelSection.tsx'teki
 * seedPersonel() ile BİREBİR aynı seed/kolon/adet ile üretilen, bu modüle
 * özel bir kopyası. (Bu kod tabanında seed fonksiyonları dosya başına
 * kopyalanır — bkz. diğer modüllerdeki seededRandom kullanımları.) */
export function seedBordroPersonelListesi() {
  return genericModuleRows("personel-liste-seed", ["Ad Soyad", "Telefon", "Bakiye"], 10).map((r, i) => ({
    __rowId: `personel-seed-${i}`,
    "Adı Soyadı": r["Ad Soyad"],
    İletişim: r.Telefon,
    Bakiye: i % 4 === 0 ? `-${r.Bakiye}` : r.Bakiye,
  }));
}

/** FNV-1a tabanlı, verilen anahtara göre deterministik [0, 1) aralığında TEK
 * bir sayı üretir (bkz. mock-data.ts'teki seededRandom — burada akış/dizi
 * değil, tek bir değer gerektiği için sadeleştirilmiş hali). */
export function seeded01(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h << 13;
  h ^= h >>> 17;
  h ^= h << 5;
  return ((h >>> 0) % 1000) / 1000;
}

/** Bordro > KEP ile Gönderim ekranındaki personel+dönem eşleşmesi için
 * benzersiz anahtar — store.bordroKepKayitlari içindeki kayıtla eşleşir. */
export function bordroKey(personelId: string, donem: string) {
  return `${personelId}__${donem}`;
}

/** Gösterilecek 3 bordro dönemi: içinde bulunulan ay (henüz gönderilmemiş,
 * "açık" dönem) ve öncesindeki iki ay (demo gerçekçiliği için varsayılan
 * olarak zaten "Gönderildi" kabul edilir — bkz. BordroKepKaydi varsayılanı
 * fonksiyonu). */
const AY_ADLARI = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

/** İçinde bulunulan ay ve önceki iki ay (en yenisi sonda). */
export const BORDRO_DONEMLERI: { key: string; label: string; varsayilanGonderildi: boolean }[] = (() => {
  const simdi = new Date();
  return [2, 1, 0].map((geri) => {
    const d = new Date(simdi.getFullYear(), simdi.getMonth() - geri, 1);
    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: `${AY_ADLARI[d.getMonth()]} ${d.getFullYear()}`,
      varsayilanGonderildi: geri > 0,
    };
  });
})();

/** Personel kaydındaki aylık brüt ücret (girilmemişse 0) */
export function personelBrutUcret(p: Record<string, string>): number {
  const ham = (p["Brüt Ücret"] ?? "").replace(/[^\d,.-]/g, "");
  const n = Number(ham.includes(",") ? ham.replace(/\./g, "").replace(",", ".") : ham);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

const TR_CHAR_MAP: Record<string, string> = {
  ç: "c",
  ğ: "g",
  ı: "i",
  ö: "o",
  ş: "s",
  ü: "u",
  İ: "i",
};

/** Personel adından deterministik, kurumsal bir KEP adresi üretir (örn.
 * "Ahmet Yılmaz" -> "ahmet.yilmaz@hs01.kep.tr"). Gerçek bir KEP sağlayıcısına
 * kayıt/sorgu yapılmaz — tamamen görüntü amaçlı simülasyondur. */
export function personelKepAdresi(adSoyad: string) {
  const normalized = adSoyad
    .trim()
    .toLowerCase()
    .split("")
    .map((ch) => TR_CHAR_MAP[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .split(/\s+/)
    .join(".");
  return `${normalized || "personel"}@hs01.kep.tr`;
}

export interface BordroHesap {
  personelId: string;
  adSoyad: string;
  donem: string;
  donemLabel: string;
  brutUcret: number;
  sgkPrimiIsci: number;
  issizlikSigortasiIsci: number;
  gelirVergisiMatrahi: number;
  gelirVergisi: number;
  damgaVergisi: number;
  netUcret: number;
  sgkPrimiIsveren: number;
}

/** Basitleştirilmiş, tek dilimli (demo amaçlı) bordro hesaplaması. Gerçek
 * bordro hesaplamaları kümülatif gelir vergisi dilimlerini, asgari geçim
 * indirimini, AGİ/engellilik indirimlerini ve yıl içindeki kümülatif
 * matrahı dikkate alır — burada sadeleştirilmiştir, muhasebesel olarak
 * birebir doğru değildir. */
export function hesaplaBordro(
  personelId: string,
  adSoyad: string,
  donem: string,
  donemLabel: string,
  /** Personel kartındaki brüt ücret; verilmezse (demo) örnek bir ücret üretilir */
  brut?: number,
): BordroHesap {
  const r = seeded01(`${personelId}__brut`);
  const brutUcret = brut !== undefined ? Math.round(brut * 100) / 100 : Math.round((22000 + r * 43000) / 100) * 100;
  const sgkPrimiIsci = Math.round(brutUcret * 0.14);
  const issizlikSigortasiIsci = Math.round(brutUcret * 0.01);
  const gelirVergisiMatrahi = brutUcret - sgkPrimiIsci - issizlikSigortasiIsci;
  const gelirVergisi = Math.round(gelirVergisiMatrahi * 0.15);
  const damgaVergisi = Math.round(brutUcret * 0.00759);
  const netUcret = brutUcret - sgkPrimiIsci - issizlikSigortasiIsci - gelirVergisi - damgaVergisi;
  const sgkPrimiIsveren = Math.round(brutUcret * 0.155);
  return {
    personelId,
    adSoyad,
    donem,
    donemLabel,
    brutUcret,
    sgkPrimiIsci,
    issizlikSigortasiIsci,
    gelirVergisiMatrahi,
    gelirVergisi,
    damgaVergisi,
    netUcret,
    sgkPrimiIsveren,
  };
}

export function formatTl(n: number) {
  return `₺${n.toLocaleString("tr-TR")}`;
}

/** store.bordroKepKayitlari'nda henüz kayıt yoksa, demo gerçekçiliği için
 * geçmiş dönemlere (varsayilanGonderildi=true) deterministik bir "zaten
 * gönderilmiş" kaydı üretir; içinde bulunulan (açık) dönem için her zaman
 * "Gönderilmedi" döner. Gerçek bir KEP sağlayıcısına hiçbir sorgu yapılmaz. */
export function efektifKepKaydi(
  kayitli: BordroKepKaydi | undefined,
  donem: { key: string; varsayilanGonderildi: boolean },
  personelId: string,
  adSoyad: string,
  /** Örnek "gönderildi" kayıtları yalnızca yönetici önizlemesinde (demo) üretilir */
  demo = true,
): BordroKepKaydi {
  if (kayitli) return kayitli;
  if (!demo || !donem.varsayilanGonderildi) {
    return { durum: "Gönderilmedi" };
  }
  const r = seeded01(`${personelId}__${donem.key}__kep`);
  const [yil, ay] = donem.key.split("-").map(Number);
  const sonrakiAy = ay === 12 ? 1 : ay + 1;
  const sonrakiYil = ay === 12 ? yil + 1 : yil;
  const gun = 3 + Math.floor(r * 5);
  const saat = 9 + Math.floor(r * 7);
  const dakika = Math.floor(r * 59);
  const gonderimTarihi = `${sonrakiYil}-${String(sonrakiAy).padStart(2, "0")}-${String(gun).padStart(2, "0")}T${String(
    saat,
  ).padStart(2, "0")}:${String(dakika).padStart(2, "0")}:00.000Z`;
  const key = bordroKey(personelId, donem.key);
  const iletiNo = `KEP${Math.abs(
    Array.from(key).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 100000000, 11),
  )
    .toString()
    .padStart(8, "0")}`;
  return {
    durum: "Gönderildi",
    kepAdresi: personelKepAdresi(adSoyad),
    kepIletiNo: iletiNo,
    gonderimTarihi,
  };
}
