/**
 * Ayarlar > İçeri Aktarma: stok, cari ve personel için Excel/CSV şablon
 * tanımları, doğrulama ve panel kayıtlarına dönüştürme. Tarayıcıda çalışır;
 * Excel okuma/yazma src/lib/excel-sablon.ts'te.
 */

import { ILLER } from "./il-ilce";
import { kartaYaz } from "./urun-karti";
import { numaraTipiVeGecerliligi } from "./gib-numara";

export type AktarimTuru = "stok" | "cari" | "personel";

export interface SablonSutunu {
  baslik: string;
  zorunlu?: boolean;
  aciklama: string;
  ornek: string[];
  /** Hücrede açılır liste olarak sunulacak izinli değerler */
  liste?: string[];
  /** Liste dışı değer girilebilir mi (ör. yeni kategori adı) */
  serbest?: boolean;
  genislik?: number;
}

export interface AktarimTanimi {
  tur: AktarimTuru;
  ad: string;
  dosyaAdi: string;
  sutunlar: SablonSutunu[];
}

export interface AktarimSecenekleri {
  birimler: string[];
  kategoriler: string[];
  markalar: string[];
  depolar: string[];
}

const KDV = ["0", "1", "10", "20"];
const PARA = ["TRY", "USD", "EUR", "GBP"];

