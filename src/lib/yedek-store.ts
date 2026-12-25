import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Sunucu yedekleri (public.yedek_kayitlari) — yalnızca sunucuda.
 * Kayıtları sunucudaki scripts/sunucu/gelirler-yedek.sh yazar; Kurucu Paneli
 * yalnızca okur ve "bekliyor" durumunda istek ekler (sunucu 5 dk'da bir alır).
 */

export type YedekTuru = "otomatik" | "manuel" | "kontrol";
export type YedekDurumu = "bekliyor" | "calisiyor" | "basarili" | "hatali";

export interface SunucuSagligi {
  ufw?: string;
  cloudflare_kurali?: number;
  acik_web_kurali?: number;
  fail2ban?: string;
  yasakli_ip?: number;
  ssh_sifre_girisi?: string;
  otomatik_guncelleme?: boolean;
  bekleyen_guncelleme?: number | null;
  bekleyen_guvenlik?: number | null;
  yeniden_baslatma?: boolean;
  disk_yuzde?: number | null;
  bellek_yuzde?: number | null;
  caddy?: string;
  uygulama_http?: number;
  sertifika_bitis?: string | null;
  calisma_sn?: number;
  kalkan_cron?: boolean;
  olcum?: string;
}

export interface YedekKaydi {
  id: number;
  tur: YedekTuru;
  durum: YedekDurumu;
  istekEden: string | null;
  istendi: string;
  basladi: string | null;
  bitti: string | null;
  dbBoyut: number | null;
  dosyaBoyut: number | null;
  ayarBoyut: number | null;
  dosyaSayisi: number | null;
  tabloSayisi: number | null;
  satirSayisi: number | null;
  geriYuklemeTesti: "basarili" | "hatali" | null;
  bulut: boolean | null;
  mesaj: string | null;
}

export interface YedekOzeti {
  kayitlar: YedekKaydi[];
  sonBasarili: YedekKaydi | null;
  sonTest: YedekKaydi | null;
  bekleyen: YedekKaydi | null;
  saglik: SunucuSagligi | null;
  saglikZamani: string | null;
}

const KOLONLAR =
  "id, tur, durum, istek_eden, istendi, basladi, bitti, db_boyut, dosya_boyut, ayar_boyut, dosya_sayisi, tablo_sayisi, satir_sayisi, geri_yukleme_testi, bulut, mesaj";

const sayi = (v: unknown) => (v === null || v === undefined ? null : Number(v));

function map(r: Record<string, unknown>): YedekKaydi {
  return {
    id: Number(r.id),
    tur: r.tur as YedekTuru,
    durum: r.durum as YedekDurumu,
    istekEden: (r.istek_eden as string) ?? null,
    istendi: String(r.istendi),
    basladi: (r.basladi as string) ?? null,
    bitti: (r.bitti as string) ?? null,
    dbBoyut: sayi(r.db_boyut),
    dosyaBoyut: sayi(r.dosya_boyut),
    ayarBoyut: sayi(r.ayar_boyut),
    dosyaSayisi: sayi(r.dosya_sayisi),
    tabloSayisi: sayi(r.tablo_sayisi),
    satirSayisi: sayi(r.satir_sayisi),
    geriYuklemeTesti: (r.geri_yukleme_testi as YedekKaydi["geriYuklemeTesti"]) ?? null,
    bulut: (r.bulut as boolean) ?? null,
    mesaj: (r.mesaj as string) ?? null,
  };
}

export async function yedekOzeti(): Promise<YedekOzeti> {
  const db = createAdminClient();
  const [liste, basarili, test, bekleyen, saglik] = await Promise.all([
    db.from("yedek_kayitlari").select(KOLONLAR).neq("tur", "kontrol").order("istendi", { ascending: false }).limit(40),
    db.from("yedek_kayitlari").select(KOLONLAR).eq("durum", "basarili").neq("tur", "kontrol").order("bitti", { ascending: false }).limit(1),
    db.from("yedek_kayitlari").select(KOLONLAR).not("geri_yukleme_testi", "is", null).order("bitti", { ascending: false }).limit(1),
    db.from("yedek_kayitlari").select(KOLONLAR).in("durum", ["bekliyor", "calisiyor"]).order("istendi", { ascending: false }).limit(1),
    db.from("yedek_kayitlari").select("saglik, bitti").not("saglik", "is", null).order("bitti", { ascending: false }).limit(1),
  ]);
  const hata = liste.error || basarili.error || test.error || bekleyen.error || saglik.error;
  if (hata) throw new Error(hata.message);
  const s = saglik.data?.[0] as { saglik: SunucuSagligi; bitti: string } | undefined;
  return {
    kayitlar: (liste.data ?? []).map(map),
    sonBasarili: basarili.data?.[0] ? map(basarili.data[0]) : null,
    sonTest: test.data?.[0] ? map(test.data[0]) : null,
    bekleyen: bekleyen.data?.[0] ? map(bekleyen.data[0]) : null,
    saglik: s?.saglik ?? null,
    saglikZamani: s?.bitti ?? null,
  };
}

/** Sunucuya iş bırakır. Zaten bekleyen/çalışan iş ya da son 10 dk'da aynı türde istek varsa reddeder. */
export async function yedekIstegiEkle(tur: "manuel" | "kontrol", istekEden: string): Promise<{ ok: true; id: number } | { ok: false; hata: string }> {
  const db = createAdminClient();
  const acik = await db.from("yedek_kayitlari").select("id, tur").in("durum", ["bekliyor", "calisiyor"]).limit(1);
  if (acik.error) return { ok: false, hata: acik.error.message };
  if (acik.data?.length) return { ok: false, hata: "Sunucuda bekleyen ya da süren bir işlem var; birkaç dakika sonra tekrar deneyin." };
  const on = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const yakin = await db.from("yedek_kayitlari").select("id").eq("tur", tur).gte("istendi", on).limit(1);
  if (yakin.error) return { ok: false, hata: yakin.error.message };
  if (yakin.data?.length) return { ok: false, hata: "Bu işlem son 10 dakika içinde zaten istendi." };
  const ek = await db.from("yedek_kayitlari").insert({ tur, durum: "bekliyor", istek_eden: istekEden }).select("id").single();
  if (ek.error) return { ok: false, hata: ek.error.message };
  return { ok: true, id: Number(ek.data.id) };
}
