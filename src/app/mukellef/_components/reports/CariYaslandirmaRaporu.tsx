"use client";

import { Fragment, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { StatTile } from "@/components/ui/Charts";
import { mukellefler } from "@/lib/mock-data";
import { useDemoIcerik } from "@/lib/mukellef-store";
import { seededRandom } from "./reportUtils";
import { CariYaslandirmaRaporuGercek } from "./GercekRaporlar";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

interface BorcluCari {
  id: string;
  cari: string;
  toplamBorc: number;
  gun0_30: number;
  gun31_60: number;
  gun61_90: number;
  gun90plus: number;
}

function buildBorclular(demo: boolean): BorcluCari[] {
  if (!demo) return [];
  const rand = seededRandom("cari-yaslandirma");
  return mukellefler.map((m, i) => {
    const toplam = 8000 + Math.floor(rand() * 62000);
    const a = Math.round(toplam * (0.2 + rand() * 0.3));
    const b = Math.round(toplam * (0.15 + rand() * 0.25));
    const c = Math.round(toplam * (0.1 + rand() * 0.2));
    const d = Math.max(0, toplam - a - b - c);
    return { id: `cari-${i}`, cari: m.name, toplamBorc: toplam, gun0_30: a, gun31_60: b, gun61_90: c, gun90plus: d };
  });
}

function fmt(n: number) {
  return `₺${n.toLocaleString("tr-TR")}`;
}

function CariYaslandirmaRaporuDemo() {
  const demo = useDemoIcerik();
  const [borclular] = useState<BorcluCari[]>(() => buildBorclular(demo));
  const [expanded, setExpanded] = useState<string | null>(null);

  const genel = borclular.reduce(
    (acc, b) => ({
      toplamBorc: acc.toplamBorc + b.toplamBorc,
      gun0_30: acc.gun0_30 + b.gun0_30,
      gun31_60: acc.gun31_60 + b.gun31_60,
      gun61_90: acc.gun61_90 + b.gun61_90,
      gun90plus: acc.gun90plus + b.gun90plus,
    }),
    { toplamBorc: 0, gun0_30: 0, gun31_60: 0, gun61_90: 0, gun90plus: 0 },
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile label="Toplam Alacak" value={fmt(genel.toplamBorc)} tone="primary" />
        <StatTile label="Borçlu Cari Sayısı" value={String(borclular.length)} />
        <StatTile label="0-30 Gün" value={fmt(genel.gun0_30)} tone="success" />
        <StatTile label="31-60 Gün" value={fmt(genel.gun31_60)} />
        <StatTile label="61-90 Gün" value={fmt(genel.gun61_90)} />
        <StatTile label="90+ Gün" value={fmt(genel.gun90plus)} tone="destructive" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="px-5 pt-4">
          <h3 className="text-sm font-bold text-foreground">Borçlu Cariler</h3>
        </div>
        <YatayKaydirma>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                <th className="px-4 py-2.5"></th>
                <th className="px-4 py-2.5">Cari</th>
                <th className="px-4 py-2.5">Toplam Borç</th>
                <th className="px-4 py-2.5">0-30 Gün</th>
                <th className="px-4 py-2.5">31-60 Gün</th>
                <th className="px-4 py-2.5">61-90 Gün</th>
                <th className="px-4 py-2.5">90+ Gün</th>
              </tr>
            </thead>
            <tbody>
              {borclular.map((b) => {
                const isOpen = expanded === b.id;
                return (
                  <Fragment key={b.id}>
                    <tr
                      onClick={() => setExpanded(isOpen ? null : b.id)}
                      className="cursor-pointer border-t border-border hover:bg-muted-bg/60"
                    >
                      <td className="px-4 py-2.5 text-muted-text">
                        {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-foreground">{b.cari}</td>
                      <td className="px-4 py-2.5 font-semibold text-foreground">{fmt(b.toplamBorc)}</td>
                      <td className="px-4 py-2.5">{fmt(b.gun0_30)}</td>
                      <td className="px-4 py-2.5">{fmt(b.gun31_60)}</td>
                      <td className="px-4 py-2.5">{fmt(b.gun61_90)}</td>
                      <td className="px-4 py-2.5 text-destructive-text">{fmt(b.gun90plus)}</td>
                    </tr>
                    {isOpen ? (
                      <tr className="border-t border-border bg-background">
                        <td colSpan={7} className="px-8 py-3 text-xs text-muted-text">
                          {b.cari} carisi için {b.gun90plus > 0 ? "90 günü aşan gecikmiş bakiye bulunmaktadır." : "vadesi geçmiş kritik bakiye bulunmamaktadır."}{" "}
                          Detaylı ekstre için Müşteri/Tedarikçi modülüne gidin.
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-border bg-muted-bg font-bold">
                <td className="px-4 py-2.5"></td>
                <td className="px-4 py-2.5 text-foreground">Genel Toplam</td>
                <td className="px-4 py-2.5 text-foreground">{fmt(genel.toplamBorc)}</td>
                <td className="px-4 py-2.5 text-foreground">{fmt(genel.gun0_30)}</td>
                <td className="px-4 py-2.5 text-foreground">{fmt(genel.gun31_60)}</td>
                <td className="px-4 py-2.5 text-foreground">{fmt(genel.gun61_90)}</td>
                <td className="px-4 py-2.5 text-foreground">{fmt(genel.gun90plus)}</td>
              </tr>
            </tfoot>
          </table>
        </YatayKaydirma>
        <div className="h-2" />
      </div>
    </div>
  );
}

/** Yönetici önizlemesinde örnek rapor, gerçek hesaplarda yalnızca girilen kayıtlardan hesaplanan rapor. */
export function CariYaslandirmaRaporu() {
  const demo = useDemoIcerik();
  return demo ? <CariYaslandirmaRaporuDemo /> : <CariYaslandirmaRaporuGercek />;
}
