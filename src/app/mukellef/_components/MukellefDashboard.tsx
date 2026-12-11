"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LayoutGrid,
  RotateCcw,
  Plus,
  CheckCircle2,
  AlertCircle,
  TrendingDown,
  TrendingUp,
  CalendarDays,
  ShoppingBag,
  Receipt,
  X,
} from "lucide-react";
import type { Session } from "@/lib/auth";
import { useMukellefStore, type Reminder } from "@/lib/mukellef-store";
import { ETICARET_PLATFORMLARI } from "@/lib/eticaret-entegrasyonlari";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";

const COLLECTION_ROWS = [
  { ay: "Temmuz", tahsilat: "₺18.250", vadesiGecen: "₺2.400", toplamSatis: "₺24.900", pct: 73, color: "#1E40AF" },
  { ay: "Ağustos", tahsilat: "₺15.100", vadesiGecen: "₺1.850", toplamSatis: "₺21.940", pct: 69, color: "#3B82F6" },
  { ay: "Eylül", tahsilat: "₺21.940", vadesiGecen: "₺0", toplamSatis: "₺21.940", pct: 100, color: "#059669" },
];

const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

interface Shortcut {
  id: string;
  label: string;
  value: string;
  unit: string | null;
  tone: "default" | "destructive" | "down" | "up";
}

const DEFAULT_SHORTCUTS: Shortcut[] = [
  { id: "gelen-e-belgeler", label: "GELEN E-BELGELER", value: "128", unit: "Adet", tone: "default" },
  { id: "gonderilen-e-belgeler", label: "GÖNDERİLEN E-BELGELER", value: "96", unit: "Adet", tone: "default" },
  { id: "hatali-e-belgeler", label: "HATALI E-BELGELER", value: "0", unit: "Adet", tone: "destructive" },
  { id: "bekleyen-tahsilat", label: "BEKLEYEN TAHSİLAT", value: "₺18.400", unit: null, tone: "down" },
  { id: "bekleyen-odeme", label: "BEKLEYEN ÖDEME", value: "₺6.250", unit: null, tone: "down" },
  { id: "kasa-toplami", label: "KASA TOPLAMI", value: "₺32.900", unit: null, tone: "up" },
];

const VARLIKLAR = [
  { label: "Tahsil Edilecek Faturalar", value: "₺0,00" },
  { label: "Tahsil Edilecek Alacaklar", value: "₺5.000,00" },
  { label: "Tahsil Edilecek Çekler", value: "₺0,00" },
  { label: "Devir Edilen Bakiye", value: "₺5.000,00" },
];

const KAYNAKLAR = [
  { label: "Ödenecek Faturalar", value: "₺0,00" },
  { label: "Ödenecek Borçlar", value: "₺0,00" },
  { label: "Ödenecek Çekler", value: "₺0,00" },
  { label: "Toplam Yükümlülük", value: "₺0,00" },
];

const DAGILIM_LEGEND = [
  { label: "Çekler", value: "₺0,00", color: "#059669" },
  { label: "Senetler", value: "₺0,00", color: "#10B981" },
  { label: "Kasalar", value: "₺0,00", color: "#3B82F6" },
  { label: "Bankalar", value: "₺0,00", color: "#1E40AF" },
];

const GECIKEN_ISLEMLER = [
  { badge: "F", gun: "3 GÜN GEÇMİŞ", tur: "Ödeme", tutar: "₺540,00" },
  { badge: "G", gun: "7 GÜN GEÇMİŞ", tur: "Tahsilat", tutar: "₺1.250,00" },
];

function StatMini({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "destructive" | "warning" }) {
  return (
    <div className="rounded-[10px] border border-border bg-background p-3">
      <div className="text-[10.5px] font-bold tracking-wide text-muted-text">{label}</div>
      <div
        className={cn(
          "mt-1 text-[19px] font-bold",
          tone === "destructive" && "text-destructive",
          tone === "warning" && "text-[#F59E0B]",
          tone === "default" && "text-foreground",
        )}
      >
        {value}
      </div>
    </div>
  );
}

