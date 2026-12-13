#!/usr/bin/env node
/**
 * GİB e-Fatura / e-İrsaliye kayıtlı kullanıcı listesini indirip sunucuda
 * hızlı sorgulanabilir bir dosyaya çevirir. Harici paket kullanmaz.
 *
 * Kaynak: GİB'in herkese açık yayımladığı kullanıcı listeleri
 *   https://merkez.gib.gov.tr/EFaturaMerkez/newUserPkListxml.zip  (posta kutusu etiketleri)
 *   https://merkez.gib.gov.tr/EFaturaMerkez/newUserGbListxml.zip  (gönderici birim etiketleri)
 *
 * Çıktı (varsayılan ~/shared/gib-mukellef/):
 *   gib-mukellef.tsv   VKN/TCKN'ye göre sıralı, satır başına bir mükellef
 *   gib-mukellef.json  kayıt sayısı ve güncelleme zamanı
 *
 * Kullanım:
 *   node scripts/gib-mukellef-guncelle.mjs            # canlı GİB listesi
 *   node scripts/gib-mukellef-guncelle.mjs --test     # GİB test ortamı listesi
 *   node scripts/gib-mukellef-guncelle.mjs --zorla    # kayıt sayısı %10'dan fazla düşse de yaz
 *   GIB_MUKELLEF_DIZIN=/yol node scripts/...          # farklı çıktı klasörü
 *
 * Sunucuda her gece cron ile çalıştırılır (bkz. deploy notları).
 */

import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, open, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { createInflateRaw } from "node:zlib";
import { createInterface } from "node:readline";

const argv = new Set(process.argv.slice(2));
const TEST = argv.has("--test");
const ZORLA = argv.has("--zorla");
const DIZIN = process.env.GIB_MUKELLEF_DIZIN || join(homedir(), "shared", "gib-mukellef");
const GECICI = join(DIZIN, "gecici");
const KOK =
  process.env.GIB_MUKELLEF_KAYNAK ||
  (TEST ? "https://merkeztest.gib.gov.tr/EFaturaMerkez/" : "https://merkez.gib.gov.tr/EFaturaMerkez/");
const LISTELER = [
  { kod: "P", dosya: "newUserPkListxml.zip" },
  { kod: "G", dosya: "newUserGbListxml.zip" },
];
/** Satır başına saklanan en fazla etiket sayısı (dosya küçük kalsın) */
const MAX_ETIKET = 5;
/** Bundan az kayıt çıkarsa liste bozuk/eksik kabul edilir */
const MIN_KAYIT = TEST ? 1 : 50_000;

const log = (...a) => console.log(new Date().toISOString().replace("T", " ").slice(0, 19), ...a);

/* ------------------------------------------------------------------ */
/* İndirme                                                              */
/* ------------------------------------------------------------------ */

function hataAyrinti(e) {
  const c = e?.cause;
  const parca = [e?.message];
  if (c) parca.push(`neden: ${c.code ?? ""} ${c.message ?? c}`.trim());
  return parca.filter(Boolean).join(" | ");
}

function curlIleIndir(url, hedef) {
  return new Promise((resolve, reject) => {
    const p = spawn(
      "curl",
      ["-fsSL", "--retry", "3", "--retry-delay", "5", "--max-time", "1800", "-A", "gelirler.net mukellef-listesi/1.0", "-o", hedef, url],
      { stdio: ["ignore", "inherit", "inherit"] },
    );
    p.on("error", reject);
    p.on("close", (c) => (c === 0 ? resolve() : reject(new Error(`curl hata kodu ${c}`))));
  });
}

