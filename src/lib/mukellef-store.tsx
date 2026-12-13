"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { panelVerisiKaydet } from "@/app/actions/panel-veri";
import { islemKaydet, kayitEtiketi, modulAdi } from "@/lib/islem-gunlugu";
import type { WhatsAppAyarlari } from "@/lib/whatsapp";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { mukellefDestekTicketleriInitial as initialDestekTicketleri, mukellefler as demoCariler } from "@/lib/mock-data";
import { DOCUMENT_MODULES, buildDocRows } from "@/lib/document-modules";
import { ETICARET_PLATFORMLARI } from "@/lib/eticaret-entegrasyonlari";
import { KARGO_FIRMALARI } from "@/lib/kargo-entegrasyonlari";
import { SMS_SAGLAYICILARI } from "@/lib/sms-entegrasyonlari";
import { cn } from "@/lib/utils";

const bosIse = (v: string | undefined) => (v && v !== "—" ? v : "");

/** Cari Listesi'nin tutulduğu extraRows anahtarı (bkz. cari/CariEkle.tsx). */
export const CARI_STORE_KEY = "musteri-tedarikci/cari-listesi";

/** Demo değil başvuru verisi olan listeler (ör. GİB birim setleri): gerçek
 * hesaplarda da hazır (seed) değerleriyle başlar. */
const REFERANS_LISTELERI = new Set(["stok/birimler", "tanimlar/gelir-gider-kategorileri"]);

/** Formlardaki "cari seç" listeleri için (Teklif, Sipariş, Gider, Hatırlatıcı...) */
export interface CariSecenek {
  name: string;
  vkn: string;
  type: string;
  status: string;
  nextDue: string;
  kartTipi: string;
  bakiye: string;
  yetkili?: string;
  adres?: string;
  ilIlce?: string;
  vergiDairesi?: string;
  telefon?: string;
  eposta?: string;
  iskonto?: string;
}

export interface DestekTicket {
  [key: string]: string;
  id: string;
  subject: string;
  priority: string;
  status: string;
}

export type ReminderTur = "Tahsilat" | "Ödeme" | "Görev" | "Diğer";
export const REMINDER_TURLERI: ReminderTur[] = ["Tahsilat", "Ödeme", "Görev", "Diğer"];

/** Hatırlatıcı — tarihi gelince (ve "Tamamlandı" işaretlenene kadar) saatte
 * bir pop-up ile kullanıcıya gösterilir (bkz. HatirlaticiPopup.tsx). */
export interface Reminder {
  id: string;
  baslik: string;
  aciklama: string;
  /** "YYYY-MM-DD" (yerel tarih) */
  tarih: string;
  /** "HH:MM" ya da boş */
  saat: string;
  tur: ReminderTur;
  tutar: string;
  /** Seçilen cari hesabın adı (isteğe bağlı) */
  cari: string;
  tamamlandi: boolean;
  tamamlanmaTarihi?: string;
  /** "1 saat ertele" sonrası bu zamana (ms) kadar pop-up gösterilmez */
  erteleBitis?: number;
  olusturmaTarihi: string;
}

