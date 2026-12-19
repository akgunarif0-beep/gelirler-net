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
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import {
  pendingApprovals as initialPendingApprovals,
  activeAdvisors as initialActiveAdvisors,
  kurucuUsers as initialKurucuUsers,
  supportTickets as initialSupportTickets,
  recentSignups as initialRecentSignups,
  billingSettingsInitial,
  firmaKontorleriInitial,
  posProviders,
  HALKBANK_ODEME_MODELLERI,
  invoices as initialInvoices,
  payments as initialPayments,
  activeLicenses as initialActiveLicensesRaw,
  planPricingInitial,
  systemLogsInitial,
  backupHistoryInitial,
  securityChecksInitial,
  type PlanPricing,
  type SystemLogSeverity,
  type SystemLogEntry,
  type BackupLogEntry,
  type SecurityCheckItem,
} from "@/lib/mock-data";
import { cn, formatDate, formatCurrency } from "@/lib/utils";
import type { KullaniciKaydi, OdemeKaydi } from "@/lib/kullanicilar-store";
import { lisansSuresiBelirle } from "@/app/actions/lisans";
import { TRIAL_DAYS } from "@/lib/lisans";
import { SMS_SAGLAYICILARI } from "@/lib/sms-entegrasyonlari";
import { kurucuHesaplar } from "@/app/actions/kurucu-hesap";
import type { HesapOzeti } from "@/lib/kurucu-hesap-store";

export type { HesapOzeti };

/** Gerçek hesabın Kullanıcılar sekmesindeki yeri. */
export function hesapKovasi(h: Pick<HesapOzeti, "rol" | "meslek" | "sektor">): KurucuUserBucket {
  if (h.rol === "smmm") return h.meslek === "YMM" ? "ymm-hesaplari" : "smmm-hesaplari";
  return h.sektor ? "sektorel-hesaplar" : "mukellef-hesaplari";
}

export function hesapDurumEtiketi(h: Pick<HesapOzeti, "durum" | "licenseUntil" | "trialStartedAt">, now: number): string {
  if (h.durum === "pasif") return "Pasif";
  if (h.durum === "onay_bekliyor") return "Onay Bekliyor";
  if (h.licenseUntil) return new Date(h.licenseUntil).getTime() > now ? "Aktif" : "Lisans Bitti";
  const denemeBitis = new Date(h.trialStartedAt).getTime() + TRIAL_DAYS * 86_400_000;
  return denemeBitis > now ? "Deneme" : "Deneme Bitti";
}

export interface PendingApproval {
  [key: string]: string;
  name: string;
  role: string;
  office: string;
  submitted: string;
}

export interface ActiveAdvisor {
  name: string;
  office: string;
  clients: number;
  since: string;
}

export interface KurucuUserRow {
  [key: string]: string;
  name: string;
  office: string;
  email: string;
  plan: string;
  status: string;
}

export type KurucuUserBucket =
  | "smmm-hesaplari"
  | "ymm-hesaplari"
  | "mukellef-hesaplari"
  | "sektorel-hesaplar";

export interface SupportTicket {
  [key: string]: string;
  id: string;
  subject: string;
  office: string;
  priority: string;
  status: string;
}

export interface RecentSignup {
  [key: string]: string;
  name: string;
  email: string;
  type: string;
  date: string;
  status: string;
}

/** Ayarlar > Genel sekmesi — bkz. GeneralSettingsForm. Daha önce bu form
 * yalnızca local state'te tutuluyor, sayfadan ayrılınca kaybediliyordu. */
export interface KurucuGenelAyarlari {
  orgName: string;
  contactEmail: string;
  timezone: string;
}

const DEFAULT_KURUCU_GENEL_AYARLARI: KurucuGenelAyarlari = {
  orgName: "gelirler.net",
  contactEmail: "destek@gelirler.net",
  timezone: "(GMT+03:00) İstanbul",
};

interface ToastMsg {
  id: number;
  message: string;
  tone: "success" | "info" | "destructive";
}

export interface PosSettings {
  connected: boolean;
  provider: (typeof posProviders)[number];
  merchantId: string;
  apiKey: string;
  /** Yalnızca provider "Halkbank" iken kullanılan alanlar — bkz. Halkbank
   * Sanal POS panelinin "Yönetim" menüsü (Ödeme Modeli, Üye İşyeri No,
   * Terminal ID, Api Kullanıcı Adı/Şifresi, Güvenlik Anahtarı). Diğer
   * sağlayıcılarda merchantId/apiKey kullanılır, bu alanlar boş kalır. */
  odemeModeli?: (typeof HALKBANK_ODEME_MODELLERI)[number] | "";
  terminalNo?: string;
  apiKullaniciAdi?: string;
  apiSifresi?: string;
  guvenlikAnahtari?: string;
  taksitSayisi?: number;
}

/** Kurucu'nun KENDİ abonelik faturalarını (gelirler.net'in SMMM/YMM
 * ofislerine kestiği faturalar) İsNet e-Fatura entegratörü üzerinden
 * göndermek için kullanılan bağlantı — bkz. src/lib/isnet-efatura-servisi.ts.
 * Mükellef/SMMM paneli ekranlarındaki aynı IP-VKN modelini kullanır: gerçek
 * İsNet InvoiceService'te kullanıcı adı/şifre yoktur, kimlik doğrulama
 * sunucu IP'sinin firma VKN'sine karşı beyaz listeye alınmasıyla yapılır. */
export interface EFaturaBillingEntegratoru {
  firmaVkn: string;
  sunucuIp: string;
  aktif: boolean;
}

const DEFAULT_EFATURA_BILLING_ENTEGRATORU: EFaturaBillingEntegratoru = {
  firmaVkn: "",
  sunucuIp: "",
  aktif: false,
};

/** Ayarlar > Faturalama & Entegrasyon — kurucunun kendi (dış) SMS ağ geçidi
 * bağlantısı. Mükellef panelindeki SMS Ayarları'nın (bkz.
 * src/app/mukellef/_components/settings/SmsAyarlari.tsx) aynı sağlayıcı
 * kataloğunu (SMS_SAGLAYICILARI — Netgsm, Mutlucell, İleti Merkezi vb.)
 * kullanır, ancak orada her sağlayıcı ayrı ayrı bağlanabilen bir liste iken
 * burada (Sanal POS/e-Fatura kartlarıyla aynı basit modelde) TEK bir aktif
 * sağlayıcı seçilip bağlanır. */
