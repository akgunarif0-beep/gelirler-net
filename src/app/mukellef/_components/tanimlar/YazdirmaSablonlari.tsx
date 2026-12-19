"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Copy,
  Eye,
  FileText,
  Package,
  Plus,
  Printer,
  Receipt,
  ScrollText,
  Send,
  ShoppingCart,
  Tag,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useMukellefStore } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "./shared";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

interface ModuleType {
  key: string;
  label: string;
  icon: React.ElementType;
}

const MODULE_TYPES: ModuleType[] = [
  { key: "Fatura", label: "Fatura Şablonu", icon: FileText },
  { key: "Teklif", label: "Teklif Şablonu", icon: ScrollText },
  { key: "Sipariş", label: "Sipariş Şablonu", icon: ShoppingCart },
  { key: "İrsaliye", label: "İrsaliye Şablonu", icon: Send },
  { key: "Fiş", label: "Fiş Şablonu", icon: Receipt },
  { key: "Cari Ekstre", label: "Cari Ekstre Şablonu", icon: Wallet },
  { key: "Ödeme Makbuzu", label: "Ödeme Makbuzu Şablonu", icon: Package },
  { key: "Etiket / Barkod", label: "Etiket / Barkod Şablonu", icon: Tag },
];

const FIELD_GROUPS: { grup: string; alanlar: string[] }[] = [
  { grup: "Firma Bilgileri", alanlar: ["Firma Adı", "Firma Logosu", "Vergi Dairesi", "Vergi No", "Adres", "Telefon", "E-Posta"] },
  { grup: "Müşteri Bilgileri", alanlar: ["Müşteri Adı", "Müşteri Adresi", "Müşteri Vergi No", "Müşteri Telefonu"] },
  { grup: "Fatura Bilgileri", alanlar: ["Belge No", "Belge Tarihi", "Vade Tarihi", "Düzenleme Yeri"] },
  { grup: "Fatura Kalemleri", alanlar: ["Ürün/Hizmet Adı", "Miktar", "Birim Fiyat", "KDV Oranı", "Kalem Toplamı"] },
  { grup: "Toplamlar", alanlar: ["Ara Toplam", "KDV Toplamı", "İskonto", "Genel Toplam"] },
  { grup: "Özel Alanlar", alanlar: ["Not Alanı", "Özel Metin", "İmza Alanı"] },
];

interface Sablon {
  id: string;
  ad: string;
  modul: string;
  tarih: string;
  alanSayisi: number;
}

const DEFAULT_SABLONLAR: Sablon[] = [
  { id: "s1", ad: "Standart Satış Faturası", modul: "Fatura", tarih: "14.03.2026", alanSayisi: 12 },
  { id: "s2", ad: "Kurumsal Teklif Şablonu", modul: "Teklif", tarih: "02.05.2026", alanSayisi: 9 },
  { id: "s3", ad: "Hızlı İrsaliye Şablonu", modul: "İrsaliye", tarih: "19.06.2026", alanSayisi: 7 },
  { id: "s4", ad: "Perakende Fiş Şablonu", modul: "Fiş", tarih: "30.07.2026", alanSayisi: 6 },
  { id: "s5", ad: "Aylık Cari Ekstre", modul: "Cari Ekstre", tarih: "11.08.2026", alanSayisi: 8 },
  { id: "s6", ad: "Ürün Etiketi (Barkodlu)", modul: "Etiket / Barkod", tarih: "05.09.2026", alanSayisi: 4 },
];

type View = "list" | "wizard" | "designer";