export function aktarimTanimi(tur: AktarimTuru, s: AktarimSecenekleri): AktarimTanimi {
  if (tur === "stok") {
    return {
      tur,
      ad: "Stok Kartları",
      dosyaAdi: "stok-iceri-aktarma-sablonu.xlsx",
      sutunlar: [
        { baslik: "Stok Kodu", aciklama: "Boş bırakılırsa otomatik verilir (STK00001...). Aynı kod tekrar aktarılmaz.", ornek: ["STK10001", "STK10002"], genislik: 14 },
        { baslik: "Stok Adı", zorunlu: true, aciklama: "Ürün / hizmet adı.", ornek: ["A4 Fotokopi Kağıdı 80gr", "Kurulum Hizmeti"], genislik: 30 },
        { baslik: "Tür", aciklama: "Ürün (stoklu mal) veya Hizmet. Boşsa Ürün.", ornek: ["Ürün", "Hizmet"], liste: ["Ürün", "Hizmet"], genislik: 10 },
        { baslik: "Barkod", aciklama: "EAN-13 vb. barkod (isteğe bağlı).", ornek: ["8690000000017", ""], genislik: 16 },
        { baslik: "Kategori", aciklama: "Stok > Kategoriler'deki bir kategori; yoksa yazdığınız ad kullanılır.", ornek: ["Kırtasiye", "Hizmet"], liste: s.kategoriler, serbest: true, genislik: 16 },
        { baslik: "Marka", aciklama: "Stok > Markalar'daki bir marka; isteğe bağlı.", ornek: ["", ""], liste: s.markalar, serbest: true, genislik: 14 },
        { baslik: "Birim", zorunlu: true, aciklama: "GİB birim adı (Stok > Birimler). Boşsa Adet.", ornek: ["Paket", "Saat"], liste: s.birimler, genislik: 14 },
        { baslik: "KDV Oranı (%)", zorunlu: true, aciklama: "Satış KDV oranı: 0, 1, 10 veya 20.", ornek: ["20", "20"], liste: KDV, genislik: 12 },
        { baslik: "Alış KDV Oranı (%)", aciklama: "Alışta ödenen KDV oranı; boşsa satış KDV oranı.", ornek: ["20", ""], liste: KDV, genislik: 12 },
        { baslik: "Alış Fiyatı (KDV Hariç)", aciklama: "Sayı, ör. 125,50", ornek: ["95", "0"], genislik: 16 },
        { baslik: "Satış Fiyatı (KDV Hariç)", aciklama: "Sayı, ör. 149,90", ornek: ["130", "1500"], genislik: 16 },
        { baslik: "Stok Takibi", aciklama: "Evet/Hayır. Boşsa ürünlerde Evet, hizmetlerde Hayır.", ornek: ["Evet", "Hayır"], liste: ["Evet", "Hayır"], genislik: 11 },
        { baslik: "Başlangıç Stok Miktarı", aciklama: "Sayı (hizmetler için 0).", ornek: ["250", "0"], genislik: 14 },
        { baslik: "Kritik Stok", aciklama: "Bu miktarın altına düşünce uyarı verilir.", ornek: ["20", "0"], genislik: 12 },
        { baslik: "Depo", aciklama: "Stok > Depolar'daki depo; boşsa Merkez Depo.", ornek: ["Merkez Depo", "Merkez Depo"], liste: s.depolar.length ? s.depolar : ["Merkez Depo"], serbest: true, genislik: 16 },
        { baslik: "Durum", aciklama: "Aktif veya Pasif; boşsa Aktif.", ornek: ["Aktif", "Aktif"], liste: ["Aktif", "Pasif"], genislik: 10 },
      ],
    };
  }
  if (tur === "cari") {
    return {
      tur,
      ad: "Cari Kartlar (Müşteri / Tedarikçi)",
      dosyaAdi: "cari-iceri-aktarma-sablonu.xlsx",
      sutunlar: [
        { baslik: "Kart Tipi", zorunlu: true, aciklama: "Müşteri, Tedarikçi veya Müşteri ve Tedarikçi.", ornek: ["Müşteri", "Tedarikçi"], liste: ["Müşteri", "Tedarikçi", "Müşteri ve Tedarikçi"], genislik: 20 },
        { baslik: "Bireysel / Kurumsal", zorunlu: true, aciklama: "Bireysel (şahıs) veya Kurumsal (şirket).", ornek: ["Kurumsal", "Bireysel"], liste: ["Bireysel", "Kurumsal"], genislik: 16 },
        { baslik: "Cari Ünvan", zorunlu: true, aciklama: "Şirket ünvanı ya da kişinin adı soyadı.", ornek: ["Örnek Ticaret Ltd. Şti.", "Ayşe Yılmaz"], genislik: 32 },
        { baslik: "VKN / TCKN", aciklama: "Kurumsal için 10 haneli VKN, bireysel için 11 haneli TCKN. Kontrol basamağı doğrulanır. Aynı numara tekrar aktarılmaz.", ornek: ["1234567890", "11111111110"], genislik: 14 },
        { baslik: "Vergi Dairesi", aciklama: "Vergi dairesi adı.", ornek: ["Karadeniz", "Hekimoğlu"], genislik: 16 },
        { baslik: "Yetkili Adı", aciklama: "İrtibat kişisinin adı.", ornek: ["Mehmet", "Ayşe"], genislik: 14 },
        { baslik: "Yetkili Soyadı", aciklama: "İrtibat kişisinin soyadı.", ornek: ["Demir", "Yılmaz"], genislik: 14 },
        { baslik: "E-posta", aciklama: "Geçerli e-posta adresi.", ornek: ["info@ornek.com.tr", "ayse@ornek.com"], genislik: 24 },
        { baslik: "Telefon", aciklama: "Sabit telefon.", ornek: ["0462 000 00 00", ""], genislik: 16 },
        { baslik: "GSM", aciklama: "Cep telefonu (WhatsApp için de kullanılır).", ornek: ["0532 000 00 00", "0555 000 00 00"], genislik: 16 },
        { baslik: "Fax", aciklama: "İsteğe bağlı.", ornek: ["", ""], genislik: 14 },
        { baslik: "Ülke", aciklama: "Boşsa Türkiye. Yurt dışı müşteriler için ülke adı.", ornek: ["Türkiye", "Türkiye"], genislik: 12 },
        { baslik: "İl", aciklama: "Türkiye için 81 ilden biri.", ornek: ["Trabzon", "Rize"], liste: ILLER.map((i) => i.ad), serbest: true, genislik: 14 },
        { baslik: "İlçe", aciklama: "İlçe adı.", ornek: ["Ortahisar", "Merkez"], genislik: 14 },
        { baslik: "Adres", aciklama: "Açık adres.", ornek: ["Kemerkaya Mah. Örnek Cd. No:1", ""], genislik: 34 },
        { baslik: "Posta Kodu", aciklama: "İsteğe bağlı.", ornek: ["61030", ""], genislik: 10 },
        { baslik: "MERSİS No", aciklama: "Kurumsal cariler için 16 hane.", ornek: ["", ""], genislik: 18 },
        { baslik: "Ticaret Sicil No", aciklama: "Kurumsal cariler için.", ornek: ["", ""], genislik: 14 },
        { baslik: "Açılış Bakiyesi", aciklama: "Sayı; yoksa 0.", ornek: ["15000", "0"], genislik: 14 },
        { baslik: "Bakiye Durumu", aciklama: "Borcu Var (cari size borçlu) veya Alacağı Var.", ornek: ["Borcu Var", ""], liste: ["Borcu Var", "Alacağı Var"], genislik: 14 },
        { baslik: "Bakiye Tarihi", aciklama: "GG.AA.YYYY; boşsa bugün.", ornek: ["01.12.2026", ""], genislik: 13 },
        { baslik: "Para Birimi", aciklama: "TRY, USD, EUR veya GBP; boşsa TRY.", ornek: ["TRY", "TRY"], liste: PARA, genislik: 11 },
        { baslik: "İskonto Oranı (%)", aciklama: "Bu cariye özel varsayılan iskonto.", ornek: ["5", ""], genislik: 13 },
        { baslik: "Notlar", aciklama: "Cari hakkında serbest not (en fazla 2000 karakter).", ornek: ["Ödemeleri ay sonunda yapıyor.", ""], genislik: 36 },
      ],
    };
  }
  return {
    tur,
    ad: "Personel",
    dosyaAdi: "personel-iceri-aktarma-sablonu.xlsx",
    sutunlar: [
      { baslik: "Ad", zorunlu: true, aciklama: "Personelin adı.", ornek: ["Ahmet", "Zeynep"], genislik: 14 },
      { baslik: "Soyad", zorunlu: true, aciklama: "Personelin soyadı.", ornek: ["Kaya", "Arslan"], genislik: 14 },
      { baslik: "T.C. Kimlik No", aciklama: "11 hane; kontrol basamağı doğrulanır. Aynı numara tekrar aktarılmaz.", ornek: ["11111111110", ""], genislik: 14 },
      { baslik: "E-posta", aciklama: "Geçerli e-posta adresi.", ornek: ["ahmet@ornek.com", ""], genislik: 22 },
      { baslik: "Telefon", aciklama: "Cep telefonu.", ornek: ["0532 000 00 00", "0555 000 00 00"], genislik: 16 },
      { baslik: "IBAN", aciklama: "TR ile başlayan 26 karakter.", ornek: ["TR000000000000000000000000", ""], genislik: 30 },
      { baslik: "Aylık Brüt Ücret", aciklama: "Bordro hesabında kullanılır; sayı.", ornek: ["40000", "52000"], genislik: 14 },
      { baslik: "İşe Giriş Tarihi", aciklama: "GG.AA.YYYY", ornek: ["01.03.2025", "15.06.2026"], genislik: 13 },
      { baslik: "Açılış Bakiyesi", aciklama: "Sayı; yoksa 0.", ornek: ["0", "2500"], genislik: 13 },
      { baslik: "Bakiye Durumu", aciklama: "Alacaklı, Borçlu veya Sıfır.", ornek: ["Sıfır", "Alacaklı"], liste: ["Alacaklı", "Borçlu", "Sıfır"], genislik: 13 },
    ],
  };
}

