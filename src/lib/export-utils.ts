"use client";

import { jsPDF } from "jspdf";
import { registerTurkishFont, TURKISH_FONT_FAMILY as FONT } from "./fonts/register-pdf-font";

/** Builds and downloads a real XML file in the browser — no backend
 * involved, same pattern as downloadCsv in utils.ts. */
export function downloadXml(filename: string, xml: string) {
  const blob = new Blob([xml], { type: "application/xml;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface InvoiceExportRow {
  belgeNo: string;
  taraf: string;
  tarih: string;
  tutar: string;
  durum: string;
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Builds a simplified (mock) e-Belge XML dökümü for a batch of invoice
 * rows — not a real GİB UBL-TR schema, but a genuine well-formed XML
 * document reflecting the selected filters and rows. */
export function buildFaturaXml(
  rows: InvoiceExportRow[],
  faturaTuru: string,
  baslangic: string,
  bitis: string,
) {
  const items = rows
    .map(
      (r) => `  <Fatura>
    <BelgeNo>${escapeXml(r.belgeNo)}</BelgeNo>
    <Taraf>${escapeXml(r.taraf)}</Taraf>
    <Tarih>${escapeXml(r.tarih)}</Tarih>
    <Tutar>${escapeXml(r.tutar)}</Tutar>
    <Durum>${escapeXml(r.durum)}</Durum>
  </Fatura>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<FaturaDisaAktarim faturaTuru="${escapeXml(faturaTuru)}" baslangic="${baslangic}" bitis="${bitis}" olusturmaTarihi="${new Date().toISOString()}">
${items}
</FaturaDisaAktarim>
`;
}

// ---------------------------------------------------------------------------
// Ortak PDF tasarım yardımcıları
//
// Önceki sürüm jsPDF'in yerleşik "helvetica" fontunu kullanıyordu; bu font
// Türkçe karakterleri (ç ğ ı İ ö ş ü) ve ₺ sembolünü desteklemediğinden
// çıktılar bozuk görünüyordu. Artık her belge registerTurkishFont() ile
// gömülü, Unicode destekli bir font kaydediyor. Aşağıdaki yardımcılar da
// tek düze "label: value" satırlarının yerine markalı bir başlık şeridi,
// kartlı/çizgili bir detay tablosu ve sayfa altbilgisi çizerek "fatura
// tasarımı çok kötü" geri bildirimine karşılık genel görünümü iyileştirir.
// ---------------------------------------------------------------------------

const PRIMARY = [30, 64, 175] as const; // #1e40af
const HEADER_TEXT = [255, 255, 255] as const;
const MUTED = [100, 116, 139] as const;
const ROW_ALT = [241, 245, 249] as const;
const BORDER = [203, 213, 225] as const;
const PAGE_W = 210;
const MARGIN = 14;

function drawBrandHeader(doc: jsPDF, baslik: string, altBaslik?: string) {
  doc.setFillColor(...PRIMARY);
  doc.rect(0, 0, PAGE_W, 26, "F");

  doc.setFont(FONT, "bold");
  doc.setFontSize(13);
  doc.setTextColor(...HEADER_TEXT);
  doc.text("gelirler.net", MARGIN, 11);

  doc.setFont(FONT, "normal");
  doc.setFontSize(8.5);
  doc.text("e-Belge / Muhasebe Paneli", MARGIN, 16.5);

  doc.setFont(FONT, "bold");
  doc.setFontSize(13.5);
  doc.text(baslik, PAGE_W - MARGIN, 12.5, { align: "right" });
  if (altBaslik) {
    doc.setFont(FONT, "normal");
    doc.setFontSize(8.5);
    doc.text(altBaslik, PAGE_W - MARGIN, 18.5, { align: "right" });
  }

  doc.setTextColor(0, 0, 0);
}

function drawFooter(doc: jsPDF, not: string) {
  const pageH = doc.internal.pageSize.getHeight();
  doc.setDrawColor(...BORDER);
  doc.line(MARGIN, pageH - 16, PAGE_W - MARGIN, pageH - 16);
  doc.setFont(FONT, "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text(not, MARGIN, pageH - 11, { maxWidth: PAGE_W - MARGIN * 2 });
  const sayfa = `Sayfa ${doc.getCurrentPageInfo().pageNumber}`;
  doc.text(sayfa, PAGE_W - MARGIN, pageH - 11, { align: "right" });
  doc.setTextColor(0, 0, 0);
}

const DEMO_NOT =
  "Bu belge gelirler.net demo ortamında oluşturulmuş örnek bir PDF görünümüdür — gerçek GİB e-Belge çıktısı değildir.";

/** Tek bir kaydı (Kayıt Detayı) markalı başlık + kartlı alan/değer tablosu
 * olarak verilen jsPDF sayfasına çizer; startY'den itibaren yer kaplar ve
 * bir sonraki serbest Y konumunu döndürür. Hem tekli görüntüleme (bkz.
 * viewBelgeAsPdf) hem de toplu indir/yazdır (bkz. buildBelgelerPdf) bu
 * fonksiyonu paylaşır. */
function drawRecordCard(
  doc: jsPDF,
  row: Record<string, string>,
  columns: { key: string; label: string }[],
  baslik: string,
  altBaslik: string,
) {
  drawBrandHeader(doc, baslik, altBaslik);

  const tableX = MARGIN;
  const tableW = PAGE_W - MARGIN * 2;
  const labelW = 55;
  const rowH = 9;
  let y = 38;

  doc.setFont(FONT, "bold");
  doc.setFontSize(10.5);
  doc.text("Belge Bilgileri", tableX, y - 4);

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.2);
  doc.rect(tableX, y, tableW, rowH * columns.length);

  columns.forEach((col, i) => {
    const rowY = y + i * rowH;
    if (i % 2 === 1) {
      doc.setFillColor(...ROW_ALT);
      doc.rect(tableX, rowY, tableW, rowH, "F");
    }
    doc.setDrawColor(...BORDER);
    doc.line(tableX, rowY, tableX + tableW, rowY);

    const value = row[col.key] ?? "—";
    doc.setFont(FONT, "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...MUTED);
    doc.text(col.label, tableX + 4, rowY + rowH / 2 + 1.3);

    doc.setFont(FONT, "normal");
    doc.setTextColor(20, 20, 20);
    const maxW = tableW - labelW - 8;
    const text = doc.splitTextToSize(String(value), maxW);
    doc.text(text[0] ?? "", tableX + labelW, rowY + rowH / 2 + 1.3);
  });
  doc.line(tableX, y + rowH * columns.length, tableX + tableW, y + rowH * columns.length);
  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(0.5);
  doc.rect(tableX, y, tableW, rowH * columns.length);
  doc.setLineWidth(0.2);
  doc.setTextColor(0, 0, 0);

  y += rowH * columns.length + 10;
  doc.setFont(FONT, "normal");
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text(`Görüntüleme: ${new Date().toLocaleString("tr-TR")}`, tableX, y);
  doc.setTextColor(0, 0, 0);

  drawFooter(doc, DEMO_NOT);
  return y;
}

/** Verilen kayıt listesinden — her biri kendi sayfasında olacak şekilde —
 * markalı, Türkçe karakter destekli bir jsPDF belgesi üretir. Tek kayıt
 * görüntüleme, toplu indirme ve toplu yazdırma bu ortak inşacıyı kullanır. */
function buildBelgelerPdf(
  rows: Record<string, string>[],
  columns: { key: string; label: string }[],
  baslik: string,
) {
  const doc = new jsPDF();
  registerTurkishFont(doc);

  rows.forEach((row, i) => {
    if (i > 0) doc.addPage();
    const belgeNo = row.faturaNo ?? row.irsaliyeNo ?? row.belgeNo ?? row.__rowId ?? `${i + 1}`;
    drawRecordCard(doc, row, columns, baslik, `Belge No: ${belgeNo}`);
  });

  return doc;
}

/** Generates and downloads a real (browser-rendered) PDF report of the
 * given invoice rows via jsPDF — genuine multi-page PDF, not a stub.
 * Türkçe karakter/₺ desteği için gömülü NotoSansTR fontunu kullanır. */
export function downloadFaturaPdf(
  rows: InvoiceExportRow[],
  faturaTuru: string,
  baslangic: string,
  bitis: string,
  filename: string,
) {
  const doc = new jsPDF();
  registerTurkishFont(doc);

  drawBrandHeader(doc, `${faturaTuru} Dışa Aktarım Raporu`, `${baslangic} – ${bitis}`);

  doc.setFont(FONT, "normal");
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text(`Oluşturma: ${new Date().toLocaleString("tr-TR")}`, MARGIN, 34);
  doc.text(`Toplam Belge: ${rows.length}`, MARGIN, 39.5);
  doc.setTextColor(0, 0, 0);

  const colX = { belgeNo: MARGIN, taraf: 56, tarih: 118, tutar: 148, durum: 174 };
  const tableTop = 48;
  const tableW = PAGE_W - MARGIN * 2;
  let y = tableTop;

  const drawHeadRow = (yy: number) => {
    doc.setFillColor(...PRIMARY);
    doc.rect(MARGIN, yy, tableW, 8, "F");
    doc.setFont(FONT, "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...HEADER_TEXT);
    doc.text("Belge No", colX.belgeNo + 2, yy + 5.5);
    doc.text("Taraf", colX.taraf + 2, yy + 5.5);
    doc.text("Tarih", colX.tarih + 2, yy + 5.5);
    doc.text("Tutar", colX.tutar + 2, yy + 5.5);
    doc.text("Durum", colX.durum + 2, yy + 5.5);
    doc.setTextColor(0, 0, 0);
  };

  drawHeadRow(y);
  y += 8;
  doc.setFont(FONT, "normal");
  doc.setFontSize(8.5);

  rows.forEach((r, i) => {
    if (y > 274) {
      drawFooter(doc, DEMO_NOT);
      doc.addPage();
      drawBrandHeader(doc, `${faturaTuru} Dışa Aktarım Raporu`, `${baslangic} – ${bitis}`);
      y = tableTop;
      drawHeadRow(y);
      y += 8;
      doc.setFont(FONT, "normal");
      doc.setFontSize(8.5);
    }
    if (i % 2 === 1) {
      doc.setFillColor(...ROW_ALT);
      doc.rect(MARGIN, y, tableW, 7, "F");
    }
    doc.setTextColor(20, 20, 20);
    doc.text(r.belgeNo, colX.belgeNo + 2, y + 5);
    doc.text(doc.splitTextToSize(r.taraf, 58)[0] ?? "", colX.taraf + 2, y + 5);
    doc.text(r.tarih, colX.tarih + 2, y + 5);
    doc.text(r.tutar, colX.tutar + 2, y + 5);
    doc.text(r.durum, colX.durum + 2, y + 5);
    y += 7;
  });

  doc.setDrawColor(...BORDER);
  doc.rect(MARGIN, tableTop, tableW, y - tableTop);
  doc.setTextColor(0, 0, 0);

  drawFooter(doc, DEMO_NOT);
  doc.save(filename);
}

/** Generates a single-document (tek fatura/belge) PDF via jsPDF from a
 * "Kayıt Detayı" row + its list columns, and opens it in a new browser tab
 * as a real PDF (using the browser's native PDF viewer) — used by the
 * "PDF Olarak Görüntüle" button in DocumentListPage.tsx (Gelen/Giden
 * e-Fatura ve e-Arşiv). Not a real GİB UBL-TR çıktısı — bu demo ortamında
 * yalnızca kayıt alanlarının okunabilir bir PDF dökümüdür. */
export function viewBelgeAsPdf(
  row: Record<string, string>,
  columns: { key: string; label: string }[],
  baslik: string,
) {
  const doc = buildBelgelerPdf([row], columns, baslik);
  const url = doc.output("bloburl");
  window.open(url, "_blank");
}

/** "Toplu İndir" — seçilen tüm belgeleri (gelen/giden e-Arşiv, e-Fatura,
 * e-İrsaliye vb.) tek bir çok sayfalı PDF içinde (her belge kendi
 * sayfasında) indirir. */
export function downloadBelgelerPdf(
  rows: Record<string, string>[],
  columns: { key: string; label: string }[],
  baslik: string,
  filename: string,
) {
  const doc = buildBelgelerPdf(rows, columns, baslik);
  doc.save(filename);
}

/** "Toplu Yazdır" — seçilen tüm belgeleri tek bir çok sayfalı PDF olarak
 * oluşturur, `autoPrint()` ile yazdırma diyaloğunun belge açılır açılmaz
 * tetiklenmesini işaretler ve yeni sekmede açar (tarayıcının yerleşik PDF
 * görüntüleyicisi otomatik olarak yazdırma penceresini gösterir). */
export function printBelgelerPdf(
  rows: Record<string, string>[],
  columns: { key: string; label: string }[],
  baslik: string,
) {
  const doc = buildBelgelerPdf(rows, columns, baslik);
  doc.autoPrint();
  const url = doc.output("bloburl");
  window.open(url, "_blank");
}

// ---------------------------------------------------------------------------
// Kargo barkodu / gönderi etiketi
//
// Sipariş > E-Ticaret Siparişleri'ndeki bir siparişin detayından, o siparişin
// platformuna (bkz. mukellef-store.tsx platformKargoEslemeleri) eşlenmiş ve
// bağlı olan taşıyıcı için "gönderi etiketi" görünümünde bir PDF üretir.
// Gerçek bir kargo firması API'sine bağlanmaz; alttaki dikey çizgiler de
// gerçek bir barkod kodlaması DEĞİLDİR — yalnızca görsel bir etiket
// simülasyonudur.
// ---------------------------------------------------------------------------

export interface KargoBarkodBilgisi {
  siparisNo: string;
  platform: string;
  kargoFirmasi: string;
  musteri: string;
  tutar: string;
  kalemSayisi: number;
  takipNo: string;
}

const KARGO_DEMO_NOT =
  "Bu etiket gelirler.net demo ortamında oluşturulmuş örnek bir kargo barkodu görünümüdür — alttaki çizgiler gerçek bir barkod kodlaması değildir ve gerçek bir kargo gönderisi oluşturmaz.";

/** takipNo'dan türetilen deterministik (aynı takip no için hep aynı görünen)
 * sahte dikey çizgi deseni — gerçek bir barkod standardı (Code128 vb.)
 * uygulamaz, yalnızca bir gönderi etiketinin görsel karakterini verir. */
function drawSahteBarkod(doc: jsPDF, x: number, y: number, w: number, h: number, seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  let cursor = x;
  doc.setFillColor(15, 15, 15);
  while (cursor < x + w - 1.5) {
    hash = (hash * 1103515245 + 12345) >>> 0;
    const ince = hash % 5 < 3;
    const barW = ince ? 0.6 : 1.5;
    doc.rect(cursor, y, barW, h, "F");
    cursor += barW + 0.8;
  }
  doc.setFillColor(0, 0, 0);
}

function buildKargoBarkodPdf(bilgi: KargoBarkodBilgisi) {
  const doc = new jsPDF();
  registerTurkishFont(doc);
  drawBrandHeader(doc, "Kargo Barkodu / Gönderi Etiketi", bilgi.siparisNo);

  const x = MARGIN;
  const w = PAGE_W - MARGIN * 2;
  const y = 38;
  const h = 62;

  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(0.6);
  doc.rect(x, y, w, h);
  doc.setLineWidth(0.2);

  doc.setFillColor(...PRIMARY);
  doc.rect(x, y, w, 12, "F");
  doc.setFont(FONT, "bold");
  doc.setFontSize(13);
  doc.setTextColor(...HEADER_TEXT);
  doc.text(bilgi.kargoFirmasi, x + 5, y + 8);
  doc.setTextColor(0, 0, 0);

  const satirlar: [string, string][] = [
    ["Sipariş No", bilgi.siparisNo],
    ["Pazaryeri / Platform", bilgi.platform],
    ["Alıcı", bilgi.musteri],
    ["Tutar", bilgi.tutar],
    ["Kalem Sayısı", String(bilgi.kalemSayisi)],
  ];
  let sy = y + 21;
  doc.setFontSize(9.5);
  satirlar.forEach(([label, value]) => {
    doc.setFont(FONT, "bold");
    doc.setTextColor(...MUTED);
    doc.text(label, x + 5, sy);
    doc.setFont(FONT, "normal");
    doc.setTextColor(20, 20, 20);
    doc.text(String(value), x + 58, sy);
    sy += 6.5;
  });
  doc.setTextColor(0, 0, 0);

  drawSahteBarkod(doc, x + 8, y + h - 16, w - 16, 9, bilgi.takipNo);
  doc.setFont(FONT, "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(`Takip No (demo): ${bilgi.takipNo}`, x + w / 2, y + h - 4, { align: "center" });
  doc.setTextColor(0, 0, 0);

  drawFooter(doc, KARGO_DEMO_NOT);
  return doc;
}

/** Sipariş detayındaki "Kargo Barkodu Yazdır" butonu — etiketi bir jsPDF
 * belgesi olarak üretir, `autoPrint()` ile yazdırma penceresinin belge
 * açılır açılmaz tetiklenmesini işaretler ve yeni sekmede açar. */
export function printKargoBarkodu(bilgi: KargoBarkodBilgisi) {
  const doc = buildKargoBarkodPdf(bilgi);
  doc.autoPrint();
  const url = doc.output("bloburl");
  window.open(url, "_blank");
}