async function indir(url, hedef) {
  log("İndiriliyor:", url);
  try {
    const yanit = await fetch(url, {
      headers: { "User-Agent": "gelirler.net mukellef-listesi/1.0" },
      signal: AbortSignal.timeout(30 * 60 * 1000),
    });
    if (!yanit.ok || !yanit.body) throw new Error(`HTTP ${yanit.status}`);
    await pipeline(Readable.fromWeb(yanit.body), createWriteStream(hedef));
  } catch (e) {
    // Node'un kendi sertifika deposu / ağ ayarı sorun çıkarırsa sistemdeki curl ile dene.
    log(`Node ile indirilemedi (${hataAyrinti(e)}); curl ile deneniyor...`);
    await curlIleIndir(url, hedef);
  }
  const { size } = await stat(hedef);
  log(`İndirildi: ${(size / 1024 / 1024).toFixed(1)} MB`);
}

/* ------------------------------------------------------------------ */
/* ZIP içinden XML akışı (merkez dizinden konum bulunur, ZIP64 destekli) */
/* ------------------------------------------------------------------ */

async function zipXmlAkisi(zipYolu) {
  const fh = await open(zipYolu, "r");
  try {
    const { size } = await fh.stat();
    const sonOku = Math.min(size, 66_000 + 22);
    const son = Buffer.alloc(sonOku);
    await fh.read(son, 0, sonOku, size - sonOku);
    const eocd = son.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    if (eocd < 0) throw new Error("ZIP sonu bulunamadı (dosya ZIP değil ya da eksik indi)");
    let kayitSayisi = son.readUInt16LE(eocd + 10);
    let cdBoyut = son.readUInt32LE(eocd + 12);
    let cdKonum = son.readUInt32LE(eocd + 16);
    if (cdKonum === 0xffffffff || kayitSayisi === 0xffff) {
      // ZIP64 sonu
      const loc = son.lastIndexOf(Buffer.from([0x50, 0x4b, 0x06, 0x07]));
      if (loc < 0) throw new Error("ZIP64 konumlayıcı bulunamadı");
      const z64Konum = Number(son.readBigUInt64LE(loc + 8));
      const z64 = Buffer.alloc(56);
      await fh.read(z64, 0, 56, z64Konum);
      kayitSayisi = Number(z64.readBigUInt64LE(32));
      cdBoyut = Number(z64.readBigUInt64LE(40));
      cdKonum = Number(z64.readBigUInt64LE(48));
    }
    const cd = Buffer.alloc(cdBoyut);
    await fh.read(cd, 0, cdBoyut, cdKonum);

    let secilen = null;
    let p = 0;
    for (let i = 0; i < kayitSayisi && p + 46 <= cd.length; i++) {
      if (cd.readUInt32LE(p) !== 0x02014b50) break;
      const yontem = cd.readUInt16LE(p + 10);
      let sikisik = cd.readUInt32LE(p + 20);
      let acik = cd.readUInt32LE(p + 24);
      const adUz = cd.readUInt16LE(p + 28);
      const ekUz = cd.readUInt16LE(p + 30);
      const yorumUz = cd.readUInt16LE(p + 32);
      let yerelKonum = cd.readUInt32LE(p + 42);
      const ad = cd.subarray(p + 46, p + 46 + adUz).toString("utf8");
      // ZIP64 ek alanı
      let e = p + 46 + adUz;
      const eSon = e + ekUz;
      while (e + 4 <= eSon) {
        const id = cd.readUInt16LE(e);
        const uz = cd.readUInt16LE(e + 2);
        if (id === 0x0001) {
          let q = e + 4;
          if (acik === 0xffffffff) { acik = Number(cd.readBigUInt64LE(q)); q += 8; }
          if (sikisik === 0xffffffff) { sikisik = Number(cd.readBigUInt64LE(q)); q += 8; }
          if (yerelKonum === 0xffffffff) { yerelKonum = Number(cd.readBigUInt64LE(q)); q += 8; }
        }
        e += 4 + uz;
      }
      if (!ad.endsWith("/") && (!secilen || (/\.xml$/i.test(ad) && acik > secilen.acik))) {
        secilen = { ad, yontem, sikisik, acik, yerelKonum };
      }
      p += 46 + adUz + ekUz + yorumUz;
    }
    if (!secilen) throw new Error("ZIP içinde XML dosyası bulunamadı");

    const yerel = Buffer.alloc(30);
    await fh.read(yerel, 0, 30, secilen.yerelKonum);
    if (yerel.readUInt32LE(0) !== 0x04034b50) throw new Error("ZIP yerel başlığı bozuk");
    const veriBasi = secilen.yerelKonum + 30 + yerel.readUInt16LE(26) + yerel.readUInt16LE(28);
    log(`ZIP içeriği: ${secilen.ad} (${(secilen.acik / 1024 / 1024).toFixed(0)} MB açık)`);

    const ham = createReadStream(zipYolu, { start: veriBasi, end: veriBasi + secilen.sikisik - 1 });
    if (secilen.yontem === 0) return ham;
    if (secilen.yontem === 8) return ham.pipe(createInflateRaw());
    throw new Error(`Desteklenmeyen ZIP sıkıştırma yöntemi: ${secilen.yontem}`);
  } finally {
    await fh.close();
  }
}