/* ------------------------------------------------------------------ */

export const normalBaslik = (s: string) =>
  s
    .replace(/\*/g, "")
    .trim()
    .toLocaleLowerCase("tr-TR")
    .replace(/\s+/g, " ");

export function sayiOku(v: string): number | null {
  const t = (v ?? "").replace(/[₺\s]|TL|TRY/gi, "");
  if (!t) return null;
  let n: number;
  if (t.includes(",")) n = Number(t.replace(/\./g, "").replace(",", "."));
  else if ((t.match(/\./g) ?? []).length > 1) n = Number(t.replace(/\./g, ""));
  else n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** "01.12.2026", "2026-12-01", Excel tarih nesnesi metni → "YYYY-MM-DD" */
export function tarihOku(v: string): string | null {
  const t = (v ?? "").trim();
  if (!t) return null;
  let m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/.exec(t);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return null;
}

const trTarih = (iso: string) => {
  const [y, a, g] = iso.split("-");
  return `${g}.${a}.${y}`;
};
const tl = (n: number) => n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const bosIse = (v: string) => (v && v.trim() ? v.trim() : "—");

export interface AktarimSatiri {
  satirNo: number;
  hatalar: string[];
  uyarilar: string[];
  /** Panele eklenecek kayıt (hata varsa null) */
  kayit: Record<string, string> | null;
  ozet: string;
}

/**
 * Okunan satırları doğrular ve panel kayıtlarına çevirir.
 * `mevcut`: tekrar kontrolü için mevcut kayıtlar.
 */
export function satirlariHazirla(
  tanim: AktarimTanimi,
  satirlar: Record<string, string>[],
  mevcut: Record<string, string>[],
  secenek: AktarimSecenekleri,
): AktarimSatiri[] {
  const al = (r: Record<string, string>, baslik: string) => (r[normalBaslik(baslik)] ?? "").toString().trim();
  const sonuc: AktarimSatiri[] = [];
  const zaman = Date.now();

  if (tanim.tur === "stok") {
    const kodlar = new Set(mevcut.map((r) => (r["Stok Kodu"] ?? "").toUpperCase()));
    let sira = mevcut.reduce((m, r) => Math.max(m, Number(/^STK(\d+)$/i.exec(r["Stok Kodu"] ?? "")?.[1] ?? 0)), 0);
    satirlar.forEach((r, i) => {
      const hatalar: string[] = [];
      const uyarilar: string[] = [];
      const ad = al(r, "Stok Adı");
      if (!ad) hatalar.push("Stok Adı boş");
      let kod = al(r, "Stok Kodu").toUpperCase();
      if (!kod) kod = `STK${String(++sira).padStart(5, "0")}`;
      if (kodlar.has(kod)) hatalar.push(`Stok Kodu ${kod} zaten var`);
      const birimHam = al(r, "Birim") || "Adet";
      const birim = secenek.birimler.find((b) => b.toLocaleLowerCase("tr-TR") === birimHam.toLocaleLowerCase("tr-TR"));
      if (!birim) hatalar.push(`Birim "${birimHam}" GİB birim listesinde yok`);
      const kdvHam = al(r, "KDV Oranı (%)").replace("%", "") || "20";
      if (!KDV.includes(String(Number(kdvHam)))) hatalar.push(`KDV oranı "${kdvHam}" geçersiz (0, 1, 10, 20)`);
      const alisKdvHam = al(r, "Alış KDV Oranı (%)").replace("%", "") || kdvHam;
      if (!KDV.includes(String(Number(alisKdvHam)))) hatalar.push(`Alış KDV oranı "${alisKdvHam}" geçersiz (0, 1, 10, 20)`);
      const turHam = al(r, "Tür");
      const tur: "Ürün" | "Hizmet" = /^hizmet$/i.test(turHam) ? "Hizmet" : "Ürün";
      if (turHam && !/^(ürün|urun|hizmet)$/i.test(turHam)) uyarilar.push(`Tür "${turHam}" yerine Ürün kullanıldı`);
      const takipHam = al(r, "Stok Takibi");
      const stokTakibi = tur === "Ürün" && (takipHam ? /^(evet|e|1|true)$/i.test(takipHam) : true);
      const sayilar: Record<string, number> = {};
      for (const b of ["Alış Fiyatı (KDV Hariç)", "Satış Fiyatı (KDV Hariç)", "Başlangıç Stok Miktarı", "Kritik Stok"]) {
        const v = al(r, b);
        const n = v ? sayiOku(v) : 0;
        if (n === null || n < 0) hatalar.push(`${b} sayı olmalı`);
        sayilar[b] = n ?? 0;
      }
      const durum = al(r, "Durum") || "Aktif";
      if (!["Aktif", "Pasif"].includes(durum)) uyarilar.push(`Durum "${durum}" yerine Aktif kullanıldı`);
      const kategori = al(r, "Kategori");
      if (kategori && !secenek.kategoriler.includes(kategori)) uyarilar.push(`Kategori "${kategori}" tanımlı değil`);
      kodlar.add(kod);
      sonuc.push({
        satirNo: Number(r.__satir) || i + 2,
        hatalar,
        uyarilar,
        ozet: `${kod} · ${ad || "—"}`,
        kayit: hatalar.length
          ? null
          : {
              __rowId: `stok-${zaman}-${i}`,
              ...kartaYaz({
                tur,
                kod,
                ad,
                barkod: al(r, "Barkod"),
                kategori,
                marka: al(r, "Marka"),
                birim: birim!,
                gtip: "",
                alisFiyati: sayilar["Alış Fiyatı (KDV Hariç)"],
                alisKdv: Number(alisKdvHam),
                satisFiyati: sayilar["Satış Fiyatı (KDV Hariç)"],
                satisKdv: Number(kdvHam),
                maliyetKalemleri: [],
                stokTakibi,
                stokMiktari: sayilar["Başlangıç Stok Miktarı"],
                kritikStok: sayilar["Kritik Stok"],
                depo: al(r, "Depo") || "Merkez Depo",
                aktif: durum !== "Pasif",
                notlar: "",
              }),
            },
      });
    });
    return sonuc;
  }

  if (tanim.tur === "cari") {
    const numaralar = new Set(mevcut.map((r) => (r["Vergi/TC Kimlik No"] ?? "").replace(/\D/g, "")).filter(Boolean));
    let kod = mevcut.reduce((m, r) => Math.max(m, Number(r["Cari Kodu"]) || 0), 0);
    kod = Math.max(kod, Number(`2025${String(mevcut.length).padStart(8, "0")}`));
    const bugun = new Date();
    const bugunIso = `${bugun.getFullYear()}-${String(bugun.getMonth() + 1).padStart(2, "0")}-${String(bugun.getDate()).padStart(2, "0")}`;
    satirlar.forEach((r, i) => {
      const hatalar: string[] = [];
      const uyarilar: string[] = [];
      const unvan = al(r, "Cari Ünvan");
      if (!unvan) hatalar.push("Cari Ünvan boş");
      const kartTipi = al(r, "Kart Tipi") || "Müşteri";
      if (!["Müşteri", "Tedarikçi", "Müşteri ve Tedarikçi"].includes(kartTipi)) hatalar.push(`Kart Tipi "${kartTipi}" geçersiz`);
      const tip = al(r, "Bireysel / Kurumsal") || "Kurumsal";
      if (!["Bireysel", "Kurumsal"].includes(tip)) hatalar.push(`Bireysel / Kurumsal "${tip}" geçersiz`);
      const ulke = al(r, "Ülke") || "Türkiye";
      const no = al(r, "VKN / TCKN").replace(/\D/g, "");
      if (no) {
        if (ulke === "Türkiye") {
          const k = numaraTipiVeGecerliligi(no);
          if (!k.tip) hatalar.push("VKN 10, TCKN 11 haneli olmalı");
          else if (!k.gecerli) hatalar.push(`${k.tip === "vkn" ? "VKN" : "TCKN"} kontrol basamağı hatalı`);
        }
        if (numaralar.has(no)) hatalar.push(`${no} numaralı cari zaten var`);
      } else {
        uyarilar.push("VKN/TCKN boş");
      }
      const eposta = al(r, "E-posta");
      if (eposta && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta)) hatalar.push("E-posta geçersiz");
      const il = al(r, "İl");
      if (ulke === "Türkiye" && il && !ILLER.some((x) => x.ad.toLocaleLowerCase("tr-TR") === il.toLocaleLowerCase("tr-TR"))) {
        uyarilar.push(`İl "${il}" listede yok`);
      }
      const ilAd = ILLER.find((x) => x.ad.toLocaleLowerCase("tr-TR") === il.toLocaleLowerCase("tr-TR"))?.ad ?? il;
      const bakiyeHam = al(r, "Açılış Bakiyesi");
      const bakiye = bakiyeHam ? sayiOku(bakiyeHam) : 0;
      if (bakiye === null || bakiye < 0) hatalar.push("Açılış Bakiyesi sayı olmalı");
      const bakiyeDurum = al(r, "Bakiye Durumu") || "Borcu Var";
      if (bakiye && !["Borcu Var", "Alacağı Var"].includes(bakiyeDurum)) hatalar.push(`Bakiye Durumu "${bakiyeDurum}" geçersiz`);
      const tarihHam = al(r, "Bakiye Tarihi");
      const tarih = tarihHam ? tarihOku(tarihHam) : bugunIso;
      if (!tarih) hatalar.push("Bakiye Tarihi GG.AA.YYYY olmalı");
      const para = (al(r, "Para Birimi") || "TRY").toUpperCase();
      if (!PARA.includes(para)) hatalar.push(`Para Birimi "${para}" geçersiz`);
      const iskonto = al(r, "İskonto Oranı (%)").replace("%", "");
      if (iskonto && (sayiOku(iskonto) === null || sayiOku(iskonto)! < 0 || sayiOku(iskonto)! > 100)) hatalar.push("İskonto Oranı 0-100 olmalı");
      const yetkili = [al(r, "Yetkili Adı"), al(r, "Yetkili Soyadı")].filter(Boolean).join(" ");
      const sembol = { TRY: "₺", USD: "$", EUR: "€", GBP: "£" }[para] ?? "₺";
      const b = bakiye ?? 0;
      if (no) numaralar.add(no);
      const kayitKodu = hatalar.length ? "" : String(++kod);
      sonuc.push({
        satirNo: Number(r.__satir) || i + 2,
        hatalar,
        uyarilar,
        ozet: unvan || "—",
        kayit: hatalar.length
          ? null
          : {
              __rowId: `cari-${zaman}-${i}`,
              "Cari Kodu": kayitKodu,
              "Cari Ünvan": unvan,
              Yetkili: yetkili || (tip === "Bireysel" ? unvan : "—"),
              Tip: tip,
              "Kart Tipi": kartTipi,
              Bakiye: b === 0 ? "0,00 ₺" : bakiyeDurum === "Borcu Var" ? `(B) ${tl(b)} ${sembol}` : `(A) -${tl(b)} ${sembol}`,
              "Bakiye Durum": b === 0 ? "—" : bakiyeDurum,
              "Bakiye Sayi": String(b),
              "Vergi/TC Kimlik No": no || "—",
              "MERSİS No": bosIse(al(r, "MERSİS No")),
              "Vergi Dairesi": bosIse(al(r, "Vergi Dairesi")),
              "E-Fatura Mükellefi": "—",
              "İskonto Oranı": iskonto ? `%${iskonto}` : "—",
              Notlar: al(r, "Notlar").slice(0, 2000),
              Adres: bosIse(al(r, "Adres")),
              Ülke: ulke,
              İl: bosIse(ilAd),
              İlçe: bosIse(al(r, "İlçe")),
              Telefon: bosIse(al(r, "Telefon")),
              GSM: bosIse(al(r, "GSM")),
              "E-posta": bosIse(eposta),
              "Posta Kodu": bosIse(al(r, "Posta Kodu")),
              Fax: bosIse(al(r, "Fax")),
              "Ticaret Sicil No": bosIse(al(r, "Ticaret Sicil No")),
              "Para Birimi": para,
              "Bakiye Tarihi": `${tarih}T00:00`,
            },
      });
    });
    return sonuc;
  }

  // personel
  const tcler = new Set(mevcut.map((r) => (r["T.C. Kimlik No"] ?? "").replace(/\D/g, "")).filter(Boolean));
  satirlar.forEach((r, i) => {
    const hatalar: string[] = [];
    const uyarilar: string[] = [];
    const ad = al(r, "Ad");
    const soyad = al(r, "Soyad");
    if (!ad) hatalar.push("Ad boş");
    if (!soyad) hatalar.push("Soyad boş");
    const tc = al(r, "T.C. Kimlik No").replace(/\D/g, "");
    if (tc) {
      const k = numaraTipiVeGecerliligi(tc);
      if (k.tip !== "tckn" || !k.gecerli) hatalar.push("T.C. Kimlik No geçersiz");
      if (tcler.has(tc)) hatalar.push("Bu T.C. Kimlik No ile personel zaten var");
    }
    const eposta = al(r, "E-posta");
    if (eposta && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta)) hatalar.push("E-posta geçersiz");
    const iban = al(r, "IBAN").replace(/\s/g, "").toUpperCase();
    if (iban && !/^TR\d{24}$/.test(iban)) hatalar.push("IBAN TR + 24 rakam olmalı");
    const brutHam = al(r, "Aylık Brüt Ücret");
    const brut = brutHam ? sayiOku(brutHam) : null;
    if (brutHam && (brut === null || brut < 0)) hatalar.push("Aylık Brüt Ücret sayı olmalı");
    if (!brutHam) uyarilar.push("Brüt ücret boş (bordro hesaplanamaz)");
    const girisHam = al(r, "İşe Giriş Tarihi");
    const giris = girisHam ? tarihOku(girisHam) : "";
    if (girisHam && !giris) hatalar.push("İşe Giriş Tarihi GG.AA.YYYY olmalı");
    const bakiyeHam = al(r, "Açılış Bakiyesi");
    const bakiye = bakiyeHam ? sayiOku(bakiyeHam) : 0;
    if (bakiye === null || bakiye < 0) hatalar.push("Açılış Bakiyesi sayı olmalı");
    const durum = al(r, "Bakiye Durumu") || "Sıfır";
    if (!["Alacaklı", "Borçlu", "Sıfır"].includes(durum)) hatalar.push(`Bakiye Durumu "${durum}" geçersiz`);
    const telefon = al(r, "Telefon");
    if (tc) tcler.add(tc);
    sonuc.push({
      satirNo: Number(r.__satir) || i + 2,
      hatalar,
      uyarilar,
      ozet: `${ad} ${soyad}`.trim() || "—",
      kayit: hatalar.length
        ? null
        : {
            __rowId: `personel-${zaman}-${i}`,
            "Adı Soyadı": `${ad} ${soyad}`,
            İletişim: telefon || eposta || "—",
            Bakiye: durum === "Borçlu" ? `-₺${bakiye ?? 0}` : durum === "Alacaklı" ? `₺${bakiye ?? 0}` : "₺0",
            "Brüt Ücret": brut !== null ? String(brut) : "",
            "İşe Giriş": giris ?? "",
            "T.C. Kimlik No": tc,
            "E-Posta": eposta,
            Telefon: telefon,
            IBAN: iban,
          },
    });
  });
  return sonuc;
}

export { trTarih };
