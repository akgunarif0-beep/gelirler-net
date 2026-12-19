import type { LucideIcon } from "lucide-react";
import {
  Factory,
  Home,
  Users,
  KeyRound,
  Receipt,
  Network,
  Store,
  LifeBuoy,
  BarChart3,
  Settings,
  ShieldCheck,
  FileSpreadsheet,
  BellRing,
  FileStack,
  Building2,
  Wallet,
  Search,
  LayoutGrid,
  CheckSquare,
  UsersRound,
  TrendingUp,
  TrendingDown,
  FileText,
  ClipboardList,
  Archive,
  Truck,
  Send,
  Box,
  Warehouse,
  CreditCard,
  User,
  UserCheck,
  ListTree,
  Package,
  ShoppingCart,
  Landmark,
  Boxes,
  BookOpen,
  ClipboardCheck,
  Banknote,
  UserCog,
  MessageCircleQuestion,
  Lightbulb,
  CircleHelp,
  Sparkles,
} from "lucide-react";
import type { RoleSlug } from "@/lib/auth";

export interface NavItem {
  label: string;
  slug: string;
  badge?: { label: string; tone: "warning" | "destructive" | "muted" };
  description?: string;
}

export interface NavCategory {
  label: string;
  slug: string;
  icon: LucideIcon;
  items?: NavItem[];
  badge?: { label: string; tone: "warning" | "destructive" | "muted" };
}

export interface PanelConfig {
  role: RoleSlug;
  title: string;
  subtitle: string;
  accent: string;
  categories: NavCategory[];
}

export const KURUCU_NAV: PanelConfig = {
  role: "kurucu",
  title: "Kurucu Paneli",
  subtitle: "Ekosistem Yönetimi (CRM)",
  accent: "#1E40AF",
  categories: [
    { label: "Ana Sayfa", slug: "", icon: Home },
    {
      label: "Kullanıcılar",
      slug: "kullanicilar",
      icon: Users,
      items: [
        { label: "SMMM Hesapları", slug: "smmm-hesaplari" },
        { label: "YMM Hesapları", slug: "ymm-hesaplari" },
        { label: "Mükellef Hesapları", slug: "mukellef-hesaplari" },
        { label: "Sektörel Hesaplar", slug: "sektorel-hesaplar" },
      ],
    },
    {
      label: "Lisanslar",
      slug: "lisanslar",
      icon: KeyRound,
      items: [
        { label: "Aktif Lisanslar", slug: "aktif-lisanslar" },
        { label: "Lisans Tanımları", slug: "lisans-tanimlari" },
      ],
    },
    {
      label: "Abonelik & Faturalama",
      slug: "abonelik-faturalama",
      icon: Receipt,
      items: [
        { label: "Faturalar", slug: "faturalar" },
        { label: "Ödemeler", slug: "odemeler" },
        { label: "Planlar", slug: "planlar" },
      ],
    },
    {
      label: "SMMM/YMM Ağı",
      slug: "smmm-ymm-agi",
      icon: Network,
      items: [
        {
          label: "Onay Bekleyenler",
          slug: "onay-bekleyenler",
          badge: { label: "2", tone: "warning" },
        },
        { label: "Aktif Danışmanlar", slug: "aktif-danismanlar" },
      ],
    },
    {
      label: "Sektörler",
      slug: "sektorler",
      icon: Store,
      items: [
        { label: "Dövizci", slug: "dovizci" },
        { label: "Kuyumcu", slug: "kuyumcu" },
        { label: "Doktor", slug: "doktor" },
        { label: "Avukat", slug: "avukat" },
      ],
    },
    { label: "Market Yönetimi", slug: "market-yonetimi", icon: ShoppingCart },
    {
      label: "Destek Talepleri",
      slug: "destek",
      icon: LifeBuoy,
      badge: { label: "5", tone: "destructive" },
    },
    { label: "Raporlar", slug: "raporlar", icon: BarChart3 },
    {
      label: "Ayarlar",
      slug: "ayarlar",
      icon: Settings,
      items: [
        { label: "Genel", slug: "genel" },
        { label: "Roller & İzinler", slug: "roller-izinler" },
        { label: "Faturalama & Entegrasyon", slug: "faturalama-entegrasyon" },
        { label: "Sistem Logları", slug: "sistem-loglari" },
        { label: "Yedekleme & Güvenlik", slug: "yedekleme-guvenlik" },
      ],
    },
  ],
};