/* ------------------------------------------------------------------ */
/* XML ayrıştırma (akış hâlinde, <User> blokları)                       */
/* ------------------------------------------------------------------ */

const ENTITY = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
function cozXml(s) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, k) => {
      if (k[0] === "#") {
        const n = k[1] === "x" || k[1] === "X" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
        return Number.isFinite(n) ? String.fromCodePoint(n) : m;
      }
      return ENTITY[k] ?? m;
    })
    .replace(/[\t\r\n]+/g, " ")
    .trim();
}
const desenler = new Map();
const desen = (ad) => {
  let d = desenler.get(ad);
  if (!d) {
    d = new RegExp(`<(?:[\\w.-]+:)?${ad}(\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w.-]+:)?${ad}>`, "g");
    desenler.set(ad, d);
  }
  d.lastIndex = 0;
  return d;
};
const etiketIci = (blok, ad) => {
  const m = desen(ad).exec(blok);
  return m ? cozXml(m[2]) : "";
};
const tumEtiketler = (blok, ad) => [...blok.matchAll(desen(ad))].map((m) => ({ nitelik: m[1] ?? "", ic: m[2] }));

/** Bir <User> bloğunu satır verisine çevirir; etkin etiketi yoksa null. */
function kullaniciCoz(blok) {
  // Alt öğeler (Documents) çıkarılınca kalan, kullanıcının kendi alanlarıdır.
  const govde = blok.replace(/<(?:[\w.-]+:)?Documents[\s>][\s\S]*?<\/(?:[\w.-]+:)?Documents>/g, "");
  const kimlik = etiketIci(govde, "Identifier").replace(/\D/g, "");
  if (kimlik.length !== 10 && kimlik.length !== 11) return null;

  const etiketler = { Invoice: [], DespatchAdvice: [] };
  const belgeler = tumEtiketler(blok, "Document");
  const aliasOku = (ic, tur) => {
    for (const a of tumEtiketler(ic, "Alias")) {
      const ad = /<(?:[\w.-]+:)?Name[\s>]/.test(a.ic) ? etiketIci(a.ic, "Name") : cozXml(a.ic);
      if (etiketIci(a.ic, "DeletionTime")) continue; // silinmiş etiket
      if (!etiketler[tur]) etiketler[tur] = [];
      if (ad) etiketler[tur].push(ad);
      else etiketler[tur].push("");
    }
  };
  if (belgeler.length) {
    for (const b of belgeler) {
      const tur = /type\s*=\s*"([^"]+)"/i.exec(b.nitelik)?.[1] ?? "Invoice";
      aliasOku(b.ic, tur);
    }
  } else {
    // Eski biçim: belge türü yok, etiketler doğrudan kullanıcının altında (e-Fatura)
    aliasOku(govde, "Invoice");
    if (!etiketler.Invoice.length && etiketIci(govde, "Alias")) etiketler.Invoice.push(etiketIci(govde, "Alias"));
  }
  const fatura = etiketler.Invoice.length > 0;
  const irsaliye = (etiketler.DespatchAdvice?.length ?? 0) > 0;
  if (!fatura && !irsaliye) return null;

  return {
    kimlik,
    unvan: etiketIci(govde, "Title"),
    tur: etiketIci(govde, "Type"),
    ilk: etiketIci(govde, "FirstCreationTime").slice(0, 10),
    fatura,
    irsaliye,
    etiketler: [...etiketler.Invoice, ...(etiketler.DespatchAdvice ?? [])].filter(Boolean),
  };
}

