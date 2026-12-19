"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Coins,
  Copy,
  KeyRound,
  Loader2,
  Mail,
  MessageSquare,
  Minus,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import { useKurucuStore } from "@/lib/kurucu-store";
import {
  kurucuHesapDetay,
  kurucuHesapDurum,
  kurucuHesapGuncelle,
  kurucuHesapSil,
  kurucuKontor,
  kurucuSifreLinki,
} from "@/app/actions/kurucu-hesap";
import type { KullaniciKaydi } from "@/lib/kullanicilar-store";
import {
  DURUM_ETIKETI,
  PLANLAR,
  SEKTORLER,
  gunSonuIso,
  isoGun,
  sektorAdi,
  tarihGoster,
  telefonGoster,
} from "./hesap-ortak";

function kalanGun(iso: string) {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}

/** Mevcut bitişten (geçmişteyse bugünden) itibaren ay ekler → "YYYY-MM-DD" */
function ayEkle(bitisIso: string | null, ay: number) {
  const d = new Date(Math.max(Date.now(), bitisIso ? new Date(bitisIso).getTime() : 0));
  d.setMonth(d.getMonth() + ay);
  return d.toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
}

export type HesapSekmesi = "genel" | "duzenle" | "lisans" | "kontor" | "guvenlik";

type Detay = Extract<Awaited<ReturnType<typeof kurucuHesapDetay>>, { ok: true }>;

const girdi =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary disabled:opacity-60";
const birincil =
  "flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50";
const ikincil =
  "flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50";

const SEKMELER: { id: HesapSekmesi; etiket: string; Ikon: typeof UserRound }[] = [
  { id: "genel", etiket: "Bilgiler", Ikon: UserRound },
  { id: "duzenle", etiket: "Düzenle", Ikon: Pencil },
  { id: "lisans", etiket: "Lisans", Ikon: ShieldCheck },
  { id: "kontor", etiket: "Kontör", Ikon: Coins },
  { id: "guvenlik", etiket: "Şifre & Erişim", Ikon: KeyRound },
];

/**
 * Kurucu Paneli'nde bir hesabın tüm yönetimi tek pencerede: bilgileri görme,
 * düzenleme (e-posta/telefon dahil), lisans, kontör, şifre belirleme linki,
 * erişimi kapatma ve silme. Kullanıcılar, Lisanslar, SMMM/YMM Ağı ve
 * Sektörler ekranları aynı pencereyi açar.
 */