export function YazdirmaSablonlari() {
  const store = useMukellefStore();
  const [view, setView] = useState<View>("list");
  const sablonlar = store?.yazdirmaSablonlari ?? DEFAULT_SABLONLAR;
  const [aktifModul, setAktifModul] = useState<string | null>(null);
  const [canvas, setCanvas] = useState<string[]>([]);
  const [sablonAdi, setSablonAdi] = useState("");

  const startWizard = () => setView("wizard");

  const selectModule = (modKey: string) => {
    setAktifModul(modKey);
    setCanvas([]);
    setSablonAdi(`${modKey} Şablonu`);
    setView("designer");
  };

  const addField = (alan: string) => {
    setCanvas((prev) => (prev.includes(alan) ? prev : [...prev, alan]));
  };

  const removeField = (alan: string) => {
    setCanvas((prev) => prev.filter((a) => a !== alan));
  };

  const saveTemplate = () => {
    if (!sablonAdi.trim() || canvas.length === 0) {
      store?.pushToast("Lütfen bir şablon adı girin ve en az bir alan ekleyin.", "destructive");
      return;
    }
    store?.addYazdirmaSablonu({
      id: `sablon-${Date.now()}`,
      ad: sablonAdi.trim(),
      modul: aktifModul ?? "Fatura",
      tarih: new Date().toLocaleDateString("tr-TR"),
      alanSayisi: canvas.length,
    });
    store?.pushToast("Yazdırma şablonu kaydedildi.", "success");
    setView("list");
  };

  const silSablon = (id: string) => {
    store?.deleteYazdirmaSablonu(id);
    store?.pushToast("Şablon silindi.", "info");
  };

  if (view === "wizard") {
    return (
      <Card className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-sm font-bold text-foreground">Yeni Şablon — Modül Seçin</h3>
            <p className="text-xs text-muted-text">Şablonu oluşturacağınız belge tipini seçin.</p>
          </div>
          <button type="button" onClick={() => setView("list")} className={secondaryButtonClass}>
            <X size={13} />
            Vazgeç
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {MODULE_TYPES.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => selectModule(m.key)}
                className="flex flex-col items-center gap-2 rounded-xl border border-border bg-background px-3 py-5 text-center transition-colors hover:border-primary hover:bg-[#EFF6FF]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-primary">
                  <Icon size={18} />
                </div>
                <span className="text-xs font-semibold text-foreground">{m.label}</span>
              </button>
            );
          })}
        </div>
      </Card>
    );
  }

  if (view === "designer") {
    return (
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={() => setView("wizard")} className="flex items-center gap-1.5 text-xs font-semibold text-muted-text hover:text-primary">
            <ArrowLeft size={13} />
            Modül seçimine dön
          </button>
          <Badge tone="info">{aktifModul}</Badge>
        </div>
        <label className="flex max-w-sm flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Şablon Adı</span>
          <input value={sablonAdi} onChange={(e) => setSablonAdi(e.target.value)} className={inputClass} />
        </label>
        <p className="text-xs text-muted-text">
          Soldaki listeden bir alana tıklayarak şablon tasarımına ekleyin. (Bu demo sürümünde sürükle-bırak yerine tıkla-ekle kullanılmaktadır.)
        </p>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-3.5">
            <span className="text-xs font-bold text-muted-text">Alan Paleti</span>
            {FIELD_GROUPS.map((g) => (
              <div key={g.grup} className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wide text-muted-text">{g.grup}</span>
                <div className="flex flex-wrap gap-1.5">
                  {g.alanlar.map((alan) => (
                    <button
                      key={alan}
                      type="button"
                      onClick={() => addField(alan)}
                      disabled={canvas.includes(alan)}
                      className="flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus size={11} />
                      {alan}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-border bg-background p-3.5">
            <span className="text-xs font-bold text-muted-text">Şablon Tasarımı ({canvas.length} alan)</span>
            {canvas.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-text">Henüz alan eklenmedi.</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {canvas.map((alan, i) => (
                  <div key={alan} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-xs">
                    <span className="text-foreground">
                      <span className="mr-2 text-muted-text">{i + 1}.</span>
                      {alan}
                    </span>
                    <button type="button" onClick={() => removeField(alan)} aria-label={`${alan} kaldır`} className="text-muted-text hover:text-destructive-text">
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <button type="button" onClick={saveTemplate} className={`${primaryButtonClass} w-fit`}>
          <Printer size={14} />
          Şablonu Kaydet
        </button>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <Printer size={16} />
          </div>
          <div className="flex flex-col">
            <h3 className="text-sm font-bold text-foreground">Mevcut Şablonlar</h3>
            <p className="text-xs text-muted-text">Yazdırma çıktılarınızda kullanılan şablonlar.</p>
          </div>
        </div>
        <button type="button" onClick={startWizard} className={primaryButtonClass}>
          <Plus size={13} />
          Yeni Şablon
        </button>
      </div>
      <YatayKaydirma>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
              <th className="px-5 py-2.5">Şablon Adı</th>
              <th className="px-5 py-2.5">Modül</th>
              <th className="px-5 py-2.5">Alan Sayısı</th>
              <th className="px-5 py-2.5">Oluşturma Tarihi</th>
              <th className="px-5 py-2.5 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody>
            {sablonlar.map((s) => (
              <tr key={s.id} className="border-t border-border">
                <td className="px-5 py-2.5 font-medium text-foreground">{s.ad}</td>
                <td className="px-5 py-2.5">
                  <Badge tone="info">{s.modul}</Badge>
                </td>
                <td className="px-5 py-2.5 text-muted-text">{s.alanSayisi} alan</td>
                <td className="px-5 py-2.5 text-muted-text">{s.tarih}</td>
                <td className="px-5 py-2.5">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => store?.pushToast(`${s.ad} önizleniyor.`, "info")}
                      aria-label={`${s.ad} önizle`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-primary"
                    >
                      <Eye size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        store?.addYazdirmaSablonu({ ...s, id: `sablon-${Date.now()}`, ad: `${s.ad} (Kopya)` });
                        store?.pushToast(`${s.ad} kopyalandı.`, "success");
                      }}
                      aria-label={`${s.ad} kopyala`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-primary"
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => silSablon(s.id)}
                      aria-label={`${s.ad} sil`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </YatayKaydirma>
      <div className="h-1" />
    </Card>
  );
}
