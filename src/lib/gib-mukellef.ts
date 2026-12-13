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
