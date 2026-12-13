"use client";

/**
 * İçeri aktarma şablonu oluşturma (xlsx) ve yüklenen Excel/CSV dosyasını
 * okuma. exceljs yalnızca bu işlemler sırasında (dinamik import) yüklenir.
 */

import { normalBaslik, type AktarimTanimi } from "./iceri-aktarma";

const MAVI = "FF1E40AF";
const ACIK_MAVI = "FFEFF6FF";
const SARI = "FFFEF3C7";
const SATIR_SAYISI = 1000;

function sutunHarfi(n: number) {
  let s = "";
  let x = n;
  while (x > 0) {
    const m = (x - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    x = Math.floor((x - 1) / 26);
  }
  return s;
}

/** Şablonu oluşturup indirir: Veriler (başlık + 2 örnek satır, açılır listeler), Açıklamalar, Listeler (gizli). */
export async function sablonIndir(tanim: AktarimTanimi) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = "gelirler.net";
  wb.created = new Date();

  const veri = wb.addWorksheet("Veriler", { views: [{ state: "frozen", ySplit: 1 }] });
  const aciklama = wb.addWorksheet("Açıklamalar");
  const listeler = wb.addWorksheet("Listeler", { state: "hidden" });

  veri.columns = tanim.sutunlar.map((s) => ({
    header: s.zorunlu ? `${s.baslik} *` : s.baslik,
    key: s.baslik,
    width: s.genislik ?? 16,
  }));
  const baslik = veri.getRow(1);
  baslik.height = 30;
  baslik.eachCell((c, i) => {
    const s = tanim.sutunlar[i - 1];
    c.font = { bold: true, color: { argb: s.zorunlu ? "FFFFFFFF" : MAVI } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: s.zorunlu ? MAVI : ACIK_MAVI } };
    c.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    c.note = `${s.zorunlu ? "Zorunlu. " : ""}${s.aciklama}`;
  });
  const ornekSayisi = Math.max(...tanim.sutunlar.map((s) => s.ornek.length));
  for (let i = 0; i < ornekSayisi; i++) {
    const satir = veri.addRow(Object.fromEntries(tanim.sutunlar.map((s) => [s.baslik, s.ornek[i] ?? ""])));
    satir.eachCell({ includeEmpty: true }, (c) => {
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: SARI } };
    });
  }
  // Tüm hücreler metin: sıfırla başlayan numaralar (telefon, VKN) bozulmasın
  tanim.sutunlar.forEach((_, i) => {
    veri.getColumn(i + 1).numFmt = "@";
  });

  // Açılır listeler: değerler gizli "Listeler" sayfasında
  let listeSutun = 0;
  tanim.sutunlar.forEach((s, i) => {
    if (!s.liste?.length) return;
    listeSutun++;
    const harf = sutunHarfi(listeSutun);
    listeler.getCell(`${harf}1`).value = s.baslik;
    s.liste.forEach((d, j) => {
      listeler.getCell(`${harf}${j + 2}`).value = d;
    });
    const aralik = `Listeler!$${harf}$2:$${harf}$${s.liste.length + 1}`;
    const vHarf = sutunHarfi(i + 1);
    for (let r = 2; r <= SATIR_SAYISI; r++) {
      veri.getCell(`${vHarf}${r}`).dataValidation = {
        type: "list",
        allowBlank: !s.zorunlu,
        formulae: [aralik],
        showErrorMessage: !s.serbest,
        errorStyle: s.serbest ? "information" : "stop",
        errorTitle: s.baslik,
        error: `Listeden bir değer seçin (${s.baslik}).`,
      };
    }
  });

  // Açıklamalar sayfası
  aciklama.columns = [
    { header: "Sütun", key: "s", width: 26 },
    { header: "Zorunlu", key: "z", width: 10 },
    { header: "Açıklama", key: "a", width: 70 },
    { header: "İzin Verilen Değerler", key: "l", width: 50 },
    { header: "Örnek", key: "o", width: 26 },
  ];
  aciklama.getRow(1).eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: MAVI } };
  });
  for (const s of tanim.sutunlar) {
    const liste = s.liste?.length ? (s.liste.length > 25 ? `${s.liste.slice(0, 25).join(", ")} … (toplam ${s.liste.length}, hücrede açılır listeden seçilir)` : s.liste.join(", ")) : "";
    const r = aciklama.addRow({ s: s.baslik, z: s.zorunlu ? "Evet" : "Hayır", a: s.aciklama, l: liste, o: s.ornek.find(Boolean) ?? "" });
    r.alignment = { vertical: "top", wrapText: true };
    if (s.zorunlu) r.getCell(1).font = { bold: true };
  }
  aciklama.addRow({});
  const not = aciklama.addRow({
    s: "Nasıl kullanılır?",
    a:
      "1) 'Veriler' sayfasındaki sarı örnek satırları silip kendi kayıtlarınızı yazın. " +
      "2) * işaretli sütunlar zorunludur. 3) Başlık satırını değiştirmeyin. " +
      "4) Dosyayı .xlsx olarak kaydedip Ayarlar > İçeri Aktarma ekranından yükleyin; aktarmadan önce satır satır kontrol sonucu gösterilir.",
  });
  not.font = { bold: true };
  not.alignment = { wrapText: true, vertical: "top" };

  const buf = await wb.xlsx.writeBuffer();
  const url = URL.createObjectURL(
    new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = tanim.dosyaAdi;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/* ------------------------------------------------------------------ */
/* Okuma                                                                */
/* ------------------------------------------------------------------ */

/** Excel tarih seri numarası → GG.AA.YYYY */
function seriTarih(n: number): string {
  const d = new Date(Math.round((n - 25569) * 86_400_000));
  return `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${d.getUTCFullYear()}`;
}

function sutunNo(ref: string): number {
  const harf = /^[A-Z]+/.exec(ref)?.[0] ?? "A";
  let n = 0;
  for (const c of harf) n = n * 26 + (c.charCodeAt(0) - 64);
  return n - 1;
}

/**
 * Hafif .xlsx okuyucu (JSZip + DOMParser): "Veriler" sayfasını (yoksa ilk
 * görünür sayfayı) metin tablosu olarak döndürür. Excel, LibreOffice ve
 * Google E-Tablolar çıktılarıyla çalışır; yorum/çizim gibi parçaları yok sayar.
 */
async function xlsxTablo(buffer: ArrayBuffer): Promise<string[][]> {
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(buffer);
  const xml = async (yol: string) => {
    const f = zip.file(yol);
    return f ? new DOMParser().parseFromString(await f.async("text"), "application/xml") : null;
  };
  const etiket = (d: Document | Element, ad: string) => Array.from(d.getElementsByTagNameNS("*", ad));

  const wb = await xml("xl/workbook.xml");
  if (!wb) throw new Error("Geçerli bir .xlsx dosyası değil");
  const rels = await xml("xl/_rels/workbook.xml.rels");
  const hedefler = new Map(
    (rels ? etiket(rels, "Relationship") : []).map((r) => [r.getAttribute("Id"), r.getAttribute("Target") ?? ""]),
  );
  const sayfalar = etiket(wb, "sheet").map((s) => ({
    ad: s.getAttribute("name") ?? "",
    gizli: (s.getAttribute("state") ?? "visible") !== "visible",
    hedef: hedefler.get(s.getAttribute("r:id") ?? s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id")) ?? "",
  }));
  const secilen = sayfalar.find((s) => s.ad === "Veriler") ?? sayfalar.find((s) => !s.gizli) ?? sayfalar[0];
  if (!secilen) throw new Error("Sayfa bulunamadı");
  const yol = secilen.hedef.startsWith("/") ? secilen.hedef.slice(1) : `xl/${secilen.hedef.replace(/^\.\//, "")}`;

  const ss = await xml("xl/sharedStrings.xml");
  const paylasilan = ss ? etiket(ss, "si").map((si) => etiket(si, "t").map((t) => t.textContent ?? "").join("")) : [];

  // Tarih biçimli hücreleri tanımak için stil tablosu
  const st = await xml("xl/styles.xml");
  const tarihFmt = new Set<number>([14, 15, 16, 17, 22, 27, 30, 36, 50, 57]);
  if (st) {
    for (const nf of etiket(st, "numFmt")) {
      const kod = (nf.getAttribute("formatCode") ?? "").toLowerCase().replace(/"[^"]*"/g, "");
      if (/[dy]/.test(kod) && !/[h]/.test(kod.replace(/\[[^\]]*\]/g, ""))) tarihFmt.add(Number(nf.getAttribute("numFmtId")));
    }
  }
  const xfler = st ? etiket(etiket(st, "cellXfs")[0] ?? st, "xf").map((x) => Number(x.getAttribute("numFmtId") ?? 0)) : [];

  const sayfa = await xml(yol);
  if (!sayfa) throw new Error("Sayfa okunamadı");
  const tablo: string[][] = [];
  for (const row of etiket(sayfa, "row")) {
    const no = Number(row.getAttribute("r") ?? tablo.length + 1) - 1;
    const satir: string[] = [];
    let sira = 0;
    for (const c of etiket(row, "c")) {
      const ref = c.getAttribute("r");
      const sutun = ref ? sutunNo(ref) : sira;
      sira = sutun + 1;
      const tur = c.getAttribute("t");
      const v = etiket(c, "v")[0]?.textContent ?? "";
      let deger = "";
      if (tur === "s") deger = paylasilan[Number(v)] ?? "";
      else if (tur === "inlineStr") deger = etiket(c, "t").map((t) => t.textContent ?? "").join("");
      else if (tur === "b") deger = v === "1" ? "Evet" : "Hayır";
      else if (tur === "str" || tur === "e") deger = v;
      else if (v !== "") {
        const n = Number(v);
        const fmt = xfler[Number(c.getAttribute("s") ?? -1)];
        deger = Number.isFinite(n) && fmt !== undefined && tarihFmt.has(fmt) ? seriTarih(n) : Number.isFinite(n) ? String(Math.round(n * 1e6) / 1e6) : v;
      }
      satir[sutun] = deger.trim();
    }
    tablo[no] = Array.from(satir, (h) => h ?? "");
  }
  for (let i = 0; i < tablo.length; i++) if (!tablo[i]) tablo[i] = [];
  return tablo;
}

function csvCoz(metin: string): string[][] {
  const ilkSatir = metin.split(/\r?\n/, 1)[0] ?? "";
  const ayrac = (ilkSatir.match(/;/g) ?? []).length >= (ilkSatir.match(/,/g) ?? []).length ? ";" : ",";
  const satirlar: string[][] = [];
  let satir: string[] = [];
  let hucre = "";
  let tirnak = false;
  for (let i = 0; i < metin.length; i++) {
    const c = metin[i];
    if (tirnak) {
      if (c === '"' && metin[i + 1] === '"') {
        hucre += '"';
        i++;
      } else if (c === '"') tirnak = false;
      else hucre += c;
    } else if (c === '"') tirnak = true;
    else if (c === ayrac) {
      satir.push(hucre);
      hucre = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && metin[i + 1] === "\n") i++;
      satir.push(hucre);
      satirlar.push(satir);
      satir = [];
      hucre = "";
    } else hucre += c;
  }
  if (hucre || satir.length) {
    satir.push(hucre);
    satirlar.push(satir);
  }
  return satirlar;
}