export interface SmsBillingEntegrasyonu {
  connected: boolean;
  saglayici: string;
  alanlar: Record<string, string>;
}

const DEFAULT_SMS_BILLING_ENTEGRASYONU: SmsBillingEntegrasyonu = {
  connected: false,
  saglayici: SMS_SAGLAYICILARI[0]?.key ?? "",
  alanlar: {},
};

/** Ayarlar > Faturalama & Entegrasyon — kurucu panelinin e-posta (SMTP)
 * bildirim göndericisi (kayıt/onay/fatura bildirimleri vb. için). Demo
 * kapsamında gerçek bir SMTP sunucusuna bağlanmaz. */
export interface SmtpAyarlari {
  connected: boolean;
  host: string;
  port: string;
  kullaniciAdi: string;
  sifre: string;
  gonderenAdresi: string;
  gonderenAdi: string;
}

const DEFAULT_SMTP_AYARLARI: SmtpAyarlari = {
  connected: false,
  host: "",
  port: "587",
  kullaniciAdi: "",
  sifre: "",
  gonderenAdresi: "",
  gonderenAdi: "gelirler.net",
};

export interface BillingSettings {
  pos: PosSettings;
  apiAccessKey: string;
  notifyEmail: boolean;
  notifySms: boolean;
  eFaturaEntegratoru: EFaturaBillingEntegratoru;
  sms: SmsBillingEntegrasyonu;
  smtp: SmtpAyarlari;
}

/** Kurucu > Abonelik & Faturalama > Faturalar satırı. ettn/belgeTipi/
 * gonderimZamani yalnızca "Fatura Kes" (İsNet e-Fatura simülasyonu) ile
 * kesilmiş faturalarda doludur — DataTable'ın "—" varsayılan gösterimiyle
 * uyumlu olacak şekilde boş string olarak başlar. */
export interface KurucuFaturaRow {
  [key: string]: string;
  id: string;
  office: string;
  amount: string;
  date: string;
  status: string;
  ettn: string;
  belgeTipi: string;
  gonderimZamani: string;
}

export interface KurucuOdemeRow {
  [key: string]: string;
  id: string;
  office: string;
  amount: string;
  method: string;
  date: string;
}

function seedFaturalar(): KurucuFaturaRow[] {
  return initialInvoices.map((f) => ({ ...f, ettn: "", belgeTipi: "", gonderimZamani: "" }));
}

/** Kurucu > Lisanslar > Aktif Lisanslar. `renewal` (bitiş tarihi, ISO) tek
 * saklanan tarihtir — kalan gün sayısı her render'da gerçek saatten canlı
 * hesaplanır (bkz. LicensesSection.tsx'teki kalanGunHesapla), bu yüzden 365
 * günlük lisans süresi gün geçtikçe otomatik olarak geriye doğru düşer. */
export interface ActiveLicenseRecord {
  office: string;
  plan: string;
  seats: number;
  renewal: string;
  status: string;
  /** Gerçek (veritabanındaki) hesaplarda dolu — "Uzat" işlemi bu hesapta
   * veritabanına yazılır. Boşsa satır demo verisidir. */
  email?: string;
  /** "deneme": lisans almamış, 7 günlük deneme sürümündeki hesap (renewal =
   * deneme bitişi). */
  tur?: "lisans" | "deneme";
}

const initialActiveLicenses: ActiveLicenseRecord[] = initialActiveLicensesRaw;

/** Gerçek bir kullanıcı kaydından Lisanslar tablosu satırı üretir. Lisansı
 * olmayan hesaplar "Deneme" olarak, deneme bitiş tarihiyle listelenir. */
function lisansKaydiOlustur(
  kayit: Pick<KullaniciKaydi, "email" | "adSoyadUnvan" | "plan" | "licenseUntil" | "trialStartedAt">,
  now: number,
): ActiveLicenseRecord {
  if (kayit.licenseUntil) {
    const kalanGun = Math.ceil((new Date(kayit.licenseUntil).getTime() - now) / 86_400_000);
    return {
      office: kayit.adSoyadUnvan,
      plan: kayit.plan && kayit.plan !== "Deneme" ? kayit.plan : "Başlangıç",
      seats: 1,
      renewal: kayit.licenseUntil,
      status: kalanGun <= 0 ? "Süresi Doldu" : kalanGun <= 30 ? "Yenileme Yaklaşıyor" : "Aktif",
      email: kayit.email,
      tur: "lisans",
    };
  }
  const denemeBitis = new Date(new Date(kayit.trialStartedAt).getTime() + TRIAL_DAYS * 86_400_000);
  const gecerli = !Number.isNaN(denemeBitis.getTime());
  return {
    office: kayit.adSoyadUnvan,
    plan: "Deneme",
    seats: 1,
    renewal: gecerli ? denemeBitis.toISOString() : new Date(now).toISOString(),
    status: gecerli && denemeBitis.getTime() > now ? "Deneme" : "Deneme Bitti",
    email: kayit.email,
    tur: "deneme",
  };
}

export type TwoFactorMethod = "authenticator" | "sms" | "email";

/** Kurucu > Ayarlar > Roller & İzinler — 2 aşamalı doğrulama durumu.
 * totpSecret yalnızca method "authenticator" iken doludur (bkz.
 * src/lib/totp.ts). SMS/e-posta yöntemleri arayüzde seçilebilir durumda
 * hazır bekler; gerçek bir SMS/e-posta sağlayıcısı (örn. Twilio, SMTP)
 * bağlandığında aktif hale getirilebilir — bkz. kurucuya iletilen özet. */
export interface TwoFactorState {
  enabled: boolean;
  method: TwoFactorMethod | null;
  totpSecret: string | null;
  verifiedAt: string | null;
}

const DEFAULT_TWO_FACTOR: TwoFactorState = {
  enabled: false,
  method: null,
  totpSecret: null,
  verifiedAt: null,
};

export interface FirmaKontor {
  office: string;
  eFaturaKalan: number;
  eFaturaToplam: number;
  eFaturaYenilemeTarihi: string;
  autoRenewEFatura: boolean;
  smsKalan: number;
  smsToplam: number;
  smsYenilemeTarihi: string;
  autoRenewSms: boolean;
}