export const MUKELLEF_NAV: PanelConfig = {
  role: "mukellef",
  title: "Mükellef Paneli",
  subtitle: "İşletmenizin Mali Tablosu",
  accent: "#1E40AF",
  categories: [
    { label: "Ana Sayfa", slug: "", icon: Home },
    {
      label: "Gelirler",
      slug: "gelirler",
      icon: TrendingUp,
      items: [
        { label: "Satış Faturaları", slug: "satis-faturalari" },
        { label: "Alış İade Faturaları", slug: "alis-iade-faturalari" },
      ],
    },
    {
      label: "Giderler",
      slug: "giderler",
      icon: TrendingDown,
      items: [
        { label: "Alış Faturaları", slug: "alis-faturalari" },
        { label: "Satış İade Faturaları", slug: "satis-iade-faturalari" },
      ],
    },
    {
      label: "Teklif",
      slug: "teklif",
      icon: FileText,
      items: [
        { label: "Teklif Oluştur", slug: "teklif-olustur" },
        { label: "Teklif Listesi", slug: "teklif-listesi" },
      ],
    },
    {
      label: "Sipariş",
      slug: "siparis",
      icon: ClipboardList,
      items: [
        { label: "Sipariş Oluştur", slug: "siparis-olustur" },
        { label: "Sipariş Listesi", slug: "siparis-listesi" },
        { label: "E-Ticaret Siparişleri", slug: "eticaret-siparisleri" },
      ],
    },
    {
      label: "e-Faturalar",
      slug: "e-faturalar",
      icon: Receipt,
      items: [
        { label: "Gelen e-Faturalar", slug: "gelen-e-faturalar" },
        { label: "Giden e-Faturalar", slug: "giden-e-faturalar" },
      ],
    },
    {
      label: "e-Arşiv Faturaları",
      slug: "e-arsiv-faturalari",
      icon: Archive,
      items: [
        { label: "Gelen e-Arşiv Faturaları", slug: "gelen-e-arsiv-faturalari" },
        { label: "Giden e-Arşiv Faturaları", slug: "giden-e-arsiv-faturalari" },
      ],
    },
    {
      label: "İrsaliye",
      slug: "irsaliye",
      icon: Truck,
      items: [
        { label: "Alış İrsaliyesi", slug: "alis-irsaliyesi" },
        { label: "Alış İade İrsaliyesi", slug: "alis-iade-irsaliyesi" },
        { label: "Satış İrsaliyesi", slug: "satis-irsaliyesi" },
        { label: "Satış İade İrsaliyesi", slug: "satis-iade-irsaliyesi" },
        { label: "İrsaliyeden Fatura", slug: "irsaliyeden-fatura" },
      ],
    },
    {
      label: "e-İrsaliyeler",
      slug: "e-irsaliyeler",
      icon: Send,
      items: [
        { label: "Gelen e-İrsaliyeler", slug: "gelen-e-irsaliyeler" },
        { label: "Giden e-İrsaliyeler", slug: "giden-e-irsaliyeler" },
      ],
    },
    {
      label: "Stok",
      slug: "stok",
      icon: Boxes,
      items: [
        { label: "Stok Kartı Ekle", slug: "stok-karti-ekle" },
        { label: "Stok Kartı Listesi", slug: "stok-karti-listesi" },
        { label: "Lot / Parti Listesi", slug: "lot-parti-listesi" },
        { label: "Birimler", slug: "birimler" },
        { label: "Depolar", slug: "depolar" },
        { label: "Depo Hareketleri", slug: "depo-hareketleri" },
        { label: "Fiyat Listesi", slug: "fiyat-listesi" },
        { label: "Kategoriler", slug: "kategoriler" },
        { label: "Markalar", slug: "markalar" },
      ],
    },
    {
      label: "Üretim",
      slug: "uretim",
      icon: Factory,
      badge: { label: "Yeni", tone: "muted" },
      items: [
        { label: "Maliyet Analizi", slug: "maliyet-analizi" },
        { label: "Reçeteler", slug: "receteler" },
        { label: "İş Emirleri", slug: "is-emirleri" },
        { label: "İş Merkezleri", slug: "is-merkezleri" },
        { label: "Üretim Raporu", slug: "uretim-raporu" },
      ],
    },
    {
      label: "Müşteri/Tedarikçi",
      slug: "musteri-tedarikci",
      icon: UsersRound,
      items: [
        { label: "Cari Ekle", slug: "cari-ekle" },
        { label: "Müşteriler", slug: "musteriler" },
        { label: "Tedarikçiler", slug: "tedarikciler" },
      ],
    },
    {
      label: "Ürün/Hizmet",
      slug: "urun-hizmet",
      icon: Box,
      items: [
        { label: "Ürünler", slug: "urunler" },
        { label: "Hizmetler", slug: "hizmetler" },
        { label: "Ürün Hareketleri", slug: "urun-hareketleri" },
        { label: "Kategoriler", slug: "kategoriler" },
      ],
    },
    {
      label: "Depo",
      slug: "depo",
      icon: Warehouse,
      items: [
        { label: "Depolar", slug: "depolar" },
        { label: "Depo Hareketleri", slug: "depo-hareketleri" },
      ],
    },
    {
      label: "Gider",
      slug: "gider",
      icon: Wallet,
      items: [
        { label: "Gider Ekle", slug: "gider-ekle" },
        { label: "Toplu Gider Girişi (AI)", slug: "toplu-gider-girisi" },
        { label: "Gider Listesi", slug: "gider-listesi" },
        { label: "Tedarik Gideri Ekle", slug: "tedarik-gideri-ekle" },
        { label: "Tedarik Gideri Listesi", slug: "tedarik-gideri-listesi" },
        { label: "Gider Kategorileri", slug: "gider-kategorileri" },
      ],
    },
    {
      label: "Nakit",
      slug: "nakit",
      icon: Landmark,
      items: [
        { label: "Kasa ve Bankalar", slug: "kasa-ve-bankalar" },
        { label: "Banka Borçları", slug: "banka-borclari" },
        { label: "Banka Entegrasyonları", slug: "banka-entegrasyonlari" },
        { label: "Sanal Pos Entegrasyonları", slug: "sanal-pos-entegrasyonlari" },
      ],
    },
    {
      label: "Çek/Senet",
      slug: "cek-senet",
      icon: CreditCard,
      items: [
        { label: "Çekler", slug: "cekler" },
        { label: "Senetler", slug: "senetler" },
      ],
    },
    {
      label: "Personel",
      slug: "personel",
      icon: User,
      items: [
        { label: "Personel Ekle", slug: "personel-ekle" },
        { label: "Personel Listesi", slug: "personel-listesi" },
      ],
    },
    {
      label: "Bordro",
      slug: "bordro",
      icon: Banknote,
      items: [
        { label: "Bordrolar", slug: "bordrolar" },
        { label: "Ücret Hesap Pusulası", slug: "ucret-hesap-pusulasi" },
        { label: "KEP ile Gönderim", slug: "kep-ile-gonderim" },
      ],
    },
    {
      label: "Kullanıcı",
      slug: "kullanici",
      icon: UserCheck,
      items: [
        { label: "Kullanıcı Ekle", slug: "kullanici-ekle" },
        { label: "Kullanıcı Listesi", slug: "kullanici-listesi" },
        { label: "Bayilik Başvuru Listesi", slug: "bayilik-basvurulari" },
      ],
    },
    {
      label: "Raporlar",
      slug: "raporlar",
      icon: BarChart3,
      items: [
        { label: "Kasa Banka Raporu", slug: "kasa-banka-raporu" },
        { label: "Satış Raporu", slug: "satis-raporu" },
        { label: "Stoktaki Ürünler Raporu", slug: "stoktaki-urunler-raporu" },
        { label: "Stok Hareket Raporu", slug: "stok-hareket-raporu" },
        { label: "Sipariş Hareket Raporu", slug: "siparis-hareket-raporu" },
        { label: "KDV Raporu", slug: "kdv-raporu" },
        { label: "Proje Raporu", slug: "proje-raporu" },
        { label: "Cari Yaşlandırma Raporu", slug: "cari-yaslandirma-raporu" },
        { label: "Gelir-Gider Raporu", slug: "gelir-gider-raporu" },
      ],
    },
    {
      label: "Tanımlar",
      slug: "tanimlar",
      icon: ListTree,
      items: [
        { label: "Filtreler", slug: "filtreler" },
        { label: "Vergiler", slug: "vergiler" },
        { label: "Tekrarlanan Görevler", slug: "tekrarlanan-gorevler" },
        { label: "Yazdırma Şablonları", slug: "yazdirma-sablonlari" },
        { label: "Tanımlı Notlar", slug: "tanimli-notlar" },
        { label: "Reklam - Vitrin", slug: "reklam-vitrin" },
        { label: "Sevkiyat Tipleri", slug: "sevkiyat-tipleri" },
        { label: "Varyant Tanımları", slug: "varyant-tanimlari" },
        { label: "Proje Tanımları", slug: "proje-tanimlari" },
        { label: "E-Belge Seri No Tanımları", slug: "e-belge-seri-no-tanimlari" },
      ],
    },
    {
      label: "Ayarlar",
      slug: "ayarlar",
      icon: Settings,
      items: [
        { label: "Genel", slug: "genel" },
        { label: "Firma Bilgileri", slug: "firma-bilgileri" },
        { label: "E-Fatura Başvurusu", slug: "e-fatura-basvurusu" },
        { label: "E-Fatura Entegratör Ayarları", slug: "e-fatura-entegrator-ayarlari" },
        { label: "E-Arşiv Entegrasyonu", slug: "e-arsiv-entegrasyonu" },
        { label: "E-Ticaret Entegrasyonları", slug: "e-ticaret-entegrasyonlari" },
        { label: "Kargo Entegrasyonu", slug: "kargo-entegrasyonu" },
        { label: "SMS Ayarları", slug: "sms-ayarlari" },
        { label: "Market", slug: "market" },
        { label: "İçeri Aktarma", slug: "iceri-aktarma" },
        { label: "Dışarı Aktarma", slug: "disari-aktarma" },
        { label: "Sistem Logları", slug: "sistem-loglari" },
      ],
    },
    {
      label: "Belgelerim",
      slug: "belgelerim",
      icon: FileStack,
      items: [
        { label: "Danışmanımdan Gelenler", slug: "danismandan-gelenler" },
        { label: "Yüklediklerim", slug: "yuklediklerim" },
      ],
    },
    {
      label: "Beyannamelerim",
      slug: "beyannamelerim",
      icon: FileSpreadsheet,
      items: [
        { label: "KDV Beyannameleri", slug: "kdv" },
        { label: "Muhtasar ve Prim Hizmet", slug: "muhtasar-prim-hizmet" },
        { label: "Geçici Vergi", slug: "gecici-vergi" },
        { label: "Yıllık Gelir/Kurumlar Vergisi", slug: "yillik-gelir-kurumlar-vergisi" },
      ],
    },
    { label: "Ödemelerim & Borçlarım", slug: "odemelerim", icon: CreditCard },
    { label: "Danışmanım", slug: "danismanim", icon: MessageCircleQuestion },
    { label: "SGK Bildirgelerim", slug: "sgk-bildirgelerim", icon: ShieldCheck },
    { label: "Paketler", slug: "paketler", icon: Package },
    { label: "Destek", slug: "destek", icon: LifeBuoy },
  ],
};

