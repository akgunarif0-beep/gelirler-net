import { randomUUID } from "node:crypto";
import { cache } from "react";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import {
  EK_MAX_ADET,
  EK_MAX_BOYUT,
  EK_MAX_TOPLAM,
  talepKodu,
  type DestekDurum,
  type DestekEki,
  type DestekMesaji,
  type DestekOncelik,
  type DestekPaneli,
  type DestekTalebi,
} from "@/lib/destek";

/**
 * Destek talepleri kalıcı deposu — yalnızca sunucu tarafında çalışır.
 * Tablolar (public.destek_talepleri / destek_mesajlari / destek_ekleri)
 * RLS açık ve anon/authenticated'a kapalıdır; erişim yalnızca bu modülün
 * kullandığı admin istemcisiyle olur. "Bu talebi kim görebilir?" kontrolü
 * çağıran tarafta (src/app/actions/destek.ts, /api/destek/ek) yapılır.
 *
 * Dosya ekleri herkese kapalı "destek-ekleri" depolama kovasında tutulur;
 * indirme, yetki kontrolünden sonra üretilen 60 saniyelik imzalı bağlantıyla
 * yapılır.
 */

export const DESTEK_BUCKET = "destek-ekleri";
export const isDestekConfigured = isSupabaseAdminConfigured;

interface TalepRow {
  id: string;
  no: number;
  musteri_email: string;
  musteri_ad: string | null;
  panel: DestekPaneli;
  konu: string;
  kategori: string;
  oncelik: DestekOncelik;
  durum: DestekDurum;
  created_at: string;
  updated_at: string;
  kapatildi_at: string | null;
}

const TALEP_COLUMNS =
  "id, no, musteri_email, musteri_ad, panel, konu, kategori, oncelik, durum, created_at, updated_at, kapatildi_at";

function mapTalep(r: TalepRow): DestekTalebi {
  return {
    id: r.id,
    no: r.no,
    kod: talepKodu(r.no),
    musteriEmail: r.musteri_email,
    musteriAd: r.musteri_ad,
    panel: r.panel,
    konu: r.konu,
    kategori: r.kategori,
    oncelik: r.oncelik,
    durum: r.durum,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    kapatildiAt: r.kapatildi_at,
  };
}

export const listTaleplerByMusteri = cache(async function listTaleplerByMusteri(
  email: string,
  panel: DestekPaneli,
): Promise<DestekTalebi[]> {
  if (!isDestekConfigured) return [];
  const { data, error } = await createAdminClient()
    .from("destek_talepleri")
    .select(TALEP_COLUMNS)
    .eq("musteri_email", email.toLowerCase())
    .eq("panel", panel)
    .order("updated_at", { ascending: false })
    .limit(200);
  if (error) {
    console.error("[destek] müşteri talepleri okunamadı", error.message);
    return [];
  }
  return (data as TalepRow[]).map(mapTalep);
});

export const listTumTalepler = cache(async function listTumTalepler(): Promise<DestekTalebi[]> {
  if (!isDestekConfigured) return [];
  const { data, error } = await createAdminClient()
    .from("destek_talepleri")
    .select(TALEP_COLUMNS)
    .order("updated_at", { ascending: false })
    .limit(500);
  if (error) {
    console.error("[destek] talepler okunamadı", error.message);
    return [];
  }
  return (data as TalepRow[]).map(mapTalep);
});

export async function getTalepByNo(no: number): Promise<DestekTalebi | null> {
  if (!isDestekConfigured) return null;
  const { data } = await createAdminClient()
    .from("destek_talepleri")
    .select(TALEP_COLUMNS)
    .eq("no", no)
    .maybeSingle();
  return data ? mapTalep(data as TalepRow) : null;
}

