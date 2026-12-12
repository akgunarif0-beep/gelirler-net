"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { genericModuleRows } from "@/lib/mock-data";
import { useDemoIcerik } from "@/lib/mukellef-store";

const KULLANICI_TIPLERI = ["Yönetici", "Muhasebeci", "Personel"];
const MODULLER = ["Gelirler", "Giderler", "Stok", "Kullanıcı", "Ayarlar", "Raporlar"];
const ISLEMLER = ["Kayıt Oluşturuldu", "Kayıt Güncellendi", "Kayıt Silindi", "Giriş Yapıldı", "Dışa Aktarıldı"];

function seededRandom(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 1000) / 1000;
  };
}

interface LogRow {
  id: string;
  islemTarihi: string;
  kullaniciTipi: string;
  kullaniciAdi: string;
  kullaniciIp: string;
  modulAdi: string;
  islem: string;
  islemId: string;
  aciklama: string;
}

function buildLogs(demo: boolean): LogRow[] {
  if (!demo) return [];
  const rand = seededRandom("mukellef-sistem-loglari-v2");
  const baseRows = genericModuleRows("mukellef-sistem-loglari-users", ["Kullanıcı Adı"], 24);
  return baseRows.map((r, i) => {
    const day = 1 + Math.floor(rand() * 21);
    const hour = String(8 + Math.floor(rand() * 11)).padStart(2, "0");
    const minute = String(Math.floor(rand() * 60)).padStart(2, "0");
    return {
      id: `log-${i}`,
      islemTarihi: `2026-09-${String(day).padStart(2, "0")} ${hour}:${minute}`,
      kullaniciTipi: KULLANICI_TIPLERI[Math.floor(rand() * KULLANICI_TIPLERI.length)],
      kullaniciAdi: r["Kullanıcı Adı"],
      kullaniciIp: `${78 + Math.floor(rand() * 100)}.${Math.floor(rand() * 255)}.${Math.floor(rand() * 255)}.${Math.floor(rand() * 255)}`,
      modulAdi: MODULLER[Math.floor(rand() * MODULLER.length)],
      islem: ISLEMLER[Math.floor(rand() * ISLEMLER.length)],
      islemId: `OP-${100000 + Math.floor(rand() * 899999)}`,
      aciklama: "Sistem tarafından otomatik kaydedildi.",
    };
  });
}

export function SistemLoglariTab() {
  const demo = useDemoIcerik();
  const [rows] = useState<LogRow[]>(() => buildLogs(demo));
  const [query, setQuery] = useState("");
  const [tipFilter, setTipFilter] = useState("Tümü");

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (tipFilter !== "Tümü" && r.kullaniciTipi !== tipFilter) return false;
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        r.kullaniciAdi.toLowerCase().includes(q) ||
        r.modulAdi.toLowerCase().includes(q) ||
        r.islem.toLowerCase().includes(q) ||
        r.islemId.toLowerCase().includes(q)
      );
    });
  }, [rows, query, tipFilter]);

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <div className="relative w-full max-w-[300px]">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Kullanıcı, modül veya işlem ara..."
            className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
        <select
          value={tipFilter}
          onChange={(e) => setTipFilter(e.target.value)}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        >
          <option>Tümü</option>
          {KULLANICI_TIPLERI.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
              <th className="whitespace-nowrap px-4 py-2.5">İşlem Tarihi</th>
              <th className="whitespace-nowrap px-4 py-2.5">Kullanıcı Tipi</th>
              <th className="whitespace-nowrap px-4 py-2.5">Kullanıcı Adı</th>
              <th className="whitespace-nowrap px-4 py-2.5">Kullanıcı IP</th>
              <th className="whitespace-nowrap px-4 py-2.5">Modül Adı</th>
              <th className="whitespace-nowrap px-4 py-2.5">İşlem</th>
              <th className="whitespace-nowrap px-4 py-2.5">İşlem ID</th>
              <th className="whitespace-nowrap px-4 py-2.5">Açıklama</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted-text">
                  Kayıt bulunamadı.
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted-text">{r.islemTarihi}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">{r.kullaniciTipi}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-medium text-foreground">{r.kullaniciAdi}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted-text">{r.kullaniciIp}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">{r.modulAdi}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">{r.islem}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <button type="button" className="font-medium text-primary hover:underline">
                      {r.islemId}
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted-text">{r.aciklama}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="h-2" />
    </Card>
  );
}
