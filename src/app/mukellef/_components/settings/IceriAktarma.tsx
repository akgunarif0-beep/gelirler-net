"use client";

import { useRef, useState } from "react";
import { Box, FileSpreadsheet, UploadCloud, Users2, Wallet } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";

const IMPORT_TYPES = [
  { id: "stok", label: "Stok İçeri Aktarma", icon: Box, hint: "Ürün adı, stok kodu, birim, fiyat, KDV oranı sütunlarını içeren Excel dosyası." },
  { id: "cari", label: "Cari (Müşteri/Tedarikçi) İçeri Aktarma", icon: Wallet, hint: "Ünvan, vergi no, adres, telefon sütunlarını içeren Excel dosyası." },
  { id: "personel", label: "Personel İçeri Aktarma", icon: Users2, hint: "Ad, soyad, T.C. kimlik no, IBAN sütunlarını içeren Excel dosyası." },
] as const;

export function IceriAktarmaTab() {
  const store = useMukellefStore();
  const [activeType, setActiveType] = useState<(typeof IMPORT_TYPES)[number]["id"]>("stok");
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const activeTemplate = IMPORT_TYPES.find((t) => t.id === activeType)!;

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setFileName(file.name);
    store?.pushToast(`${file.name} yüklendi, içeri aktarım için hazır.`, "success");
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {IMPORT_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setActiveType(t.id);
              setFileName(null);
            }}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              activeType === t.id
                ? "border-primary bg-[#EFF6FF] text-primary"
                : "border-border bg-card text-foreground/80 hover:border-primary hover:text-primary"
            }`}
          >
            <t.icon size={13} />
            {t.label}
          </button>
        ))}
      </div>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-sm font-bold text-foreground">{activeTemplate.label}</h3>
          <p className="text-xs text-muted-text">{activeTemplate.hint}</p>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
            dragOver ? "border-primary bg-[#EFF6FF]" : "border-border bg-background hover:border-primary/60"
          }`}
        >
          <UploadCloud size={28} className="text-primary" />
          <p className="text-sm font-semibold text-foreground">
            {fileName ?? "Excel dosyasını buraya sürükleyin veya seçmek için tıklayın"}
          </p>
          <p className="text-xs text-muted-text">.xlsx veya .csv, en fazla 10 MB</p>
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() =>
              store?.pushToast("Örnek şablon indirildi (mock).", "info")
            }
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary"
          >
            <FileSpreadsheet size={13} />
            Örnek Şablonu İndir
          </button>
          <button
            type="button"
            disabled={!fileName}
            onClick={() => {
              store?.pushToast(`${activeTemplate.label} işlemi başlatıldı.`, "success");
              setFileName(null);
            }}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
          >
            İçeri Aktar
          </button>
        </div>
      </Card>
    </div>
  );
}
