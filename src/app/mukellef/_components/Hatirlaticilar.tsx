"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { BellRing, Check, ChevronLeft, ChevronRight, Clock, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import {
  REMINDER_RENK,
  REMINDER_TURLERI,
  kalanGun,
  useMukellefStore,
  yerelTarih,
  type Reminder,
  type ReminderTur,
} from "@/lib/mukellef-store";
import { cn } from "@/lib/utils";

const inputClass =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";

/** Pop-up "Sonra hatırlat" / kapatma sonrası bekleme süresi */
export const POPUP_ARALIK_MS = 60 * 60 * 1000;

export function tarihEtiketi(tarih: string): string {
  const gun = kalanGun(tarih);
  if (gun === 0) return "BUGÜN";
  if (gun === 1) return "YARIN";
  if (gun > 1) return `${gun} GÜN SONRA`;
  return `${Math.abs(gun)} GÜN GEÇTİ`;
}

export function tarihUzun(tarih: string): string {
  const [y, m, g] = tarih.split("-").map(Number);
  return new Date(y, m - 1, g).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long" });
}

/** Hatırlatıcının şu an pop-up ile gösterilmesi gerekiyor mu? */
export function zamaniGeldi(r: Reminder, now = Date.now()): boolean {
  if (r.tamamlandi) return false;
  if (r.erteleBitis && r.erteleBitis > now) return false;
  const gun = kalanGun(r.tarih);
  if (gun > 0) return false;
  if (gun === 0 && r.saat) {
    const [s, d] = r.saat.split(":").map(Number);
    const hedef = new Date();
    hedef.setHours(s || 0, d || 0, 0, 0);
    return now >= hedef.getTime();
  }
  return true;
}

export function siraliHatirlaticilar(list: Reminder[]): Reminder[] {
  return [...list].sort((a, b) => (a.tarih + (a.saat || "99")).localeCompare(b.tarih + (b.saat || "99")));
}

/* ------------------------------------------------------------------ */

export function HatirlaticiRozet({ tur }: { tur: ReminderTur }) {
  const renk = REMINDER_RENK[tur] ?? REMINDER_RENK.Diğer;
  return (
    <div
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
      style={{ background: renk.bg, color: renk.fg }}
    >
      {renk.rozet}
    </div>
  );
}