export async function getTalepById(id: string): Promise<DestekTalebi | null> {
  if (!isDestekConfigured) return null;
  const { data } = await createAdminClient()
    .from("destek_talepleri")
    .select(TALEP_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  return data ? mapTalep(data as TalepRow) : null;
}

export async function getMesajlar(talepId: string): Promise<DestekMesaji[]> {
  if (!isDestekConfigured) return [];
  const db = createAdminClient();
  const [mesajRes, ekRes] = await Promise.all([
    db
      .from("destek_mesajlari")
      .select("id, gonderen, gonderen_ad, mesaj, created_at")
      .eq("talep_id", talepId)
      .order("created_at", { ascending: true }),
    db
      .from("destek_ekleri")
      .select("id, mesaj_id, dosya_adi, mime, boyut")
      .eq("talep_id", talepId)
      .order("created_at", { ascending: true }),
  ]);
  if (mesajRes.error) {
    console.error("[destek] mesajlar okunamadı", mesajRes.error.message);
    return [];
  }
  const ekler = new Map<string, DestekEki[]>();
  for (const e of (ekRes.data ?? []) as {
    id: string;
    mesaj_id: string;
    dosya_adi: string;
    mime: string;
    boyut: number;
  }[]) {
    const list = ekler.get(e.mesaj_id) ?? [];
    list.push({ id: e.id, dosyaAdi: e.dosya_adi, mime: e.mime, boyut: e.boyut });
    ekler.set(e.mesaj_id, list);
  }
  return (
    mesajRes.data as {
      id: string;
      gonderen: "musteri" | "destek";
      gonderen_ad: string | null;
      mesaj: string;
      created_at: string;
    }[]
  ).map((m) => ({
    id: m.id,
    gonderen: m.gonderen,
    gonderenAd: m.gonderen_ad,
    mesaj: m.mesaj,
    createdAt: m.created_at,
    ekler: ekler.get(m.id) ?? [],
  }));
}

export async function createTalep(input: {
  musteriEmail: string;
  musteriAd: string | null;
  panel: DestekPaneli;
  konu: string;
  kategori: string;
  oncelik: DestekOncelik;
}): Promise<DestekTalebi | null> {
  const { data, error } = await createAdminClient()
    .from("destek_talepleri")
    .insert({
      musteri_email: input.musteriEmail.toLowerCase(),
      musteri_ad: input.musteriAd,
      panel: input.panel,
      konu: input.konu,
      kategori: input.kategori,
      oncelik: input.oncelik,
    })
    .select(TALEP_COLUMNS)
    .single();
  if (error || !data) {
    console.error("[destek] talep oluşturulamadı", error?.message);
    return null;
  }
  return mapTalep(data as TalepRow);
}

export async function deleteTalep(id: string) {
  await createAdminClient().from("destek_talepleri").delete().eq("id", id);
}

export async function addMesaj(input: {
  talepId: string;
  gonderen: "musteri" | "destek";
  gonderenAd: string | null;
  mesaj: string;
}): Promise<string | null> {
  const { data, error } = await createAdminClient()
    .from("destek_mesajlari")
    .insert({
      talep_id: input.talepId,
      gonderen: input.gonderen,
      gonderen_ad: input.gonderenAd,
      mesaj: input.mesaj,
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[destek] mesaj kaydedilemedi", error?.message);
    return null;
  }
  return (data as { id: string }).id;
}

export async function deleteMesaj(id: string) {
  await createAdminClient().from("destek_mesajlari").delete().eq("id", id);
}

export async function setDurum(talepId: string, durum: DestekDurum) {
  const now = new Date().toISOString();
  const { error } = await createAdminClient()
    .from("destek_talepleri")
    .update({ durum, updated_at: now, kapatildi_at: durum === "Kapalı" ? now : null })
    .eq("id", talepId);
  if (error) {
    console.error("[destek] durum güncellenemedi", error.message);
    return false;
  }
  return true;
}

/** Kötüye kullanıma karşı: son 1 saatte müşterinin açtığı talep / yazdığı mesaj sayısı */
export async function sonBirSaatSayilari(email: string): Promise<{ talep: number; mesaj: number }> {
  const db = createAdminClient();
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { data: talepler } = await db
    .from("destek_talepleri")
    .select("id, created_at")
    .eq("musteri_email", email.toLowerCase())
    .gte("updated_at", since);
  const talepCount = (talepler ?? []).filter((t) => (t as { created_at: string }).created_at >= since).length;
  const ids = (talepler ?? []).map((t) => (t as { id: string }).id);
  let mesajCount = 0;
  if (ids.length > 0) {
    const { count } = await db
      .from("destek_mesajlari")
      .select("id", { count: "exact", head: true })
      .in("talep_id", ids)
      .eq("gonderen", "musteri")
      .gte("created_at", since);
    mesajCount = count ?? 0;
  }
  return { talep: talepCount, mesaj: mesajCount };
}

/* ------------------------------------------------------------------ */
/* Dosya ekleri                                                        */
/* ------------------------------------------------------------------ */

interface DosyaTuru {
  mime: string;
  ext: string;
  inline: boolean;
}

const UZANTI_TURLERI: Record<string, DosyaTuru> = {
  pdf: { mime: "application/pdf", ext: "pdf", inline: true },
  png: { mime: "image/png", ext: "png", inline: true },
  jpg: { mime: "image/jpeg", ext: "jpg", inline: true },
  jpeg: { mime: "image/jpeg", ext: "jpg", inline: true },
  webp: { mime: "image/webp", ext: "webp", inline: true },
  xlsx: {
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ext: "xlsx",
    inline: false,
  },
  docx: {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ext: "docx",
    inline: false,
  },
};

function basliyor(buf: Buffer, bytes: number[], offset = 0) {
  return bytes.every((b, i) => buf[offset + i] === b);
}

/** Uzantıya göre beklenen türü bulur ve dosyanın ilk baytlarının bu türle
 * gerçekten eşleştiğini doğrular — uzantısı değiştirilmiş dosyaları reddeder. */
function dosyaTuruBelirle(dosyaAdi: string, buf: Buffer): DosyaTuru | null {
  const ext = dosyaAdi.split(".").pop()?.toLowerCase() ?? "";
  const tur = UZANTI_TURLERI[ext];
  if (!tur) return null;
  const ok =
    (tur.ext === "pdf" && basliyor(buf, [0x25, 0x50, 0x44, 0x46, 0x2d])) ||
    (tur.ext === "png" && basliyor(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ||
    (tur.ext === "jpg" && basliyor(buf, [0xff, 0xd8, 0xff])) ||
    (tur.ext === "webp" && basliyor(buf, [0x52, 0x49, 0x46, 0x46]) && basliyor(buf, [0x57, 0x45, 0x42, 0x50], 8)) ||
    ((tur.ext === "xlsx" || tur.ext === "docx") && basliyor(buf, [0x50, 0x4b, 0x03, 0x04]));
  return ok ? tur : null;
}

function guvenliDosyaAdi(ad: string) {
  const temiz = ad
    .split(/[\\/]/)
    .pop()!
    .replace(/[\u0000-\u001f\u007f"<>|]/g, "")
    .trim();
  return (temiz || "dosya").slice(-120);
}

export type EkDogrulamaSonucu =
  | { ok: true; dosyalar: { ad: string; tur: DosyaTuru; buf: Buffer }[] }
  | { ok: false; hata: "ek-sayisi" | "ek-boyut" | "ek-tur" };

/** FormData'dan gelen dosyaları kaydetmeden önce doğrular. */
export async function ekleriDogrula(files: File[]): Promise<EkDogrulamaSonucu> {
  const gercek = files.filter((f) => f && typeof f === "object" && f.size > 0);
  if (gercek.length > EK_MAX_ADET) return { ok: false, hata: "ek-sayisi" };
  let toplam = 0;
  const dosyalar: { ad: string; tur: DosyaTuru; buf: Buffer }[] = [];
  for (const f of gercek) {
    if (f.size > EK_MAX_BOYUT) return { ok: false, hata: "ek-boyut" };
    toplam += f.size;
    if (toplam > EK_MAX_TOPLAM) return { ok: false, hata: "ek-boyut" };
    const buf = Buffer.from(await f.arrayBuffer());
    const ad = guvenliDosyaAdi(f.name);
    const tur = dosyaTuruBelirle(ad, buf);
    if (!tur) return { ok: false, hata: "ek-tur" };
    dosyalar.push({ ad, tur, buf });
  }
  return { ok: true, dosyalar };
}

/** Doğrulanmış dosyaları depoya yükler ve kayıtlarını oluşturur. */
export async function ekleriKaydet(
  talepId: string,
  mesajId: string,
  dosyalar: { ad: string; tur: DosyaTuru; buf: Buffer }[],
): Promise<boolean> {
  if (dosyalar.length === 0) return true;
  const db = createAdminClient();
  const yuklenen: string[] = [];
  for (const d of dosyalar) {
    const path = `${talepId}/${randomUUID()}.${d.tur.ext}`;
    const { error } = await db.storage.from(DESTEK_BUCKET).upload(path, d.buf, {
      contentType: d.tur.mime,
      upsert: false,
    });
    if (error) {
      console.error("[destek] dosya yüklenemedi", error.message);
      if (yuklenen.length) await db.storage.from(DESTEK_BUCKET).remove(yuklenen);
      return false;
    }
    yuklenen.push(path);
  }
  const { error } = await db.from("destek_ekleri").insert(
    dosyalar.map((d, i) => ({
      talep_id: talepId,
      mesaj_id: mesajId,
      dosya_adi: d.ad,
      mime: d.tur.mime,
      boyut: d.buf.length,
      storage_path: yuklenen[i],
    })),
  );
  if (error) {
    console.error("[destek] ek kaydı oluşturulamadı", error.message);
    await db.storage.from(DESTEK_BUCKET).remove(yuklenen);
    return false;
  }
  return true;
}

/** Talep silinmeden önce depodaki dosyalarını da temizlemek için */
export async function talepDosyalariniSil(talepId: string) {
  const db = createAdminClient();
  const { data } = await db.from("destek_ekleri").select("storage_path").eq("talep_id", talepId);
  const paths = (data ?? []).map((r) => (r as { storage_path: string }).storage_path);
  if (paths.length) await db.storage.from(DESTEK_BUCKET).remove(paths);
}

/** İndirme için: eki ve ait olduğu talebin müşterisini döner. */
export async function getEk(ekId: string): Promise<{
  dosyaAdi: string;
  mime: string;
  storagePath: string;
  musteriEmail: string;
} | null> {
  if (!isDestekConfigured) return null;
  const { data } = await createAdminClient()
    .from("destek_ekleri")
    .select("dosya_adi, mime, storage_path, destek_talepleri!inner(musteri_email)")
    .eq("id", ekId)
    .maybeSingle();
  if (!data) return null;
  const row = data as unknown as {
    dosya_adi: string;
    mime: string;
    storage_path: string;
    destek_talepleri: { musteri_email: string } | { musteri_email: string }[];
  };
  const talep = Array.isArray(row.destek_talepleri) ? row.destek_talepleri[0] : row.destek_talepleri;
  return {
    dosyaAdi: row.dosya_adi,
    mime: row.mime,
    storagePath: row.storage_path,
    musteriEmail: talep?.musteri_email ?? "",
  };
}

export async function imzaliEkLinki(storagePath: string, dosyaAdi: string, mime: string) {
  const inline = mime === "application/pdf" || mime.startsWith("image/");
  const { data, error } = await createAdminClient()
    .storage.from(DESTEK_BUCKET)
    .createSignedUrl(storagePath, 60, inline ? undefined : { download: dosyaAdi });
  if (error || !data) return null;
  return data.signedUrl;
}