/**
 * Yüklenen dosyayı okur ve her satırı {normalize edilmiş başlık: değer}
 * nesnesine çevirir. Tamamen boş satırlar atlanır.
 */
export async function dosyaOku(file: File): Promise<{ basliklar: string[]; satirlar: Record<string, string>[] }> {
  let tablo: string[][];
  if (/\.csv$/i.test(file.name) || file.type === "text/csv") {
    const bayt = new Uint8Array(await file.arrayBuffer());
    let metin = new TextDecoder("utf-8").decode(bayt);
    // Türkçe Excel'in "CSV" kaydı genelde Windows-1254 olur
    if (metin.includes("�")) metin = new TextDecoder("windows-1254").decode(bayt);
    tablo = csvCoz(metin.replace(/^﻿/, ""));
  } else {
    tablo = await xlsxTablo(await file.arrayBuffer());
  }
  const basliklar = (tablo[0] ?? []).map((b) => normalBaslik(String(b ?? "")));
  const satirlar = tablo
    .slice(1)
    .map((r, i) => ({ r, no: i + 2 }))
    .filter(({ r }) => r.some((h) => String(h ?? "").trim()))
    .map(({ r, no }) => ({
      ...Object.fromEntries(basliklar.map((b, i) => [b, String(r[i] ?? "").trim()])),
      __satir: String(no),
    }));
  return { basliklar, satirlar };
}
