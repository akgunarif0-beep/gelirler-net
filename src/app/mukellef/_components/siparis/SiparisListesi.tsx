"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FileDown, Plus, Search, Trash2, Pencil } from "lucide-react";
import { SatirDuzenleModal } from "@/components/panel/SatirDuzenleModal";
import { CARI_LISTESI_STORE_KEY, buildSeedCariRows } from "../cari/CariEkle";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useMukellefStore } from "@/lib/mukellef-store";
import { downloadCsv } from "@/lib/utils";
import { SIPARIS_LISTESI_STORE_KEY } from "./SiparisOlustur";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

const SIPARIS_LISTESI_COLUMNS = [
  { key: "Tarih", label: "Tarih" },
  { key: "Sipariş No", label: "Sipariş No" },
  { key: "Cari Hesap", label: "Cari Hesap" },
  { key: "Temsilci", label: "Temsilci" },
  { key: "Not", label: "Not" },
  { key: "Tutar", label: "Tutar" },
  { key: "Durum", label: "Durum" },
];

export function SiparisListesi() {
  const store = useMukellefStore();
  const seed = useMemo(() => [], []);
  const rows = store?.getExtraRows(SIPARIS_LISTESI_STORE_KEY, seed) ?? seed;
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (r["Sipariş No"] ?? "").toLowerCase().includes(q) ||
        (r["Cari Hesap"] ?? "").toLowerCase().includes(q) ||
        (r["Temsilci"] ?? "").toLowerCase().includes(q),
    );
  }, [rows, query]);

  const sil = (rowId: string) => store?.deleteExtraRow(SIPARIS_LISTESI_STORE_KEY, rowId, seed);
  const cariSeed = useMemo(() => buildSeedCariRows(), []);
  const cariAdlari = (store?.getExtraRows(CARI_LISTESI_STORE_KEY, cariSeed) ?? cariSeed)
    .map((r) => r["Cari Ünvan"])
    .filter(Boolean);
  const [duzenlenen, setDuzenlenen] = useState<Record<string, string> | null>(null);
  const duzenlemeyiKaydet = (patch: Record<string, string>) => {
    if (!duzenlenen || !store) return;
    store.updateExtraRow(SIPARIS_LISTESI_STORE_KEY, duzenlenen.__rowId!, patch, seed);
    store.pushToast("Kayıt güncellendi.", "success");
    setDuzenlenen(null);
  };

  const exportNow = () => {
    downloadCsv("siparis-listesi.csv", filtered, SIPARIS_LISTESI_COLUMNS);
    store?.pushToast(`${filtered.length} sipariş kaydı dışa aktarıldı.`, "success");
  };

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Sipariş Listesi</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportNow}
            aria-label="Excel'e aktar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-success hover:bg-success-bg"
            title="Excel'e aktar"
          >
            <FileDown size={16} />
          </button>
          <Link
            href="/mukellef/siparis/siparis-olustur"
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            <Plus size={13} />
            Sipariş Oluştur
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-5">
        <div className="relative flex-1 min-w-[260px] max-w-[460px]">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari Kodu, Ünvan, Yetkili veya Sipariş Kodu"
            className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
      </div>

      <YatayKaydirma>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
              {SIPARIS_LISTESI_COLUMNS.map((c) => (
                <th key={c.key} className="px-4 py-2.5">
                  {c.label}
                </th>
              ))}
              <th className="px-4 py-2.5 text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={SIPARIS_LISTESI_COLUMNS.length + 1}
                  className="px-4 py-10 text-center text-sm text-muted-text"
                >
                  Sipariş Kaydı Bulunamadı!
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.__rowId} className="border-t border-border">
                  <td className="px-4 py-2.5 text-muted-text">{r.Tarih}</td>
                  <td className="px-4 py-2.5 font-medium text-foreground">{r["Sipariş No"]}</td>
                  <td className="max-w-[220px] truncate px-4 py-2.5 text-foreground">{r["Cari Hesap"]}</td>
                  <td className="px-4 py-2.5 text-muted-text">{r.Temsilci}</td>
                  <td className="max-w-[200px] truncate px-4 py-2.5 text-muted-text">{r.Not}</td>
                  <td className="px-4 py-2.5 text-foreground">{r.Tutar}</td>
                  <td className="px-4 py-2.5">
                    <Badge tone={r.Durum === "Taslak" ? "warning" : "success"}>{r.Durum}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setDuzenlenen(r)}
                        aria-label="Düzenle"
                        title="Düzenle"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-primary/10 hover:text-primary"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => sil(r.__rowId)}
                        aria-label="Sil"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </YatayKaydirma>
      <div className="px-5 pb-4 text-xs text-muted-text">Toplam {filtered.length} kayıt.</div>
      {duzenlenen ? (
        <SatirDuzenleModal
          baslik="Siparişi Düzenle"
          satir={duzenlenen}
          alanlar={[
            { key: "Sipariş No", label: "Sipariş No", salt: true },
            { key: "Tarih", label: "Tarih", tur: "tarih", zorunlu: true },
            { key: "Cari Hesap", label: "Cari Hesap", tur: "secim", secenekler: cariAdlari, zorunlu: true },
            {
              key: "Sipariş Tipi",
              label: "Sipariş Tipi",
              tur: "secim",
              secenekler: ["Satış Siparişi", "Alış Siparişi"],
            },
            { key: "Temsilci", label: "Temsilci" },
            { key: "Tutar", label: "Tutar", tur: "para" },
            {
              key: "Durum",
              label: "Durum",
              tur: "secim",
              zorunlu: true,
              secenekler: ["Taslak", "Onaylandı", "Hazırlanıyor", "Sevk Edildi", "Teslim Edildi", "İptal Edildi"],
            },
            { key: "Not", label: "Not", tur: "uzun" },
          ]}
          onKaydet={duzenlemeyiKaydet}
          onClose={() => setDuzenlenen(null)}
        />
      ) : null}
    </Card>
  );
}