/** Yerel saate göre "YYYY-MM-DD" */
export function yerelTarih(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const g = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${g}`;
}

/** Bugünden itibaren kalan gün (negatifse gecikmiş) */
export function kalanGun(tarih: string): number {
  const [y, m, g] = tarih.split("-").map(Number);
  const hedef = new Date(y, (m ?? 1) - 1, g ?? 1).getTime();
  const bugun = new Date();
  const bugunBas = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate()).getTime();
  return Math.round((hedef - bugunBas) / 86_400_000);
}

export const REMINDER_RENK: Record<ReminderTur, { bg: string; fg: string; rozet: string }> = {
  Tahsilat: { bg: "#DBEAFE", fg: "#1E40AF", rozet: "TH" },
  Ödeme: { bg: "#D1FAE5", fg: "#047857", rozet: "ÖD" },
  Görev: { bg: "#EDE9FE", fg: "#7C3AED", rozet: "GV" },
  Diğer: { bg: "#FFEDD5", fg: "#C2410C", rozet: "HT" },
};

function gunSonraTarih(gun: number) {
  const d = new Date();
  d.setDate(d.getDate() + gun);
  return yerelTarih(d);
}

/** Yalnızca demo (yönetici önizlemesi) için örnek hatırlatıcılar. */
function demoHatirlaticilar(): Reminder[] {
  const ortak = { aciklama: "", saat: "", tamamlandi: false, olusturmaTarihi: new Date().toISOString() };
  return [
    { ...ortak, id: "r1", baslik: "Yıldırım Tekstil tahsilatı", tarih: gunSonraTarih(42), tur: "Tahsilat", tutar: "₺12.400,00", cari: "Yıldırım Tekstil A.Ş." },
    { ...ortak, id: "r2", baslik: "Kira ödemesi", tarih: gunSonraTarih(15), tur: "Ödeme", tutar: "₺3.180,00", cari: "" },
    { ...ortak, id: "r3", baslik: "Polat Gıda tahsilatı", tarih: gunSonraTarih(6), tur: "Tahsilat", tutar: "₺890,50", cari: "Polat Gıda San. Tic." },
  ];
}

/** Danışmanım — bkz. DanismanimSection.tsx. */
export interface MukellefMesaj {
  id: string;
  from: "ben" | "danisman";
  text: string;
  time: string;
}

const DANISMAN_YANITLARI = [
  "Merhaba, mesajınızı aldım, en kısa sürede dönüş yapacağım.",
  "Elinize sağlık, kontrol edip size geri dönüyorum.",
  "Bu konuyu hemen inceliyorum, birkaç dakikaya bilgi veririm.",
];

function pickDanismanYaniti() {
  return DANISMAN_YANITLARI[Math.floor(Math.random() * DANISMAN_YANITLARI.length)];
}

const DEFAULT_MESAJLAR: MukellefMesaj[] = [
  {
    id: "m1",
    from: "danisman",
    text: "Merhaba, Kasım ayı KDV beyannamenizi bugün verdim, ekli dekontu da e-postanıza ilettim.",
    time: "09:14",
  },
  {
    id: "m2",
    from: "ben",
    text: "Teşekkürler, eline sağlık! Bir de geçici vergi için son durumu sorabilir miyim?",
    time: "09:20",
  },
  {
    id: "m3",
    from: "danisman",
    text: "Tabii, 3. dönem geçici vergi beyannamesi 17 Kasım'a kadar verilecek, hesaplamaları bu hafta tamamlıyorum.",
    time: "09:25",
  },
];

/** Ödemelerim & Borçlarım — bkz. OdemelerSection.tsx. */
export interface MukellefBorc {
  [key: string]: string;
  id: string;
  tur: string;
  donem: string;
  tutar: string;
  sonOdemeTarihi: string;
  durum: "Ödenmedi" | "Ödendi";
}

export interface MukellefOdemeGecmisi {
  [key: string]: string;
  id: string;
  tarih: string;
  tur: string;
  tutar: string;
  yontem: string;
}

const DEFAULT_BORCLAR: MukellefBorc[] = [
  { id: "BRC-1001", tur: "KDV", donem: "Kasım 2026", tutar: "₺18.450,00", sonOdemeTarihi: "26.12.2026", durum: "Ödenmedi" },
  { id: "BRC-1002", tur: "Muhtasar ve Prim Hizmet", donem: "Kasım 2026", tutar: "₺9.320,00", sonOdemeTarihi: "26.12.2026", durum: "Ödenmedi" },
  { id: "BRC-0998", tur: "Geçici Vergi", donem: "2026 / 2. Dönem", tutar: "₺28.900,00", sonOdemeTarihi: "17.08.2026", durum: "Ödendi" },
];

const DEFAULT_ODEME_GECMISI: MukellefOdemeGecmisi[] = [
  { id: "ODM-9001", tarih: "17.08.2026", tur: "Geçici Vergi", tutar: "₺28.900,00", yontem: "Banka Havalesi" },
  { id: "ODM-8977", tarih: "26.10.2026", tur: "KDV", tutar: "₺19.780,00", yontem: "Kredi Kartı" },
];

interface ToastMsg {
  id: number;
  message: string;
  tone: "success" | "info" | "destructive";
}

export interface VergiTanimi {
  id: string;
  ad: string;
  kod: string;
  oran: number;
  aktif: boolean;
}

/** Bu mükellef oturumunun vergi tanımları (Tanımlar > Vergiler sayfasından
 * yönetilir, fatura/irsaliye satırlarında KDV'nin yanındaki "Özel Vergi"
 * alanından da seçilebilir/eklenebilir). Örn. bir otel/turizm firması
 * "Konaklama Vergisi %2" gibi kendine özgü bir vergiyi burada bir kez
 * tanımlar; bundan sonra oluşturduğu her faturada hazır seçenek olarak
 * çıkar — her seferinde yeniden girmesi gerekmez.
 *
 * Konaklama Vergisi, GİB kod 9944 altında tek bir sabit orana değil, faturaya
 * göre değişen üç ayrı orana sahiptir: %0 (Diplomatik İstisna), %1 ve %2 —
 * bu yüzden aşağıda üç ayrı seçilebilir tanım olarak yer alır. */
const DEFAULT_VERGI_TANIMLARI: VergiTanimi[] = [
  { id: "v1", ad: "KDV %20", kod: "0015", oran: 20, aktif: true },
  { id: "v2", ad: "KDV %10", kod: "0059", oran: 10, aktif: true },
  { id: "v3", ad: "KDV %1", kod: "9077", oran: 1, aktif: true },
  { id: "v4", ad: "KDV %0 (İstisna)", kod: "9015", oran: 0, aktif: true },
  { id: "v5", ad: "Konaklama Vergisi %0 (Diplomatik İstisna)", kod: "9944", oran: 0, aktif: true },
  { id: "v6", ad: "Konaklama Vergisi %1", kod: "9944", oran: 1, aktif: true },
  { id: "v7", ad: "Konaklama Vergisi %2", kod: "9944", oran: 2, aktif: true },
];

/** Mükellefin fatura oluşturma ekranından e-Fatura gönderebilmesi için
 * seçtiği e-Fatura entegratörü (İsNet, Uyumsoft, Foriba, Mikro — bkz.
 * ENTEGRASYON_OPTIONS) ve bağlantı durumu. Ayarlar > E-Fatura Entegratör
 * Ayarları sayfasından yönetilir; DocumentCreateForm'daki "E-Fatura Gönder"
 * akışı buradaki `saglayici`yı kullanır.
 *
 * Alanlar İsNet'in gerçek InvoiceService SOAP servisinin kimlik doğrulama
 * modelini yansıtır: kullanıcı adı/şifre veya API anahtarı YOKTUR — erişim,
 * `sunucuIp`'nin İsNet tarafında `firmaVkn`'ye karşı güvenlik duvarında
 * beyaz listeye alınmasıyla (IP-VKN eşleştirmesi) sağlanır. `ortam`, test
 * ortamının (IP kısıtlaması yok) mı yoksa canlı ortamın (İsNet'e önceden
 * bildirilmiş IP zorunlu) mı kullanıldığını belirtir — bkz.
 * src/lib/isnet-efatura-servisi.ts. */
export interface EFaturaEntegratorAyari {
  saglayici: string;
  ortam: "test" | "canli";
  sunucuIp: string;
  firmaVkn: string;
  /** Park Entegrasyon (REST API) ve izibiz için: kullanıcı adı + şifre →
   * Bearer accessToken modeli. */
  kullaniciAdi?: string;
  sifre?: string;
  /** Hızlı Teknoloji e-Connect için: ApiKey + şifrelenmiş kullanıcı adı/şifre
   * (UtilEncrypt → Login) modeli. */
  apiKey?: string;
  /** Luca/TÜRMOB e-Fatura API için: TC Kimlik No + şifre → Bearer token +
   * yetkili firma listesi modeli (POST api/Account/Login). */
  tcKimlikNo?: string;
  aktif: boolean;
}
const DEFAULT_EFATURA_ENTEGRATOR: EFaturaEntegratorAyari = {
  saglayici: "İsnet",
  ortam: "test",
  sunucuIp: "",
  firmaVkn: "",
  kullaniciAdi: "",
  sifre: "",
  apiKey: "",
  tcKimlikNo: "",
  aktif: false,
};

/** Mükellef > Bordro > KEP ile Gönderim — bir personelin belirli bir dönem
 * bordrosunun KEP (Kayıtlı Elektronik Posta) ile gönderim durumu. Park
 * KEP-İK ürününün akışını model alır: imzalama → KEP'e iletim → teslim
 * kanıtı (gönderen/alıcı/zaman damgası, SGK denetimlerinde kullanılabilir)
 * → elektronik arşivleme. Yalnızca simülasyondur; gerçek bir KEP sağlayıcısına
 * ağ çağrısı yapılmaz. */
export interface BordroKepKaydi {
  durum: "Gönderilmedi" | "Gönderildi" | "Reddedildi";
  kepAdresi?: string;
  kepIletiNo?: string;
  gonderimTarihi?: string;
}

/** Ayarlar > E-Arşiv Entegrasyonu — İsNet'in e-Arşiv'e özgü SOAP
 * operasyonlarını (SendArchiveInvoiceMail, SendArchiveInvoiceReport,
 * SearchArchiveInvoiceReport, CancelArchiveInvoice) model alan ayrı bir
 * mock entegrasyon. E-Fatura Entegratör Ayarları'ndaki aynı IP-VKN
 * bağlantısını kullanır; burada yalnızca e-Arşiv'e özgü davranışlar
 * (müşteriye otomatik e-posta, gece 00:00'da otomatik GİB raporu) yönetilir.
 * Bkz. src/lib/isnet-earsiv-servisi.ts. */
export interface EArsivAyarlari {
  otomatikMailGonder: boolean;
  sonRaporDurumu:
    | "Hiç Gönderilmedi"
    | "Rapor Hazırlanıyor"
    | "GİB'e Gönderiliyor"
    | "GİB Kabul Etti"
    | "GİB Tarafında Hata Oluştu";
  sonRaporTarihi: string | null;
}
const DEFAULT_EARSIV_AYARLARI: EArsivAyarlari = {
  otomatikMailGonder: false,
  sonRaporDurumu: "Hiç Gönderilmedi",
  sonRaporTarihi: null,
};

/** Ayarlar > E-Fatura Başvurusu — İsNet e-dönüşüm portalının (bkz.
 * edonusum.isnet.net.tr/isnet_portal) başvuru formunu model alan tek seferlik
 * "e-Fatura mükellefiyeti açılışı" formu. `imzaDurumu`, kullanıcının e-imza
 * veya mali mührünün olup olmadığını tutar — "yok" seçildiğinde ayarlar
 * ekranında mali mühür/e-imza edinme teklif kartı gösterilir. Bu, zaten var
 * olan EFaturaEntegratorAyari'nden ayrıdır: o, aktif bir entegratör hesabının
 * (kullanıcı adı/API anahtarı) günlük bağlantı ayarıdır; bu ise GİB'e ilk
 * e-Fatura başvurusunu simüle eden bir defalık formdur. */
export interface EFaturaBasvuru {
  gonderildi: boolean;
  firmaTipi: "Tüzel" | "Şahıs";
  imzaDurumu: "var" | "yok" | null;
}
const DEFAULT_EFATURA_BASVURU: EFaturaBasvuru = {
  gonderildi: false,
  firmaTipi: "Tüzel",
  imzaDurumu: null,
};

/** Ayarlar > E-Ticaret Entegrasyonları'ndaki her pazaryeri/altyapı/ödeme
 * sağlayıcısı (bkz. ETICARET_PLATFORMLARI) için tutulan bağlantı durumu.
 * `alanlar`, o platformun kendi tanımındaki `alanlar` listesine göre
 * (örn. "merchantId", "clientSecret") anahtar-değer olarak saklanır — bu
 * yüzden platforma özel değil, genel Record<string,string> tipindedir. */
export interface EticaretBaglanti {
  bagli: boolean;
  alanlar: Record<string, string>;
  siparisSenkron: boolean;
  stokFiyatSenkron: boolean;
  faturaEslestirme: boolean;
}

const DEFAULT_ETICARET_BAGLANTI: EticaretBaglanti = {
  bagli: false,
  alanlar: {},
  siparisSenkron: false,
  stokFiyatSenkron: false,
  faturaEslestirme: false,
};

function buildDefaultEticaretBaglantilari(): Record<string, EticaretBaglanti> {
  const out: Record<string, EticaretBaglanti> = {};
  for (const p of ETICARET_PLATFORMLARI) out[p.key] = { ...DEFAULT_ETICARET_BAGLANTI, alanlar: {} };
  return out;
}

/** Ayarlar > Kargo Entegrasyonu ve Ayarlar > SMS Ayarları'ndaki her
 * taşıyıcı/sağlayıcı için tutulan basit bağlantı durumu — EticaretBaglanti
 * ile aynı mantık (alanlar, seçilen sağlayıcının kendi KargoAlanTanimi /
 * SmsAlanTanimi listesine göre anahtar-değer olarak saklanır), ancak
 * sipariş/stok/fatura senkron anahtarları olmadığından daha basit bir
 * arayüze sahiptir. */
export interface BasitBaglanti {
  bagli: boolean;
  alanlar: Record<string, string>;
}

const DEFAULT_BASIT_BAGLANTI: BasitBaglanti = { bagli: false, alanlar: {} };

function buildDefaultBaglantilar(keys: string[]): Record<string, BasitBaglanti> {
  const out: Record<string, BasitBaglanti> = {};
  for (const k of keys) out[k] = { ...DEFAULT_BASIT_BAGLANTI, alanlar: {} };
  return out;
}

/** Ayarlar > SMS Ayarları'nın alt bölümündeki, seçilen SMS sağlayıcısı
 * üzerinden hangi otomatik olayların (mock) SMS ile bildirileceğini
 * belirleyen anahtarlar. */
export interface SmsBildirimAyarlari {
  faturaKesildiginde: boolean;
  siparisDurumDegistiginde: boolean;
  odemeHatirlatici: boolean;
}

const DEFAULT_SMS_BILDIRIM: SmsBildirimAyarlari = {
  faturaKesildiginde: false,
  siparisDurumDegistiginde: false,
  odemeHatirlatici: false,
};

/** Sipariş > E-Ticaret Siparişleri ekranındaki tek bir sipariş satırı —
 * Ayarlar > E-Ticaret Entegrasyonları'nda tanımlı bir pazaryeri/altyapıdan
 * (bkz. ETICARET_PLATFORMLARI) "geldiği" varsayılan mock bir sipariş.
 * "Yeni" durumundaki siparişler bildirim zilinde ve dashboard'un sağ
 * panelinde gösterilir; "Seçilenleri Faturaya Dönüştür" ile Giden
 * e-Faturalar listesine (bkz. addDocumentRow) bir satır olarak işlenip
 * "Faturalandı" durumuna geçer. */
export interface EticaretSiparis {
  id: string;
  siparisNo: string;
  /** ETICARET_PLATFORMLARI içindeki bir platformun `key` alanı (örn. "trendyol"). */
  platform: string;
  musteri: string;
  tutar: string;
  tarih: string;
  kalemSayisi: number;
  durum: "Yeni" | "Faturalandı" | "İptal";
}

const DEFAULT_ETICARET_SIPARISLERI: EticaretSiparis[] = [
  { id: "ets-1", siparisNo: "TY-2026-88341", platform: "trendyol", musteri: "Ahmet Yıldız", tutar: "₺1.249,90", tarih: "18.09.2026", kalemSayisi: 2, durum: "Yeni" },
  { id: "ets-2", siparisNo: "HB-2026-40217", platform: "hepsiburada", musteri: "Elif Kara", tutar: "₺389,00", tarih: "19.09.2026", kalemSayisi: 1, durum: "Yeni" },
  { id: "ets-3", siparisNo: "SPY-2026-10982", platform: "shopify", musteri: "Mert Arslan", tutar: "₺2.150,00", tarih: "19.09.2026", kalemSayisi: 3, durum: "Yeni" },
  { id: "ets-4", siparisNo: "TY-2026-88055", platform: "trendyol", musteri: "Zeynep Demir", tutar: "₺640,50", tarih: "17.09.2026", kalemSayisi: 1, durum: "Faturalandı" },
  { id: "ets-5", siparisNo: "IKS-2026-3312", platform: "ikas", musteri: "Burak Şahin", tutar: "₺975,00", tarih: "16.09.2026", kalemSayisi: 2, durum: "İptal" },
];

/** Ayarlar > Market — modül/entegrasyon etkinleştirme durumu (ürün id'sine
 * göre). Daha önce bu yalnızca local state'teydi; Ayarlar sekmeleri
 * değiştirildiğinde (unmount) etkinleştirme durumu sıfırlanıyordu. */
function buildDefaultActivatedModules(): Record<string, boolean> {
  return {};
}

/** Ayarlar > Dışarı Aktarma > Kayıtlı Şablonlar. */
export interface DisaAktarimSablonu {
  id: string;
  ad: string;
  belgeTuru: string;
  format: string;
  olusturmaTarihi: string;
}

const DEFAULT_DISA_AKTARIM_SABLONLARI: DisaAktarimSablonu[] = [
  { id: "s1", ad: "Aylık e-Fatura Dökümü", belgeTuru: "e-Fatura", format: "XML", olusturmaTarihi: "01.09.2026" },
  { id: "s2", ad: "e-Arşiv Mizan Aktarımı", belgeTuru: "e-Arşiv Faturası", format: "Excel", olusturmaTarihi: "15.08.2026" },
];

/** Tanımlar > Yazdırma Şablonları. */
export interface YazdirmaSablonu {
  id: string;
  ad: string;
  modul: string;
  tarih: string;
  alanSayisi: number;
}

const DEFAULT_YAZDIRMA_SABLONLARI: YazdirmaSablonu[] = [
  { id: "s1", ad: "Standart Satış Faturası", modul: "Fatura", tarih: "14.03.2026", alanSayisi: 12 },
  { id: "s2", ad: "Kurumsal Teklif Şablonu", modul: "Teklif", tarih: "02.05.2026", alanSayisi: 9 },
  { id: "s3", ad: "Hızlı İrsaliye Şablonu", modul: "İrsaliye", tarih: "19.06.2026", alanSayisi: 7 },
  { id: "s4", ad: "Perakende Fiş Şablonu", modul: "Fiş", tarih: "30.07.2026", alanSayisi: 6 },
  { id: "s5", ad: "Aylık Cari Ekstre", modul: "Cari Ekstre", tarih: "11.08.2026", alanSayisi: 8 },
  { id: "s6", ad: "Ürün Etiketi (Barkodlu)", modul: "Etiket / Barkod", tarih: "05.09.2026", alanSayisi: 4 },
];

/** Ayarlar > Firma Bilgileri — bkz. FirmaBilgileriTab. Daha önce bu ekran
 * yalnızca local state'te tutuluyor, "kaydedildi" diyip kaybediliyordu;
 * artık burada saklanır ki sekme değişince/geri dönünce veri kaybolmasın. */
export interface FirmaAdresi {
  id: string;
  baslik: string;
  detay: string;
}

export interface FirmaBilgileriData {
  unvan: string;
  vergiNo: string;
  vergiDairesi: string;
  mersisNo: string;
  sicilNo: string;
  kurulusTarihi: string;
  telefon: string;
  eposta: string;
  website: string;
  bankaHesap: string;
  adresler: FirmaAdresi[];
  instagram: string;
  linkedin: string;
  facebook: string;
  x: string;
}

const DEFAULT_FIRMA_BILGILERI: FirmaBilgileriData = {
  unvan: "Örnek İşletme Ltd. Şti.",
  vergiNo: "1234567890",
  vergiDairesi: "Kadıköy Vergi Dairesi",
  mersisNo: "0123456789000010",
  sicilNo: "İST-482910",
  kurulusTarihi: "2018-04-12",
  telefon: "0216 555 12 34",
  eposta: "info@ornekisletme.com",
  website: "www.ornekisletme.com",
  bankaHesap: "Garanti BBVA — TR12 0006 2000 0000 0012 3456 78\nİş Bankası — TR34 0006 4000 0000 0098 7654 32",
  adresler: [{ id: "a1", baslik: "Merkez Ofis", detay: "Caferağa Mah. Moda Cd. No:14, Kadıköy / İstanbul" }],
  instagram: "instagram.com/ornekisletme",
  linkedin: "linkedin.com/company/ornekisletme",
  facebook: "",
  x: "",
};

/** Ayarlar > Genel Ayarlar — bkz. GenelAyarlar bileşeni. Aynı şekilde bu
 * ~25 alanlık form da daha önce hiçbir yere kaydedilmiyordu. */
export interface DovizKuru {
  id: string;
  birim: string;
  /** Faturalarda varsayılan olarak kullanılan kur (TCMB'de döviz alış), 1 birim için */
  kur: string;
  tarih: string;
  /** TCMB döviz satış kuru (1 birim için), TCMB'den geldiyse */
  satis?: string;
  kaynak?: "TCMB" | "Manuel";
}

export interface GenelAyarlarData {
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  dil: string;
  saatDilimi: string;
  paraBirimi: string;
  stokTakibi: boolean;
  negatifStok: boolean;
  kritikUyari: boolean;
  kritikEsik: string;
  barkodGoster: boolean;
  uretimAktif: boolean;
  receteKullan: boolean;
  uretimOtoNo: boolean;
  rezervAktif: boolean;
  rezervSuresi: string;
  rezervOtoIptal: boolean;
  maliyetYontemi: string;
  lotTakibi: boolean;
  sktTakibi: boolean;
  kurlar: DovizKuru[];
  otoKurGuncelle: boolean;
  destekAktif: boolean;
  widgetRenk: string;
  mesaiDisiMesaj: boolean;
  erisimIzinleri: Record<string, boolean>;
  varsayilanKdv: string;
  giderKategoriZorunlu: boolean;
  otoMuhasebeFisi: boolean;
  logoName: string | null;
  /** Küçültülmüş logo (data URL) — teklif/fatura çıktılarında kullanılır. */
  logoDataUrl?: string | null;
  /** WhatsApp tıkla-gönder ayarları (bkz. src/lib/whatsapp.ts) */
  whatsapp?: WhatsAppAyarlari;
  bakimModu: boolean;
  tarihFormati: string;
  maliMusavirGonderim: boolean;
  gonderimSikligi: string;
  maliMusavirEposta: string;
}

const DEFAULT_GENEL_AYARLAR: GenelAyarlarData = {
  contactName: "Arif Akgün",
  // Not: demo varsayılanı kasıtlı olarak gerçek bir e-posta adresi DEĞİL —
  // önceki sürümde burada geliştiricinin gerçek kişisel e-postası
  // sabitlenmişti; mock veri her zaman kurgusal olmalı.
  contactEmail: "arif@ornekisletme.com",
  contactPhone: "0532 000 00 00",
  dil: "Türkçe",
  saatDilimi: "(GMT+03:00) İstanbul",
  paraBirimi: "TRY (₺)",
  stokTakibi: true,
  negatifStok: false,
  kritikUyari: true,
  kritikEsik: "10",
  barkodGoster: true,
  uretimAktif: false,
  receteKullan: false,
  uretimOtoNo: true,
  rezervAktif: true,
  rezervSuresi: "3",
  rezervOtoIptal: true,
  maliyetYontemi: "Ağırlıklı Ortalama",
  lotTakibi: false,
  sktTakibi: false,
  kurlar: [
    { id: "k1", birim: "USD", kur: "34,18", tarih: "22.09.2026" },
    { id: "k2", birim: "EUR", kur: "37,42", tarih: "22.09.2026" },
    { id: "k3", birim: "GBP", kur: "43,60", tarih: "22.09.2026" },
  ],
  otoKurGuncelle: true,
  destekAktif: true,
  widgetRenk: "#1E40AF",
  mesaiDisiMesaj: true,
  erisimIzinleri: {
    "Yönetici:Finansal Veriler": true,
    "Yönetici:Stok Verileri": true,
    "Yönetici:Müşteri Verileri": true,
    "Yönetici:Raporlar": true,
    "Muhasebeci:Finansal Veriler": true,
    "Muhasebeci:Stok Verileri": true,
    "Muhasebeci:Müşteri Verileri": true,
    "Muhasebeci:Raporlar": true,
    "Personel:Finansal Veriler": false,
    "Personel:Stok Verileri": true,
    "Personel:Müşteri Verileri": false,
    "Personel:Raporlar": false,
  },
  varsayilanKdv: "%20",
  giderKategoriZorunlu: false,
  otoMuhasebeFisi: true,
  logoName: null,
  bakimModu: false,
  tarihFormati: "gg.aa.yyyy",
  maliMusavirGonderim: false,
  gonderimSikligi: "Aylık",
  maliMusavirEposta: "",
};

export interface MukellefStoreValue {
  destekTicketleri: DestekTicket[];
  updateTicketStatus: (id: string, status: string) => void;
  /** Yeni destek talebi oluşturur ve oluşturulan talebin numarasını döner —
   * çağıran taraf (DestekSection) bu numarayla ilk mesajı mesaj dizisine
   * ekleyip talebi otomatik seçili hale getirir. */
  createTicket: (subject: string, priority: string, category?: string) => string;

  /** false: gerçek müşteri hesabı — demo içerik yok, veriler kaydedilir.
   * true: yönetici önizlemesi — demo içerik gösterilir, hiçbir şey kaydedilmez. */
  demo: boolean;
  ozelVeriler: Record<string, unknown>;
  /** İçerik sıfırlanırken bekleyen otomatik kaydı iptal eder ve kaydı durdurur;
   * dönen fonksiyon kaydı yeniden başlatır (sıfırlama başarısız olursa). */
  kaydiDurdur: () => () => void;
  /** `guncelle` önceki değeri (yoksa undefined) alır, yeni değeri döner. */
  setOzelVeri: (anahtar: string, guncelle: (onceki: unknown) => unknown) => void;
  /** Kullanıcının cari kartları (demo'da örnek cariler) */
  cariler: CariSecenek[];
  reminders: Reminder[];
  addReminder: (input: Omit<Reminder, "id" | "tamamlandi" | "olusturmaTarihi">) => void;
  updateReminder: (id: string, patch: Partial<Omit<Reminder, "id">>) => void;
  removeReminder: (id: string) => void;
  tamamlaReminder: (id: string, tamamlandi?: boolean) => void;
  erteleReminder: (ids: string[], ms: number) => void;

  documentRows: Record<string, Record<string, string>[]>;
  getDocumentRows: (moduleKey: string) => Record<string, string>[];
  addDocumentRow: (moduleKey: string, row: Record<string, string>) => void;
  deleteDocumentRow: (moduleKey: string, rowId: string) => void;
  /** In-place field patch for a single documentRows row — e.g. Gelen
   * e-Faturalar'da "Kabul Et/Reddet" sonrası kabul durumunu işaretlemek
   * için kullanılır. updateExtraRow ile aynı mantık, documentRows üzerinde. */
  updateDocumentRow: (moduleKey: string, rowId: string, patch: Record<string, string>) => void;

  /** Generic cross-navigation list store for sections that don't have a
   * dedicated document-module config (Kullanıcı, Personel, Bayilik Başvuru).
   * Caller supplies the seed rows each time since these lists aren't backed
   * by a shared module registry like documentRows is. */
  extraRows: Record<string, Record<string, string>[]>;
  getExtraRows: (key: string, seedRows: Record<string, string>[]) => Record<string, string>[];
  addExtraRow: (key: string, row: Record<string, string>, seedRows: Record<string, string>[]) => void;
  /** Çok sayıda satırı tek seferde ekler (İçeri Aktarma) — günlüğe tek kayıt düşer. */
  addExtraRowsToplu: (key: string, rows: Record<string, string>[], seedRows: Record<string, string>[], aciklama?: string) => void;
  /** `sessiz`: "Kayıt silindi" bildirimi gösterilmez (arka plandaki düzeltmeler için). */
  deleteExtraRow: (key: string, rowId: string, seedRows: Record<string, string>[], sessiz?: boolean) => void;
  /** In-place field patch for a single extraRows row (e.g. cart-style +/-
   * quantity adjusters) — unlike delete+add this doesn't reorder the list
   * or fire a "kayıt silindi" toast. */
  updateExtraRow: (
    key: string,
    rowId: string,
    patch: Record<string, string>,
    seedRows: Record<string, string>[],
  ) => void;

  /** Kontör bakiyeleri (market-catalog.ts'teki kontör ürün id'sine göre,
   * örn. "efatura-kontor" / "sms-kontor") — Market sayfasından veya E-Belge
   * Kontör Satın Al sayfasından yapılan (mock) kredi kartı ödemesi
   * tamamlandığında artırılır. Bu bakiye yalnızca bu mükellef oturumu
   * içindir (diğer mükelleflerle paylaşılmaz); paylaşılan katalog/fiyat
   * verisi market-catalog.ts'te ayrı olarak tutulur. */
  kontorBalances: Record<string, number>;
  getKontorBalance: (productId: string) => number;
  addKontorBalance: (productId: string, miktar: number, label: string) => void;

  /** Bu mükellefe özel vergi tanımları — bkz. VergiTanimi yorumu. */
  vergiTanimlari: VergiTanimi[];
  addVergiTanimi: (tanim: VergiTanimi) => void;
  updateVergiTanimi: (id: string, patch: Partial<Omit<VergiTanimi, "id">>) => void;
  deleteVergiTanimi: (id: string) => void;

  eFaturaEntegrator: EFaturaEntegratorAyari;
  setEFaturaEntegrator: (patch: Partial<EFaturaEntegratorAyari>) => void;

  /** bkz. EFaturaBasvuru yorumu. */
  eFaturaBasvuru: EFaturaBasvuru;
  setEFaturaBasvuru: (patch: Partial<EFaturaBasvuru>) => void;

  /** bkz. EArsivAyarlari yorumu. */
  eArsivAyarlari: EArsivAyarlari;
  setEArsivAyarlari: (patch: Partial<EArsivAyarlari>) => void;

  /** Ayarlar > E-Ticaret Entegrasyonları — platform anahtarına (örn.
   * "trendyol", "hepsiburada") göre bağlantı durumu. */
  eticaretBaglantilari: Record<string, EticaretBaglanti>;
  setEticaretBaglanti: (platformKey: string, patch: Partial<EticaretBaglanti>) => void;

  /** Sipariş > E-Ticaret Siparişleri — bkz. EticaretSiparis yorumu. */
  eticaretSiparisleri: EticaretSiparis[];
  updateEticaretSiparisDurum: (id: string, durum: EticaretSiparis["durum"]) => void;

  /** Ayarlar > Kargo Entegrasyonu — taşıyıcı anahtarına (örn. "aras-kargo",
   * "yurtici-kargo") göre bağlantı durumu; bkz. KARGO_FIRMALARI. */
  kargoBaglantilari: Record<string, BasitBaglanti>;
  setKargoBaglanti: (firmaKey: string, patch: Partial<BasitBaglanti>) => void;
  /** Sipariş/irsaliye oluştururken önerilen "varsayılan" taşıyıcı — yalnızca
   * bağlı (bagli:true) bir taşıyıcı seçilebilir. */
  defaultKargoFirmasi: string | null;
  setDefaultKargoFirmasi: (firmaKey: string | null) => void;

  /** Sipariş > E-Ticaret Siparişleri'nde platform bazlı kargo eşlemesi
   * (örn. "trendyol" -> "dhl-express", "hepsiburada" -> "hepsijet") —
   * hangi pazaryerinden gelen siparişin hangi taşıyıcı ile kargolanacağını
   * belirler. "Kargo Barkodu Yazdır" bu eşlemeye göre çalışır; yalnızca
   * bağlı (bagli:true) bir taşıyıcıya eşlenmesi anlamlıdır ancak burada
   * doğrulama yapılmaz — bağlantı kontrolü kullanım anında (EticaretSiparisleri.tsx) yapılır. */
  platformKargoEslemeleri: Record<string, string>;
  setPlatformKargoEslemesi: (platformKey: string, kargoFirmaKey: string | null) => void;

  /** Ayarlar > SMS Ayarları — sağlayıcı anahtarına (örn. "netgsm") göre
   * bağlantı durumu; bkz. SMS_SAGLAYICILARI. */
  smsBaglantilari: Record<string, BasitBaglanti>;
  setSmsBaglanti: (saglayiciKey: string, patch: Partial<BasitBaglanti>) => void;
  defaultSmsSaglayici: string | null;
  setDefaultSmsSaglayici: (saglayiciKey: string | null) => void;
  smsBildirimAyarlari: SmsBildirimAyarlari;
  setSmsBildirimAyarlari: (patch: Partial<SmsBildirimAyarlari>) => void;

  /** Ayarlar > Firma Bilgileri — bkz. FirmaBilgileriData yorumu. */
  firmaBilgileri: FirmaBilgileriData;
  setFirmaBilgileri: (patch: Partial<FirmaBilgileriData>) => void;

  /** Ayarlar > Genel Ayarlar — bkz. GenelAyarlarData yorumu. */
  genelAyarlar: GenelAyarlarData;
  setGenelAyarlar: (patch: Partial<GenelAyarlarData>) => void;

  /** Ayarlar > Market — modül/entegrasyon etkinleştirme durumu. */
  activatedModules: Record<string, boolean>;
  toggleActivatedModule: (productId: string) => void;

  /** Ayarlar > Dışarı Aktarma > Kayıtlı Şablonlar. */
  disaAktarimSablonlari: DisaAktarimSablonu[];
  addDisaAktarimSablonu: (sablon: DisaAktarimSablonu) => void;
  deleteDisaAktarimSablonu: (id: string) => void;

  /** Tanımlar > Yazdırma Şablonları. */
  yazdirmaSablonlari: YazdirmaSablonu[];
  addYazdirmaSablonu: (sablon: YazdirmaSablonu) => void;
  deleteYazdirmaSablonu: (id: string) => void;

  /** Bordro > KEP ile Gönderim — `${personelId}__${donem}` anahtarına göre
   * KEP gönderim/teslim kaydı. bkz. BordroKepKaydi yorumu. */
  bordroKepKayitlari: Record<string, BordroKepKaydi>;
  kepIleGonder: (entries: { key: string; kepAdresi: string }[]) => void;

  /** Belgelerim > Yüklediklerim — bkz. BelgelerimSection.tsx. */
  belgelerYuklenen: Record<string, string>[];
  uploadDocument: (filename: string, type: string) => void;

  /** Danışmanım — bkz. DanismanimSection.tsx. */
  mesajlar: MukellefMesaj[];
  sendMessage: (text: string) => void;

  /** Ödemelerim & Borçlarım — bkz. OdemelerSection.tsx. */
  borclar: MukellefBorc[];
  odemeGecmisi: MukellefOdemeGecmisi[];
  payDebt: (id: string) => void;

  pushToast: (message: string, tone?: ToastMsg["tone"]) => void;
}

const TEMIZ_FIRMA_BILGILERI: FirmaBilgileriData = {
  unvan: "",
  vergiNo: "",
  vergiDairesi: "",
  mersisNo: "",
  sicilNo: "",
  kurulusTarihi: "",
  telefon: "",
  eposta: "",
  website: "",
  bankaHesap: "",
  adresler: [],
  instagram: "",
  linkedin: "",
  facebook: "",
  x: "",
};

function temizFirmaBilgileri(on: FirmaOnBilgi | null): FirmaBilgileriData {
  return on
    ? { ...TEMIZ_FIRMA_BILGILERI, unvan: on.unvan, vergiNo: on.vergiNo, vergiDairesi: on.vergiDairesi, telefon: on.telefon, eposta: on.eposta }
    : TEMIZ_FIRMA_BILGILERI;
}

function temizGenelAyarlar(on: FirmaOnBilgi | null): GenelAyarlarData {
  return {
    ...DEFAULT_GENEL_AYARLAR,
    contactName: on?.unvan ?? "",
    contactEmail: on?.eposta ?? "",
    contactPhone: on?.telefon ?? "",
    kurlar: [],
    maliMusavirEposta: "",
  };
}

const MukellefStoreContext = createContext<MukellefStoreValue | null>(null);

export function useMukellefStore() {
  return useContext(MukellefStoreContext);
}

/**
 * useState gibi çalışır ama değer hesabın panel verisiyle birlikte kaydedilir.
 * Demo (yönetici önizlemesi) modunda `demoVarsayilan`, temiz hesapta
 * `temizVarsayilan` ile başlar.
 */
export function useKaliciDurum<T>(
  anahtar: string,
  demoVarsayilan: T,
  temizVarsayilan: T,
): [T, (deger: T | ((onceki: T) => T)) => void] {
  const ctx = useContext(MukellefStoreContext);
  const [yerel, setYerel] = useState<T>(demoVarsayilan);
  const varsayilan = ctx?.demo === false ? temizVarsayilan : demoVarsayilan;
  const deger = ctx ? (anahtar in ctx.ozelVeriler ? (ctx.ozelVeriler[anahtar] as T) : varsayilan) : yerel;
  const setOzelVeri = ctx?.setOzelVeri;
  const ayarla = useCallback(
    (yeni: T | ((onceki: T) => T)) => {
      if (!setOzelVeri) {
        setYerel(yeni);
        return;
      }
      setOzelVeri(anahtar, (onceki) => {
        const o = (onceki === undefined ? varsayilan : onceki) as T;
        return typeof yeni === "function" ? (yeni as (x: T) => T)(o) : yeni;
      });
    },
    [anahtar, setOzelVeri, varsayilan],
  );
  return [deger, ayarla];
}

/** true: demo içerik gösterilsin (yönetici önizlemesi ya da store dışı kullanım);
 * false: gerçek müşteri hesabı — demo satırlar gösterilmez. */
export function useDemoIcerik() {
  return useContext(MukellefStoreContext)?.demo ?? true;
}

/** Veritabanına kaydedilen panel verisi (bkz. src/lib/panel-veri-store.ts). */
export interface MukellefKaliciVeri {
  reminders: Reminder[];
  documentRows: Record<string, Record<string, string>[]>;
  extraRows: Record<string, Record<string, string>[]>;
  kontorBalances: Record<string, number>;
  vergiTanimlari: VergiTanimi[];
  eFaturaEntegrator: EFaturaEntegratorAyari;
  eFaturaBasvuru: EFaturaBasvuru;
  eArsivAyarlari: EArsivAyarlari;
  eticaretBaglantilari: Record<string, EticaretBaglanti>;
  eticaretSiparisleri: EticaretSiparis[];
  kargoBaglantilari: Record<string, BasitBaglanti>;
  defaultKargoFirmasi: string | null;
  platformKargoEslemeleri: Record<string, string>;
  firmaBilgileri: FirmaBilgileriData;
  genelAyarlar: GenelAyarlarData;
  activatedModules: Record<string, boolean>;
  disaAktarimSablonlari: DisaAktarimSablonu[];
  yazdirmaSablonlari: YazdirmaSablonu[];
  bordroKepKayitlari: Record<string, BordroKepKaydi>;
  smsBaglantilari: Record<string, BasitBaglanti>;
  defaultSmsSaglayici: string | null;
  smsBildirimAyarlari: SmsBildirimAyarlari;
  belgelerYuklenen: Record<string, string>[];
  mesajlar: MukellefMesaj[];
  borclar: MukellefBorc[];
  odemeGecmisi: MukellefOdemeGecmisi[];
  /** Tanımlar ekranları gibi bileşenlerin kendi listeleri (bkz. useKaliciDurum) */
  ozelVeriler: Record<string, unknown>;
}

/** Yeni (temiz) hesabın firma bilgilerini kayıt formundaki bilgilerle doldurmak için */
export interface FirmaOnBilgi {
  unvan: string;
  vergiNo: string;
  vergiDairesi: string;
  telefon: string;
  eposta: string;
}

const KAYIT_GECIKMESI_MS = 1500;

export function MukellefStoreProvider({
  children,
  gercekDestekTicketleri,
  demo = true,
  kayitliVeri = null,
  firmaOnBilgi = null,
}: {
  children: React.ReactNode;
  demo?: boolean;
  /** Daha önce kaydedilmiş veri ve sürüm numarası (çok sekmeli çakışma kontrolü için) */
  kayitliVeri?: { veri: Partial<MukellefKaliciVeri>; surum: number } | null;
  firmaOnBilgi?: FirmaOnBilgi | null;
  /** Veritabanındaki gerçek destek talepleri (bkz. src/app/mukellef/layout.tsx).
   * Verilirse demo talepler yerine bunlar kullanılır; sayfa yenilendikçe
   * (ör. talep oluşturma / yanıt sonrası) güncel liste buraya tekrar gelir. */
  gercekDestekTicketleri?: DestekTicket[];
}) {
  const [destekTicketleri, setDestekTicketleri] = useState<DestekTicket[]>(
    gercekDestekTicketleri ?? initialDestekTicketleri,
  );
  const [destekKaynak, setDestekKaynak] = useState(gercekDestekTicketleri);
  if (gercekDestekTicketleri !== destekKaynak) {
    setDestekKaynak(gercekDestekTicketleri);
    if (gercekDestekTicketleri) setDestekTicketleri(gercekDestekTicketleri);
  }
  const [reminders, setReminders] = useState<Reminder[]>(() => {
    const kayitli = kayitliVeri?.veri?.reminders;
    return Array.isArray(kayitli) ? kayitli : demo ? demoHatirlaticilar() : [];
  });
  const [documentRows, setDocumentRows] = useState<Record<string, Record<string, string>[]>>(() => kayitliVeri?.veri?.documentRows ?? {});
  const [extraRows, setExtraRows] = useState<Record<string, Record<string, string>[]>>(() => kayitliVeri?.veri?.extraRows ?? {});
  const [kontorBalances, setKontorBalances] = useState<Record<string, number>>(() => kayitliVeri?.veri?.kontorBalances ?? {});
  const [vergiTanimlari, setVergiTanimlari] = useState<VergiTanimi[]>(() => kayitliVeri?.veri?.vergiTanimlari ?? DEFAULT_VERGI_TANIMLARI);
  const [eFaturaEntegrator, setEFaturaEntegratorState] = useState<EFaturaEntegratorAyari>(() => ({ ...DEFAULT_EFATURA_ENTEGRATOR, ...kayitliVeri?.veri?.eFaturaEntegrator }));
  const [eFaturaBasvuru, setEFaturaBasvuruState] = useState<EFaturaBasvuru>(() => ({ ...DEFAULT_EFATURA_BASVURU, ...kayitliVeri?.veri?.eFaturaBasvuru }));
  const [eArsivAyarlari, setEArsivAyarlariState] = useState<EArsivAyarlari>(() => ({ ...DEFAULT_EARSIV_AYARLARI, ...kayitliVeri?.veri?.eArsivAyarlari }));
  const [eticaretBaglantilari, setEticaretBaglantilariState] = useState<Record<string, EticaretBaglanti>>(() => ({
    ...buildDefaultEticaretBaglantilari(),
    ...kayitliVeri?.veri?.eticaretBaglantilari,
  }));
  const [eticaretSiparisleri, setEticaretSiparisleri] = useState<EticaretSiparis[]>(() => kayitliVeri?.veri?.eticaretSiparisleri ?? (demo ? DEFAULT_ETICARET_SIPARISLERI : []));
  const [kargoBaglantilari, setKargoBaglantilariState] = useState<Record<string, BasitBaglanti>>(() => ({
    ...buildDefaultBaglantilar(KARGO_FIRMALARI.map((f) => f.key)),
    ...kayitliVeri?.veri?.kargoBaglantilari,
  }));
  const [defaultKargoFirmasi, setDefaultKargoFirmasi] = useState<string | null>(() => kayitliVeri?.veri?.defaultKargoFirmasi ?? null);
  const [platformKargoEslemeleri, setPlatformKargoEslemeleriState] = useState<Record<string, string>>(() => kayitliVeri?.veri?.platformKargoEslemeleri ?? {});
  const [firmaBilgileri, setFirmaBilgileriState] = useState<FirmaBilgileriData>(() =>
    kayitliVeri?.veri?.firmaBilgileri ? { ...TEMIZ_FIRMA_BILGILERI, ...kayitliVeri?.veri.firmaBilgileri } : demo ? DEFAULT_FIRMA_BILGILERI : temizFirmaBilgileri(firmaOnBilgi),
  );
  const [genelAyarlar, setGenelAyarlarState] = useState<GenelAyarlarData>(() =>
    kayitliVeri?.veri?.genelAyarlar ? { ...DEFAULT_GENEL_AYARLAR, ...kayitliVeri?.veri.genelAyarlar } : demo ? DEFAULT_GENEL_AYARLAR : temizGenelAyarlar(firmaOnBilgi),
  );
  const [activatedModules, setActivatedModules] = useState<Record<string, boolean>>(() => kayitliVeri?.veri?.activatedModules ?? buildDefaultActivatedModules());
  const [disaAktarimSablonlari, setDisaAktarimSablonlari] = useState<DisaAktarimSablonu[]>(() => kayitliVeri?.veri?.disaAktarimSablonlari ?? (demo ? DEFAULT_DISA_AKTARIM_SABLONLARI : []));
  const [yazdirmaSablonlari, setYazdirmaSablonlari] = useState<YazdirmaSablonu[]>(() => kayitliVeri?.veri?.yazdirmaSablonlari ?? (demo ? DEFAULT_YAZDIRMA_SABLONLARI : []));
  const [bordroKepKayitlari, setBordroKepKayitlari] = useState<Record<string, BordroKepKaydi>>(() => kayitliVeri?.veri?.bordroKepKayitlari ?? {});
  const [smsBaglantilari, setSmsBaglantilariState] = useState<Record<string, BasitBaglanti>>(() => ({
    ...buildDefaultBaglantilar(SMS_SAGLAYICILARI.map((s) => s.key)),
    ...kayitliVeri?.veri?.smsBaglantilari,
  }));
  const [defaultSmsSaglayici, setDefaultSmsSaglayici] = useState<string | null>(() => kayitliVeri?.veri?.defaultSmsSaglayici ?? null);
  const [smsBildirimAyarlari, setSmsBildirimAyarlariState] = useState<SmsBildirimAyarlari>(() => ({ ...DEFAULT_SMS_BILDIRIM, ...kayitliVeri?.veri?.smsBildirimAyarlari }));

  const [ozelVeriler, setOzelVeriler] = useState<Record<string, unknown>>(() => kayitliVeri?.veri?.ozelVeriler ?? {});
  const setOzelVeri = useCallback((anahtar: string, guncelle: (onceki: unknown) => unknown) => {
    setOzelVeriler((prev) => ({ ...prev, [anahtar]: guncelle(prev[anahtar]) }));
  }, []);
  const [belgelerYuklenen, setBelgelerYuklenen] = useState<Record<string, string>[]>(() => kayitliVeri?.veri?.belgelerYuklenen ?? []);
  const [mesajlar, setMesajlar] = useState<MukellefMesaj[]>(() => kayitliVeri?.veri?.mesajlar ?? (demo ? DEFAULT_MESAJLAR : []));
  const danismanTypingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [borclar, setBorclar] = useState<MukellefBorc[]>(() => kayitliVeri?.veri?.borclar ?? (demo ? DEFAULT_BORCLAR : []));
  const [odemeGecmisi, setOdemeGecmisi] = useState<MukellefOdemeGecmisi[]>(() => kayitliVeri?.veri?.odemeGecmisi ?? (demo ? DEFAULT_ODEME_GECMISI : []));

  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const toastId = useRef(0);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const pushToast = useCallback<MukellefStoreValue["pushToast"]>(
    (message, tone = "success") => {
      const id = ++toastId.current;
      setToasts((prev) => [...prev, { id, message, tone }]);
      const timer = setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
        timers.current.delete(id);
      }, 3800);
      timers.current.set(id, timer);
    },
    [],
  );

  const updateTicketStatus = useCallback<MukellefStoreValue["updateTicketStatus"]>(
    (id, status) => {
      setDestekTicketleri((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status } : t)),
      );
      pushToast(`${id} durumu "${status}" olarak güncellendi.`, "info");
    },
    [pushToast],
  );

  const createTicket = useCallback<MukellefStoreValue["createTicket"]>(
    (subject, priority, category) => {
      const id = `MDST-${100 + Math.floor(Math.random() * 900)}`;
      const olusturmaTarihi = new Date().toLocaleDateString("tr-TR");
      setDestekTicketleri((prev) => [
        {
          id,
          subject,
          priority,
          status: "Açık",
          Kategori: category?.trim() || "Diğer",
          "Oluşturma Tarihi": olusturmaTarihi,
        },
        ...prev,
      ]);
      pushToast("Destek talebiniz oluşturuldu.", "success");
      return id;
    },
    [pushToast],
  );

  const addReminder = useCallback<MukellefStoreValue["addReminder"]>(
    (input) => {
      setReminders((prev) => [
        ...prev,
        {
          ...input,
          id: `reminder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          tamamlandi: false,
          olusturmaTarihi: new Date().toISOString(),
        },
      ]);
      pushToast("Hatırlatıcı oluşturuldu ve takvime işlendi.", "success");
    },
    [pushToast],
  );

  const updateReminder = useCallback<MukellefStoreValue["updateReminder"]>((id, patch) => {
    setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }, []);

  const tamamlaReminder = useCallback<MukellefStoreValue["tamamlaReminder"]>(
    (id, tamamlandi = true) => {
      setReminders((prev) =>
        prev.map((r) =>
          r.id === id
            ? { ...r, tamamlandi, tamamlanmaTarihi: tamamlandi ? new Date().toISOString() : undefined }
            : r,
        ),
      );
      pushToast(tamamlandi ? "Hatırlatıcı tamamlandı." : "Hatırlatıcı yeniden açıldı.", "success");
    },
    [pushToast],
  );

  const erteleReminder = useCallback<MukellefStoreValue["erteleReminder"]>((ids, ms) => {
    const bitis = Date.now() + ms;
    const set = new Set(ids);
    setReminders((prev) => prev.map((r) => (set.has(r.id) ? { ...r, erteleBitis: bitis } : r)));
  }, []);

  const removeReminder = useCallback<MukellefStoreValue["removeReminder"]>(
    (id) => {
      setReminders((prev) => prev.filter((r) => r.id !== id));
      pushToast("Hatırlatıcı kaldırıldı.", "success");
    },
    [pushToast],
  );


  const getDocumentRows = useCallback<MukellefStoreValue["getDocumentRows"]>(
    (moduleKey) => {
      if (documentRows[moduleKey]) return documentRows[moduleKey];
      const mod = DOCUMENT_MODULES[moduleKey];
      return demo && mod ? buildDocRows(mod.key, mod.listColumns) : [];
    },
    [documentRows, demo],
  );

  const addDocumentRow = useCallback<MukellefStoreValue["addDocumentRow"]>(
    (moduleKey, row) => {
      setDocumentRows((prev) => {
        const mod = DOCUMENT_MODULES[moduleKey];
        const existing = prev[moduleKey] ?? (demo && mod ? buildDocRows(mod.key, mod.listColumns) : []);
        return { ...prev, [moduleKey]: [row, ...existing] };
      });
      if (!demo) islemKaydet({ modul: modulAdi(moduleKey), islem: "Kayıt Oluşturuldu", islemId: row.__rowId, aciklama: kayitEtiketi(row) });
    },
    [demo],
  );

  const deleteDocumentRow = useCallback<MukellefStoreValue["deleteDocumentRow"]>(
    (moduleKey, rowId) => {
      setDocumentRows((prev) => {
        const mod = DOCUMENT_MODULES[moduleKey];
        const existing = prev[moduleKey] ?? (demo && mod ? buildDocRows(mod.key, mod.listColumns) : []);
        return { ...prev, [moduleKey]: existing.filter((r) => r.__rowId !== rowId) };
      });
      pushToast("Kayıt silindi.", "info");
      if (!demo) {
        const eski = documentRows[moduleKey]?.find((r) => r.__rowId === rowId);
        islemKaydet({ modul: modulAdi(moduleKey), islem: "Kayıt Silindi", islemId: rowId, aciklama: kayitEtiketi(eski) });
      }
    },
    [pushToast, demo, documentRows],
  );

  const updateDocumentRow = useCallback<MukellefStoreValue["updateDocumentRow"]>(
    (moduleKey, rowId, patch) => {
      setDocumentRows((prev) => {
        const mod = DOCUMENT_MODULES[moduleKey];
        const existing = prev[moduleKey] ?? (demo && mod ? buildDocRows(mod.key, mod.listColumns) : []);
        return { ...prev, [moduleKey]: existing.map((r) => (r.__rowId === rowId ? { ...r, ...patch } : r)) };
      });
      if (!demo) {
        const eski = documentRows[moduleKey]?.find((r) => r.__rowId === rowId);
        islemKaydet({
          modul: modulAdi(moduleKey),
          islem: "Kayıt Güncellendi",
          islemId: rowId,
          aciklama: kayitEtiketi({ ...eski, ...patch }),
        });
      }
    },
    [demo, documentRows],
  );

  const getExtraRows = useCallback<MukellefStoreValue["getExtraRows"]>(
    (key, seedRows) => extraRows[key] ?? (demo || REFERANS_LISTELERI.has(key) ? seedRows : []),
    [extraRows, demo],
  );

  const addExtraRow = useCallback<MukellefStoreValue["addExtraRow"]>(
    (key, row, seedRows) => {
      setExtraRows((prev) => {
        const existing = prev[key] ?? (demo || REFERANS_LISTELERI.has(key) ? seedRows : []);
        return { ...prev, [key]: [row, ...existing] };
      });
      if (!demo) islemKaydet({ modul: modulAdi(key), islem: "Kayıt Oluşturuldu", islemId: row.__rowId, aciklama: kayitEtiketi(row) });
    },
    [demo],
  );

  const addExtraRowsToplu = useCallback<MukellefStoreValue["addExtraRowsToplu"]>(
    (key, rows, seedRows, aciklama) => {
      if (rows.length === 0) return;
      setExtraRows((prev) => {
        const existing = prev[key] ?? (demo || REFERANS_LISTELERI.has(key) ? seedRows : []);
        return { ...prev, [key]: [...rows, ...existing] };
      });
      if (!demo) {
        islemKaydet({
          modul: modulAdi(key),
          islem: "İçeri Aktarıldı",
          islemId: `toplu-${Date.now()}`,
          aciklama: aciklama ?? `${rows.length} kayıt içeri aktarıldı`,
        });
      }
    },
    [demo],
  );

  const deleteExtraRow = useCallback<MukellefStoreValue["deleteExtraRow"]>(
    (key, rowId, seedRows, sessiz) => {
      setExtraRows((prev) => {
        const existing = prev[key] ?? (demo || REFERANS_LISTELERI.has(key) ? seedRows : []);
        return { ...prev, [key]: existing.filter((r) => r.__rowId !== rowId) };
      });
      if (!sessiz) pushToast("Kayıt silindi.", "info");
      if (!demo) {
        const eski = extraRows[key]?.find((r) => r.__rowId === rowId);
        islemKaydet({ modul: modulAdi(key), islem: "Kayıt Silindi", islemId: rowId, aciklama: kayitEtiketi(eski) });
      }
    },
    [pushToast, demo, extraRows],
  );

  const updateExtraRow = useCallback<MukellefStoreValue["updateExtraRow"]>(
    (key, rowId, patch, seedRows) => {
      setExtraRows((prev) => {
        const existing = prev[key] ?? (demo || REFERANS_LISTELERI.has(key) ? seedRows : []);
        return {
          ...prev,
          [key]: existing.map((r) => (r.__rowId === rowId ? { ...r, ...patch } : r)),
        };
      });
      if (!demo) {
        const eski = extraRows[key]?.find((r) => r.__rowId === rowId);
        islemKaydet({ modul: modulAdi(key), islem: "Kayıt Güncellendi", islemId: rowId, aciklama: kayitEtiketi({ ...eski, ...patch }) });
      }
    },
    [demo, extraRows],
  );

  const getKontorBalance = useCallback<MukellefStoreValue["getKontorBalance"]>(
    (productId) => kontorBalances[productId] ?? 0,
    [kontorBalances],
  );

  const addKontorBalance = useCallback<MukellefStoreValue["addKontorBalance"]>(
    (productId, miktar, label) => {
      setKontorBalances((prev) => ({ ...prev, [productId]: (prev[productId] ?? 0) + miktar }));
      pushToast(`${miktar.toLocaleString("tr-TR")} ${label} kontör hesabınıza tanımlandı.`, "success");
    },
    [pushToast],
  );

  const addVergiTanimi = useCallback<MukellefStoreValue["addVergiTanimi"]>(
    (tanim) => {
      setVergiTanimlari((prev) => [tanim, ...prev]);
      pushToast(`"${tanim.ad}" vergi tanımı kaydedildi — artık fatura satırlarında hazır olarak seçilebilir.`, "success");
    },
    [pushToast],
  );

  const updateVergiTanimi = useCallback<MukellefStoreValue["updateVergiTanimi"]>((id, patch) => {
    setVergiTanimlari((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  }, []);

  const deleteVergiTanimi = useCallback<MukellefStoreValue["deleteVergiTanimi"]>(
    (id) => {
      setVergiTanimlari((prev) => prev.filter((v) => v.id !== id));
      pushToast("Vergi tanımı silindi.", "info");
    },
    [pushToast],
  );

  const setEFaturaBasvuru = useCallback<MukellefStoreValue["setEFaturaBasvuru"]>(
    (patch) => {
      setEFaturaBasvuruState((prev) => ({ ...prev, ...patch }));
    },
    [],
  );

  const setEFaturaEntegrator = useCallback<MukellefStoreValue["setEFaturaEntegrator"]>(
    (patch) => {
      setEFaturaEntegratorState((prev) => ({ ...prev, ...patch }));
    },
    [],
  );

  const setEArsivAyarlari = useCallback<MukellefStoreValue["setEArsivAyarlari"]>(
    (patch) => {
      setEArsivAyarlariState((prev) => ({ ...prev, ...patch }));
    },
    [],
  );

  const setEticaretBaglanti = useCallback<MukellefStoreValue["setEticaretBaglanti"]>(
    (platformKey, patch) => {
      setEticaretBaglantilariState((prev) => {
        const mevcut = prev[platformKey] ?? { ...DEFAULT_ETICARET_BAGLANTI, alanlar: {} };
        const sonraki = { ...mevcut, ...patch };
        if (patch.alanlar) sonraki.alanlar = { ...mevcut.alanlar, ...patch.alanlar };
        return { ...prev, [platformKey]: sonraki };
      });
    },
    [],
  );

  const updateEticaretSiparisDurum = useCallback<MukellefStoreValue["updateEticaretSiparisDurum"]>(
    (id, durum) => {
      setEticaretSiparisleri((prev) => prev.map((s) => (s.id === id ? { ...s, durum } : s)));
    },
    [],
  );

  const setKargoBaglanti = useCallback<MukellefStoreValue["setKargoBaglanti"]>((firmaKey, patch) => {
    setKargoBaglantilariState((prev) => {
      const mevcut = prev[firmaKey] ?? { ...DEFAULT_BASIT_BAGLANTI, alanlar: {} };
      const sonraki = { ...mevcut, ...patch };
      if (patch.alanlar) sonraki.alanlar = { ...mevcut.alanlar, ...patch.alanlar };
      return { ...prev, [firmaKey]: sonraki };
    });
  }, []);

  const setPlatformKargoEslemesi = useCallback<MukellefStoreValue["setPlatformKargoEslemesi"]>(
    (platformKey, kargoFirmaKey) => {
      setPlatformKargoEslemeleriState((prev) => {
        const next = { ...prev };
        if (kargoFirmaKey) next[platformKey] = kargoFirmaKey;
        else delete next[platformKey];
        return next;
      });
    },
    [],
  );

  const setSmsBaglanti = useCallback<MukellefStoreValue["setSmsBaglanti"]>((saglayiciKey, patch) => {
    setSmsBaglantilariState((prev) => {
      const mevcut = prev[saglayiciKey] ?? { ...DEFAULT_BASIT_BAGLANTI, alanlar: {} };
      const sonraki = { ...mevcut, ...patch };
      if (patch.alanlar) sonraki.alanlar = { ...mevcut.alanlar, ...patch.alanlar };
      return { ...prev, [saglayiciKey]: sonraki };
    });
  }, []);

  const setSmsBildirimAyarlari = useCallback<MukellefStoreValue["setSmsBildirimAyarlari"]>((patch) => {
    setSmsBildirimAyarlariState((prev) => ({ ...prev, ...patch }));
  }, []);

  const setFirmaBilgileri = useCallback<MukellefStoreValue["setFirmaBilgileri"]>((patch) => {
    setFirmaBilgileriState((prev) => ({ ...prev, ...patch }));
  }, []);

  const setGenelAyarlar = useCallback<MukellefStoreValue["setGenelAyarlar"]>(
    (patch) => {
      setGenelAyarlarState((prev) => ({ ...prev, ...patch }));
      if (demo) return;
      const alanlar = Object.keys(patch);
      // Arka planda yapılan otomatik kur güncellemesi kullanıcı işlemi değildir.
      if (alanlar.length === 1 && alanlar[0] === "kurlar") return;
      islemKaydet({
        modul: "Ayarlar",
        islem: "Ayarlar Güncellendi",
        islemId: "genel-ayarlar",
        aciklama: alanlar.length > 6 ? "Genel ayarlar kaydedildi" : `Değişen: ${alanlar.join(", ")}`,
      });
    },
    [demo],
  );

  const toggleActivatedModule = useCallback<MukellefStoreValue["toggleActivatedModule"]>((productId) => {
    setActivatedModules((prev) => ({ ...prev, [productId]: !prev[productId] }));
  }, []);

  const addDisaAktarimSablonu = useCallback<MukellefStoreValue["addDisaAktarimSablonu"]>((sablon) => {
    setDisaAktarimSablonlari((prev) => [sablon, ...prev]);
  }, []);

  const deleteDisaAktarimSablonu = useCallback<MukellefStoreValue["deleteDisaAktarimSablonu"]>((id) => {
    setDisaAktarimSablonlari((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const addYazdirmaSablonu = useCallback<MukellefStoreValue["addYazdirmaSablonu"]>((sablon) => {
    setYazdirmaSablonlari((prev) => [sablon, ...prev]);
  }, []);

  const deleteYazdirmaSablonu = useCallback<MukellefStoreValue["deleteYazdirmaSablonu"]>((id) => {
    setYazdirmaSablonlari((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const kepIleGonder = useCallback<MukellefStoreValue["kepIleGonder"]>((entries) => {
    const now = new Date().toISOString();
    setBordroKepKayitlari((prev) => {
      const next = { ...prev };
      for (const { key, kepAdresi } of entries) {
        const iletiNo = `KEP${Math.abs(
          Array.from(key).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 100000000, 7),
        )
          .toString()
          .padStart(8, "0")}`;
        next[key] = {
          durum: "Gönderildi",
          kepAdresi,
          kepIletiNo: iletiNo,
          gonderimTarihi: now,
        };
      }
      return next;
    });
  }, []);

  const uploadDocument = useCallback<MukellefStoreValue["uploadDocument"]>(
    (filename, type) => {
      const tarih = new Date().toLocaleDateString("tr-TR");
      const boyutKb = 80 + Math.floor(Math.random() * 900);
      setBelgelerYuklenen((prev) => [
        { ad: filename, tur: type, tarih, boyut: `${boyutKb} KB` },
        ...prev,
      ]);
      pushToast(`"${filename}" yüklendi.`, "success");
    },
    [pushToast],
  );

  const sendMessage = useCallback<MukellefStoreValue["sendMessage"]>((text) => {
    const now = () => new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
    setMesajlar((prev) => [...prev, { id: `msg-${Date.now()}`, from: "ben", text, time: now() }]);
    if (danismanTypingTimer.current) clearTimeout(danismanTypingTimer.current);
    danismanTypingTimer.current = setTimeout(() => {
      setMesajlar((prev) => [
        ...prev,
        { id: `msg-${Date.now()}-danisman`, from: "danisman", text: pickDanismanYaniti(), time: now() },
      ]);
    }, 1400);
  }, []);

  const payDebt = useCallback<MukellefStoreValue["payDebt"]>(
    (id) => {
      const borc = borclar.find((b) => b.id === id);
      if (!borc || borc.durum === "Ödendi") return;
      setBorclar((prev) => prev.map((b) => (b.id === id ? { ...b, durum: "Ödendi" } : b)));
      setOdemeGecmisi((prev) => [
        {
          id: `ODM-${Date.now()}`,
          tarih: new Date().toLocaleDateString("tr-TR"),
          tur: borc.tur,
          tutar: borc.tutar,
          yontem: "Kredi Kartı (Demo)",
        },
        ...prev,
      ]);
      pushToast("Ödeme alındı (demo) — borcunuz kapatıldı.", "success");
    },
    [borclar, pushToast],
  );

  const cariler = useMemo<CariSecenek[]>(() => {
    const rows = extraRows[CARI_STORE_KEY];
    if (rows) {
      return rows
        .filter((r) => r["Cari Ünvan"])
        .map((r) => ({
          name: r["Cari Ünvan"],
          vkn: r["Vergi/TC Kimlik No"] && r["Vergi/TC Kimlik No"] !== "—" ? r["Vergi/TC Kimlik No"] : "",
          type: r.Tip ?? "",
          status: "Aktif",
          nextDue: "—",
          kartTipi: r["Kart Tipi"] ?? "",
          bakiye: r.Bakiye ?? "",
          yetkili: bosIse(r.Yetkili),
          adres: bosIse(r.Adres),
          ilIlce: [
            bosIse(r["İlçe"]),
            bosIse(r["İl"]),
            r["Ülke"] && r["Ülke"] !== "Türkiye" ? r["Ülke"] : "",
          ]
            .filter(Boolean)
            .join(" / "),
          vergiDairesi: bosIse(r["Vergi Dairesi"]),
          telefon: bosIse(r.Telefon) || bosIse(r.GSM),
          eposta: bosIse(r["E-posta"]),
          iskonto: bosIse(r["İskonto Oranı"]),
        }));
    }
    return demo
      ? demoCariler.map((m) => ({ ...m, kartTipi: "Müşteri ve Tedarikçi", bakiye: "0,00 ₺" }))
      : [];
  }, [extraRows, demo]);

  // ---- Kalıcı kayıt (yalnızca gerçek müşteri hesaplarında, demo=false) ----
  const kaliciVeri = useMemo<MukellefKaliciVeri>(
    () => ({
      reminders,
      documentRows,
      extraRows,
      kontorBalances,
      vergiTanimlari,
      eFaturaEntegrator,
      eFaturaBasvuru,
      eArsivAyarlari,
      eticaretBaglantilari,
      eticaretSiparisleri,
      kargoBaglantilari,
      defaultKargoFirmasi,
      platformKargoEslemeleri,
      firmaBilgileri,
      genelAyarlar,
      activatedModules,
      disaAktarimSablonlari,
      yazdirmaSablonlari,
      bordroKepKayitlari,
      smsBaglantilari,
      defaultSmsSaglayici,
      smsBildirimAyarlari,
      belgelerYuklenen,
      mesajlar,
      borclar,
      odemeGecmisi,
      ozelVeriler,
    }),
    [
      reminders,
      documentRows,
      extraRows,
      kontorBalances,
      vergiTanimlari,
      eFaturaEntegrator,
      eFaturaBasvuru,
      eArsivAyarlari,
      eticaretBaglantilari,
      eticaretSiparisleri,
      kargoBaglantilari,
      defaultKargoFirmasi,
      platformKargoEslemeleri,
      firmaBilgileri,
      genelAyarlar,
      activatedModules,
      disaAktarimSablonlari,
      yazdirmaSablonlari,
      bordroKepKayitlari,
      smsBaglantilari,
      defaultSmsSaglayici,
      smsBildirimAyarlari,
      belgelerYuklenen,
      mesajlar,
      borclar,
      odemeGecmisi,
      ozelVeriler,
    ],
  );

  const surumRef = useRef(kayitliVeri?.surum ?? 0);
  const ilkVeriRef = useRef(kaliciVeri);
  const bekleyenRef = useRef<MukellefKaliciVeri | null>(null);
  const kaydediliyorRef = useRef(false);
  const catismaRef = useRef(false);
  const hataGosterildiRef = useRef(false);

  const kaydet = useCallback(async () => {
    if (kaydediliyorRef.current || catismaRef.current || !bekleyenRef.current) return;
    const veri = bekleyenRef.current;
    bekleyenRef.current = null;
    kaydediliyorRef.current = true;
    try {
      const sonuc = await panelVerisiKaydet(veri, surumRef.current);
      if (sonuc.ok) {
        surumRef.current = sonuc.surum;
        hataGosterildiRef.current = false;
      } else if (sonuc.hata === "catisma") {
        catismaRef.current = true;
        pushToast("Verileriniz başka bir sekmede değişti; sayfa güncelleniyor...", "info");
        setTimeout(() => window.location.reload(), 1500);
      } else {
        bekleyenRef.current = bekleyenRef.current ?? veri;
        if (!hataGosterildiRef.current) {
          hataGosterildiRef.current = true;
          pushToast(
            sonuc.hata === "oturum"
              ? "Oturumunuz sona ermiş olabilir; değişikliklerin kaydedilmesi için tekrar giriş yapın."
              : sonuc.hata === "boyut"
                ? "Kayıt boyutu sınırı aşıldı; bazı değişiklikler kaydedilemedi."
                : "Değişiklikler kaydedilemedi, otomatik olarak tekrar denenecek.",
            "destructive",
          );
        }
      }
    } catch {
      bekleyenRef.current = bekleyenRef.current ?? veri;
    } finally {
      kaydediliyorRef.current = false;
    }
  }, [pushToast]);

  const kaydiDurdur = useCallback(() => {
    const bekleyen = bekleyenRef.current;
    catismaRef.current = true;
    bekleyenRef.current = null;
    return () => {
      catismaRef.current = false;
      bekleyenRef.current = bekleyenRef.current ?? bekleyen;
    };
  }, []);

  useEffect(() => {
    if (demo) return;
    if (kaliciVeri === ilkVeriRef.current) return;
    bekleyenRef.current = kaliciVeri;
    const t = setTimeout(() => void kaydet(), KAYIT_GECIKMESI_MS);
    return () => clearTimeout(t);
  }, [kaliciVeri, demo, kaydet]);

  // Sekme gizlenirken / kapanırken bekleyen değişiklikleri hemen gönder;
  // başarısız kayıtları periyodik olarak yeniden dene.
  useEffect(() => {
    if (demo) return;
    const hemen = () => {
      if (document.visibilityState === "hidden") void kaydet();
    };
    const uyar = (e: BeforeUnloadEvent) => {
      if (bekleyenRef.current || kaydediliyorRef.current) {
        void kaydet();
        e.preventDefault();
      }
    };
    const tekrar = setInterval(() => void kaydet(), 15_000);
    document.addEventListener("visibilitychange", hemen);
    window.addEventListener("beforeunload", uyar);
    return () => {
      document.removeEventListener("visibilitychange", hemen);
      window.removeEventListener("beforeunload", uyar);
      clearInterval(tekrar);
    };
  }, [demo, kaydet]);

  const value = useMemo<MukellefStoreValue>(
    () => ({
      destekTicketleri,
      updateTicketStatus,
      createTicket,
      reminders,
      demo,
      ozelVeriler,
      kaydiDurdur,
      setOzelVeri,
      cariler,
      addReminder,
      updateReminder,
      removeReminder,
      tamamlaReminder,
      erteleReminder,
      documentRows,
      getDocumentRows,
      addDocumentRow,
      deleteDocumentRow,
      updateDocumentRow,
      extraRows,
      getExtraRows,
      addExtraRow,
      addExtraRowsToplu,
      deleteExtraRow,
      updateExtraRow,
      kontorBalances,
      getKontorBalance,
      addKontorBalance,
      vergiTanimlari,
      addVergiTanimi,
      updateVergiTanimi,
      deleteVergiTanimi,
      eFaturaEntegrator,
      setEFaturaEntegrator,
      eFaturaBasvuru,
      setEFaturaBasvuru,
      eArsivAyarlari,
      setEArsivAyarlari,
      eticaretBaglantilari,
      setEticaretBaglanti,
      eticaretSiparisleri,
      updateEticaretSiparisDurum,
      kargoBaglantilari,
      setKargoBaglanti,
      defaultKargoFirmasi,
      setDefaultKargoFirmasi,
      platformKargoEslemeleri,
      setPlatformKargoEslemesi,
      smsBaglantilari,
      setSmsBaglanti,
      defaultSmsSaglayici,
      setDefaultSmsSaglayici,
      smsBildirimAyarlari,
      setSmsBildirimAyarlari,
      firmaBilgileri,
      setFirmaBilgileri,
      genelAyarlar,
      setGenelAyarlar,
      activatedModules,
      toggleActivatedModule,
      disaAktarimSablonlari,
      addDisaAktarimSablonu,
      deleteDisaAktarimSablonu,
      yazdirmaSablonlari,
      addYazdirmaSablonu,
      deleteYazdirmaSablonu,
      bordroKepKayitlari,
      kepIleGonder,
      belgelerYuklenen,
      uploadDocument,
      mesajlar,
      sendMessage,
      borclar,
      odemeGecmisi,
      payDebt,
      pushToast,
    }),
    [
      destekTicketleri,
      updateTicketStatus,
      createTicket,
      reminders,
      demo,
      ozelVeriler,
      kaydiDurdur,
      setOzelVeri,
      cariler,
      addReminder,
      updateReminder,
      removeReminder,
      tamamlaReminder,
      erteleReminder,
      documentRows,
      getDocumentRows,
      addDocumentRow,
      deleteDocumentRow,
      updateDocumentRow,
      extraRows,
      getExtraRows,
      addExtraRow,
      addExtraRowsToplu,
      deleteExtraRow,
      updateExtraRow,
      kontorBalances,
      getKontorBalance,
      addKontorBalance,
      vergiTanimlari,
      addVergiTanimi,
      updateVergiTanimi,
      deleteVergiTanimi,
      eFaturaEntegrator,
      setEFaturaEntegrator,
      eFaturaBasvuru,
      setEFaturaBasvuru,
      eArsivAyarlari,
      setEArsivAyarlari,
      eticaretBaglantilari,
      setEticaretBaglanti,
      eticaretSiparisleri,
      updateEticaretSiparisDurum,
      kargoBaglantilari,
      setKargoBaglanti,
      defaultKargoFirmasi,
      setDefaultKargoFirmasi,
      platformKargoEslemeleri,
      setPlatformKargoEslemesi,
      smsBaglantilari,
      setSmsBaglanti,
      defaultSmsSaglayici,
      setDefaultSmsSaglayici,
      smsBildirimAyarlari,
      setSmsBildirimAyarlari,
      firmaBilgileri,
      setFirmaBilgileri,
      genelAyarlar,
      setGenelAyarlar,
      activatedModules,
      toggleActivatedModule,
      disaAktarimSablonlari,
      addDisaAktarimSablonu,
      deleteDisaAktarimSablonu,
      yazdirmaSablonlari,
      addYazdirmaSablonu,
      deleteYazdirmaSablonu,
      bordroKepKayitlari,
      kepIleGonder,
      belgelerYuklenen,
      uploadDocument,
      mesajlar,
      sendMessage,
      borclar,
      odemeGecmisi,
      payDebt,
      pushToast,
    ],
  );

  return (
    <MukellefStoreContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </MukellefStoreContext.Provider>
  );
}

const TOAST_TONE_ICON: Record<ToastMsg["tone"], React.ElementType> = {
  success: CheckCircle2,
  info: Info,
  destructive: XCircle,
};

const TOAST_TONE_CLASSES: Record<ToastMsg["tone"], string> = {
  success: "border-l-success text-success-text",
  info: "border-l-primary text-primary",
  destructive: "border-l-destructive text-destructive-text",
};

function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastMsg[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex flex-col gap-2">
      {toasts.map((t) => {
        const Icon = TOAST_TONE_ICON[t.tone];
        return (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex w-[320px] items-start gap-2.5 rounded-xl border-l-4 bg-card px-3.5 py-3 text-sm font-medium shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)]",
              TOAST_TONE_CLASSES[t.tone],
            )}
          >
            <Icon size={17} className="mt-0.5 shrink-0" />
            <span className="flex-1 text-foreground">{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="shrink-0 text-muted-text hover:text-foreground"
              aria-label="Kapat"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