const temiz = (s) => String(s ?? "").replace(/[\t\r\n]+/g, " ");

/** XML akışını okuyup her kullanıcıyı ara dosyaya bir satır olarak yazar. */
async function xmlIsle(akis, kod, cikis) {
  const cozucu = new TextDecoder("utf-8");
  const ACILIS = /<(?:[\w.-]+:)?User[\s>]/g;
  const KAPANIS = /<\/(?:[\w.-]+:)?User>/g;
  let tampon = "";
  let sayi = 0;
  let ornek = "";
  const yaz = (s) => (cikis.write(s) ? null : new Promise((r) => cikis.once("drain", r)));

  for await (const parca of akis) {
    tampon += cozucu.decode(parca, { stream: true });
    if (!ornek) ornek = tampon.slice(0, 600);
    let kesim = 0;
    for (;;) {
      ACILIS.lastIndex = kesim;
      const a = ACILIS.exec(tampon);
      if (!a) break;
      KAPANIS.lastIndex = a.index;
      const k = KAPANIS.exec(tampon);
      if (!k) {
        kesim = a.index;
        break;
      }
      const blok = tampon.slice(a.index, k.index + k[0].length);
      kesim = k.index + k[0].length;
      const u = kullaniciCoz(blok);
      if (u) {
        sayi++;
        const bekle = yaz(
          [
            u.kimlik,
            kod,
            temiz(u.unvan),
            temiz(u.tur),
            u.ilk,
            u.fatura ? 1 : 0,
            u.irsaliye ? 1 : 0,
            u.etiketler.slice(0, MAX_ETIKET).map(temiz).join(" "),
          ].join("\t") + "\n",
        );
        if (bekle) await bekle;
      }
    }
    tampon = tampon.slice(kesim);
    // Hiç <User> içermeyen dev bir tampon birikmesin
    if (tampon.length > 4_000_000 && !/<(?:[\w.-]+:)?User[\s>]/.test(tampon)) tampon = tampon.slice(-200);
  }
  log(`${kod === "P" ? "PK" : "GB"} listesinden ${sayi.toLocaleString("tr-TR")} kullanıcı okundu`);
  return { sayi, ornek };
}

/* ------------------------------------------------------------------ */
/* Sıralama + birleştirme                                               */
/* ------------------------------------------------------------------ */

function sirala(girdi, cikti) {
  return new Promise((resolve, reject) => {
    const p = spawn("sort", ["-t", "\t", "-k1,1", "-s", "-S", "256M", "-T", GECICI, "-o", cikti, girdi], {
      env: { ...process.env, LC_ALL: "C" },
      stdio: ["ignore", "inherit", "inherit"],
    });
    p.on("error", reject);
    p.on("close", (c) => (c === 0 ? resolve() : reject(new Error(`sort hata kodu ${c}`))));
  });
}

