import { jsPDF } from "jspdf";
import { registerTurkishFont, TURKISH_FONT_FAMILY as FONT } from "@/lib/fonts/register-pdf-font";
import {
  formatMiktar,
  formatSayi,
  hesaplaTeklif,
  sayiYaziyla,
  tarihGoster,
  tarihSaatGoster,
  type TeklifVerisi,
} from "@/lib/teklif";

/**
 * Fiyat teklifi PDF çıktısı (A4). Vektörel metin kullanır — yazdırıldığında ve
 * yakınlaştırıldığında net görünür. Yalnızca tarayıcıda, ihtiyaç anında
 * (dinamik import ile) yüklenir; gömülü Türkçe font dosyası büyük olduğu için
 * sayfa açılışını yavaşlatmaz.
 */

export interface TeklifFirma {
  unvan: string;
  adres: string;
  telefon: string;
  eposta: string;
  website: string;
  gsm?: string;
  vergiDairesi: string;
  vergiNo: string;
  /** data:image/...;base64 — Teklif Tasarımı / Ayarlar > Genel > Firma Logosu */
  logoDataUrl: string | null;
  /** Başlık bandındaki metin, ör. "Fiyat Teklifi" */
  baslik?: string;
  /** Alt bantta ortada görünen metin (boşsa web adresi) */
  altBilgi?: string;
}

const PAGE_W = 210;
const PAGE_H = 297;
const M = 12; // kenar boşluğu
const CW = PAGE_W - M * 2; // içerik genişliği
const FOOTER_Y = PAGE_H - 13;
const GRI_BANT: [number, number, number] = [221, 221, 221];
const GRI_BASLIK: [number, number, number] = [236, 236, 236];
const CIZGI: [number, number, number] = [60, 60, 60];
const SOLUK: [number, number, number] = [90, 90, 90];

// Tablo sütunları (toplam = CW = 186). Kalemlerden birinde görsel varsa en
// başa "Görsel" sütunu eklenir ve genişliği Stok Adı'ndan düşülür; diğer
// sütunlar ve toplam genişlik değişmez.
const GORSEL_G = 24;
const GORSELLI_SATIR_H = 20;
const SUTUNLAR = [
  { anahtar: "ad", baslik: "Stok Adı", g: 84, hiza: "left" as const },
  { anahtar: "miktar", baslik: "Miktar", g: 15, hiza: "right" as const },
  { anahtar: "birim", baslik: "Birim", g: 14, hiza: "left" as const },
  { anahtar: "kdv", baslik: "KDV", g: 12, hiza: "left" as const },
  { anahtar: "isk", baslik: "İskonto", g: 15, hiza: "center" as const },
  { anahtar: "fiyat", baslik: "B.Fiyatı", g: 23, hiza: "right" as const },
  { anahtar: "tutar", baslik: "Tutarı", g: 23, hiza: "right" as const },
];

