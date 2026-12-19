"use client";

import { useState } from "react";
import { CheckCircle2, Copy, Loader2, UserPlus } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import { useKurucuStore } from "@/lib/kurucu-store";
import { kurucuHesapOlustur } from "@/app/actions/kurucu-hesap";
import { PLANLAR, SEKTORLER } from "./hesap-ortak";

const girdi = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";

export type YeniHesapTuru = "mukellef" | "smmm" | "ymm" | "sektorel";

/**
 * Kurucunun elle hesap/firma açması: giriş hesabı oluşturulur, kayıt
 * bilgileri yazılır, isteğe bağlı lisans tanımlanır ve müşteriye şifre
 * belirleme linki gönderilir (şifre yöneticiye hiç gösterilmez).
 */
export function YeniHesapModal({
  tur = "mukellef",
  sektor = "",
  onClose,
}: {
  tur?: YeniHesapTuru;
  sektor?: string;
  onClose: () => void;
}) {
  const store = useKurucuStore();
  const [f, setF] = useState({
    tur,
    sektor: sektor || SEKTORLER[0]?.slug || "",
    adSoyadUnvan: "",
    email: "",
    telefon: "",
    hesapTuru: "tuzel" as "sahis" | "tuzel",
    vknTckn: "",
    vergiDairesi: "",
    lisans: "deneme" as "deneme" | "lisans",
    plan: "Başlangıç",
    licenseUntil: "",
    sifreLinki: "email" as "email" | "sms" | "kopyala" | "yok",
  });
  const [mesgul, setMesgul] = useState(false);
  const [hata, setHata] = useState("");
  const [sonuc, setSonuc] = useState<{ mesaj: string; link?: string } | null>(null);
  const g = (p: Partial<typeof f>) => setF((o) => ({ ...o, ...p }));

  const yilSonra = () => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
  };

  const gonder = async () => {
    setHata("");
    setMesgul(true);
    try {
      const s = await kurucuHesapOlustur({
        email: f.email,
        adSoyadUnvan: f.adSoyadUnvan,
        rol: f.tur === "smmm" || f.tur === "ymm" ? "smmm" : "mukellef",
        meslek: f.tur === "ymm" ? "YMM" : f.tur === "smmm" ? "SMMM" : "",
        sektor: f.tur === "sektorel" ? f.sektor : "",
        hesapTuru: f.hesapTuru,
        vknTckn: f.vknTckn,
        vergiDairesi: f.vergiDairesi,
        telefon: f.telefon,
        plan: f.lisans === "lisans" ? f.plan : "",
        licenseUntil: f.lisans === "lisans" ? f.licenseUntil : "",
        sifreLinki: f.sifreLinki,
      });
      if (!s.ok) {
        setHata(s.hata);
        return;
      }
      setSonuc({ mesaj: s.mesaj, link: s.link });
      store?.pushToast("Hesap oluşturuldu.", "success");
      await store?.hesaplariYenile();
    } catch {
      setHata("Sunucuya ulaşılamadı, tekrar deneyin.");
    } finally {
      setMesgul(false);
    }
  };

  const baslik = f.tur === "sektorel" ? "Sektöre Firma Ekle" : "Yeni Hesap";

  return (
    <Modal title={baslik} onClose={() => (mesgul ? undefined : onClose())} maxWidth="max-w-2xl">
      {sonuc ? (
        <div className="flex flex-col gap-3">
          <p className="flex gap-2 rounded-lg bg-success-bg px-3 py-2.5 text-sm text-success-text">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> {sonuc.mesaj}
          </p>
          {sonuc.link ? (
            <div className="flex items-center gap-1.5">
              <input readOnly value={sonuc.link} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-lg border border-border bg-muted-bg px-2.5 py-1.5 text-[11px] text-muted-text" />
              <button type="button" onClick={() => void navigator.clipboard?.writeText(sonuc.link!)} className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary">
                <Copy size={13} /> Kopyala
              </button>
            </div>
          ) : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSonuc(null)} className="rounded-lg border border-border px-3.5 py-2 text-xs font-semibold hover:border-primary hover:text-primary">
              Bir hesap daha ekle
            </button>
            <button type="button" onClick={onClose} className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B3696]">
              Kapat
            </button>
          </div>
        </div>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void gonder();
          }}
        >
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted-bg p-1 sm:grid-cols-4">
            {(
              [
                ["mukellef", "Mükellef"],
                ["sektorel", "Sektörel"],
                ["smmm", "SMMM"],
                ["ymm", "YMM"],
              ] as const
            ).map(([id, ad]) => (
              <button key={id} type="button" onClick={() => g({ tur: id })} className={cn("rounded-lg px-3 py-1.5 text-xs font-semibold", f.tur === id ? "bg-card shadow-sm" : "text-muted-text hover:text-foreground")}>
                {ad}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {f.tur === "sektorel" ? (
              <label className="flex flex-col gap-1 text-xs font-medium sm:col-span-2">
                Sektör
                <select className={girdi} value={f.sektor} onChange={(e) => g({ sektor: e.target.value })}>
                  {SEKTORLER.map((s) => (
                    <option key={s.slug} value={s.slug}>{s.label}</option>
                  ))}
                </select>
              </label>
            ) : null}
            <label className="flex flex-col gap-1 text-xs font-medium sm:col-span-2">
              {f.tur === "smmm" || f.tur === "ymm" ? "Ad soyad / ofis unvanı *" : "Firma unvanı / ad soyad *"}
              <input className={girdi} required minLength={2} value={f.adSoyadUnvan} onChange={(e) => g({ adSoyadUnvan: e.target.value })} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium">
              E-posta (giriş adresi) *
              <input className={girdi} type="email" required value={f.email} onChange={(e) => g({ email: e.target.value })} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium">
              Cep telefonu
              <input className={girdi} inputMode="tel" value={f.telefon} onChange={(e) => g({ telefon: e.target.value })} placeholder="05XX XXX XX XX" />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium">
              Hesap türü
              <select className={girdi} value={f.hesapTuru} onChange={(e) => g({ hesapTuru: e.target.value as "sahis" | "tuzel" })}>
                <option value="tuzel">Tüzel kişi (şirket)</option>
                <option value="sahis">Şahıs</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium">
              VKN / TCKN
              <input className={girdi} inputMode="numeric" maxLength={11} value={f.vknTckn} onChange={(e) => g({ vknTckn: e.target.value.replace(/\D/g, "") })} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium sm:col-span-2">
              Vergi dairesi
              <input className={girdi} value={f.vergiDairesi} onChange={(e) => g({ vergiDairesi: e.target.value })} />
            </label>
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
            <span className="text-xs font-semibold">Lisans</span>
            <div className="flex flex-wrap gap-3 text-xs">
              <label className="flex items-center gap-1.5">
                <input type="radio" className="accent-primary" checked={f.lisans === "deneme"} onChange={() => g({ lisans: "deneme" })} /> 7 günlük deneme ile başlasın
              </label>
              <label className="flex items-center gap-1.5">
                <input type="radio" className="accent-primary" checked={f.lisans === "lisans"} onChange={() => g({ lisans: "lisans", licenseUntil: f.licenseUntil || yilSonra() })} /> Lisans tanımla
              </label>
            </div>
            {f.lisans === "lisans" ? (
              <div className="grid grid-cols-2 gap-2">
                <select className={girdi} value={f.plan} onChange={(e) => g({ plan: e.target.value })}>
                  {PLANLAR.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
                <input type="date" className={girdi} value={f.licenseUntil} onChange={(e) => g({ licenseUntil: e.target.value })} required />
              </div>
            ) : null}
          </div>

          <label className="flex flex-col gap-1 text-xs font-medium">
            Giriş şifresi
            <select className={girdi} value={f.sifreLinki} onChange={(e) => g({ sifreLinki: e.target.value as typeof f.sifreLinki })}>
              <option value="email">Şifre belirleme linkini e-posta ile gönder</option>
              <option value="sms">Şifre belirleme linkini SMS ile gönder</option>
              <option value="kopyala">Linki oluştur, ben ileteceğim</option>
              <option value="yok">Şimdilik gönderme</option>
            </select>
            <span className="text-[11px] font-normal text-muted-text">Müşteri şifresini kendisi belirler; şifreler yöneticiye gösterilmez.</span>
          </label>

          {hata ? <p className="rounded-lg bg-destructive-bg px-3 py-2 text-xs text-destructive-text">{hata}</p> : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={mesgul} className="rounded-lg border border-border px-3.5 py-2 text-xs font-semibold text-muted-text hover:bg-muted-bg">
              Vazgeç
            </button>
            <button type="submit" disabled={mesgul} className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B3696] disabled:opacity-50">
              {mesgul ? <Loader2 size={13} className="animate-spin" /> : <UserPlus size={13} />} Hesabı oluştur
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