export const SMMM_NAV: PanelConfig = {
  role: "smmm",
  title: "SMMM Paneli",
  subtitle: "Mükellef Portföy Yönetimi",
  accent: "#0D9488",
  categories: [
    { label: "Ana Sayfa", slug: "", icon: Home },
    { label: "Mükelleflerim", slug: "mukelleflerim", icon: Users },
    {
      label: "SGK İşlemleri",
      slug: "sgk",
      icon: ShieldCheck,
      items: [
        { label: "SGK Kontrol Listesi", slug: "sgk-kontrol-listesi" },
        { label: "İşe Giriş Bildirgeleri", slug: "ise-giris-bildirgeleri" },
        { label: "İşten Çıkış Bildirgeleri", slug: "isten-cikis-bildirgeleri" },
        { label: "Aylık Prim ve Hizmet Belgesi", slug: "aylik-prim-hizmet-belgesi" },
        { label: "Teşvik Sorgulama", slug: "tesvik-sorgulama" },
        { label: "Tahakkuk ve Borç Sorgulama", slug: "tahakkuk-borc-sorgulama" },
        { label: "SGK E-Rapor", slug: "sgk-e-rapor" },
        { label: "İş Kazası Bildirimi", slug: "is-kazasi-bildirimi" },
      ],
    },
    {
      label: "Bordro Takip",
      slug: "bordro-takip",
      icon: ClipboardCheck,
      items: [
        { label: "Bordrolar", slug: "bordrolar" },
        { label: "Ücret Hesap Pusulası", slug: "ucret-hesap-pusulasi" },
      ],
    },
    {
      label: "Vergi & Beyanname",
      slug: "vergi-beyanname",
      icon: FileSpreadsheet,
      items: [
        { label: "Beyanname Kontrol", slug: "beyanname-kontrol" },
        { label: "KDV Beyannameleri", slug: "kdv-beyannameleri" },
        { label: "Muhtasar ve Prim Hizmet", slug: "muhtasar-prim-hizmet" },
        { label: "Geçici Vergi", slug: "gecici-vergi" },
        { label: "Yıllık Gelir/Kurumlar Vergisi", slug: "yillik-gelir-kurumlar-vergisi" },
        { label: "Damga Vergisi Bildirimi", slug: "damga-vergisi-bildirimi" },
      ],
    },
    {
      label: "E-Tebligat & Bildirim",
      slug: "e-tebligat",
      icon: BellRing,
      items: [
        {
          label: "Gelen Tebligatlar",
          slug: "gelen-tebligatlar",
          badge: { label: "3", tone: "warning" },
        },
        { label: "GİB Bildirimleri", slug: "gib-bildirimleri" },
        { label: "SGK Bildirimleri", slug: "sgk-bildirimleri" },
        { label: "Tebligat Arşivi", slug: "tebligat-arsivi" },
      ],
    },
    {
      label: "E-Fatura & E-Arşiv",
      slug: "e-fatura",
      icon: FileStack,
      items: [
        { label: "Gelen E-Faturalar", slug: "gelen-e-faturalar" },
        { label: "Giden E-Faturalar", slug: "giden-e-faturalar" },
        { label: "E-Arşiv Faturaları", slug: "e-arsiv-faturalari" },
        { label: "E-İrsaliye", slug: "e-irsaliye" },
        { label: "e-SMM (Serbest Meslek Makbuzu)", slug: "e-smm" },
        { label: "Fiş Takip", slug: "fis-takip" },
        { label: "Tevkifat Kontrol", slug: "tevkifat-kontrol" },
      ],
    },
    {
      label: "e-Defter",
      slug: "e-defter",
      icon: BookOpen,
      items: [{ label: "Defter Beratları", slug: "defter-beratlari" }],
    },
    {
      label: "Dilekçeler",
      slug: "dilekceler",
      icon: ClipboardList,
      items: [
        { label: "Tüm Dilekçeler", slug: "tum-dilekceler" },
        { label: "Borç Durum Yazısı", slug: "borc-durum-yazisi" },
      ],
    },
    {
      label: "Ödeme",
      slug: "odeme",
      icon: CreditCard,
      items: [
        { label: "Aylık Ödeme Listesi", slug: "aylik-odeme-listesi" },
        { label: "Cari Kasa", slug: "cari-kasa" },
        { label: "Ücret Yönetimi", slug: "ucret-yonetimi" },
        { label: "Güncel Vergi & SGK Borcu", slug: "guncel-vergi-sgk-borcu" },
        { label: "Online Ödeme", slug: "online-odeme" },
        { label: "İstatistikler", slug: "istatistikler" },
      ],
    },
    {
      label: "Mükellef Portalı",
      slug: "mukellef-portali",
      icon: Building2,
      items: [
        { label: "Evrak Talepleri", slug: "evrak-talepleri" },
        { label: "Mükellef Mesajları", slug: "mukellef-mesajlari" },
        { label: "Paylaşılan Belgeler", slug: "paylasilan-belgeler" },
        { label: "Mükellef Kullanıcıları", slug: "mukellef-kullanicilari" },
      ],
    },
    {
      label: "İletişim Merkezi",
      slug: "iletisim-merkezi",
      icon: Send,
      items: [
        { label: "Toplu Gönderim", slug: "toplu-gonderim" },
        { label: "Gönderim Geçmişi", slug: "gonderim-gecmisi" },
        { label: "Zamanlanmış Gönderimler", slug: "zamanlanmis-gonderimler" },
        { label: "Mesaj Şablonları", slug: "mesaj-sablonlari" },
      ],
    },
    {
      label: "Cari & Mali",
      slug: "cari-mali",
      icon: Wallet,
      items: [
        { label: "Cari Hesap Ekstresi", slug: "cari-hesap-ekstresi" },
        { label: "Tahsilat / Tediye", slug: "tahsilat-tediye" },
        { label: "Banka Hareketleri", slug: "banka-hareketleri" },
      ],
    },
    {
      label: "Sorgulama & Analiz",
      slug: "sorgulama-analiz",
      icon: Search,
      items: [
        { label: "Borç Sorgulama", slug: "borc-sorgulama" },
        { label: "Risk Analizi", slug: "risk-analizi" },
        { label: "Karşılaştırmalı Raporlar", slug: "karsilastirmali-raporlar" },
        { label: "POS + TODEB", slug: "pos-todeb" },
        { label: "Kayıtlı Araçlar", slug: "kayitli-araclar" },
        { label: "Ticari Sicil Gazetesi", slug: "ticari-sicil-gazetesi" },
        { label: "Karşıt İnceleme", slug: "karsit-inceleme" },
      ],
    },
    {
      label: "Personel Yönetimi",
      slug: "personel-yonetimi",
      icon: UserCog,
      items: [
        { label: "Personel Takibi", slug: "personel-takibi" },
        { label: "Personel Mesai Çizelgesi", slug: "personel-mesai-cizelgesi" },
        { label: "Personel Etkinlikleri", slug: "personel-etkinlikleri" },
      ],
    },
    {
      label: "Diğer Modüller",
      slug: "diger",
      icon: LayoutGrid,
      items: [
        { label: "Sözleşme Yönetimi", slug: "sozlesme-yonetimi" },
        { label: "Personel Bordrosu", slug: "personel-bordrosu" },
        { label: "Dijital Arşiv", slug: "dijital-arsiv" },
      ],
    },
    { label: "Görevler", slug: "gorevler", icon: CheckSquare },
    { label: "Raporlar", slug: "raporlar", icon: BarChart3 },
    { label: "Ekip", slug: "ekip", icon: UsersRound },
    {
      label: "Ayarlar",
      slug: "ayarlar",
      icon: Settings,
      items: [
        { label: "Genel", slug: "genel" },
        { label: "Bildirim Tercihleri", slug: "bildirim-tercihleri" },
        { label: "Entegrasyon Ayarları", slug: "entegrasyon-ayarlari" },
        { label: "Mükellef Grupları", slug: "mukellef-gruplari" },
      ],
    },
    { label: "Uzmana Sor", slug: "uzmana-sor", icon: MessageCircleQuestion },
    { label: "Öneriler", slug: "oneriler", icon: Lightbulb },
    { label: "Sıkça Sorulan Sorular", slug: "sikca-sorulan-sorular", icon: CircleHelp },
    { label: "Yenilikler", slug: "yenilikler", icon: Sparkles },
    { label: "Destek", slug: "destek", icon: LifeBuoy },
  ],
};

export const PANELS: Record<string, PanelConfig> = {
  kurucu: KURUCU_NAV,
  mukellef: MUKELLEF_NAV,
  smmm: SMMM_NAV,
};

/** Flattens a panel's categories into a lookup keyed by joined route slug
 * (e.g. "sgk/tesvik-sorgulama"), used by the generic module page. */
export function flattenNav(panel: PanelConfig) {
  const map = new Map<string, { category: NavCategory; item?: NavItem }>();
  for (const category of panel.categories) {
    if (category.slug) map.set(category.slug, { category });
    for (const item of category.items ?? []) {
      const path = category.slug ? `${category.slug}/${item.slug}` : item.slug;
      map.set(path, { category, item });
    }
  }
  return map;
}