/** Aynı kimliğe ait PK/GB satırlarını tek satırda birleştirir. */
async function birlestir(sirali, hedef) {
  const okuyucu = createInterface({ input: createReadStream(sirali, { encoding: "utf8" }), crlfDelay: Infinity });
  const cikis = createWriteStream(hedef, { encoding: "utf8" });
  let sayi = 0;
  let akt = null;
  const yaz = async (r) => {
    sayi++;
    const satir =
      [r.kimlik, r.unvan, r.tur, r.ilk, r.fatura ? 1 : 0, r.irsaliye ? 1 : 0, r.pk.slice(0, MAX_ETIKET).join(" "), r.gb.slice(0, MAX_ETIKET).join(" ")].join(
        "\t",
      ) + "\n";
    if (!cikis.write(satir)) await new Promise((res) => cikis.once("drain", res));
  };
  for await (const satir of okuyucu) {
    if (!satir) continue;
    const [kimlik, kod, unvan, tur, ilk, fatura, irsaliye, etiket] = satir.split("\t");
    if (!akt || akt.kimlik !== kimlik) {
      if (akt) await yaz(akt);
      akt = { kimlik, unvan: "", tur: "", ilk: "", fatura: false, irsaliye: false, pk: [], gb: [] };
    }
    if (!akt.unvan && unvan) akt.unvan = unvan;
    if (!akt.tur && tur) akt.tur = tur;
    if (ilk && (!akt.ilk || ilk < akt.ilk)) akt.ilk = ilk;
    akt.fatura ||= fatura === "1";
    akt.irsaliye ||= irsaliye === "1";
    const liste = kod === "P" ? akt.pk : akt.gb;
    for (const e of (etiket || "").split(" ")) if (e && !liste.includes(e)) liste.push(e);
  }
  if (akt) await yaz(akt);
  await new Promise((res, rej) => cikis.end((e) => (e ? rej(e) : res())));
  return sayi;
}

/* ------------------------------------------------------------------ */

async function main() {
  await mkdir(GECICI, { recursive: true });
  const ara = join(GECICI, "satirlar.tsv");
  const sirali = join(GECICI, "sirali.tsv");
  const yeni = join(DIZIN, "gib-mukellef.tsv.yeni");
  const hedef = join(DIZIN, "gib-mukellef.tsv");
  const metaYolu = join(DIZIN, "gib-mukellef.json");

  const cikis = createWriteStream(ara, { encoding: "utf8" });
  let toplam = 0;
  for (const l of LISTELER) {
    const zip = join(GECICI, l.dosya);
    await indir(KOK + l.dosya, zip);
    const { sayi, ornek } = await xmlIsle(await zipXmlAkisi(zip), l.kod, cikis);
    if (sayi === 0) {
      console.error("XML'in başı (biçim kontrolü için):\n" + ornek);
      throw new Error(`${l.dosya} içinden hiç kullanıcı okunamadı — XML biçimi beklenenden farklı olabilir.`);
    }
    toplam += sayi;
    await rm(zip, { force: true });
  }
  await new Promise((res, rej) => cikis.end((e) => (e ? rej(e) : res())));

  log("Sıralanıyor...");
  await sirala(ara, sirali);
  await rm(ara, { force: true });
  log("Birleştiriliyor...");
  const kayit = await birlestir(sirali, yeni);
  await rm(sirali, { force: true });
  log(`Toplam ${kayit.toLocaleString("tr-TR")} mükellef (${toplam.toLocaleString("tr-TR")} liste satırı)`);

  if (kayit < MIN_KAYIT) {
    await rm(yeni, { force: true });
    throw new Error(`Yalnızca ${kayit} kayıt çıktı; liste eksik görünüyor, eski dosya korunuyor.`);
  }
  try {
    const eski = JSON.parse(await readFile(metaYolu, "utf8"));
    if (!ZORLA && eski.kayit && kayit < eski.kayit * 0.9) {
      await rm(yeni, { force: true });
      throw new Error(
        `Kayıt sayısı ${eski.kayit} → ${kayit} düştü (%10'dan fazla). Eski dosya korunuyor; emin isen --zorla ile çalıştır.`,
      );
    }
  } catch (e) {
    if (e instanceof Error && e.message.includes("--zorla")) throw e;
  }

  await rename(yeni, hedef);
  await writeFile(
    metaYolu,
    JSON.stringify({ kayit, guncelleme: new Date().toISOString(), kaynak: TEST ? "gib-test" : "gib" }, null, 2),
  );
  await rm(GECICI, { recursive: true, force: true });
  log(`Hazır: ${hedef}`);
}

main().catch(async (e) => {
  console.error("HATA:", hataAyrinti(e));
  await rm(GECICI, { recursive: true, force: true }).catch(() => {});
  process.exitCode = 1;
});