export function HatirlaticiSatiri({
  r,
  onDuzenle,
  kompakt = false,
}: {
  r: Reminder;
  onDuzenle?: (r: Reminder) => void;
  kompakt?: boolean;
}) {
  const store = useMukellefStore();
  const gecikmis = !r.tamamlandi && kalanGun(r.tarih) < 0;
  return (
    <div
      className={cn(
        "group flex items-start gap-2.5 rounded-[10px] px-2.5 py-2.5",
        gecikmis ? "bg-destructive-bg" : "hover:bg-muted-bg/60",
        r.tamamlandi && "opacity-60",
      )}
    >
      <HatirlaticiRozet tur={r.tur} />
      <div className="min-w-0 flex-1">
        <div
          className={cn(
            "text-[10.5px] font-bold tracking-wide",
            gecikmis ? "text-destructive" : "text-muted-text",
          )}
        >
          {r.tamamlandi ? "TAMAMLANDI" : tarihEtiketi(r.tarih)}
          {r.saat ? ` · ${r.saat}` : ""}
        </div>
        <div className={cn("text-[12.5px] font-semibold text-foreground", r.tamamlandi && "line-through")}>
          {r.baslik || r.tur}
        </div>
        {!kompakt ? (
          <div className="text-[11.5px] text-muted-text">
            {[r.tur, r.cari, r.tutar].filter(Boolean).join(" · ")}
          </div>
        ) : null}
        {!kompakt && r.aciklama ? (
          <div className="mt-0.5 line-clamp-2 whitespace-pre-wrap text-[11.5px] text-foreground/70">{r.aciklama}</div>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-0.5 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
        <button
          type="button"
          title={r.tamamlandi ? "Yeniden aç" : "Tamamlandı"}
          aria-label={r.tamamlandi ? "Yeniden aç" : "Tamamlandı olarak işaretle"}
          onClick={() => store?.tamamlaReminder(r.id, !r.tamamlandi)}
          className="flex h-6 w-6 items-center justify-center rounded-md text-muted-text hover:bg-success-bg hover:text-success-text"
        >
          {r.tamamlandi ? <RotateCcw size={12} /> : <Check size={13} />}
        </button>
        {onDuzenle ? (
          <button
            type="button"
            title="Düzenle"
            aria-label="Düzenle"
            onClick={() => onDuzenle(r)}
            className="flex h-6 w-6 items-center justify-center rounded-md text-muted-text hover:bg-muted-bg hover:text-foreground"
          >
            <Pencil size={12} />
          </button>
        ) : null}
        <button
          type="button"
          title="Sil"
          aria-label="Hatırlatıcıyı sil"
          onClick={() => store?.removeReminder(r.id)}
          className="flex h-6 w-6 items-center justify-center rounded-md text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
        >
          <Trash2 size={12} />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function HatirlaticiFormModal({
  onClose,
  varsayilanTarih,
  duzenlenecek,
}: {
  onClose: () => void;
  varsayilanTarih?: string;
  duzenlenecek?: Reminder | null;
}) {
  const store = useMukellefStore();
  const cariler = store?.cariler ?? [];
  const [baslik, setBaslik] = useState(duzenlenecek?.baslik ?? "");
  const [tur, setTur] = useState<ReminderTur>(duzenlenecek?.tur ?? "Tahsilat");
  const [tarih, setTarih] = useState(duzenlenecek?.tarih ?? varsayilanTarih ?? yerelTarih());
  const [saat, setSaat] = useState(duzenlenecek?.saat ?? "");
  const [cari, setCari] = useState(duzenlenecek?.cari ?? "");
  const [tutar, setTutar] = useState(duzenlenecek?.tutar ?? "");
  const [aciklama, setAciklama] = useState(duzenlenecek?.aciklama ?? "");

  const gecerli = baslik.trim().length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(tarih);

  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gecerli || !store) return;
    const veri = {
      baslik: baslik.trim(),
      tur,
      tarih,
      saat,
      cari: cari.trim(),
      tutar: tutar.trim(),
      aciklama: aciklama.trim(),
    };
    if (duzenlenecek) {
      // Tarih/saat değiştiyse erteleme sıfırlanır ki yeni zamanda hatırlatsın.
      store.updateReminder(duzenlenecek.id, { ...veri, erteleBitis: undefined });
      store.pushToast("Hatırlatıcı güncellendi.", "success");
    } else {
      store.addReminder(veri);
    }
    onClose();
  };

  return (
    <Modal title={duzenlenecek ? "Hatırlatıcıyı Düzenle" : "Yeni Hatırlatıcı Oluştur"} onClose={onClose} maxWidth="max-w-lg">
      <form onSubmit={kaydet} className="flex flex-col gap-3.5">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Başlık</span>
          <input
            value={baslik}
            onChange={(e) => setBaslik(e.target.value)}
            maxLength={120}
            required
            placeholder="Örn. Yıldırım Tekstil fatura tahsilatı"
            className={inputClass}
          />
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Tür</span>
            <select value={tur} onChange={(e) => setTur(e.target.value as ReminderTur)} className={inputClass}>
              {REMINDER_TURLERI.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Tarih</span>
            <input type="date" value={tarih} onChange={(e) => setTarih(e.target.value)} required className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Saat (isteğe bağlı)</span>
            <input type="time" value={saat} onChange={(e) => setSaat(e.target.value)} className={inputClass} />
          </label>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Cari (isteğe bağlı)</span>
            <input
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              list="hatirlatici-cariler"
              placeholder={cariler.length ? "Cari ara veya seç" : "Henüz cari kaydınız yok"}
              className={inputClass}
            />
            <datalist id="hatirlatici-cariler">
              {cariler.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.kartTipi}
                </option>
              ))}
            </datalist>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Tutar (isteğe bağlı)</span>
            <input
              value={tutar}
              onChange={(e) => setTutar(e.target.value)}
              placeholder="Örn. ₺2.500,00"
              className={inputClass}
            />
          </label>
        </div>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Açıklama</span>
          <textarea
            value={aciklama}
            onChange={(e) => setAciklama(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="Notlarınız (fatura no, aranacak kişi, banka bilgisi vb.)"
            className={cn(inputClass, "resize-y")}
          />
        </label>
        <p className="flex items-start gap-1.5 text-[11.5px] text-muted-text">
          <BellRing size={13} className="mt-0.5 shrink-0" />
          Seçtiğiniz tarih takvimde işaretlenir. O gün panele girdiğinizde, &quot;Tamamlandı&quot; işaretleyene kadar
          saatte bir hatırlatma penceresi açılır.
        </p>
        <button
          type="submit"
          disabled={!gecerli}
          className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {duzenlenecek ? <Check size={14} /> : <Plus size={14} />}
          {duzenlenecek ? "Kaydet" : "Hatırlatıcı Oluştur"}
        </button>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */

function ayIzgarasi(yil: number, ay: number) {
  const ilk = new Date(yil, ay, 1);
  const bosluk = (ilk.getDay() + 6) % 7; // Pazartesi başlangıçlı
  const gunSayisi = new Date(yil, ay + 1, 0).getDate();
  const hucreler: (number | null)[] = [];
  for (let i = 0; i < bosluk; i++) hucreler.push(null);
  for (let g = 1; g <= gunSayisi; g++) hucreler.push(g);
  while (hucreler.length % 7 !== 0) hucreler.push(null);
  return hucreler;
}

const GUN_ADLARI = ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"];

export function TakvimModal({ onClose }: { onClose: () => void }) {
  const store = useMukellefStore();
  const reminders = useMemo(() => store?.reminders ?? [], [store?.reminders]);
  const bugun = yerelTarih();
  const [gorunen, setGorunen] = useState(() => {
    const d = new Date();
    return { yil: d.getFullYear(), ay: d.getMonth() };
  });
  const [secili, setSecili] = useState(bugun);
  const [form, setForm] = useState<{ acik: boolean; duzenlenecek: Reminder | null }>({ acik: false, duzenlenecek: null });

  const gunlereGore = useMemo(() => {
    const m = new Map<string, Reminder[]>();
    for (const r of reminders) m.set(r.tarih, [...(m.get(r.tarih) ?? []), r]);
    return m;
  }, [reminders]);

  const hucreler = ayIzgarasi(gorunen.yil, gorunen.ay);
  const ayEtiketi = new Date(gorunen.yil, gorunen.ay, 1).toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
  const tarihStr = (g: number) =>
    `${gorunen.yil}-${String(gorunen.ay + 1).padStart(2, "0")}-${String(g).padStart(2, "0")}`;
  const ayDegistir = (fark: number) =>
    setGorunen((p) => {
      const d = new Date(p.yil, p.ay + fark, 1);
      return { yil: d.getFullYear(), ay: d.getMonth() };
    });
  const aydakiAcik = reminders.filter(
    (r) => !r.tamamlandi && r.tarih.startsWith(`${gorunen.yil}-${String(gorunen.ay + 1).padStart(2, "0")}`),
  ).length;
  const seciliListe = siraliHatirlaticilar(gunlereGore.get(secili) ?? []);

  if (form.acik) {
    return (
      <HatirlaticiFormModal
        varsayilanTarih={secili}
        duzenlenecek={form.duzenlenecek}
        onClose={() => setForm({ acik: false, duzenlenecek: null })}
      />
    );
  }

  return (
    <Modal title="Takvim" onClose={onClose} maxWidth="max-w-md">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => ayDegistir(-1)}
            aria-label="Önceki ay"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-foreground"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => {
              const d = new Date();
              setGorunen({ yil: d.getFullYear(), ay: d.getMonth() });
              setSecili(bugun);
            }}
            className="text-sm font-bold capitalize text-foreground hover:text-primary"
            title="Bugüne dön"
          >
            {ayEtiketi}
          </button>
          <button
            type="button"
            onClick={() => ayDegistir(1)}
            aria-label="Sonraki ay"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-foreground"
          >
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted-text">
          {GUN_ADLARI.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {hucreler.map((g, i) => {
            if (g == null) return <span key={i} />;
            const t = tarihStr(g);
            const liste = gunlereGore.get(t) ?? [];
            const acik = liste.filter((r) => !r.tamamlandi);
            const gecikmis = acik.length > 0 && t < bugun;
            const isBugun = t === bugun;
            const isSecili = t === secili;
            return (
              <button
                type="button"
                key={i}
                onClick={() => setSecili(t)}
                aria-label={`${g}${liste.length ? `, ${liste.length} hatırlatıcı` : ""}`}
                className={cn(
                  "relative flex h-9 items-center justify-center rounded-lg text-xs transition-colors",
                  isSecili
                    ? "bg-primary font-bold text-white"
                    : isBugun
                      ? "border border-primary font-bold text-primary"
                      : "text-foreground hover:bg-muted-bg",
                )}
              >
                {g}
                {liste.length > 0 ? (
                  <span
                    className={cn(
                      "absolute bottom-1 h-1.5 w-1.5 rounded-full",
                      isSecili ? "bg-white" : acik.length === 0 ? "bg-muted-text" : gecikmis ? "bg-destructive" : "bg-primary",
                    )}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
        <div className="rounded-lg bg-muted-bg px-3 py-2 text-xs text-muted-text">
          {aydakiAcik > 0
            ? `Bu ay ${aydakiAcik} açık hatırlatıcınız var. Noktalı günlere tıklayarak görebilirsiniz.`
            : "Bu ay açık hatırlatıcınız yok. Bir güne tıklayıp hatırlatıcı ekleyebilirsiniz."}
        </div>

        <div className="flex flex-col gap-1.5 border-t border-border pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-foreground">{tarihUzun(secili)}</span>
            <button
              type="button"
              onClick={() => setForm({ acik: true, duzenlenecek: null })}
              className="flex shrink-0 items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#1B3696]"
            >
              <Plus size={12} />
              Bu güne ekle
            </button>
          </div>
          {seciliListe.length === 0 ? (
            <p className="py-2 text-center text-xs text-muted-text">Bu gün için hatırlatıcı yok.</p>
          ) : (
            <div className="flex max-h-56 flex-col gap-1 overflow-y-auto">
              {seciliListe.map((r) => (
                <HatirlaticiSatiri key={r.id} r={r} onDuzenle={(x) => setForm({ acik: true, duzenlenecek: x })} />
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */

/**
 * Zamanı gelen ve tamamlanmamış hatırlatıcıları pop-up ile gösterir. Panel
 * açılırken (girişte) kontrol edilir; "Sonra hatırlat" ya da kapatma, pencereyi
 * 1 saat erteler. Erteleme hesapla birlikte kaydedildiği için sayfa yenilense
 * de 1 saat dolmadan tekrar açılmaz.
 */
function saatAboneOl(cb: () => void) {
  const t = setInterval(cb, 15_000);
  return () => clearInterval(t);
}
const dakikaninBasi = () => Math.floor(Date.now() / 60_000) * 60_000;
const sunucudaYok = () => null;

export function HatirlaticiPopup() {
  const store = useMukellefStore();
  // Sunucuda render edilmez (saat dilimi/hydration farkı olmasın); tarayıcıda
  // dakikada bir yeniden değerlendirilir.
  const simdi = useSyncExternalStore(saatAboneOl, dakikaninBasi, sunucudaYok);

  const zamaniGelenler = useMemo(
    () =>
      simdi == null
        ? []
        : siraliHatirlaticilar((store?.reminders ?? []).filter((r) => zamaniGeldi(r, simdi + 59_999))),
    [store?.reminders, simdi],
  );

  if (!store || zamaniGelenler.length === 0) return null;

  const ertele = () => store.erteleReminder(zamaniGelenler.map((r) => r.id), POPUP_ARALIK_MS);

  return (
    <Modal title="Hatırlatıcı" onClose={ertele} maxWidth="max-w-md">
      <div className="flex flex-col gap-3">
        <p className="flex items-center gap-2 text-sm text-foreground">
          <BellRing size={16} className="shrink-0 text-primary" />
          {zamaniGelenler.length === 1
            ? "Zamanı gelen bir hatırlatıcınız var."
            : `Zamanı gelen ${zamaniGelenler.length} hatırlatıcınız var.`}
        </p>
        <div className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto">
          {zamaniGelenler.map((r) => (
            <div key={r.id} className="flex items-start gap-2.5 rounded-xl border border-border p-3">
              <HatirlaticiRozet tur={r.tur} />
              <div className="min-w-0 flex-1">
                <div className="text-[10.5px] font-bold tracking-wide text-muted-text">
                  {tarihEtiketi(r.tarih)}
                  {r.saat ? ` · ${r.saat}` : ""}
                </div>
                <div className="text-sm font-semibold text-foreground">{r.baslik || r.tur}</div>
                <div className="text-xs text-muted-text">{[r.tur, r.cari, r.tutar].filter(Boolean).join(" · ")}</div>
                {r.aciklama ? (
                  <div className="mt-1 whitespace-pre-wrap text-xs text-foreground/80">{r.aciklama}</div>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => store.tamamlaReminder(r.id, true)}
                className="flex shrink-0 items-center gap-1 rounded-lg bg-success-bg px-2.5 py-1.5 text-xs font-semibold text-success-text hover:brightness-95"
              >
                <Check size={13} />
                Tamamlandı
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={ertele}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted-bg"
        >
          <Clock size={14} />
          1 saat sonra tekrar hatırlat
        </button>
      </div>
    </Modal>
  );
}
