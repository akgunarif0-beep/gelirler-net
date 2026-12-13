"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";

/**
 * Basit liste kayıtları (hesap, depo, marka, personel…) için ortak düzenleme
 * penceresi. Alanlar kaydın kendi sütun adlarıyla tanımlanır; "para" ve
 * "tarih" türleri listede gösterilen biçime ("1.234,56 ₺", "14.12.2026")
 * çevrilerek geri yazılır.
 */
export interface DuzenlenebilirAlan {
  key: string;
  label: string;
  /** tarih: listede GG.AA.YYYY saklanır; tarihIso: YYYY-AA-GG saklanır */
  tur?: "metin" | "sayi" | "para" | "tarih" | "tarihIso" | "secim" | "uzun";
  secenekler?: string[];
  zorunlu?: boolean;
  placeholder?: string;
  /** Tam satır genişliği */
  genis?: boolean;
  /** Değiştirilemez (yalnızca gösterilir) */
  salt?: boolean;
}

const bos = (v?: string) => (v && v !== "—" ? v : "");

const paraCoz = (s: string) => {
  const neg = /^\s*-|\(A\)\s*-/.test(s);
  const t = s.replace(/[^\d.,]/g, "");
  if (!t) return "";
  const n = t.includes(",") ? Number(t.replace(/\./g, "").replace(",", ".")) : Number(t);
  return Number.isFinite(n) ? String(neg ? -n : n).replace(".", ",") : "";
};
const paraYaz = (s: string) => {
  const t = s.replace(/\s/g, "");
  const n = t.includes(",") ? Number(t.replace(/\./g, "").replace(",", ".")) : Number(t);
  return `${(Number.isFinite(n) ? n : 0).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`;
};
const tarihCoz = (s: string) => {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})/.exec(s);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : "";
};
const tarihYaz = (s: string) => (s ? s.split("-").reverse().join(".") : "—");

const inputCls =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary disabled:opacity-60";

export function SatirDuzenleModal({
  baslik,
  satir,
  alanlar,
  onKaydet,
  onClose,
}: {
  baslik: string;
  satir: Record<string, string>;
  alanlar: DuzenlenebilirAlan[];
  /** Değişen alanlar, listedeki biçimiyle */
  onKaydet: (patch: Record<string, string>) => void;
  onClose: () => void;
}) {
  const [degerler, setDegerler] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      alanlar.map((a) => {
        const v = bos(satir[a.key]);
        return [a.key, a.tur === "para" ? paraCoz(v) : a.tur === "tarih" || a.tur === "tarihIso" ? tarihCoz(v) : v];
      }),
    ),
  );
  const [hata, setHata] = useState("");

  const kaydet = () => {
    const eksik = alanlar.find((a) => a.zorunlu && !degerler[a.key]?.trim());
    if (eksik) {
      setHata(`${eksik.label} boş bırakılamaz.`);
      return;
    }
    const patch: Record<string, string> = {};
    for (const a of alanlar) {
      if (a.salt) continue;
      const v = (degerler[a.key] ?? "").trim();
      patch[a.key] =
        a.tur === "para" ? paraYaz(v || "0") : a.tur === "tarih" ? tarihYaz(v) : a.tur === "tarihIso" || a.tur === "sayi" ? v : v || "—";
    }
    onKaydet(patch);
  };

  return (
    <Modal title={baslik} onClose={onClose} maxWidth="max-w-xl">
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {alanlar.map((a) => {
            const deger = degerler[a.key] ?? "";
            const set = (v: string) => {
              setDegerler((p) => ({ ...p, [a.key]: v }));
              setHata("");
            };
            return (
              <label
                key={a.key}
                className={cn("flex flex-col gap-1 text-xs font-semibold text-foreground/80", (a.genis || a.tur === "uzun") && "sm:col-span-2")}
              >
                {a.label}
                {a.zorunlu ? " *" : ""}
                {a.tur === "secim" ? (
                  <select value={deger} onChange={(e) => set(e.target.value)} className={inputCls} disabled={a.salt}>
                    {!a.zorunlu ? <option value="">—</option> : null}
                    {deger && !a.secenekler?.includes(deger) ? <option value={deger}>{deger}</option> : null}
                    {a.secenekler?.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                ) : a.tur === "uzun" ? (
                  <textarea value={deger} onChange={(e) => set(e.target.value)} rows={3} className={inputCls} placeholder={a.placeholder} disabled={a.salt} />
                ) : (
                  <input
                    type={a.tur === "tarih" || a.tur === "tarihIso" ? "date" : "text"}
                    inputMode={a.tur === "para" || a.tur === "sayi" ? "decimal" : undefined}
                    value={deger}
                    onChange={(e) => set(e.target.value)}
                    placeholder={a.placeholder ?? (a.tur === "para" ? "0,00" : undefined)}
                    className={cn(inputCls, (a.tur === "para" || a.tur === "sayi") && "text-right tabular-nums")}
                    disabled={a.salt}
                  />
                )}
              </label>
            );
          })}
        </div>
        {hata ? <p className="text-xs font-semibold text-destructive-text">{hata}</p> : null}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border px-3.5 py-2 text-xs font-semibold text-foreground/80 hover:border-primary"
          >
            Vazgeç
          </button>
          <button type="button" onClick={kaydet} className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B3696]">
            Değişiklikleri Kaydet
          </button>
        </div>
      </div>
    </Modal>
  );
}
