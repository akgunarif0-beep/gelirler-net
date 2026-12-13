import { open, readFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

/**
 * GİB e-Fatura / e-İrsaliye kayıtlı kullanıcı listesi üzerinden mükellef
 * sorgulama (yalnızca sunucuda).
 *
 * Liste her gece `scripts/gib-mukellef-guncelle.mjs` ile GİB'den indirilip
 * VKN/TCKN'ye göre sıralı bir dosyaya yazılır; burada o dosyada ikili arama
 * yapılır (milyonlarca kayıtta ~20 disk okuması, bellek kullanmaz).
 *
 * Dosya satırı: kimlik \t unvan \t tür \t ilkKayıt \t eFatura \t eİrsaliye \t pkEtiketleri \t gbEtiketleri
 */

export interface GibMukellefKaydi {
  kimlik: string;
  unvan: string;
  /** GİB listesindeki tür, ör. "Özel" / "Kamu" */
  tur: string;
  /** GİB'e ilk kayıt tarihi (YYYY-MM-DD) */
  ilkKayit: string;
  eFatura: boolean;
  eIrsaliye: boolean;
  /** Posta kutusu (PK) etiketleri */
  pkEtiketleri: string[];
  /** Gönderici birim (GB) etiketleri */
  gbEtiketleri: string[];
}

export type GibListeSonucu =
  | { durum: "bulundu"; kayit: GibMukellefKaydi; listeTarihi: string | null }
  | { durum: "yok"; listeTarihi: string | null }
  | { durum: "liste-yok" };

function dizin() {
  return process.env.GIB_MUKELLEF_DIZIN || join(homedir(), "shared", "gib-mukellef");
}

const OKUMA = 8192;

/** `konum`dan sonra başlayan ilk satırı döndürür (konum 0 ya da bir satır başıysa o satırı). */
async function satirBul(
  fh: Awaited<ReturnType<typeof open>>,
  konum: number,
  boyut: number,
): Promise<{ bas: number; son: number; metin: string } | null> {
  let bas = konum;
  if (konum > 0) {
    // konum-1'den itibaren ilk satır sonunu bul
    let p = konum - 1;
    for (;;) {
      if (p >= boyut) return null;
      const buf = Buffer.alloc(Math.min(OKUMA, boyut - p));
      const { bytesRead } = await fh.read(buf, 0, buf.length, p);
      if (bytesRead <= 0) return null;
      const i = buf.subarray(0, bytesRead).indexOf(10);
      if (i >= 0) {
        bas = p + i + 1;
        break;
      }
      p += bytesRead;
    }
  }
  if (bas >= boyut) return null;
  const parcalar: Buffer[] = [];
  let p = bas;
  for (;;) {
    const buf = Buffer.alloc(Math.min(OKUMA, boyut - p));
    if (buf.length === 0) break;
    const { bytesRead } = await fh.read(buf, 0, buf.length, p);
    if (bytesRead <= 0) break;
    const parca = buf.subarray(0, bytesRead);
    const i = parca.indexOf(10);
    if (i >= 0) {
      parcalar.push(parca.subarray(0, i));
      p += i;
      break;
    }
    parcalar.push(parca);
    p += bytesRead;
  }
  return { bas, son: p, metin: Buffer.concat(parcalar).toString("utf8") };
}

function satirCoz(metin: string): GibMukellefKaydi {
  const [kimlik, unvan, tur, ilkKayit, fatura, irsaliye, pk, gb] = metin.split("\t");
  const liste = (s?: string) => (s ? s.split(" ").filter(Boolean) : []);
  return {
    kimlik,
    unvan: unvan ?? "",
    tur: tur ?? "",
    ilkKayit: ilkKayit ?? "",
    eFatura: fatura === "1",
    eIrsaliye: irsaliye === "1",
    pkEtiketleri: liste(pk),
    gbEtiketleri: liste(gb),
  };
}

async function listeTarihi(): Promise<string | null> {
  try {
    const meta = JSON.parse(await readFile(join(dizin(), "gib-mukellef.json"), "utf8")) as { guncelleme?: string };
    return meta.guncelleme ?? null;
  } catch {
    return null;
  }
}

/** 10 haneli VKN ya da 11 haneli TCKN'yi GİB kayıtlı kullanıcı listesinde arar. */
export async function gibListesindeAra(kimlik: string): Promise<GibListeSonucu> {
  const yol = join(dizin(), "gib-mukellef.tsv");
  let boyut: number;
  try {
    boyut = (await stat(yol)).size;
  } catch {
    return { durum: "liste-yok" };
  }
  if (boyut === 0) return { durum: "liste-yok" };

  const fh = await open(yol, "r");
  try {
    let lo = 0;
    let hi = boyut;
    while (lo < hi) {
      const orta = Math.floor((lo + hi) / 2);
      const satir = await satirBul(fh, orta, boyut);
      if (!satir) {
        hi = orta;
        continue;
      }
      const sekme = satir.metin.indexOf("\t");
      const anahtar = sekme >= 0 ? satir.metin.slice(0, sekme) : satir.metin;
      if (anahtar === kimlik) {
        return { durum: "bulundu", kayit: satirCoz(satir.metin), listeTarihi: await listeTarihi() };
      }
      // Dosya LC_ALL=C ile bayt sırasına göre sıralı; ASCII rakamlarda JS karşılaştırması aynıdır.
      if (anahtar < kimlik) lo = satir.son + 1;
      else hi = orta;
    }
    return { durum: "yok", listeTarihi: await listeTarihi() };
  } finally {
    await fh.close();
  }
}

/* ------------------------------------------------------------------ */
/* Entegratör üzerinden canlı sorgu (Nilvera)                           */
/* ------------------------------------------------------------------ */

/**
 * GİB'in canlı kullanıcı listesi yalnızca entegratörlere açık olduğundan
 * sorgu, ayarlanmışsa Nilvera'nın "VKN ile Sorgular" servisi üzerinden
 * yapılır:
 *   GET {NILVERA_API_URL}/general/GlobalCompany/Check/TaxNumber/{vkn}
 *   Authorization: Bearer {NILVERA_API_KEY}
 * Ortam değişkenleri (sunucuda .env.local):
 *   NILVERA_API_KEY  Nilvera'dan alınan API anahtarı
 *   NILVERA_API_URL  ör. test için https://apitest.nilvera.com (canlı adresi Nilvera verir)
 */

interface NilveraKayit {
  TaxNumber?: string | null;
  Title?: string | null;
  Name?: string | null;
  Type?: string | null;
  DocumentType?: string | null;
  FirstCreatedTime?: string | null;
  CreationTime?: string | null;
}

export type MukellefAramaSonucu = GibListeSonucu | { durum: "servis-hatasi"; hata: string };

/** Aynı numaranın tekrar tekrar ücretli sorguya gitmemesi için kısa önbellek */
const ONBELLEK_SURE = 12 * 60 * 60 * 1000;
const onbellek = new Map<string, { zaman: number; sonuc: GibListeSonucu }>();

export function nilveraAyarliMi() {
  return Boolean(process.env.NILVERA_API_KEY && process.env.NILVERA_API_URL);
}

async function nilveraIleAra(kimlik: string): Promise<MukellefAramaSonucu> {
  const eski = onbellek.get(kimlik);
  if (eski && Date.now() - eski.zaman < ONBELLEK_SURE) return eski.sonuc;

  const kok = (process.env.NILVERA_API_URL ?? "").replace(/\/+$/, "");
  let yanit: Response;
  try {
    yanit = await fetch(`${kok}/general/GlobalCompany/Check/TaxNumber/${encodeURIComponent(kimlik)}`, {
      headers: { Authorization: `Bearer ${process.env.NILVERA_API_KEY}`, Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
  } catch {
    return { durum: "servis-hatasi", hata: "Entegratör servisine ulaşılamadı. Lütfen biraz sonra tekrar deneyin." };
  }

  let sonuc: GibListeSonucu;
  if (yanit.status === 404) {
    sonuc = { durum: "yok", listeTarihi: null };
  } else if (yanit.status === 401 || yanit.status === 403) {
    console.error("[nilvera] yetki hatası", yanit.status);
    return { durum: "servis-hatasi", hata: "Entegratör servisi sorguyu reddetti (API anahtarı ya da yetki sorunu)." };
  } else if (!yanit.ok) {
    console.error("[nilvera] beklenmeyen yanıt", yanit.status);
    return { durum: "servis-hatasi", hata: `Entegratör servisi hata döndürdü (HTTP ${yanit.status}).` };
  } else {
    let veri: unknown;
    try {
      veri = await yanit.json();
    } catch {
      return { durum: "servis-hatasi", hata: "Entegratör servisinden okunamayan bir yanıt geldi." };
    }
    const kayitlar = (Array.isArray(veri) ? veri : []) as NilveraKayit[];
    if (kayitlar.length === 0) {
      sonuc = { durum: "yok", listeTarihi: null };
    } else {
      const tur = (k: NilveraKayit) => (k.DocumentType ?? "Invoice").toLowerCase();
      const etiket = (k: NilveraKayit) => (k.Name ?? "").trim();
      const gbMi = (k: NilveraKayit) => /gb|gonderici|gönderici|sender/i.test(`${k.Type ?? ""} ${etiket(k)}`);
      const tarihler = kayitlar.map((k) => k.FirstCreatedTime ?? k.CreationTime ?? "").filter(Boolean).sort();
      const benzersiz = (dizi: string[]) => [...new Set(dizi.filter(Boolean))];
      // e-Fatura etiketleri önce gelsin (cari kartına ilk PK etiketi kaydedilir)
      kayitlar.sort((x, y) => Number(!tur(x).includes("invoice")) - Number(!tur(y).includes("invoice")));
      sonuc = {
        durum: "bulundu",
        listeTarihi: null,
        kayit: {
          kimlik,
          unvan: (kayitlar.find((k) => k.Title)?.Title ?? "").trim(),
          tur: "",
          ilkKayit: (tarihler[0] ?? "").slice(0, 10),
          eFatura: kayitlar.some((k) => tur(k).includes("invoice")),
          eIrsaliye: kayitlar.some((k) => tur(k).includes("despatch")),
          pkEtiketleri: benzersiz(kayitlar.filter((k) => !gbMi(k)).map(etiket)),
          gbEtiketleri: benzersiz(kayitlar.filter(gbMi).map(etiket)),
        },
      };
    }
  }
  if (onbellek.size > 20_000) onbellek.clear();
  onbellek.set(kimlik, { zaman: Date.now(), sonuc });
  return sonuc;
}

/** Nilvera ayarlıysa canlı entegratör sorgusu, değilse sunucudaki GİB listesi. */
export async function mukellefAra(kimlik: string): Promise<MukellefAramaSonucu> {
  if (nilveraAyarliMi()) return nilveraIleAra(kimlik);
  return gibListesindeAra(kimlik);
}
