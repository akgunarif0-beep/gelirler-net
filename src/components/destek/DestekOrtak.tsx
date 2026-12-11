"use client";

import { useActionState, useRef, useState } from "react";
import { FileText, Headphones, ImageIcon, Loader2, Paperclip, Send, User, X } from "lucide-react";
import {
  EK_ACCEPT,
  EK_MAX_ADET,
  EK_MAX_BOYUT,
  EK_MAX_TOPLAM,
  MESAJ_MAX_UZUNLUK,
  formatBoyut,
  formatTarihSaat,
  type DestekMesaji,
} from "@/lib/destek";
import type { DestekFormDurumu } from "@/app/actions/destek";
import { cn } from "@/lib/utils";

export const DESTEK_HATA_METINLERI: Record<string, string> = {
  oturum: "Oturumunuzun süresi dolmuş. Lütfen sayfayı yenileyip tekrar giriş yapın.",
  sunucu: "İşlem şu anda yapılamadı. Lütfen biraz sonra tekrar deneyin.",
  konu: "Konu 3 ile 150 karakter arasında olmalı.",
  kategori: "Lütfen bir kategori seçin.",
  oncelik: "Lütfen bir öncelik seçin.",
  durum: "Geçersiz durum.",
  "mesaj-kisa": "Lütfen sorununuzu en az 10 karakterle açıklayın.",
  "mesaj-uzun": `Mesaj en fazla ${MESAJ_MAX_UZUNLUK} karakter olabilir.`,
  "mesaj-bos": "Lütfen bir mesaj yazın ya da dosya ekleyin.",
  "ek-sayisi": `En fazla ${EK_MAX_ADET} dosya ekleyebilirsiniz.`,
  "ek-boyut": `Dosya başına en fazla ${formatBoyut(EK_MAX_BOYUT)}, toplamda en fazla ${formatBoyut(EK_MAX_TOPLAM)} yükleyebilirsiniz.`,
  "ek-tur": "Yalnızca PDF, PNG, JPG, WEBP, XLSX ve DOCX dosyaları yüklenebilir.",
  "ek-yukleme": "Dosyalar yüklenemedi. Lütfen tekrar deneyin.",
  "cok-fazla": "Kısa sürede çok fazla işlem yapıldı. Lütfen bir süre sonra tekrar deneyin.",
  bulunamadi: "Talep bulunamadı.",
  "talep-kapali": "Bu talep kapatılmış. Yeni bir konu için yeni talep oluşturun.",
};

const IZINLI_UZANTILAR = new Set(EK_ACCEPT.split(",").map((e) => e.slice(1)));

/** Seçilen dosyaları istemcide ön kontrolden geçirir (asıl kontrol sunucuda). */
function dosyaListesiHatasi(dosyalar: File[]): string | null {
  if (dosyalar.length > EK_MAX_ADET) return "ek-sayisi";
  let toplam = 0;
  for (const f of dosyalar) {
    const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
    if (!IZINLI_UZANTILAR.has(ext)) return "ek-tur";
    if (f.size > EK_MAX_BOYUT) return "ek-boyut";
    toplam += f.size;
  }
  return toplam > EK_MAX_TOPLAM ? "ek-boyut" : null;
}

