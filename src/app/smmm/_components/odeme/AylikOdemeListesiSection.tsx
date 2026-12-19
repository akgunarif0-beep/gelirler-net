"use client";

import { useMemo, useState } from "react";
import { Download, Wallet } from "lucide-react";
import { Card, PageHeading } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { KpiCard } from "@/components/panel/KpiCard";
import { useSmmmStore } from "@/lib/smmm-store";
import { downloadCsv, formatCurrency } from "@/lib/utils";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

/**
 * Mükellef Portal (app.mukellefportal.com) rakip incelemesindeki "Aylık
 * Ödeme Listesi" ekranını model alır: tüm mükelleflerin seçilen dönemdeki
 * vergi/SGK tutarları + (varsa) Bağ-Kur primini tek listede toplar. Tutarlar
 * GİB/SGK'dan gerçekten çekilmez — mükellef + dönem kombinasyonundan
 * deterministik (seeded) üretilir.
 */

const AYLAR = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];
const YILLAR = ["2026", "2025"];

function seeded01(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

export function AylikOdemeListesiSection() {
  const store = useSmmmStore();
  const mukellefler = store?.mukellefListesi ?? [];

  const now = new Date();
  const [yil, setYil] = useState(YILLAR[0]);
  const [ay, setAy] = useState(AYLAR[now.getMonth()]);

  const donemSeed = `odeme-${yil}-${ay}`;

  const satirlar = useMemo(() => {
    return mukellefler.map((m) => {
      const vergiSgk = 1500 + Math.floor(seeded01(`${donemSeed}-${m.id}-vergi`) * 42000);
      const bagkurPrim = m.bagkurPrim ? Number(m.bagkurPrim.replace(/[^\d]/g, "")) || 0 : 0;
      const toplam = vergiSgk + bagkurPrim;
      const vadeGunu = 1 + Math.floor(seeded01(`${donemSeed}-${m.id}-vade`) * 26);
      const odendi = seeded01(`${donemSeed}-${m.id}-durum`) > 0.55;
      return { mukellef: m, vergiSgk, bagkurPrim, toplam, vadeGunu, odendi };
    });
  }, [mukellefler, donemSeed]);

  const toplamTutar = satirlar.reduce((acc, s) => acc + s.toplam, 0);
  const odenenTutar = satirlar.filter((s) => s.odendi).reduce((acc, s) => acc + s.toplam, 0);
  const bekleyenTutar = toplamTutar - odenenTutar;

  const disaAktar = () => {
    downloadCsv(
      `aylik-odeme-listesi-${yil}-${ay}.csv`,
      satirlar.map((s) => ({
        Mükellef: s.mukellef.name,
        VKN: s.mukellef.vkn,
        "Vergi/SGK Tutarı": formatCurrency(s.vergiSgk),
        "Bağ-Kur Primi": s.bagkurPrim ? formatCurrency(s.bagkurPrim) : "—",
        Toplam: formatCurrency(s.toplam),
        "Vade Tarihi": `${String(s.vadeGunu).padStart(2, "0")}.${AYLAR.indexOf(ay) + 1}.${yil}`,
        Durum: s.odendi ? "Ödendi" : "Bekliyor",
      })),
      [
        { key: "Mükellef", label: "Mükellef" },
        { key: "VKN", label: "VKN" },
        { key: "Vergi/SGK Tutarı", label: "Vergi/SGK Tutarı" },
        { key: "Bağ-Kur Primi", label: "Bağ-Kur Primi" },
        { key: "Toplam", label: "Toplam" },
        { key: "Vade Tarihi", label: "Vade Tarihi" },
        { key: "Durum", label: "Durum" },
      ],
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeading title="Aylık Ödeme Listesi" subtitle="Beyanname, SGK ve Bağ-Kur ödeme türlerini tek listede görün" />
        <button
          type="button"
          onClick={disaAktar}
          className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
        >
          <Download size={13} />
          Excel&apos;e Aktar
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <select
          value={yil}
          onChange={(e) => setYil(e.target.value)}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold outline-none focus:border-primary"
        >
          {YILLAR.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select
          value={ay}
          onChange={(e) => setAy(e.target.value)}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold outline-none focus:border-primary"
        >
          {AYLAR.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard label="Toplam Beklenen" value={formatCurrency(toplamTutar)} />
        <KpiCard label="Ödenen" value={formatCurrency(odenenTutar)} tone="up" delta={`${satirlar.filter((s) => s.odendi).length} mükellef`} />
        <KpiCard label="Bekleyen" value={formatCurrency(bekleyenTutar)} tone="down" delta={`${satirlar.filter((s) => !s.odendi).length} mükellef`} />
      </div>

      <Card className="flex flex-col gap-0 p-0">
        <YatayKaydirma>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-muted-bg">
                <th className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-muted-text">Mükellef</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-muted-text">Vergi/SGK Tutarı</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-muted-text">Bağ-Kur Primi</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-muted-text">Toplam</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-muted-text">Vade Tarihi</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-muted-text">Durum</th>
              </tr>
            </thead>
            <tbody>
              {satirlar.map((s) => (
                <tr key={s.mukellef.id} className="border-t border-border hover:bg-muted-bg/60">
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <p className="font-semibold text-foreground">{s.mukellef.name}</p>
                    <p className="text-xs text-muted-text">{s.mukellef.vkn}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-foreground">{formatCurrency(s.vergiSgk)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-foreground">
                    {s.bagkurPrim ? formatCurrency(s.bagkurPrim) : "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-semibold text-foreground">{formatCurrency(s.toplam)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-foreground">
                    {String(s.vadeGunu).padStart(2, "0")}.{AYLAR.indexOf(ay) + 1}.{yil}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <Badge tone={s.odendi ? "success" : "warning"}>{s.odendi ? "Ödendi" : "Bekliyor"}</Badge>
                  </td>
                </tr>
              ))}
              {satirlar.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-text">
                    Portföyünüzde henüz mükellef yok.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </YatayKaydirma>
      </Card>

      <div className="flex items-start gap-2 rounded-lg border border-border bg-muted-bg px-3 py-2.5 text-xs text-muted-text">
        <Wallet size={14} className="mt-0.5 shrink-0" />
        <span>
          Tutarlar demo amaçlı üretilmiştir — gerçek vergi/SGK borç tutarları GİB/SGK sorgulama servisleri
          bağlandığında burada görüntülenecektir.
        </span>
      </div>
    </div>
  );
}