function resimBoyutu(dataUrl: string): Promise<{ w: number; h: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function resimFormati(dataUrl: string): string {
  const m = /^data:image\/(png|jpe?g|webp)/i.exec(dataUrl);
  if (!m) return "PNG";
  return m[1].toLowerCase().startsWith("jp") ? "JPEG" : m[1].toUpperCase();
}

export async function teklifPdfOlustur(veri: TeklifVerisi, firma: TeklifFirma): Promise<jsPDF> {
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  registerTurkishFont(doc);
  doc.setLineHeightFactor(1.2);
  doc.setProperties({
    title: `${firma.baslik || "Fiyat Teklifi"} ${veri.teklifNo}`,
    subject: `${firma.unvan} — ${veri.musteri.unvan}`,
    creator: "gelirler.net",
  });

  const t = hesaplaTeklif(veri);
  const logo = firma.logoDataUrl ? await resimBoyutu(firma.logoDataUrl) : null;

  const yazi = (
    s: string,
    x: number,
    y: number,
    o: { boyut?: number; kalin?: boolean; hiza?: "left" | "right" | "center"; renk?: [number, number, number] } = {},
  ) => {
    doc.setFont(FONT, o.kalin ? "bold" : "normal");
    doc.setFontSize(o.boyut ?? 8.5);
    doc.setTextColor(...(o.renk ?? [0, 0, 0]));
    doc.text(s, x, y, { align: o.hiza ?? "left" });
  };

  /* ---------------- Sayfa üst bilgisi (her sayfada) ---------------- */
  const ustBilgi = (): number => {
    // Logo / firma adı (sol)
    if (firma.logoDataUrl && logo) {
      const maxW = 72;
      const maxH = 26;
      const oran = Math.min(maxW / logo.w, maxH / logo.h);
      const w = logo.w * oran;
      const h = logo.h * oran;
      try {
        doc.addImage(firma.logoDataUrl, resimFormati(firma.logoDataUrl), M + 2, M + (maxH - h) / 2, w, h, undefined, "FAST");
      } catch {
        yazi(firma.unvan || "Firma", M + 2, M + 14, { boyut: 16, kalin: true });
      }
    } else {
      doc.setFont(FONT, "bold");
      doc.setFontSize(15);
      const satirlar = doc.splitTextToSize(firma.unvan || "Firma Adı", 100) as string[];
      doc.setTextColor(30, 30, 30);
      doc.text(satirlar.slice(0, 2), M + 2, M + 12);
    }

    // Firma iletişim bloğu (sağ)
    const sx = 122;
    let y = M + 3;
    doc.setFont(FONT, "bold");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    const unvanSatirlari = (doc.splitTextToSize(firma.unvan || "", PAGE_W - M - sx) as string[]).slice(0, 2);
    doc.text(unvanSatirlari, sx, y);
    y += 1.5 + unvanSatirlari.length * 3.8;
    if (firma.adres) {
      const adres = doc.splitTextToSize(`Adres: ${firma.adres}`, PAGE_W - M - sx) as string[];
      doc.setFont(FONT, "normal");
      doc.setFontSize(7.8);
      doc.setTextColor(...SOLUK);
      doc.text(adres.slice(0, 3), sx, y);
      y += adres.slice(0, 3).length * 3.4;
    }
    const iletisim: [string, string][] = [
      ["Tel", firma.telefon],
      ["Gsm", firma.gsm ?? ""],
      ["E-Posta", firma.eposta],
      ["Web", firma.website],
      ["Vergi D./No", [firma.vergiDairesi, firma.vergiNo].filter(Boolean).join(" / ")],
    ];
    for (const [etiket, deger] of iletisim) {
      if (!deger) continue;
      yazi(etiket, sx, y, { boyut: 7.8, renk: SOLUK });
      yazi(`: ${deger}`, sx + 17, y, { boyut: 7.8, renk: SOLUK });
      y += 3.4;
    }

    // Başlık bandı
    const bantY = Math.max(M + 30, y + 1);
    doc.setFillColor(...GRI_BANT);
    doc.rect(M, bantY, CW, 7, "F");
    yazi(`${firma.baslik || "Fiyat Teklifi"} (${veri.doviz})`, PAGE_W / 2, bantY + 5, { boyut: 11.5, kalin: true, hiza: "center", renk: [70, 70, 70] });

    // Müşteri (sol) ve teklif bilgileri (sağ)
    let ly = bantY + 13;
    const solEtiket = (e: string, d: string, kalinDeger = false) => {
      yazi(e, M + 2, ly, { boyut: 8.2, kalin: true });
      doc.setFont(FONT, kalinDeger ? "bold" : "normal");
      doc.setFontSize(8.2);
      // Sağdaki teklif bilgileriyle çakışmasın diye sol blok ~100 mm'de biter.
      const satirlar = (doc.splitTextToSize(d || "—", 66) as string[]).slice(0, 3);
      doc.setTextColor(0, 0, 0);
      doc.text(satirlar, M + 21, ly);
      ly += 4.2 * satirlar.length + 1.6;
    };
    const m = veri.musteri;
    solEtiket("Firma Adı :", m.unvan, true);
    if (m.adres || m.ilIlce) solEtiket("Adresi :", [m.adres, m.ilIlce].filter(Boolean).join(" — "));
    if (m.yetkili && m.yetkili !== "—") solEtiket("Yetkili :", m.yetkili);
    if (m.vergiDairesi || m.vkn) solEtiket("V.D. / No :", [m.vergiDairesi, m.vkn].filter((s) => s && s !== "—").join(" / "));
    if (m.telefon) solEtiket("Telefon :", m.telefon);

    let ry = bantY + 12;
    const sagX = 150;
    const sagDegerGenisligi = PAGE_W - M - sagX - 1;
    const sagEtiket = (e: string, d: string) => {
      if (!d) return;
      yazi(e, sagX - 1.5, ry, { boyut: 8.2, kalin: true, hiza: "right" });
      // Uzun değerler (ör. proje adı) sayfa dışına taşmasın: alt satıra kaydır.
      doc.setFont(FONT, "normal");
      doc.setFontSize(8.2);
      doc.setTextColor(0, 0, 0);
      const satirlar = (doc.splitTextToSize(d, sagDegerGenisligi) as string[]).slice(0, 4);
      doc.text(satirlar, sagX, ry);
      ry += 4.3 + (satirlar.length - 1) * 3.6;
    };
    sagEtiket("TEKLİF TARİHİ :", tarihSaatGoster(veri.teklifTarihi));
    sagEtiket("VADE TARİHİ :", tarihSaatGoster(veri.vadeTarihi));
    sagEtiket("BELGE NO :", veri.teklifNo);
    sagEtiket("PROJE :", veri.proje);
    sagEtiket("MÜŞTERİ TEMSİLCİSİ :", veri.temsilci);
    sagEtiket("LOKASYON :", veri.lokasyon);
    sagEtiket("TERMİN :", veri.termin ? tarihGoster(veri.termin) : "");
    if (veri.gecerlilikSure > 0) {
      sagEtiket(
        "TEKLİF GEÇERLİLİK SÜRESİ :",
        `${veri.gecerlilikSure} (${sayiYaziyla(veri.gecerlilikSure)}) ${veri.gecerlilikBirim}`,
      );
    }
    return Math.max(ly, ry) + 2;
  };

  /* ---------------- Alt bilgi ---------------- */
  const altBilgi = (sayfa: number) => {
    doc.setFillColor(...GRI_BANT);
    doc.rect(M, FOOTER_Y, CW, 6, "F");
    yazi(`Sayfa No:${sayfa}`, M + 3, FOOTER_Y + 4.1, { boyut: 7.5, kalin: true, renk: [60, 60, 60] });
    const alt = firma.altBilgi || firma.website;
    if (alt) {
      yazi(alt.slice(0, 110), PAGE_W / 2, FOOTER_Y + 4.1, { boyut: 7.5, kalin: true, hiza: "center", renk: [60, 60, 60] });
    }
  };

  /* ---------------- Tablo ---------------- */
  const gorselli = veri.kalemler.some((k) => k.gorsel);
  const sutunlar = gorselli
    ? [
        { anahtar: "gorsel", baslik: "Görsel", g: GORSEL_G, hiza: "center" as const },
        { ...SUTUNLAR[0], g: SUTUNLAR[0].g - GORSEL_G },
        ...SUTUNLAR.slice(1),
      ]
    : SUTUNLAR;
  const adIdx = gorselli ? 1 : 0;
  const adG = sutunlar[adIdx].g;

  /** Görseli hücreye en-boy oranını koruyarak, ortalanmış şekilde yerleştirir. */
  const gorselCiz = (dataUrl: string, x: number, y: number, w: number, h: number) => {
    try {
      const p = doc.getImageProperties(dataUrl);
      const oran = Math.min(w / (p.width || 1), h / (p.height || 1));
      const gw = (p.width || 1) * oran;
      const gh = (p.height || 1) * oran;
      doc.addImage(dataUrl, resimFormati(dataUrl), x + (w - gw) / 2, y + (h - gh) / 2, gw, gh, undefined, "FAST");
    } catch {
      // Bozuk/desteklenmeyen görsel PDF'i bozmasın; hücre boş kalır.
    }
  };

  const tabloBasligi = (y: number) => {
    doc.setFillColor(...GRI_BASLIK);
    doc.setDrawColor(...CIZGI);
    doc.setLineWidth(0.25);
    doc.rect(M, y, CW, 8, "FD");
    let x = M;
    for (const s of sutunlar) {
      if (x > M) doc.line(x, y, x, y + 8);
      yazi(s.baslik, x + s.g / 2, y + 5.3, { boyut: 8, kalin: true, hiza: "center" });
      x += s.g;
    }
    return y + 8;
  };

  let sayfa = 1;
  let y = ustBilgi();
  y = tabloBasligi(y);
  const altSinir = FOOTER_Y - 3;

  const sutunCizgileri = (y1: number, y2: number) => {
    doc.setDrawColor(...CIZGI);
    doc.setLineWidth(0.25);
    let x = M;
    doc.line(M, y1, M, y2);
    for (const s of sutunlar) {
      x += s.g;
      doc.line(x, y1, x, y2);
    }
  };

  let sayfaTabloUst = y - 8;
  veri.kalemler.forEach((k, i) => {
    doc.setFont(FONT, "normal");
    doc.setFontSize(8.2);
    const adSatirlari = doc.splitTextToSize(k.urun || "—", adG - 4) as string[];
    doc.setFontSize(7.6);
    const aciklamaSatirlari = k.aciklama ? (doc.splitTextToSize(`(${k.aciklama})`, adG - 4) as string[]) : [];
    const satirH = Math.max(
      k.gorsel ? GORSELLI_SATIR_H : 11,
      4.5 + adSatirlari.length * 3.6 + aciklamaSatirlari.length * 3.3,
    );

    if (y + satirH > altSinir) {
      sutunCizgileri(sayfaTabloUst, y);
      doc.line(M, y, M + CW, y);
      altBilgi(sayfa);
      doc.addPage();
      sayfa += 1;
      y = ustBilgi();
      sayfaTabloUst = y;
      y = tabloBasligi(y);
    }

    const s = t.satirlar[i];
    let x = M;
    if (gorselli) {
      if (k.gorsel) gorselCiz(k.gorsel, x + 2, y + 2, GORSEL_G - 4, satirH - 4);
      x += GORSEL_G;
    }
    // Ürün adı + açıklama
    doc.setFont(FONT, "normal");
    doc.setFontSize(8.2);
    doc.setTextColor(0, 0, 0);
    // Görselli (yüksek) satırlarda ad, görselle aynı hizada dikeyde ortalanır.
    const metinH = adSatirlari.length * 3.6 + aciklamaSatirlari.length * 3.3;
    const adY = k.gorsel ? y + Math.max(4.4, (satirH - metinH) / 2 + 2.9) : y + 4.4;
    doc.text(adSatirlari, x + 2, adY);
    if (aciklamaSatirlari.length) {
      doc.setFontSize(7.6);
      doc.setTextColor(...SOLUK);
      doc.text(aciklamaSatirlari, x + 2, adY + adSatirlari.length * 3.6);
    }
    x += adG;
    const ortaY = y + satirH / 2 + 1.2;
    const hucre = (deger: string, i2: number) => {
      const sut = sutunlar[i2 + adIdx];
      const tx = sut.hiza === "right" ? x + sut.g - 2 : sut.hiza === "center" ? x + sut.g / 2 : x + 2;
      yazi(deger, tx, ortaY, { boyut: 8.2, hiza: sut.hiza });
      x += sut.g;
    };
    hucre(formatMiktar(k.miktar), 1);
    hucre(k.birim, 2);
    hucre(`% ${k.kdvOran}`, 3);
    hucre(k.iskontoOran ? `% ${formatMiktar(k.iskontoOran)}` : "0", 4);
    hucre(formatSayi(k.birimFiyat), 5);
    hucre(formatSayi(s.net), 6);

    y += satirH;
    doc.setDrawColor(...CIZGI);
    doc.setLineWidth(0.2);
    doc.line(M, y, M + CW, y);
  });
  sutunCizgileri(sayfaTabloUst, y);

  /* ---------------- Açıklama + toplamlar ---------------- */
  const kdvSatirlari = t.kdvDagilimi.filter((d) => d.kdv > 0);
  const toplamSatirlari: { e: string; d: string; kalin?: boolean }[] = [
    { e: "TUTAR :", d: `${formatSayi(t.tutar)} ${veri.doviz}` },
    { e: "SATIR İSKONTO TUTAR :", d: `${formatSayi(t.satirIskonto)} ${veri.doviz}` },
    { e: "ALT İSKONTO TUTAR :", d: `${formatSayi(t.altIskonto)} ${veri.doviz}` },
    { e: "ARA TOPLAM :", d: `${formatSayi(t.araToplam)} ${veri.doviz}`, kalin: true },
    ...(kdvSatirlari.length > 1
      ? kdvSatirlari.map((d) => ({ e: `KDV (%${d.oran}) :`, d: `${formatSayi(d.kdv)} ${veri.doviz}` }))
      : []),
    { e: "KDV TOPLAMI :", d: `${formatSayi(t.kdvToplam)} ${veri.doviz}` },
    { e: "GENEL TOPLAM :", d: `${formatSayi(t.genelToplam)} ${veri.doviz}`, kalin: true },
  ];

  // Etiketler, en geniş tutarın soluna hizalanır — büyük tutarlar ":" işaretinin
  // üzerine binmesin. Açıklama kutusu da kalan alana göre daraltılır.
  const degerX = M + CW - 1;
  let enGenisDeger = 0;
  let enGenisEtiket = 0;
  for (const r of toplamSatirlari) {
    doc.setFont(FONT, r.kalin ? "bold" : "normal");
    doc.setFontSize(r.kalin ? 8.8 : 8.2);
    enGenisDeger = Math.max(enGenisDeger, doc.getTextWidth(r.d));
    doc.setFont(FONT, "bold");
    doc.setFontSize(8.2);
    enGenisEtiket = Math.max(enGenisEtiket, doc.getTextWidth(r.e));
  }
  const etiketX = degerX - enGenisDeger - 3;

  const yeniSayfa = () => {
    altBilgi(sayfa);
    doc.addPage();
    sayfa += 1;
    y = ustBilgi();
  };

  // 1) Toplamlar — tablonun altında, sağda
  const toplamH = toplamSatirlari.length * 4.4 + 4;
  if (y + toplamH + 2 > altSinir) yeniSayfa();
  const tby = y + 1.5;
  doc.setDrawColor(150, 150, 150);
  doc.setLineWidth(0.25);
  doc.line(etiketX - enGenisEtiket - 4, tby, M + CW, tby);
  let ty = tby + 4.4;
  for (const r of toplamSatirlari) {
    yazi(r.e, etiketX, ty, { boyut: 8.2, kalin: true, hiza: "right" });
    yazi(r.d, degerX, ty, { boyut: r.kalin ? 8.8 : 8.2, kalin: r.kalin, hiza: "right" });
    ty += 4.4;
  }
  y = tby + toplamH + 3;

  // 2) Teklif açıklaması (her satır bir madde) ve 3) ödeme bilgileri — tam genişlik
  const kutu = (baslik: string, satirlar: string[], maddeli: boolean) => {
    const temiz = satirlar.map((x) => x.trim()).filter(Boolean);
    if (temiz.length === 0) return;
    const icGenislik = CW - 6;
    doc.setFont(FONT, "normal");
    doc.setFontSize(8.2);
    // Her madde, satır kaydırmasında girintili devam eder.
    const bloklar = temiz.map((metin) => {
      const yalin = maddeli ? metin.replace(/^([-*•·]|\d+[.)])\s*/, "") : metin;
      return doc.splitTextToSize(yalin, maddeli ? icGenislik - 4 : icGenislik) as string[];
    });
    const satirH = 3.7;
    let kalan = bloklar;
    let ilk = true;
    let tazeSayfa = false;
    // Kısa bir kutu (ör. IBAN bilgileri) sayfa sonunda bölünmez, bütün olarak
    // sonraki sayfaya taşınır.
    const toplamH = bloklar.reduce((t, b) => t + b.length * satirH + (maddeli ? 0.8 : 0), 0);
    if (toplamH <= 60 && toplamH > altSinir - y - 9) {
      yeniSayfa();
      tazeSayfa = true;
    }
    while (kalan.length) {
      // Bu sayfaya sığan madde sayısı
      const bosluk = altSinir - y - 9;
      let sigan = 0;
      let h = 0;
      for (const b of kalan) {
        const bh = b.length * satirH + (maddeli ? 0.8 : 0);
        if (h + bh > bosluk) break;
        h += bh;
        sigan += 1;
      }
      if (sigan === 0) {
        if (!tazeSayfa) {
          yeniSayfa();
          tazeSayfa = true;
          continue;
        }
        // Tek madde bile boş sayfaya sığmıyorsa sığan kısmı yazılır.
        const maxSatir = Math.max(1, Math.floor(bosluk / satirH));
        kalan = [kalan[0].slice(0, maxSatir), ...kalan.slice(1)];
        sigan = 1;
        h = kalan[0].length * satirH;
      }
      tazeSayfa = false;
      const parca = kalan.slice(0, sigan);
      const kutuH = h + 9;
      doc.setDrawColor(...CIZGI);
      doc.setLineWidth(0.25);
      doc.rect(M, y, CW, kutuH);
      yazi(ilk ? baslik : `${baslik} (devam)`, M + 3, y + 5, { boyut: 8.4, kalin: true });
      let iy = y + 9.6;
      doc.setFont(FONT, "normal");
      doc.setFontSize(8.2);
      doc.setTextColor(0, 0, 0);
      for (const b of parca) {
        if (maddeli) {
          doc.text("•", M + 4, iy);
          doc.text(b, M + 7.5, iy);
        } else {
          doc.text(b, M + 3, iy);
        }
        iy += b.length * satirH + (maddeli ? 0.8 : 0);
      }
      y += kutuH + 3;
      kalan = kalan.slice(sigan);
      ilk = false;
      if (kalan.length) {
        yeniSayfa();
        tazeSayfa = true;
      }
    }
  };

  kutu("Teklif Açıklaması", (veri.aciklama || "").split(/\r?\n/), true);
  kutu("Ödeme Bilgileri", (veri.odemeBilgileri || "").split(/\r?\n/), false);

  altBilgi(sayfa);
  return doc;
}

/**
 * PDF'i yeni sekmede açar; açılamazsa indirir. `hedefPencere`, tıklama anında
 * (açılır pencere engelleyicisine takılmamak için) önceden açılmış boş sekmedir.
 */
export async function teklifPdfGoster(
  veri: TeklifVerisi,
  firma: TeklifFirma,
  hedefPencere: Window | null,
  indir = false,
) {
  const doc = await teklifPdfOlustur(veri, firma);
  const dosyaAdi = `${veri.teklifNo}-${(veri.musteri.unvan || "teklif").replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40)}.pdf`;
  if (indir || !hedefPencere) {
    hedefPencere?.close();
    doc.save(dosyaAdi);
    return;
  }
  const url = URL.createObjectURL(doc.output("blob"));
  hedefPencere.location.href = url;
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