export function DosyaSecici({
  dosyalar,
  onChange,
  onHata,
}: {
  dosyalar: File[];
  onChange: (f: File[]) => void;
  onHata: (kod: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={dosyalar.length >= EK_MAX_ADET}
          className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary disabled:opacity-50"
        >
          <Paperclip size={13} />
          Dosya ekle
        </button>
        <span className="text-[11px] text-muted-text">
          PDF, PNG, JPG, WEBP, XLSX, DOCX · en fazla {EK_MAX_ADET} dosya, dosya başına {formatBoyut(EK_MAX_BOYUT)}
        </span>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={EK_ACCEPT}
          className="hidden"
          onChange={(e) => {
            const yeni = [...dosyalar, ...Array.from(e.target.files ?? [])];
            e.target.value = "";
            const h = dosyaListesiHatasi(yeni);
            onHata(h);
            if (!h) onChange(yeni);
          }}
        />
      </div>
      {dosyalar.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {dosyalar.map((f, i) => (
            <li
              key={`${f.name}-${i}`}
              className="flex max-w-full items-center gap-1.5 rounded-md bg-muted-bg px-2 py-1 text-[11px] text-foreground"
            >
              <span className="max-w-[180px] truncate">{f.name}</span>
              <span className="text-muted-text">{formatBoyut(f.size)}</span>
              <button
                type="button"
                aria-label={`${f.name} dosyasını kaldır`}
                onClick={() => {
                  onHata(null);
                  onChange(dosyalar.filter((_, j) => j !== i));
                }}
                className="text-muted-text hover:text-destructive-text"
              >
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function HataKutusu({ kod }: { kod?: string | null }) {
  if (!kod) return null;
  return (
    <p role="alert" className="rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">
      {DESTEK_HATA_METINLERI[kod] ?? DESTEK_HATA_METINLERI.sunucu}
    </p>
  );
}

/** FormData'ya seçilen dosyaları ekleyip sunucu aksiyonunu çağırır. */
export function dosyalarlaGonder(
  formAction: (fd: FormData) => void,
  dosyalar: File[],
): (fd: FormData) => void {
  return (fd) => {
    fd.delete("dosyalar");
    for (const f of dosyalar) fd.append("dosyalar", f);
    formAction(fd);
  };
}

export function MesajAkisi({ mesajlar, bakis }: { mesajlar: DestekMesaji[]; bakis: "musteri" | "destek" }) {
  if (mesajlar.length === 0) {
    return <p className="m-auto text-center text-xs text-muted-text">Bu talepte henüz mesaj yok.</p>;
  }
  return (
    <>
      {mesajlar.map((m) => {
        const benim = m.gonderen === bakis;
        const destekten = m.gonderen === "destek";
        return (
          <div key={m.id} className={cn("flex items-end gap-2", benim ? "justify-end" : "justify-start")}>
            {!benim ? (
              <div
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white",
                  destekten ? "bg-primary" : "bg-slate-500",
                )}
              >
                {destekten ? <Headphones size={13} /> : <User size={13} />}
              </div>
            ) : null}
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-snug",
                benim ? "rounded-br-sm bg-primary text-white" : "rounded-bl-sm border border-border bg-card text-foreground",
              )}
            >
              {m.mesaj ? <p className="whitespace-pre-wrap break-words">{m.mesaj}</p> : null}
              {m.ekler.length > 0 ? (
                <ul className={cn("flex flex-col gap-1", m.mesaj && "mt-2")}>
                  {m.ekler.map((e) => (
                    <li key={e.id}>
                      <a
                        href={`/api/destek/ek/${e.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          "flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] underline-offset-2 hover:underline",
                          benim ? "bg-white/15 text-white" : "bg-muted-bg text-foreground",
                        )}
                      >
                        {e.mime.startsWith("image/") ? <ImageIcon size={13} /> : <FileText size={13} />}
                        <span className="truncate">{e.dosyaAdi}</span>
                        <span className={cn("shrink-0 text-[10.5px]", benim ? "text-white/70" : "text-muted-text")}>
                          {formatBoyut(e.boyut)}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
              <span className={cn("mt-1 block text-[10px]", benim ? "text-white/70" : "text-muted-text")}>
                {benim ? "Siz" : destekten ? (m.gonderenAd ?? "Destek Ekibi") : (m.gonderenAd ?? "Müşteri")} ·{" "}
                {formatTarihSaat(m.createdAt)}
              </span>
            </div>
          </div>
        );
      })}
    </>
  );
}

export function YanitFormu({
  action,
  talepId,
  placeholder,
  yonetici = false,
}: {
  action: (s: DestekFormDurumu, fd: FormData) => Promise<DestekFormDurumu>;
  talepId: string;
  placeholder: string;
  yonetici?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, { ok: false });
  const [mesaj, setMesaj] = useState("");
  const [dosyalar, setDosyalar] = useState<File[]>([]);
  const [yerelHata, setYerelHata] = useState<string | null>(null);
  const [sonZaman, setSonZaman] = useState(state.zaman);

  // Başarılı gönderimden sonra formu temizle (efekt yerine render sırasında).
  if (state.zaman !== sonZaman) {
    setSonZaman(state.zaman);
    if (state.ok) {
      setMesaj("");
      setDosyalar([]);
      setYerelHata(null);
    }
  }

  const gosterilecekHata = yerelHata ?? (!state.ok ? state.hata : null);

  return (
    <form action={dosyalarlaGonder(formAction, dosyalar)} className="flex flex-col gap-2">
      <input type="hidden" name="talepId" value={talepId} />
      <textarea
        name="mesaj"
        value={mesaj}
        onChange={(e) => setMesaj(e.target.value)}
        rows={yonetici ? 4 : 3}
        maxLength={MESAJ_MAX_UZUNLUK}
        placeholder={placeholder}
        className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
      />
      <DosyaSecici dosyalar={dosyalar} onChange={setDosyalar} onHata={setYerelHata} />
      <HataKutusu kod={gosterilecekHata} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        {yonetici ? (
          <label className="flex items-center gap-2 text-xs text-foreground">
            <input type="checkbox" name="kapat" value="1" className="h-3.5 w-3.5 accent-primary" />
            Yanıtla ve talebi kapat
          </label>
        ) : (
          <span />
        )}
        <button
          type="submit"
          disabled={pending || (!mesaj.trim() && dosyalar.length === 0)}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          {pending ? "Gönderiliyor..." : yonetici ? "Yanıtı Gönder" : "Gönder"}
        </button>
      </div>
      {state.ok && state.zaman === sonZaman && !pending ? (
        <p className="text-[11px] text-success-text">Mesajınız iletildi.</p>
      ) : null}
    </form>
  );
}