const BUCKET_TYPE_LABEL: Record<KurucuUserBucket, string> = {
  "smmm-hesaplari": "SMMM",
  "ymm-hesaplari": "YMM",
  "mukellef-hesaplari": "Mükellef",
  "sektorel-hesaplar": "Sektörel",
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

interface KurucuStoreValue {
  /** Veritabanındaki gerçek hesaplar (kontör bakiyeleriyle). */
  hesaplar: HesapOzeti[];
  /** Veritabanı bağlıysa true: demo listeler gizlenir, yalnızca gerçek kayıtlar gösterilir. */
  gercekVeri: boolean;
  hesaplarYuklendi: boolean;
  hesaplariYenile: () => Promise<void>;
  pendingApprovals: PendingApproval[];
  activeAdvisors: ActiveAdvisor[];
  approveAdvisor: (name: string) => void;
  rejectAdvisor: (name: string) => void;

  kurucuUsers: Record<KurucuUserBucket, KurucuUserRow[]>;
  approveUser: (bucket: KurucuUserBucket, email: string) => void;
  toggleUserStatus: (bucket: KurucuUserBucket, email: string) => void;
  createUser: (input: {
    bucket: KurucuUserBucket;
    name: string;
    email: string;
    office: string;
    plan: string;
  }) => void;

  supportTickets: SupportTicket[];
  updateTicketStatus: (id: string, status: string) => void;

  recentSignups: RecentSignup[];
  newSignupsDelta: number;

  billing: BillingSettings;
  firmaKontorleri: FirmaKontor[];
  topUpEFatura: (office: string, amount: number) => void;
  topUpSms: (office: string, amount: number) => void;
  toggleAutoRenew: (office: string, kind: "eFatura" | "sms") => void;
  savePosIntegration: (input: {
    provider: PosSettings["provider"];
    merchantId: string;
    apiKey: string;
    odemeModeli?: PosSettings["odemeModeli"];
    terminalNo?: string;
    apiKullaniciAdi?: string;
    apiSifresi?: string;
    guvenlikAnahtari?: string;
    taksitSayisi?: number;
  }) => void;
  disconnectPos: () => void;
  regenerateApiKey: () => void;
  toggleNotification: (channel: "email" | "sms") => void;
  setEFaturaBillingEntegratoru: (patch: Partial<EFaturaBillingEntegratoru>) => void;
  saveSmsBillingIntegration: (input: { saglayici: string; alanlar: Record<string, string> }) => void;
  disconnectSmsBilling: () => void;
  saveSmtpAyarlari: (input: Omit<SmtpAyarlari, "connected">) => void;
  disconnectSmtp: () => void;

  /** Kurucu > Abonelik & Faturalama > Faturalar / Ödemeler. */
  faturalar: KurucuFaturaRow[];
  odemeler: KurucuOdemeRow[];
  faturaKesSonucuKaydet: (
    id: string,
    sonuc: { ettn: string; belgeTipi: string; gonderimZamani: string },
  ) => void;
  faturaOdemeKaydet: (id: string, yontem: string) => void;

  genelAyarlar: KurucuGenelAyarlari;
  setGenelAyarlar: (patch: Partial<KurucuGenelAyarlari>) => void;

  pushToast: (message: string, tone?: ToastMsg["tone"]) => void;

  /** Kurucu > Lisanslar > Aktif Lisanslar / Lisans Tanımları. */
  activeLicenses: ActiveLicenseRecord[];
  extendLicense: (input: {
    office: string;
    renewal: string;
    plan?: string;
    seats?: number;
    /** Gerçek hesapsa dolu — değişiklik veritabanına yazılır. */
    email?: string;
  }) => Promise<boolean>;

  /** Kurucu > Abonelik & Faturalama > Planlar — aylık/yıllık fiyat girişi. */
  planPricing: PlanPricing[];
  updatePlanPricing: (plan: string, patch: Partial<Pick<PlanPricing, "monthly" | "yearlyMonthly">>) => void;

  /** Kurucu > Ayarlar > Sistem Logları. */
  systemLogs: SystemLogEntry[];
  addSystemLog: (entry: { severity: SystemLogSeverity; category: string; message: string; kaynak?: string }) => void;

  /** Kurucu > Ayarlar > Yedekleme & Güvenlik (demo özelliği — bkz. mock-data.ts). */
  backupHistory: BackupLogEntry[];
  runManualBackup: () => void;
  securityChecks: SecurityCheckItem[];
  rerunSecurityScan: () => void;

  /** Kurucu > Ayarlar > Roller & İzinler — 2 aşamalı doğrulama. */
  twoFactor: TwoFactorState;
  enableTwoFactor: (method: TwoFactorMethod, secret?: string) => void;
  disableTwoFactor: () => void;
}

const KurucuStoreContext = createContext<KurucuStoreValue | null>(null);

export function useKurucuStore() {
  return useContext(KurucuStoreContext);
}

export function KurucuStoreProvider({
  children,
  initialYeniKayitlar = [],
  gercekSupportTickets,
}: {
  children: React.ReactNode;
  /** Veritabanındaki gerçek destek talepleri (bkz. src/app/kurucu/layout.tsx);
   * verilirse demo talepler yerine kullanılır. */
  gercekSupportTickets?: SupportTicket[];
  /** /kayit-ol akışında e-posta+SMS doğrulaması tamamlanan hesaplar — bkz.
   * src/app/kurucu/layout.tsx (gn_yeni_kayitlar cookie'sinden okunur) ve
   * src/app/actions/kayit.ts (verifyRegistration). Bu, plain bir mock-data
   * dizisini mutasyona uğratmaktan daha güvenilirdir: Next.js'in Server
   * Action / Server Component katmanları aynı process içinde bile ayrı modül
   * grafikleri kullanabildiğinden, modül seviyesindeki bir mutasyon her
   * katmanda görünmeyebilir — cookie ise her istekte taze okunur. */
  initialYeniKayitlar?: RecentSignup[];
}) {
  const [pendingApprovals, setPendingApprovals] = useState<PendingApproval[]>(
    initialPendingApprovals,
  );
  const [activeAdvisors, setActiveAdvisors] = useState<ActiveAdvisor[]>(
    initialActiveAdvisors,
  );
  const [kurucuUsers, setKurucuUsers] = useState<
    Record<KurucuUserBucket, KurucuUserRow[]>
  >(initialKurucuUsers);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(
    gercekSupportTickets ?? initialSupportTickets,
  );
  const [supportKaynak, setSupportKaynak] = useState(gercekSupportTickets);
  if (gercekSupportTickets !== supportKaynak) {
    setSupportKaynak(gercekSupportTickets);
    if (gercekSupportTickets) setSupportTickets(gercekSupportTickets);
  }
  const [recentSignups, setRecentSignups] = useState<RecentSignup[]>(() => [
    ...initialYeniKayitlar,
    ...initialRecentSignups,
  ]);
  const [newSignupsDelta, setNewSignupsDelta] = useState(0);

  const [billing, setBilling] = useState<BillingSettings>(() => ({
    ...billingSettingsInitial,
    eFaturaEntegratoru: DEFAULT_EFATURA_BILLING_ENTEGRATORU,
    sms: DEFAULT_SMS_BILLING_ENTEGRASYONU,
    smtp: DEFAULT_SMTP_AYARLARI,
  }));
  const [firmaKontorleri, setFirmaKontorleri] = useState<FirmaKontor[]>(
    firmaKontorleriInitial,
  );
  const [genelAyarlar, setGenelAyarlarState] = useState<KurucuGenelAyarlari>(DEFAULT_KURUCU_GENEL_AYARLARI);
  const [faturalar, setFaturalar] = useState<KurucuFaturaRow[]>(seedFaturalar);
  const [odemeler, setOdemeler] = useState<KurucuOdemeRow[]>(initialPayments);

  const [activeLicenses, setActiveLicenses] = useState<ActiveLicenseRecord[]>(initialActiveLicenses);
  const [planPricing, setPlanPricing] = useState<PlanPricing[]>(planPricingInitial);
  // planPricing artık src/data/plan-pricing.json dosyasında kalıcı olarak
  // tutuluyor (bkz. src/lib/plan-pricing-store.ts ve /api/kurucu/fiyatlandirma)
  // — panel ilk yüklendiğinde en son kaydedilen fiyatları göstermesi için
  // sunucudan çekilir. Dosya henüz yoksa API zaten planPricingInitial'i
  // döndürür, bu yüzden burada ekstra bir "varsayılan" dalı gerekmez.
  useEffect(() => {
    let iptalEdildi = false;
    fetch("/api/kurucu/fiyatlandirma")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { plans?: PlanPricing[] } | null) => {
        if (!iptalEdildi && data?.plans) setPlanPricing(data.plans);
      })
      .catch(() => {
        // Sunucudan okunamazsa sessizce varsayılan (planPricingInitial)
        // state ile devam edilir.
      });
    return () => {
      iptalEdildi = true;
    };
  }, []);

  // Gerçek hesaplar (Supabase) — veritabanı bağlıysa Kullanıcılar, Lisanslar,
  // SMMM/YMM Ağı ve Sektörler yalnızca gerçek kayıtları gösterir (demo listeler
  // gizlenir). Her yönetim işleminden sonra hesaplariYenile() ile tazelenir.
  const [hesaplar, setHesaplar] = useState<HesapOzeti[]>([]);
  const pushToastRef = useRef<((m: string, t?: ToastMsg["tone"]) => void) | null>(null);
  const [gercekVeri, setGercekVeri] = useState(false);
  const [hesaplarYuklendi, setHesaplarYuklendi] = useState(false);

  const hesaplariUygula = useCallback((liste: HesapOzeti[]) => {
    const now = Date.now();
    setHesaplar(liste);
    setGercekVeri(true);
    const kovalar: Record<KurucuUserBucket, KurucuUserRow[]> = {
      "smmm-hesaplari": [],
      "ymm-hesaplari": [],
      "mukellef-hesaplari": [],
      "sektorel-hesaplar": [],
    };
    for (const h of liste) {
      kovalar[hesapKovasi(h)].push({
        name: h.adSoyadUnvan,
        office: h.adSoyadUnvan,
        email: h.email,
        plan: h.plan ?? "Deneme",
        status: hesapDurumEtiketi(h, now),
      });
    }
    setKurucuUsers(kovalar);
    setRecentSignups(
      liste.slice(0, 50).map((k) => ({
        name: k.adSoyadUnvan,
        email: k.email,
        type: k.rol === "smmm" ? (k.meslek === "YMM" ? "YMM" : "SMMM") : k.sektor ? "Sektörel" : "Mükellef",
        date: k.createdAt.slice(0, 10),
        status: hesapDurumEtiketi(k, now),
      })),
    );
    setActiveLicenses(liste.filter((k) => k.durum !== "onay_bekliyor").map((k) => lisansKaydiOlustur(k, now)));
    setPendingApprovals(
      liste
        .filter((k) => k.durum === "onay_bekliyor")
        .map((k) => ({
          name: k.adSoyadUnvan,
          role: k.rol === "smmm" ? (k.meslek ?? "SMMM") : "Mükellef",
          office: k.adSoyadUnvan,
          submitted: k.createdAt.slice(0, 10),
          email: k.email,
        })),
    );
    setActiveAdvisors(
      liste
        .filter((k) => k.rol === "smmm" && k.durum === "aktif")
        .map((k) => ({ name: k.adSoyadUnvan, office: k.adSoyadUnvan, clients: 0, since: k.createdAt.slice(0, 10) })),
    );
  }, []);

  const hesaplariYenile = useCallback(async () => {
    try {
      const s = await kurucuHesaplar();
      if (s.ok && s.yapilandirildi) hesaplariUygula(s.hesaplar);
      else if (!s.ok) pushToastRef.current?.(s.hata, "destructive");
    } catch {
      // Sunucuya ulaşılamazsa mevcut liste korunur
    } finally {
      setHesaplarYuklendi(true);
    }
  }, [hesaplariUygula]);

  useEffect(() => {
    let iptal = false;
    kurucuHesaplar()
      .then((s) => {
        if (iptal) return;
        if (s.ok && s.yapilandirildi) hesaplariUygula(s.hesaplar);
        else if (!s.ok) {
          // Veritabanı bağlı ama okunamadı: demo listeleri gösterme, boş + uyarı
          hesaplariUygula([]);
          pushToastRef.current?.(s.hata, "destructive");
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!iptal) setHesaplarYuklendi(true);
      });
    return () => {
      iptal = true;
    };
  }, [hesaplariUygula]);

  // Gerçek ödemeler (Supabase) — lisans satın alma akışında activateLicense()
  // tarafından yazılır (bkz. /api/kurucu/odemeler).
  useEffect(() => {
    let iptalEdildi = false;
    fetch("/api/kurucu/odemeler")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { odemeler?: OdemeKaydi[] } | null) => {
        if (iptalEdildi || !data?.odemeler?.length) return;
        // id'nin "ODM-" önekinden sonraki kısmı Supabase'teki ham (uuid) id
        // ile birebir aynı tutulur — yalnızca görüntüleme için kısaltılmaz.
        // Bu sayede aşağıdaki dedupe, React Strict Mode'un efekti iki kez
        // çalıştırdığı (dev ortamı) durumda bile tekrarlı satır eklemez.
        const yeniIdler = new Set(data.odemeler.map((o) => `ODM-${o.id}`));
        const yeniRows: KurucuOdemeRow[] = data.odemeler.map((odeme) => ({
          id: `ODM-${odeme.id}`,
          office: odeme.office,
          amount: formatCurrency(odeme.tutar),
          method: odeme.yontem,
          date: odeme.createdAt.slice(0, 10),
        }));
        setOdemeler((prev) => [...yeniRows, ...prev.filter((p) => !yeniIdler.has(p.id))]);

        // Lisans satın alma akışında kart bilgisi girilip ödeme (mock) hemen
        // onaylandığı için, gerçek bir e-Fatura sisteminde olduğu gibi bu
        // ödemeye karşılık gelen fatura da otomatik ve doğrudan "Ödendi"
        // durumunda oluşturulur — kurucunun elle "Fatura Kes" yapmasına
        // gerek kalmaz (bu akış yalnızca önceden var olan mock müşteriler
        // için manuel Taslak → Kes → Öde adımlarını kullanır).
        const yeniFaturaIdler = new Set(data.odemeler.map((o) => `FTR-${o.id}`));
        const yeniFaturaRows: KurucuFaturaRow[] = data.odemeler.map((odeme) => ({
          id: `FTR-${odeme.id}`,
          office: odeme.office,
          amount: formatCurrency(odeme.tutar),
          date: odeme.createdAt.slice(0, 10),
          status: "Ödendi",
          ettn: "",
          belgeTipi: "",
          gonderimZamani: "",
        }));
        setFaturalar((prev) => [...yeniFaturaRows, ...prev.filter((f) => !yeniFaturaIdler.has(f.id))]);
      })
      .catch(() => {
        // sessizce yutulur
      });
    return () => {
      iptalEdildi = true;
    };
  }, []);

  const [systemLogs, setSystemLogs] = useState<SystemLogEntry[]>(systemLogsInitial);
  const [backupHistory, setBackupHistory] = useState<BackupLogEntry[]>(backupHistoryInitial);
  const [securityChecks, setSecurityChecks] = useState<SecurityCheckItem[]>(securityChecksInitial);
  const [twoFactor, setTwoFactor] = useState<TwoFactorState>(DEFAULT_TWO_FACTOR);
  const logIdRef = useRef(9200);
  const backupIdRef = useRef(232);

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

  const pushToast = useCallback<KurucuStoreValue["pushToast"]>(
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

  useEffect(() => {
    pushToastRef.current = pushToast;
  }, [pushToast]);

  const addSystemLog = useCallback<KurucuStoreValue["addSystemLog"]>(
    ({ severity, category, message, kaynak = "Kurucu Paneli" }) => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const time = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
      const id = `LOG-${logIdRef.current++}`;
      setSystemLogs((prev) => [{ id, time, severity, category, message, kaynak }, ...prev]);
    },
    [],
  );

  const approveAdvisor = useCallback<KurucuStoreValue["approveAdvisor"]>(
    (name) => {
      // Read the current list from the closure instead of reaching into a
      // different state's updater (setActiveAdvisors called from inside
      // setPendingApprovals's updater is the same "update a component
      // while rendering a different one" anti-pattern that crashed the
      // Market purchase flow — each setState call here is now a plain,
      // independent statement.
      const found = pendingApprovals.find((p) => p.name === name);
      setPendingApprovals((prev) => prev.filter((p) => p.name !== name));
      if (found) {
        setActiveAdvisors((advisors) => [
          { name: found.name, office: found.office, clients: 0, since: todayIso() },
          ...advisors,
        ]);
      }
      pushToast(`${name} onaylandı ve ağa eklendi.`, "success");
      addSystemLog({ severity: "success", category: "SMMM/YMM Ağı", message: `${name} başvurusu onaylandı ve danışman ağına eklendi.` });
    },
    [pendingApprovals, pushToast, addSystemLog],
  );

  const rejectAdvisor = useCallback<KurucuStoreValue["rejectAdvisor"]>(
    (name) => {
      setPendingApprovals((prev) => prev.filter((p) => p.name !== name));
      pushToast(`${name} başvurusu reddedildi.`, "destructive");
      addSystemLog({ severity: "warning", category: "SMMM/YMM Ağı", message: `${name} başvurusu reddedildi.` });
    },
    [pushToast, addSystemLog],
  );

  const approveUser = useCallback<KurucuStoreValue["approveUser"]>(
    (bucket, email) => {
      setKurucuUsers((prev) => ({
        ...prev,
        [bucket]: prev[bucket].map((u) =>
          u.email === email ? { ...u, status: "Aktif" } : u,
        ),
      }));
      pushToast("Hesap onaylandı.", "success");
      addSystemLog({ severity: "success", category: "Kullanıcı", message: `${email} hesabı onaylandı.` });
    },
    [pushToast, addSystemLog],
  );

  const toggleUserStatus = useCallback<KurucuStoreValue["toggleUserStatus"]>(
    (bucket, email) => {
      let yeniDurum = "";
      setKurucuUsers((prev) => ({
        ...prev,
        [bucket]: prev[bucket].map((u) => {
          if (u.email !== email) return u;
          yeniDurum = u.status === "Aktif" ? "Pasif" : "Aktif";
          return { ...u, status: yeniDurum };
        }),
      }));
      pushToast("Hesap durumu güncellendi.", "info");
      addSystemLog({
        severity: yeniDurum === "Pasif" ? "warning" : "info",
        category: "Kullanıcı",
        message: `${email} hesabı ${yeniDurum || "güncellendi"} duruma getirildi.`,
      });
    },
    [pushToast, addSystemLog],
  );

  const createUser = useCallback<KurucuStoreValue["createUser"]>(
    ({ bucket, name, email, office, plan }) => {
      const row: KurucuUserRow = { name, office, email, plan, status: "Onay Bekliyor" };
      setKurucuUsers((prev) => ({
        ...prev,
        [bucket]: [row, ...prev[bucket]],
      }));
      setRecentSignups((prev) => [
        {
          name,
          email,
          type: BUCKET_TYPE_LABEL[bucket],
          date: todayIso(),
          status: "Onay Bekliyor",
        },
        ...prev,
      ]);
      setNewSignupsDelta((d) => d + 1);
      pushToast(`${name} için hesap oluşturuldu — onay bekliyor.`, "success");
      addSystemLog({ severity: "info", category: "Kullanıcı", message: `${office} için yeni bir ${BUCKET_TYPE_LABEL[bucket]} hesabı oluşturuldu (onay bekliyor).` });
    },
    [pushToast, addSystemLog],
  );

  const updateTicketStatus = useCallback<KurucuStoreValue["updateTicketStatus"]>(
    (id, status) => {
      setSupportTickets((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status } : t)),
      );
      pushToast(`${id} durumu "${status}" olarak güncellendi.`, "info");
      addSystemLog({
        severity: status === "Kapalı" ? "success" : "info",
        category: "Destek",
        message: `${id} numaralı destek talebinin durumu "${status}" olarak güncellendi.`,
      });
    },
    [pushToast, addSystemLog],
  );

  const topUpEFatura = useCallback<KurucuStoreValue["topUpEFatura"]>(
    (office, amount) => {
      setFirmaKontorleri((prev) =>
        prev.map((f) =>
          f.office === office
            ? {
                ...f,
                eFaturaKalan: f.eFaturaKalan + amount,
                eFaturaToplam: f.eFaturaToplam + amount,
              }
            : f,
        ),
      );
      pushToast(`${office} için ${amount} adet e-Belge kontörü yüklendi.`, "success");
    },
    [pushToast],
  );

  const topUpSms = useCallback<KurucuStoreValue["topUpSms"]>(
    (office, amount) => {
      setFirmaKontorleri((prev) =>
        prev.map((f) =>
          f.office === office
            ? {
                ...f,
                smsKalan: f.smsKalan + amount,
                smsToplam: f.smsToplam + amount,
              }
            : f,
        ),
      );
      pushToast(`${office} için ${amount} adet SMS kontörü yüklendi.`, "success");
    },
    [pushToast],
  );

  const toggleAutoRenew = useCallback<KurucuStoreValue["toggleAutoRenew"]>(
    (office, kind) => {
      setFirmaKontorleri((prev) =>
        prev.map((f) =>
          f.office === office
            ? kind === "eFatura"
              ? { ...f, autoRenewEFatura: !f.autoRenewEFatura }
              : { ...f, autoRenewSms: !f.autoRenewSms }
            : f,
        ),
      );
      pushToast(
        kind === "eFatura"
          ? `${office} için e-Belge otomatik yenileme tercihi güncellendi.`
          : `${office} için SMS otomatik yenileme tercihi güncellendi.`,
        "info",
      );
    },
    [pushToast],
  );

  const savePosIntegration = useCallback<KurucuStoreValue["savePosIntegration"]>(
    ({ provider, merchantId, apiKey, odemeModeli, terminalNo, apiKullaniciAdi, apiSifresi, guvenlikAnahtari, taksitSayisi }) => {
      setBilling((prev) => ({
        ...prev,
        pos: {
          connected: true,
          provider,
          merchantId,
          apiKey,
          odemeModeli: odemeModeli ?? "",
          terminalNo: terminalNo ?? "",
          apiKullaniciAdi: apiKullaniciAdi ?? "",
          apiSifresi: apiSifresi ?? "",
          guvenlikAnahtari: guvenlikAnahtari ?? "",
          taksitSayisi: taksitSayisi ?? 1,
        },
      }));
      pushToast(`${provider} sanal POS entegrasyonu bağlandı.`, "success");
    },
    [pushToast],
  );

  const disconnectPos = useCallback<KurucuStoreValue["disconnectPos"]>(() => {
    setBilling((prev) => ({
      ...prev,
      pos: { ...prev.pos, connected: false },
    }));
    pushToast("Sanal POS bağlantısı kesildi.", "destructive");
  }, [pushToast]);

  const regenerateApiKey = useCallback<KurucuStoreValue["regenerateApiKey"]>(() => {
    const key = `gn_test_sk_${Math.random().toString(16).slice(2, 18)}`;
    setBilling((prev) => ({ ...prev, apiAccessKey: key }));
    pushToast("API erişim anahtarı yeniden oluşturuldu.", "success");
  }, [pushToast]);

  const setEFaturaBillingEntegratoru = useCallback<KurucuStoreValue["setEFaturaBillingEntegratoru"]>(
    (patch) => {
      setBilling((prev) => ({
        ...prev,
        eFaturaEntegratoru: { ...prev.eFaturaEntegratoru, ...patch },
      }));
    },
    [],
  );

  const saveSmsBillingIntegration = useCallback<KurucuStoreValue["saveSmsBillingIntegration"]>(
    ({ saglayici, alanlar }) => {
      setBilling((prev) => ({
        ...prev,
        sms: { connected: true, saglayici, alanlar },
      }));
      const ad = SMS_SAGLAYICILARI.find((s) => s.key === saglayici)?.ad ?? saglayici;
      pushToast(`"${ad}" SMS entegrasyonu bağlandı (demo).`, "success");
    },
    [pushToast],
  );

  const disconnectSmsBilling = useCallback<KurucuStoreValue["disconnectSmsBilling"]>(() => {
    setBilling((prev) => ({ ...prev, sms: { ...prev.sms, connected: false } }));
    pushToast("SMS entegrasyonu bağlantısı kesildi.", "destructive");
  }, [pushToast]);

  const saveSmtpAyarlari = useCallback<KurucuStoreValue["saveSmtpAyarlari"]>(
    (input) => {
      setBilling((prev) => ({ ...prev, smtp: { ...input, connected: true } }));
      pushToast("E-posta (SMTP) ayarları kaydedildi (demo).", "success");
    },
    [pushToast],
  );

  const disconnectSmtp = useCallback<KurucuStoreValue["disconnectSmtp"]>(() => {
    setBilling((prev) => ({ ...prev, smtp: { ...prev.smtp, connected: false } }));
    pushToast("E-posta (SMTP) bağlantısı kesildi.", "destructive");
  }, [pushToast]);

  const faturaKesSonucuKaydet = useCallback<KurucuStoreValue["faturaKesSonucuKaydet"]>(
    (id, sonuc) => {
      setFaturalar((prev) =>
        prev.map((f) =>
          f.id === id
            ? {
                ...f,
                ettn: sonuc.ettn,
                belgeTipi: sonuc.belgeTipi,
                gonderimZamani: sonuc.gonderimZamani,
                status: f.status === "Taslak" ? "Ödenmedi" : f.status,
              }
            : f,
        ),
      );
      pushToast(`${id} için ${sonuc.belgeTipi} İsNet ile kesildi (demo).`, "success");
    },
    [pushToast],
  );

  const faturaOdemeKaydet = useCallback<KurucuStoreValue["faturaOdemeKaydet"]>(
    (id, yontem) => {
      const fatura = faturalar.find((f) => f.id === id);
      setFaturalar((prev) => prev.map((f) => (f.id === id ? { ...f, status: "Ödendi" } : f)));
      if (fatura) {
        setOdemeler((prev) => [
          {
            id: `ODM-${Math.floor(90000 + Math.random() * 9000)}`,
            office: fatura.office,
            amount: fatura.amount,
            method: yontem,
            date: todayIso(),
          },
          ...prev,
        ]);
      }
      pushToast(`${id} için ödeme alındı (demo) — ${yontem}.`, "success");
      addSystemLog({ severity: "success", category: "Ödeme", message: `${fatura?.office ?? id} için ${id} numaralı fatura ödemesi alındı (${yontem}).` });
    },
    [faturalar, pushToast, addSystemLog],
  );

  const extendLicense = useCallback<KurucuStoreValue["extendLicense"]>(
    async ({ office, renewal, plan, seats, email }) => {
      if (email) {
        const sonuc = await lisansSuresiBelirle({ email, bitis: renewal, plan });
        if (!sonuc.ok || !sonuc.licenseUntil) {
          pushToast(sonuc.hata ?? "Lisans kaydedilemedi.", "destructive");
          return false;
        }
        const yeniRenewal = sonuc.licenseUntil;
        setActiveLicenses((prev) =>
          prev.map((l) =>
            l.email === email
              ? lisansKaydiOlustur(
                  {
                    email,
                    adSoyadUnvan: l.office,
                    plan: plan ?? (l.tur === "deneme" ? "Başlangıç" : l.plan),
                    licenseUntil: yeniRenewal,
                    trialStartedAt: "",
                  },
                  Date.now(),
                )
              : l,
          ),
        );
        setKurucuUsers((prev) => {
          const next = { ...prev };
          for (const bucket of Object.keys(next) as KurucuUserBucket[]) {
            next[bucket] = next[bucket].map((u) =>
              u.email === email
                ? {
                    ...u,
                    status: new Date(yeniRenewal).getTime() > Date.now() ? "Aktif" : "Pasif",
                    ...(plan ? { plan } : u.plan === "Deneme" ? { plan: "Başlangıç" } : {}),
                  }
                : u,
            );
          }
          return next;
        });
        pushToast(`${office} için lisans ${formatDate(renewal)} tarihine kadar tanımlandı.`, "success");
        addSystemLog({
          severity: "info",
          category: "Lisans",
          message: `${office} (${email}) lisansı ${formatDate(renewal)} tarihine kadar uzatıldı/tanımlandı${plan ? ` — plan: ${plan}` : ""}.`,
        });
        void hesaplariYenile();
        return true;
      }
      const renewalTime = new Date(renewal).getTime();
      const kalanGun = Number.isNaN(renewalTime) ? 0 : Math.ceil((renewalTime - Date.now()) / 86_400_000);
      const status = kalanGun <= 0 ? "Süresi Doldu" : kalanGun <= 30 ? "Yenileme Yaklaşıyor" : "Aktif";
      setActiveLicenses((prev) => {
        const exists = prev.some((l) => l.office === office);
        if (exists) {
          return prev.map((l) =>
            l.office === office
              ? {
                  ...l,
                  renewal,
                  status,
                  ...(plan ? { plan } : {}),
                  ...(seats ? { seats } : {}),
                }
              : l,
          );
        }
        return [{ office, plan: plan || "Başlangıç", seats: seats || 1, renewal, status }, ...prev];
      });
      pushToast(`${office} için lisans ${formatDate(renewal)} tarihine kadar uzatıldı.`, "success");
      addSystemLog({
        severity: "info",
        category: "Lisans",
        message: `${office} ofisinin lisansı ${formatDate(renewal)} tarihine kadar uzatıldı/tanımlandı.`,
      });
      return true;
    },
    [pushToast, addSystemLog, hesaplariYenile],
  );

  const updatePlanPricing = useCallback<KurucuStoreValue["updatePlanPricing"]>(
    (plan, patch) => {
      setPlanPricing((prev) => {
        const next = prev.map((p) => (p.plan === plan ? { ...p, ...patch } : p));
        // Public /fiyatlandirma sayfasının her istekte okuduğu dosyaya
        // yaz — böylece buradaki değişiklik gerçekten siteye yansır (bkz.
        // src/lib/plan-pricing-store.ts). "fire and forget": UI zaten
        // yukarıdaki setPlanPricing ile anında güncellendi; burada yalnızca
        // kalıcı depoya yazma hatası varsa kullanıcı uyarılır.
        fetch("/api/kurucu/fiyatlandirma", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plans: next }),
        })
          .then((res) => {
            if (!res.ok) throw new Error(String(res.status));
          })
          .catch(() => {
            pushToast(
              "Fiyat arayüzde güncellendi ama sunucuya kaydedilemedi — sayfayı yenilersen eski değere dönebilir.",
              "destructive",
            );
          });
        return next;
      });
      pushToast(`${plan} planı fiyatlandırması güncellendi.`, "success");
      addSystemLog({ severity: "info", category: "Faturalama", message: `${plan} planının abonelik fiyatlandırması güncellendi.` });
    },
    [pushToast, addSystemLog],
  );

  const runManualBackup = useCallback<KurucuStoreValue["runManualBackup"]>(() => {
    pushToast("Manuel yedekleme başlatıldı...", "info");
    setTimeout(() => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const time = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
      const id = `YDK-${backupIdRef.current++}`;
      const size = `${(3.8 + Math.random() * 0.8).toFixed(1)} GB`;
      const duration = `${2 + Math.floor(Math.random() * 2)} dk ${10 + Math.floor(Math.random() * 50)} sn`;
      setBackupHistory((prev) => [{ id, time, type: "Manuel", status: "Başarılı", size, duration }, ...prev]);
      pushToast("Manuel yedekleme başarıyla tamamlandı.", "success");
      addSystemLog({ severity: "success", category: "Yedekleme", message: "Manuel yedekleme başarıyla tamamlandı." });
    }, 1400);
  }, [pushToast, addSystemLog]);

  const rerunSecurityScan = useCallback<KurucuStoreValue["rerunSecurityScan"]>(() => {
    pushToast("Güvenlik taraması başlatıldı...", "info");
    setTimeout(() => {
      const today = todayIso();
      setSecurityChecks((prev) => prev.map((c) => ({ ...c, sonKontrol: today })));
      pushToast("Güvenlik taraması tamamlandı: kritik açık bulunamadı.", "success");
      addSystemLog({ severity: "success", category: "Güvenlik", message: "Planlı güvenlik taraması tamamlandı, kritik açık bulunamadı." });
    }, 1200);
  }, [pushToast, addSystemLog]);

  const enableTwoFactor = useCallback<KurucuStoreValue["enableTwoFactor"]>(
    (method, secret) => {
      setTwoFactor({
        enabled: true,
        method,
        totpSecret: method === "authenticator" ? secret ?? null : null,
        verifiedAt: todayIso(),
      });
      const methodLabel = method === "authenticator" ? "Authenticator Uygulaması" : method === "sms" ? "SMS" : "E-posta";
      pushToast("İki aşamalı doğrulama etkinleştirildi.", "success");
      addSystemLog({ severity: "success", category: "Güvenlik", message: `Kurucu hesabı için iki aşamalı doğrulama (${methodLabel}) etkinleştirildi.` });
    },
    [pushToast, addSystemLog],
  );

  const disableTwoFactor = useCallback<KurucuStoreValue["disableTwoFactor"]>(() => {
    setTwoFactor(DEFAULT_TWO_FACTOR);
    pushToast("İki aşamalı doğrulama devre dışı bırakıldı.", "destructive");
    addSystemLog({ severity: "warning", category: "Güvenlik", message: "Kurucu hesabı için iki aşamalı doğrulama devre dışı bırakıldı." });
  }, [pushToast, addSystemLog]);

  const toggleNotification = useCallback<KurucuStoreValue["toggleNotification"]>(
    (channel) => {
      setBilling((prev) =>
        channel === "email"
          ? { ...prev, notifyEmail: !prev.notifyEmail }
          : { ...prev, notifySms: !prev.notifySms },
      );
      pushToast("Bildirim tercihi güncellendi.", "info");
    },
    [pushToast],
  );

  const setGenelAyarlar = useCallback<KurucuStoreValue["setGenelAyarlar"]>((patch) => {
    setGenelAyarlarState((prev) => ({ ...prev, ...patch }));
  }, []);

  const value = useMemo<KurucuStoreValue>(
    () => ({
      hesaplar,
      gercekVeri,
      hesaplarYuklendi,
      hesaplariYenile,
      pendingApprovals,
      activeAdvisors,
      approveAdvisor,
      rejectAdvisor,
      kurucuUsers,
      approveUser,
      toggleUserStatus,
      createUser,
      supportTickets,
      updateTicketStatus,
      recentSignups,
      newSignupsDelta,
      billing,
      firmaKontorleri,
      topUpEFatura,
      topUpSms,
      toggleAutoRenew,
      savePosIntegration,
      disconnectPos,
      regenerateApiKey,
      toggleNotification,
      setEFaturaBillingEntegratoru,
      saveSmsBillingIntegration,
      disconnectSmsBilling,
      saveSmtpAyarlari,
      disconnectSmtp,
      faturalar,
      odemeler,
      faturaKesSonucuKaydet,
      faturaOdemeKaydet,
      genelAyarlar,
      setGenelAyarlar,
      pushToast,
      activeLicenses,
      extendLicense,
      planPricing,
      updatePlanPricing,
      systemLogs,
      addSystemLog,
      backupHistory,
      runManualBackup,
      securityChecks,
      rerunSecurityScan,
      twoFactor,
      enableTwoFactor,
      disableTwoFactor,
    }),
    [
      hesaplar,
      gercekVeri,
      hesaplarYuklendi,
      hesaplariYenile,
      pendingApprovals,
      activeAdvisors,
      approveAdvisor,
      rejectAdvisor,
      kurucuUsers,
      approveUser,
      toggleUserStatus,
      createUser,
      supportTickets,
      updateTicketStatus,
      recentSignups,
      newSignupsDelta,
      billing,
      firmaKontorleri,
      topUpEFatura,
      topUpSms,
      toggleAutoRenew,
      savePosIntegration,
      disconnectPos,
      regenerateApiKey,
      toggleNotification,
      setEFaturaBillingEntegratoru,
      saveSmsBillingIntegration,
      disconnectSmsBilling,
      saveSmtpAyarlari,
      disconnectSmtp,
      faturalar,
      odemeler,
      faturaKesSonucuKaydet,
      faturaOdemeKaydet,
      genelAyarlar,
      setGenelAyarlar,
      pushToast,
      activeLicenses,
      extendLicense,
      planPricing,
      updatePlanPricing,
      systemLogs,
      addSystemLog,
      backupHistory,
      runManualBackup,
      securityChecks,
      rerunSecurityScan,
      twoFactor,
      enableTwoFactor,
      disableTwoFactor,
    ],
  );

  return (
    <KurucuStoreContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </KurucuStoreContext.Provider>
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