export function HesapYonetimModal({
  email,
  sekme = "genel",
  onClose,
}: {
  email: string;
  sekme?: HesapSekmesi;
  onClose: () => void;
}) {
  const store = useKurucuStore();
  const [aktifEmail, setAktifEmail] = useState(email);
  const [aktifSekme, setAktifSekme] = useState<HesapSekmesi>(sekme);
  const [detay, setDetay] = useState<Detay | null>(null);
  const [hata, setHata] = useState("");
  const [mesgul, setMesgul] = useState("");

  const yukle = useCallback(async (e: string) => {
    const d = await kurucuHesapDetay(e);
    if (d.ok) {
      setDetay(d);
      setHata("");
    } else setHata(d.hata);
  }, []);

  useEffect(() => {
    let iptal = false;
    kurucuHesapDetay(aktifEmail).then((d) => {
      if (iptal) return;
      if (d.ok) setDetay(d);
      else setHata(d.hata);
    });
    return () => {
      iptal = true;
    };
  }, [aktifEmail]);

  /** Bir işlemi çalıştırır; başarılıysa ayrıntıyı ve listeyi tazeler. */
  const calistir = async <T extends { ok: boolean; hata?: string }>(ad: string, is: () => Promise<T>, basari?: (s: T) => string | void) => {
    setMesgul(ad);
    try {
      const s = await is();
      if (!s.ok) {
        store?.pushToast((s as { hata?: string }).hata ?? "İşlem yapılamadı.", "destructive");
        return s;
      }
      const m = basari?.(s);
      if (m) store?.pushToast(m, "success");
      await store?.hesaplariYenile();
      return s;
    } catch {
      store?.pushToast("Sunucuya ulaşılamadı, tekrar deneyin.", "destructive");
      return null;
    } finally {
      setMesgul("");
    }
  };

  const k = detay?.kayit;
  const baslik = k ? k.adSoyadUnvan : "Hesap";

  return (
    <Modal title={baslik} onClose={() => (mesgul ? undefined : onClose())} maxWidth="max-w-3xl">
      {!detay ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-text">
          {hata ? (
            <span className="text-destructive-text">{hata}</span>
          ) : (
            <>
              <Loader2 size={16} className="animate-spin" /> Hesap bilgileri yükleniyor…
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted-text">{k!.email}</span>
            <DurumRozeti durum={k!.durum} />
            <span className="rounded-full bg-muted-bg px-2 py-0.5 font-semibold text-foreground/70">
              {k!.rol === "smmm" ? (k!.meslek ?? "SMMM") : k!.sektor ? `Sektörel · ${sektorAdi(k!.sektor)}` : "Mükellef"}
            </span>
          </div>

          <div className="flex gap-1 overflow-x-auto rounded-xl bg-muted-bg p-1 [scrollbar-width:none]">
            {SEKMELER.filter((s) => s.id !== "kontor" || k!.rol === "mukellef").map(({ id, etiket, Ikon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setAktifSekme(id)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                  aktifSekme === id ? "bg-card text-foreground shadow-sm" : "text-muted-text hover:text-foreground",
                )}
              >
                <Ikon size={13} /> {etiket}
              </button>
            ))}
          </div>

          {aktifSekme === "genel" ? <GenelSekme d={detay} /> : null}
          {aktifSekme === "duzenle" ? (
            <DuzenleSekmesi
              kayit={k!}
              mesgul={mesgul === "duzenle"}
              onKaydet={async (g) => {
                const s = await calistir("duzenle", () => kurucuHesapGuncelle(k!.email, g), () => "Hesap bilgileri güncellendi.");
                if (s && s.ok && "email" in s && s.email !== aktifEmail) setAktifEmail(s.email as string);
                else if (s?.ok) await yukle(k!.email);
              }}
            />
          ) : null}
          {aktifSekme === "lisans" ? (
            <LisansSekmesi
              kayit={k!}
              mesgul={mesgul === "lisans"}
              onKaydet={async (licenseUntil, plan) => {
                const s = await calistir(
                  "lisans",
                  () => kurucuHesapGuncelle(k!.email, { licenseUntil, plan }),
                  () => (licenseUntil ? "Lisans güncellendi. Müşteri panelinde en geç 1 dakika içinde görünür." : "Lisans kaldırıldı; hesap deneme durumuna döndü."),
                );
                if (s?.ok) await yukle(k!.email);
              }}
            />
          ) : null}
          {aktifSekme === "kontor" ? (
            <KontorSekmesi
              d={detay}
              mesgul={mesgul}
              onIslem={async (urun, islem, miktar) => {
                const s = await calistir(`kontor-${urun}`, () => kurucuKontor(k!.email, urun, islem, miktar), (r) =>
                  "yeni" in r ? `Yeni bakiye: ${(r.yeni as number).toLocaleString("tr-TR")}` : undefined,
                );
                if (s?.ok) await yukle(k!.email);
              }}
            />
          ) : null}
          {aktifSekme === "guvenlik" ? (
            <GuvenlikSekmesi
              d={detay}
              mesgul={mesgul}
              onLink={async (kanal) => {
                const s = await calistir("link", () => kurucuSifreLinki(k!.email, kanal), (r) => ("mesaj" in r ? (r.mesaj as string) : undefined));
                return s && s.ok && "link" in s ? (s.link as string) : null;
              }}
              onDurum={async (durum) => {
                const s = await calistir("durum", () => kurucuHesapDurum(k!.email, durum), () =>
                  durum === "aktif" ? "Hesap etkinleştirildi." : "Hesap pasife alındı; müşteri en geç 1 dakika içinde oturumdan çıkarılır.",
                );
                if (s?.ok) await yukle(k!.email);
              }}
              onSil={async (onay) => {
                const s = await calistir("sil", () => kurucuHesapSil(k!.email, onay), () => `${k!.adSoyadUnvan} hesabı silindi.`);
                if (s?.ok) onClose();
              }}
            />
          ) : null}
        </div>
      )}
    </Modal>
  );
}