export function MukellefDashboard({ session }: { session: Session }) {
  const store = useMukellefStore();
  const router = useRouter();
  const notify = (message: string, tone: "success" | "info" = "info") => store?.pushToast(message, tone);
  const today = new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long" }).toUpperCase();

  const reminders = store?.reminders ?? [];
  const yeniSiparisler = (store?.eticaretSiparisleri ?? []).filter((s) => s.durum === "Yeni");

  const [editMode, setEditMode] = useState(false);
  const [shortcuts, setShortcuts] = useState<Shortcut[]>(DEFAULT_SHORTCUTS);

  const [shortcutModalOpen, setShortcutModalOpen] = useState(false);
  const [shortcutLabel, setShortcutLabel] = useState("");
  const [shortcutValue, setShortcutValue] = useState("");

  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [reminderTur, setReminderTur] = useState<Reminder["tur"]>("Tahsilat");
  const [reminderGun, setReminderGun] = useState("");
  const [reminderTutar, setReminderTutar] = useState("");

  const [eFaturaKartKapali, setEFaturaKartKapali] = useState(false);
  const eFaturaBasvuruTamamlandi = store?.eFaturaBasvuru?.gonderildi ?? false;

  const resetLayout = () => {
    setShortcuts(DEFAULT_SHORTCUTS);
    store?.resetReminders();
    setEditMode(false);
    notify("Yerleşim sıfırlandı.", "success");
  };

  const removeShortcut = (id: string) => {
    setShortcuts((prev) => prev.filter((s) => s.id !== id));
    notify("Kısayol kaldırıldı.", "success");
  };

  const submitShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shortcutLabel.trim() || !shortcutValue.trim()) return;
    setShortcuts((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        label: shortcutLabel.trim().toUpperCase(),
        value: shortcutValue.trim(),
        unit: null,
        tone: "default",
      },
    ]);
    setShortcutLabel("");
    setShortcutValue("");
    setShortcutModalOpen(false);
    notify("Kısayol eklendi.", "success");
  };

  const submitReminder = (e: React.FormEvent) => {
    e.preventDefault();
    const gun = Number(reminderGun);
    if (!reminderGun.trim() || !reminderTutar.trim() || Number.isNaN(gun)) return;
    store?.addReminder(reminderTur, gun, reminderTutar.trim());
    setReminderGun("");
    setReminderTutar("");
    setReminderModalOpen(false);
  };

  return (
    <div className="flex items-start gap-5">
      {/* MAIN COLUMN */}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-[22px] font-bold text-foreground">Merhaba, {session.name.split(" ")[0]} 👋</h1>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setEditMode((v) => !v);
                notify(editMode ? "Düzenleme modu kapatıldı." : "Düzenleme modu açıldı — kısayolları kaldırabilirsiniz.", "success");
              }}
              className={cn(
                "flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors",
                editMode
                  ? "border-primary bg-[#EFF6FF] text-primary"
                  : "border-border bg-card text-foreground/80 hover:border-primary hover:text-primary",
              )}
            >
              <LayoutGrid size={13} />
              {editMode ? "Düzenlemeyi Bitir" : "Düzenle"}
            </button>
            <button
              type="button"
              onClick={resetLayout}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
            >
              <RotateCcw size={13} />
              Yerleşimi Sıfırla
            </button>
          </div>
        </div>

        {!eFaturaBasvuruTamamlandi && !eFaturaKartKapali ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-primary/30 bg-[#EFF6FF] px-4 py-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-primary">
                <Receipt size={16} />
              </div>
              <div>
                <div className="text-sm font-bold text-foreground">E-Fatura ayarlarınızı tamamlayın</div>
                <div className="text-xs text-muted-text">
                  E-Fatura açılışı için gerekli başvuruyu henüz tamamlamadınız.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/mukellef/ayarlar/e-fatura-basvurusu"
                className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
              >
                E-fatura ayarları için bu linke tıklayın
              </Link>
              <button
                type="button"
                onClick={() => setEFaturaKartKapali(true)}
                aria-label="Kartı kapat"
                className="shrink-0 text-muted-text hover:text-foreground"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        ) : null}

        {/* Tahsilat Grafiği */}
        <div className="rounded-[14px] border border-border bg-card p-5">
          <span className="mb-4 block text-sm font-bold text-foreground">Tahsilat Grafiği</span>
          <div className="mb-4 flex flex-col gap-3.5">
            {COLLECTION_ROWS.map((row) => (
              <div key={row.ay}>
                <div className="mb-1.5 flex justify-between text-[12.5px]">
                  <span className="font-semibold text-foreground">{row.ay}</span>
                  <span className="text-muted-text">
                    Tahsilat {row.tahsilat} · Vadesi Geçen {row.vadesiGecen}{" "}
                    <span className="text-border">|</span> Toplam Satış {row.toplamSatis}
                  </span>
                </div>
                <div className="relative h-[9px] overflow-hidden rounded-full bg-[#E4ECFC]">
                  <div className="h-full" style={{ width: `${row.pct}%`, background: row.color }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mb-3.5 flex gap-5">
            <span className="flex items-center gap-1.5 text-[11.5px] text-muted-text">
              <span className="h-2 w-2 rounded-full bg-[#E4ECFC]" />
              Toplam Satış
            </span>
            <span className="flex items-center gap-1.5 text-[11.5px] text-muted-text">
              <span className="h-2 w-2 rounded-full bg-[#3B82F6]" />
              Vadesi Geçen
            </span>
            <span className="flex items-center gap-1.5 text-[11.5px] text-muted-text">
              <span className="h-2 w-2 rounded-full bg-[#059669]" />
              Tahsil Edilen
            </span>
          </div>
          <svg viewBox="0 0 600 110" width="100%" height="90" preserveAspectRatio="none">
            <path
              d="M0,78 C40,30 80,18 120,46 C160,74 200,62 240,58 C280,54 320,44 360,58 C400,72 440,84 480,68 C520,52 560,60 600,58"
              fill="none"
              stroke="#1E40AF"
              strokeWidth="2.5"
            />
          </svg>
          <div className="mt-1 flex justify-between px-0.5">
            {MONTHS.map((m) => (
              <span key={m} className="text-[10px] text-[#94A3B8]">
                {m}
              </span>
            ))}
          </div>
        </div>

        {/* Kısayollar */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-bold text-foreground">Kısayollar</span>
            <button
              type="button"
              onClick={() => setShortcutModalOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              <Plus size={12} />
              Yeni Kısayol
            </button>
          </div>
          {shortcuts.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-text">
              Henüz kısayol yok. &quot;Yeni Kısayol&quot; ile ekleyebilirsiniz.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {shortcuts.map((s) => (
                <div key={s.id} className="relative rounded-xl border border-border bg-card p-3.5">
                  {editMode ? (
                    <button
                      type="button"
                      onClick={() => removeShortcut(s.id)}
                      aria-label={`${s.label} kısayolunu kaldır`}
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-white shadow-sm hover:bg-[#B91C1C]"
                    >
                      <X size={11} />
                    </button>
                  ) : null}
                  <div className="text-[10.5px] font-bold tracking-wide text-muted-text">{s.label}</div>
                  <div className="mt-1.5 flex items-baseline gap-1.5">
                    <span
                      className={cn(
                        "font-bold",
                        s.unit ? "text-xl text-foreground" : "text-[18px]",
                        !s.unit && s.tone === "down" && "text-foreground",
                        !s.unit && s.tone === "up" && "text-success",
                        s.tone === "destructive" && "text-destructive",
                      )}
                    >
                      {s.value}
                    </span>
                    {s.unit ? (
                      <span className="text-[11px] font-semibold text-success">{s.unit}</span>
                    ) : s.tone === "down" ? (
                      <TrendingDown size={12} strokeWidth={3} className="text-destructive" />
                    ) : s.tone === "up" ? (
                      <TrendingUp size={12} strokeWidth={3} className="text-success" />
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Borçlar/Alacaklar + Finansal Dağılım */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_1fr]">
          <div className="rounded-[14px] border border-border bg-card p-5">
            <span className="mb-4 block text-sm font-bold text-foreground">Borçlar ve Alacaklar</span>
            <div className="mb-4 flex h-[120px] items-end gap-9 px-5">
              <div className="flex flex-col items-center gap-2">
                <div className="h-1.5 w-14 rounded-t-md bg-[#FEE2E2]" />
                <span className="text-[11.5px] text-[#94A3B8]">Borçlarım</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="h-24 w-14 rounded-t-md bg-success" />
                <span className="text-[11.5px] text-[#94A3B8]">Alacaklarım</span>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-[10px] bg-success-bg px-4 py-3.5">
              <span className="text-[13px] font-semibold text-foreground/80">Net Bakiye</span>
              <span className="text-base font-bold text-success-text">₺5.000,00</span>
            </div>
          </div>

          <div className="rounded-[14px] border border-border bg-card p-5">
            <span className="mb-4 block text-sm font-bold text-foreground">Finansal Dağılım Analizi</span>
            <div className="flex items-center gap-4.5">
              <div className="flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-full border-[14px] border-[#E4ECFC] text-center">
                <span className="text-[9.5px] leading-tight text-[#94A3B8]">
                  Pozitif bakiye yok
                  <br />
                  <b className="text-foreground">Net: ₺0,00</b>
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2">
                {DAGILIM_LEGEND.map((d) => (
                  <div key={d.label} className="flex items-center gap-2">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: d.color }} />
                    <span className="flex-1 text-xs font-semibold text-foreground">{d.label}</span>
                    <span className="text-[11.5px] text-[#94A3B8]">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Varlıklar + Kaynaklar */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-[14px] border border-border bg-card p-5">
            <span className="mb-3.5 block text-sm font-bold text-foreground">Varlıklar</span>
            <div className="flex flex-col gap-2.5 text-[13px]">
              {VARLIKLAR.map((v) => (
                <div key={v.label} className="flex justify-between">
                  <span className="text-foreground/80">{v.label}</span>
                  <span className="font-semibold text-primary">{v.value}</span>
                </div>
              ))}
            </div>
            <div className="mt-3.5 flex justify-between border-t border-border pt-3.5">
              <span className="text-[13.5px] font-bold text-foreground">Toplam Varlık</span>
              <span className="text-[13.5px] font-bold text-foreground">₺5.000,00</span>
            </div>
          </div>

          <div className="rounded-[14px] border border-border bg-card p-5">
            <span className="mb-3.5 block text-sm font-bold text-foreground">Kaynaklar</span>
            <div className="flex flex-col gap-2.5 text-[13px]">
              {KAYNAKLAR.map((v) => (
                <div key={v.label} className="flex justify-between">
                  <span className="text-foreground/80">{v.label}</span>
                  <span className="font-semibold text-success">{v.value}</span>
                </div>
              ))}
            </div>
            <div className="mt-3.5 flex justify-between border-t border-border pt-3.5">
              <span className="text-[13.5px] font-bold text-foreground">Net Varlık</span>
              <span className="text-[13.5px] font-bold text-success">₺5.000,00</span>
            </div>
          </div>
        </div>

        {/* Tahsilatlar + Ödemeler */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-[14px] border border-border bg-card p-5">
            <span className="mb-4 block text-sm font-bold text-foreground">Tahsilatlar</span>
            <div className="flex justify-around">
              <div className="flex flex-col items-center gap-2.5">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-[5px] border-success-bg">
                  <CheckCircle2 size={22} className="text-success" />
                </div>
                <span className="text-center text-[11px] leading-tight text-muted-text">
                  Tüm tahsilatlar
                  <br />
                  tamamlandı
                </span>
              </div>
              <div className="flex flex-col items-center gap-2.5">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-[5px] border-muted-bg">
                  <CheckCircle2 size={22} className="text-[#94A3B8]" />
                </div>
                <span className="text-[10px] font-bold tracking-wide text-[#94A3B8]">GECİKMİŞ</span>
                <span className="-mt-1.5 text-[11px] text-muted-text">Tahsilat yok</span>
              </div>
            </div>
          </div>

          <div className="rounded-[14px] border border-border bg-card p-5">
            <span className="mb-4 block text-sm font-bold text-foreground">Ödemeler</span>
            <div className="flex justify-around">
              <div className="flex flex-col items-center gap-2.5">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-[5px] border-[#EFF6FF]">
                  <CheckCircle2 size={22} className="text-primary" />
                </div>
                <span className="text-center text-[11px] leading-tight text-muted-text">
                  Tüm ödemeler
                  <br />
                  tamamlandı
                </span>
              </div>
              <div className="flex flex-col items-center gap-2.5">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-[5px] border-muted-bg">
                  <CheckCircle2 size={22} className="text-[#94A3B8]" />
                </div>
                <span className="text-[10px] font-bold tracking-wide text-[#94A3B8]">GECİKMİŞ</span>
                <span className="-mt-1.5 text-[11px] text-muted-text">Ödeme yok</span>
              </div>
            </div>
          </div>
        </div>

        {/* e-Fatura */}
        <div className="rounded-[14px] border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-bold text-foreground">e-Fatura</span>
            <span className="text-xs text-[#94A3B8]">Toplam Fatura: 0</span>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <div className="mb-2.5 flex items-center gap-1.5">
                <TrendingUp size={13} className="text-primary" />
                <span className="text-[11.5px] font-bold tracking-wide text-primary">GELEN e-FATURA</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <StatMini label="TOPLAM GELEN" value="0" />
                <StatMini label="ONAY BEKLEYEN" value="0" />
                <StatMini label="HATA ALAN" value="0" tone="destructive" />
                <StatMini label="REDDEDİLEN" value="0" tone="destructive" />
              </div>
            </div>
            <div>
              <div className="mb-2.5 flex items-center gap-1.5">
                <TrendingDown size={13} className="text-success rotate-180" />
                <span className="text-[11.5px] font-bold tracking-wide text-success">GİDEN e-FATURA</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <StatMini label="TOPLAM GİDEN" value="0" />
                <StatMini label="ONAY BEKLEYEN" value="0" />
                <StatMini label="GÖNDERİLMEYEN" value="0" tone="warning" />
                <StatMini label="HATA ALAN" value="0" tone="destructive" />
              </div>
            </div>
          </div>
        </div>

        {/* e-Arşiv + e-İrsaliye */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="rounded-[14px] border border-border bg-card p-5">
            <span className="mb-3.5 block text-sm font-bold text-foreground">e-Arşiv</span>
            <div className="grid grid-cols-3 gap-2.5">
              <StatMini label="BU AY GİDEN e-ARŞİV" value="0" />
              <StatMini label="GİB RAPOR GÖNDERİM HATASI" value="0" tone="destructive" />
              <StatMini label="İPTAL EDİLEN e-ARŞİV" value="0" />
            </div>
          </div>
          <div className="rounded-[14px] border border-border bg-card p-5">
            <span className="mb-3.5 block text-sm font-bold text-foreground">e-İrsaliye</span>
            <div className="grid grid-cols-2 gap-2.5">
              <StatMini label="GELEN e-İRSALİYE" value="0" />
              <StatMini label="GİDEN e-İRSALİYE" value="0" />
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL */}
      <aside className="flex w-[280px] shrink-0 flex-col gap-3.5">
        <button
          type="button"
          onClick={() => setReminderModalOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-primary p-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <Plus size={14} />
          Yeni Hatırlatıcı Oluştur
        </button>

        {yeniSiparisler.length > 0 ? (
          <div className="flex flex-col gap-0.5 rounded-[14px] border border-border bg-card p-2.5">
            <div className="flex items-center justify-between px-3 py-2.5">
              <span className="flex items-center gap-2.5 text-[13px] font-semibold text-foreground/80">
                <ShoppingBag size={15} className="text-muted-text" />
                Yeni Siparişler
              </span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10.5px] font-bold text-white">
                {yeniSiparisler.length}
              </span>
            </div>
            {yeniSiparisler.slice(0, 4).map((s) => {
              const platformAd = ETICARET_PLATFORMLARI.find((p) => p.key === s.platform)?.ad ?? s.platform;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => router.push(`/mukellef/siparis/eticaret-siparisleri?highlight=${s.id}`)}
                  className="flex items-center gap-2.5 rounded-[10px] px-2.5 py-2.5 text-left hover:bg-muted-bg/60"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-primary">
                    <ShoppingBag size={13} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[10.5px] font-bold tracking-wide text-muted-text">
                      {platformAd.toUpperCase()}
                    </div>
                    <div className="truncate text-[12.5px] text-foreground">
                      {s.siparisNo} · <b className="text-primary">{s.tutar}</b>
                    </div>
                  </div>
                </button>
              );
            })}
            {yeniSiparisler.length > 4 ? (
              <Link
                href="/mukellef/siparis/eticaret-siparisleri"
                className="rounded-[10px] px-3 py-2 text-center text-[11px] font-semibold text-primary hover:bg-muted-bg/60"
              >
                Tümünü gör ({yeniSiparisler.length})
              </Link>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-0.5 rounded-[14px] border border-border bg-card p-2.5">
          <div className="flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-semibold text-foreground/80">
            <CalendarDays size={15} className="text-muted-text" />
            Yaklaşan İşlemler
          </div>

          {reminders.length === 0 ? (
            <p className="px-3 py-2 text-xs text-muted-text">Yaklaşan işlem bulunmuyor.</p>
          ) : null}
          {reminders.map((it) => (
            <div key={it.id} className="group flex items-center gap-2.5 rounded-[10px] px-2.5 py-2.5 hover:bg-muted-bg/60">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                style={{ background: it.bg, color: it.fg }}
              >
                {it.badge}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10.5px] font-bold tracking-wide text-muted-text">{it.gunSonra} GÜN SONRA</div>
                <div className="text-[12.5px] text-foreground">
                  {it.tur}: <b style={{ color: it.tutarColor }}>{it.tutar}</b>
                </div>
              </div>
              <button
                type="button"
                onClick={() => store?.removeReminder(it.id)}
                aria-label="Hatırlatıcıyı kaldır"
                className="shrink-0 opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
              >
                <X size={13} className="text-muted-text hover:text-destructive" />
              </button>
            </div>
          ))}

          <div className="mt-1 px-3 pb-0.5 pt-2.5">
            <div className="mb-2 flex items-center gap-2">
              <CalendarDays size={15} className="text-muted-text" />
              <span className="text-[13px] font-semibold text-foreground/80">Bugün</span>
            </div>
            <div className="rounded-[10px] border border-[#A7F3D0] bg-success-bg px-3.5 py-3">
              <div className="mb-1 text-[11px] font-bold tracking-wide text-success-text">BUGÜN · {today}</div>
              <div className="text-xs text-success">Aktif işlem bulunmuyor</div>
            </div>
          </div>

          <div className="mt-1.5 flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-semibold text-destructive">
            <AlertCircle size={15} className="text-destructive" />
            Geciken İşlemler
          </div>
          {GECIKEN_ISLEMLER.map((it, i) => (
            <div key={i} className="flex items-center gap-2.5 rounded-[10px] bg-destructive-bg px-2.5 py-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FEE2E2] text-[11px] font-bold text-destructive">
                {it.badge}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10.5px] font-bold tracking-wide text-destructive">{it.gun}</div>
                <div className="text-[12.5px] text-foreground">
                  {it.tur}: <b className="text-destructive">{it.tutar}</b>
                </div>
              </div>
            </div>
          ))}
        </div>
      </aside>

      {shortcutModalOpen ? (
        <Modal title="Yeni Kısayol" onClose={() => setShortcutModalOpen(false)}>
          <form onSubmit={submitShortcut} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Başlık</span>
              <input
                value={shortcutLabel}
                onChange={(e) => setShortcutLabel(e.target.value)}
                placeholder="Örn. Bekleyen Teklifler"
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Değer</span>
              <input
                value={shortcutValue}
                onChange={(e) => setShortcutValue(e.target.value)}
                placeholder="Örn. 12 veya ₺4.500"
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <button
              type="submit"
              disabled={!shortcutLabel.trim() || !shortcutValue.trim()}
              className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={14} />
              Kısayolu Ekle
            </button>
          </form>
        </Modal>
      ) : null}

      {reminderModalOpen ? (
        <Modal title="Yeni Hatırlatıcı Oluştur" onClose={() => setReminderModalOpen(false)}>
          <form onSubmit={submitReminder} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Tür</span>
              <select
                value={reminderTur}
                onChange={(e) => setReminderTur(e.target.value as Reminder["tur"])}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                <option value="Tahsilat">Tahsilat</option>
                <option value="Ödeme">Ödeme</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Kaç Gün Sonra</span>
              <input
                value={reminderGun}
                onChange={(e) => setReminderGun(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="Örn. 10"
                inputMode="numeric"
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Tutar</span>
              <input
                value={reminderTutar}
                onChange={(e) => setReminderTutar(e.target.value)}
                placeholder="Örn. ₺2.500,00"
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <button
              type="submit"
              disabled={!reminderGun.trim() || !reminderTutar.trim()}
              className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={14} />
              Hatırlatıcı Oluştur
            </button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