export function DurumRozeti({ durum }: { durum: string }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 font-semibold",
        durum === "aktif" && "bg-success-bg text-success-text",
        durum === "pasif" && "bg-destructive-bg text-destructive-text",
        durum === "onay_bekliyor" && "bg-warning-bg-strong text-warning-text",
      )}
    >
      {DURUM_ETIKETI[durum] ?? durum}
    </span>
  );
}

function Satir({ etiket, deger }: { etiket: string; deger: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border border-border px-3 py-2">
      <span className="text-[11px] font-medium text-muted-text">{etiket}</span>
      <span className="break-words text-sm text-foreground">{deger || "—"}</span>
    </div>
  );
}

function GenelSekme({ d }: { d: Detay }) {
  const k = d.kayit;
  const lisansGun = k.licenseUntil ? kalanGun(k.licenseUntil) : null;
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Satir etiket="Ad soyad / unvan" deger={k.adSoyadUnvan} />
        <Satir etiket="E-posta" deger={k.email} />
        <Satir etiket="Cep telefonu" deger={telefonGoster(k.telefon)} />
        <Satir etiket={k.hesapTuru === "tuzel" ? "VKN" : "TCKN / VKN"} deger={k.vknTckn} />
        <Satir etiket="Vergi dairesi" deger={k.vergiDairesi} />
        <Satir etiket="Hesap türü" deger={k.hesapTuru === "tuzel" ? "Tüzel kişi (şirket)" : "Şahıs"} />
        <Satir etiket="Kayıt tarihi" deger={tarihGoster(k.createdAt, true)} />
        <Satir etiket="Son giriş" deger={tarihGoster(d.sonGiris, true)} />
        <Satir etiket="Plan" deger={k.plan ?? "Deneme"} />
        <Satir
          etiket="Lisans bitişi"
          deger={k.licenseUntil ? `${tarihGoster(k.licenseUntil)} (${lisansGun! > 0 ? `${lisansGun} gün kaldı` : "süresi doldu"})` : "Lisans yok (deneme)"}
        />
        {k.rol === "mukellef" ? (
          <>
            <Satir etiket="E-Belge kontörü" deger={d.kontor["efatura-kontor"].toLocaleString("tr-TR")} />
            <Satir etiket="SMS kontörü" deger={d.kontor["sms-kontor"].toLocaleString("tr-TR")} />
          </>
        ) : null}
      </div>
      {k.kurucuNotu ? (
        <div className="rounded-lg bg-warning-bg px-3 py-2 text-xs text-warning-text">
          <b>Yönetim notu:</b> {k.kurucuNotu}
        </div>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-foreground/80">Ödemeler</span>
        {d.odemeler.length === 0 ? (
          <span className="text-xs text-muted-text">Bu hesaba ait ödeme kaydı yok.</span>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            {d.odemeler.map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-2 border-b border-border px-3 py-2 text-xs last:border-b-0">
                <span>{tarihGoster(o.tarih)} · {o.plan} ({o.donem === "yillik" ? "Yıllık" : "Aylık"})</span>
                <span className="text-muted-text">{o.yontem}</span>
                <span className="font-semibold tabular-nums">{o.tutar.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function DuzenleSekmesi({
  kayit,
  mesgul,
  onKaydet,
}: {
  kayit: KullaniciKaydi;
  mesgul: boolean;
  onKaydet: (g: Parameters<typeof kurucuHesapGuncelle>[1]) => void;
}) {
  const [f, setF] = useState({
    adSoyadUnvan: kayit.adSoyadUnvan,
    email: kayit.email,
    telefon: kayit.telefon ? `0${kayit.telefon}` : "",
    vknTckn: kayit.vknTckn ?? "",
    vergiDairesi: kayit.vergiDairesi ?? "",
    hesapTuru: kayit.hesapTuru,
    rol: kayit.rol,
    meslek: kayit.meslek ?? "SMMM",
    sektor: kayit.sektor ?? "",
    kurucuNotu: kayit.kurucuNotu ?? "",
  });
  const g = (p: Partial<typeof f>) => setF((o) => ({ ...o, ...p }));
  const emailDegisti = f.email.trim().toLowerCase() !== kayit.email;
  const rolDegisti = f.rol !== kayit.rol;

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onKaydet({
          adSoyadUnvan: f.adSoyadUnvan,
          email: f.email,
          telefon: f.telefon.trim() || null,
          vknTckn: f.vknTckn.trim() || null,
          vergiDairesi: f.vergiDairesi.trim() || null,
          hesapTuru: f.hesapTuru,
          rol: f.rol,
          meslek: f.rol === "smmm" ? (f.meslek as "SMMM" | "YMM") : null,
          sektor: f.rol === "mukellef" ? f.sektor || null : null,
          kurucuNotu: f.kurucuNotu,
        });
      }}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs font-medium sm:col-span-2">
          Ad soyad / unvan
          <input className={girdi} value={f.adSoyadUnvan} onChange={(e) => g({ adSoyadUnvan: e.target.value })} required minLength={2} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium">
          E-posta (giriş adresi)
          <input className={girdi} type="email" value={f.email} onChange={(e) => g({ email: e.target.value })} required />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium">
          Cep telefonu
          <input className={girdi} inputMode="tel" value={f.telefon} onChange={(e) => g({ telefon: e.target.value })} placeholder="05XX XXX XX XX" />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium">
          Hesap türü
          <select className={girdi} value={f.hesapTuru} onChange={(e) => g({ hesapTuru: e.target.value as "sahis" | "tuzel" })}>
            <option value="sahis">Şahıs</option>
            <option value="tuzel">Tüzel kişi (şirket)</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium">
          VKN / TCKN
          <input className={girdi} inputMode="numeric" maxLength={11} value={f.vknTckn} onChange={(e) => g({ vknTckn: e.target.value.replace(/\D/g, "") })} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium">
          Vergi dairesi
          <input className={girdi} value={f.vergiDairesi} onChange={(e) => g({ vergiDairesi: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium">
          Panel
          <select className={girdi} value={f.rol} onChange={(e) => g({ rol: e.target.value as "mukellef" | "smmm" })}>
            <option value="mukellef">Mükellef / Sektörel</option>
            <option value="smmm">SMMM / YMM</option>
          </select>
        </label>
        {f.rol === "smmm" ? (
          <label className="flex flex-col gap-1 text-xs font-medium">
            Meslek unvanı
            <select className={girdi} value={f.meslek} onChange={(e) => g({ meslek: e.target.value as "SMMM" | "YMM" })}>
              <option value="SMMM">SMMM</option>
              <option value="YMM">YMM</option>
            </select>
          </label>
        ) : (
          <label className="flex flex-col gap-1 text-xs font-medium">
            Sektör
            <select className={girdi} value={f.sektor} onChange={(e) => g({ sektor: e.target.value })}>
              <option value="">— (genel mükellef)</option>
              {SEKTORLER.map((s) => (
                <option key={s.slug} value={s.slug}>{s.label}</option>
              ))}
            </select>
          </label>
        )}
        <label className="flex flex-col gap-1 text-xs font-medium sm:col-span-2">
          Yönetim notu (yalnızca kurucu görür)
          <textarea className={cn(girdi, "min-h-[64px]")} maxLength={1000} value={f.kurucuNotu} onChange={(e) => g({ kurucuNotu: e.target.value })} />
        </label>
      </div>
      {emailDegisti ? (
        <p className="flex gap-2 rounded-lg bg-warning-bg px-3 py-2 text-xs text-warning-text">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          Müşteri bundan sonra <b>{f.email.trim() || "yeni adres"}</b> ile giriş yapacak. Panel verileri, firma sayfası, ödemeler ve destek talepleri yeni adrese taşınır.
        </p>
      ) : null}
      {rolDegisti ? (
        <p className="flex gap-2 rounded-lg bg-warning-bg px-3 py-2 text-xs text-warning-text">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          Panel değişikliği müşterinin bir sonraki girişinde (en geç 1 dakika içinde) uygulanır; mevcut panel verileri eski panelde kalır.
        </p>
      ) : null}
      <div className="flex justify-end">
        <button type="submit" className={birincil} disabled={mesgul}>
          {mesgul ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />} Kaydet
        </button>
      </div>
    </form>
  );
}

function LisansSekmesi({
  kayit,
  mesgul,
  onKaydet,
}: {
  kayit: KullaniciKaydi;
  mesgul: boolean;
  onKaydet: (licenseUntil: string | null, plan: string | null) => void;
}) {
  const [gun, setGun] = useState(isoGun(kayit.licenseUntil));
  const [plan, setPlan] = useState(kayit.plan && kayit.plan !== "Deneme" ? kayit.plan : "Başlangıç");
  const [iptalOnay, setIptalOnay] = useState(false);
  const ekle = (ay: number) => {
    setGun(ayEkle(kayit.licenseUntil, ay));
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-text">
        {kayit.licenseUntil
          ? `Mevcut lisans ${tarihGoster(kayit.licenseUntil)} tarihinde bitiyor.`
          : "Bu hesap deneme sürümünde. Plan ve bitiş tarihi seçerek lisans tanımlayabilirsiniz."}
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs font-medium">
          Plan
          <select className={girdi} value={plan} onChange={(e) => setPlan(e.target.value)}>
            {PLANLAR.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium">
          Lisans bitiş tarihi
          <input type="date" className={girdi} value={gun} onChange={(e) => setGun(e.target.value)} />
        </label>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {[
          ["+1 ay", 1],
          ["+3 ay", 3],
          ["+6 ay", 6],
          ["+1 yıl", 12],
        ].map(([e, ay]) => (
          <button key={e} type="button" onClick={() => ekle(ay as number)} className="rounded-full border border-border px-2.5 py-1 text-xs font-semibold text-muted-text hover:border-primary hover:text-primary">
            {e}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {kayit.licenseUntil ? (
          iptalOnay ? (
            <span className="flex items-center gap-2 text-xs">
              Lisans kaldırılsın mı?
              <button type="button" className="font-semibold text-destructive-text hover:underline" onClick={() => onKaydet(null, null)}>
                Evet, kaldır
              </button>
              <button type="button" className="text-muted-text hover:underline" onClick={() => setIptalOnay(false)}>
                Vazgeç
              </button>
            </span>
          ) : (
            <button type="button" className="text-xs font-semibold text-destructive-text hover:underline" onClick={() => setIptalOnay(true)}>
              Lisansı kaldır
            </button>
          )
        ) : (
          <span />
        )}
        <button type="button" className={birincil} disabled={!gun || mesgul} onClick={() => onKaydet(gunSonuIso(gun), plan)}>
          {mesgul ? <Loader2 size={13} className="animate-spin" /> : <ShieldCheck size={13} />}
          {kayit.licenseUntil ? "Lisansı güncelle" : "Lisans tanımla"}
        </button>
      </div>
    </div>
  );
}

function KontorSekmesi({
  d,
  mesgul,
  onIslem,
}: {
  d: Detay;
  mesgul: string;
  onIslem: (urun: "efatura-kontor" | "sms-kontor", islem: "ekle" | "cikar" | "ayarla", miktar: number) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-text">
        Bakiyeyi artırabilir, azaltabilir ya da doğrudan yazabilirsiniz. Değişiklik müşterinin panelinde anında görünür ve müşterinin Sistem Logları’na
        kaydedilir.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <KontorKarti baslik="E-Belge kontörü" bakiye={d.kontor["efatura-kontor"]} hizli={[100, 500, 1000]} mesgul={mesgul === "kontor-efatura-kontor"} onIslem={(i, m) => onIslem("efatura-kontor", i, m)} />
        <KontorKarti baslik="SMS kontörü" bakiye={d.kontor["sms-kontor"]} hizli={[100, 500, 1000]} mesgul={mesgul === "kontor-sms-kontor"} onIslem={(i, m) => onIslem("sms-kontor", i, m)} />
      </div>
    </div>
  );
}

export function KontorKarti({
  baslik,
  bakiye,
  hizli,
  mesgul,
  onIslem,
  kompakt,
}: {
  baslik: string;
  bakiye: number;
  hizli: number[];
  mesgul: boolean;
  onIslem: (islem: "ekle" | "cikar" | "ayarla", miktar: number) => void;
  kompakt?: boolean;
}) {
  const [miktar, setMiktar] = useState("");
  const n = Math.round(Number(miktar.replace(/\./g, "").replace(",", ".")) || 0);
  return (
    <div className={cn("flex flex-col gap-2.5 rounded-xl border border-border", kompakt ? "p-3" : "p-4")}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-foreground/80">{baslik}</span>
        <span className="flex items-center gap-1.5 text-lg font-bold tabular-nums">
          {mesgul ? <Loader2 size={14} className="animate-spin text-muted-text" /> : null}
          {bakiye.toLocaleString("tr-TR")}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <button type="button" aria-label="Azalt" disabled={mesgul || n <= 0} onClick={() => onIslem("cikar", n)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-text hover:border-destructive hover:text-destructive-text disabled:opacity-40">
          <Minus size={14} />
        </button>
        <input
          inputMode="numeric"
          value={miktar}
          onChange={(e) => setMiktar(e.target.value.replace(/[^\d.]/g, ""))}
          placeholder="Miktar"
          className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-background px-2.5 text-center text-sm tabular-nums outline-none focus:border-primary"
        />
        <button type="button" aria-label="Artır" disabled={mesgul || n <= 0} onClick={() => onIslem("ekle", n)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-text hover:border-success hover:text-success-text disabled:opacity-40">
          <Plus size={14} />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {hizli.map((h) => (
          <button key={h} type="button" disabled={mesgul} onClick={() => onIslem("ekle", h)} className="rounded-full border border-border px-2 py-0.5 text-[11px] font-semibold text-muted-text hover:border-primary hover:text-primary disabled:opacity-40">
            +{h.toLocaleString("tr-TR")}
          </button>
        ))}
        <button type="button" disabled={mesgul || miktar === ""} onClick={() => onIslem("ayarla", n)} className="ml-auto text-[11px] font-semibold text-primary hover:underline disabled:opacity-40" title="Bakiyeyi yazılan miktara eşitle">
          Bakiyeyi {miktar === "" ? "…" : n.toLocaleString("tr-TR")} yap
        </button>
      </div>
    </div>
  );
}

function GuvenlikSekmesi({
  d,
  mesgul,
  onLink,
  onDurum,
  onSil,
}: {
  d: Detay;
  mesgul: string;
  onLink: (kanal: "email" | "sms" | "kopyala") => Promise<string | null>;
  onDurum: (durum: "aktif" | "pasif") => void;
  onSil: (onay: string) => void;
}) {
  const k = d.kayit;
  const [link, setLink] = useState("");
  const [kopyalandi, setKopyalandi] = useState(false);
  const [silOnay, setSilOnay] = useState("");
  const [silAcik, setSilAcik] = useState(false);
  const kopyala = async (l: string) => {
    try {
      await navigator.clipboard.writeText(l);
      setKopyalandi(true);
      setTimeout(() => setKopyalandi(false), 2000);
    } catch {
      /* pano izni yoksa link kutusundan seçilebilir */
    }
  };
  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-2 rounded-xl border border-border p-4">
        <span className="text-sm font-semibold">Şifre belirleme linki</span>
        <span className="text-xs text-muted-text">
          Müşteri bu linkle yeni şifresini kendisi belirler (48 saat geçerli, tek kullanımlık). Yeni link üretildiğinde eskisi geçersiz olur. Şifreler hiçbir
          zaman yönetici tarafından görülmez.
        </span>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={ikincil} disabled={!!mesgul || !d.emailAktif} onClick={async () => setLink((await onLink("email")) ?? "")}>
            <Mail size={13} /> E-posta ile gönder
          </button>
          <button
            type="button"
            className={ikincil}
            disabled={!!mesgul || !k.telefon || !d.smsAktif}
            title={!k.telefon ? "Hesapta telefon yok" : !d.smsAktif ? "SMS servisi yapılandırılmamış" : undefined}
            onClick={async () => setLink((await onLink("sms")) ?? "")}
          >
            <MessageSquare size={13} /> SMS ile gönder
          </button>
          <button
            type="button"
            className={ikincil}
            disabled={!!mesgul}
            onClick={async () => {
              const l = await onLink("kopyala");
              if (l) {
                setLink(l);
                void kopyala(l);
              }
            }}
          >
            <Copy size={13} /> Link oluştur ve kopyala
          </button>
          {mesgul === "link" ? <Loader2 size={14} className="animate-spin self-center text-muted-text" /> : null}
        </div>
        {link ? (
          <div className="flex items-center gap-1.5">
            <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-lg border border-border bg-muted-bg px-2.5 py-1.5 text-[11px] text-muted-text" />
            <button type="button" className={ikincil} onClick={() => void kopyala(link)}>
              {kopyalandi ? <CheckCircle2 size={13} className="text-success-text" /> : <Copy size={13} />}
              {kopyalandi ? "Kopyalandı" : "Kopyala"}
            </button>
          </div>
        ) : null}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4">
        <div className="flex flex-col">
          <span className="text-sm font-semibold">Erişim</span>
          <span className="text-xs text-muted-text">
            {k.durum === "pasif"
              ? "Hesap pasif: müşteri giriş yapamaz. Veriler korunur."
              : "Pasife alınan hesap giriş yapamaz, açık oturumu en geç 1 dakikada kapanır. Veriler silinmez."}
          </span>
        </div>
        {k.durum === "pasif" || k.durum === "onay_bekliyor" ? (
          <button type="button" className={birincil} disabled={!!mesgul} onClick={() => onDurum("aktif")}>
            <CheckCircle2 size={13} /> {k.durum === "onay_bekliyor" ? "Onayla ve etkinleştir" : "Etkinleştir"}
          </button>
        ) : (
          <button type="button" className={ikincil} disabled={!!mesgul} onClick={() => onDurum("pasif")}>
            <Ban size={13} /> Pasife al
          </button>
        )}
      </section>

      <section className="flex flex-col gap-2 rounded-xl border border-destructive/30 bg-destructive-bg/40 p-4">
        <span className="text-sm font-semibold text-destructive-text">Hesabı sil</span>
        <span className="text-xs text-destructive-text/80">
          Giriş hesabı, panel verileri (faturalar, cariler, stok…), firma sayfası kalıcı olarak silinir; geri alınamaz. Ödeme kayıtları mali kayıt olduğu için
          saklanır. Geçici olarak kapatmak için “Pasife al”ı kullanın.
        </span>
        {silAcik ? (
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={silOnay}
              onChange={(e) => setSilOnay(e.target.value)}
              placeholder={`Onay için ${k.email} yazın`}
              className="min-w-[220px] flex-1 rounded-lg border border-destructive/40 bg-card px-3 py-2 text-sm outline-none focus:border-destructive"
            />
            <button
              type="button"
              disabled={!!mesgul || silOnay.trim().toLowerCase() !== k.email}
              onClick={() => onSil(silOnay)}
              className="flex items-center gap-1.5 rounded-lg bg-destructive px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
            >
              {mesgul === "sil" ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />} Kalıcı olarak sil
            </button>
            <button type="button" className="text-xs text-muted-text hover:underline" onClick={() => setSilAcik(false)}>
              Vazgeç
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setSilAcik(true)} className="flex w-fit items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-1.5 text-xs font-semibold text-destructive-text hover:bg-destructive hover:text-white">
            <Trash2 size={13} /> Hesabı sil…
          </button>
        )}
      </section>
    </div>
  );
}
