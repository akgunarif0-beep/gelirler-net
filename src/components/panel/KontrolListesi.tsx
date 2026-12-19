"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Download, FileSpreadsheet } from "lucide-react";
import { Card, PageHeading } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useSmmmStore } from "@/lib/smmm-store";
import { cn, downloadCsv } from "@/lib/utils";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

/**
 * Mükellef Portal (app.mukellefportal.com) rakip incelemesinde görülen
 * "Kontrol Listesi" desenini model alır: seçilen dönem için TÜM mükellefleri
 * × belge/beyanname türünü çapraz gösterip kimde ne eksik olduğunu tek
 * ekranda özetler (hem e-Beyanname Kontrol hem SGK Kontrol Listesi bu
 * bileşeni kullanır). Durumlar GİB/SGK'ya gerçekten sorulmaz — mükellef +
 * tür + dönem kombinasyonundan deterministik (seeded) üretilir.
 */

const AYLAR = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];
const YILLAR = ["2026", "2025"];

type Durum = "Gönderildi" | "Eksik" | "Pasif";

function seeded01(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

function durumHesapla(seed: string): Durum {
  const r = seeded01(seed);
  if (r < 0.14) return "Pasif";
  if (r < 0.46) return "Eksik";
  return "Gönderildi";
}

function DurumRozeti({ durum }: { durum: Durum }) {
  const tone = durum === "Gönderildi" ? "success" : durum === "Eksik" ? "destructive" : "muted";
  return <Badge tone={tone}>{durum}</Badge>;
}

export function KontrolListesi({
  title,
  subtitle,
  types,
  storageKeyPrefix,
}: {
  title: string;
  subtitle: string;
  types: string[];
  /** CSV dosya adı ve seed'lerde kullanılan kategori anahtarı (örn. "beyanname" / "sgk"). */
  storageKeyPrefix: string;
}) {
  const store = useSmmmStore();
  const mukellefler = store?.mukellefListesi ?? [];

  const now = new Date();
  const [yil, setYil] = useState(YILLAR[0]);
  const [ay, setAy] = useState(AYLAR[now.getMonth()]);
  const [sekme, setSekme] = useState<"mukellef" | "tur">("mukellef");
  const [acikId, setAcikId] = useState<string | null>(null);

  const donemSeed = `${storageKeyPrefix}-${yil}-${ay}`;

  const matris = useMemo(() => {
    return mukellefler.map((m) => ({
      mukellef: m,
      durumlar: types.map((t) => ({ tur: t, durum: durumHesapla(`${donemSeed}-${m.id}-${t}`) })),
    }));
  }, [mukellefler, types, donemSeed]);

  const turOzet = useMemo(() => {
    return types.map((t) => {
      const durumlar = matris.map((m) => m.durumlar.find((d) => d.tur === t)!.durum);
      return {
        tur: t,
        toplam: durumlar.length,
        gonderildi: durumlar.filter((d) => d === "Gönderildi").length,
        eksik: durumlar.filter((d) => d === "Eksik").length,
        pasif: durumlar.filter((d) => d === "Pasif").length,
      };
    });
  }, [matris, types]);

  const disaAktar = () => {
    if (sekme === "tur") {
      downloadCsv(
        `${storageKeyPrefix}-kontrol-${yil}-${ay}.csv`,
        turOzet.map((o) => ({
          Tür: o.tur,
          Toplam: String(o.toplam),
          Gönderildi: String(o.gonderildi),
          Eksik: String(o.eksik),
          Pasif: String(o.pasif),
        })),
        [
          { key: "Tür", label: "Tür" },
          { key: "Toplam", label: "Toplam Mükellef" },
          { key: "Gönderildi", label: "Gönderildi" },
          { key: "Eksik", label: "Eksik" },
          { key: "Pasif", label: "Pasif" },
        ],
      );
    } else {
      const rows = matris.flatMap((m) =>
        m.durumlar.map((d) => ({ Mükellef: m.mukellef.name, Tür: d.tur, Durum: d.durum })),
      );
      downloadCsv(`${storageKeyPrefix}-kontrol-${yil}-${ay}.csv`, rows, [
        { key: "Mükellef", label: "Mükellef" },
        { key: "Tür", label: "Tür" },
        { key: "Durum", label: "Durum" },
      ]);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeading title={title} subtitle={subtitle} />
        <button
          type="button"
          onClick={disaAktar}
          className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
        >
          <Download size={13} />
          Excel&apos;e Aktar
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-border pb-0">
        {(["mukellef", "tur"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSekme(s)}
            className={cn(
              "flex items-center gap-1.5 rounded-t-lg border-b-2 px-3.5 py-2 text-sm font-medium transition-colors",
              sekme === s ? "border-primary text-primary" : "border-transparent text-muted-text hover:text-foreground",
            )}
          >
            {s === "mukellef" ? "Mükellef Bazlı" : "Tür Bazlı"}
          </button>
        ))}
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
        <span className="flex items-center gap-1.5 text-xs text-muted-text">
          <FileSpreadsheet size={13} />
          {types.length} belge türü · {mukellefler.length} mükellef
        </span>
      </div>

      {sekme === "mukellef" ? (
        <div className="flex flex-col gap-2">
          {matris.map(({ mukellef, durumlar }) => {
            const acik = acikId === mukellef.id;
            const eksikSayisi = durumlar.filter((d) => d.durum === "Eksik").length;
            return (
              <Card key={mukellef.id} className="flex flex-col gap-0 p-0">
                <button
                  type="button"
                  onClick={() => setAcikId(acik ? null : mukellef.id)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <ChevronDown
                      size={15}
                      className={cn("shrink-0 text-muted-text transition-transform", acik ? "rotate-180" : "")}
                    />
                    <div>
                      <p className="text-sm font-bold text-foreground">{mukellef.name}</p>
                      <p className="text-xs text-muted-text">{mukellef.vkn}</p>
                    </div>
                  </div>
                  {eksikSayisi > 0 ? (
                    <Badge tone="destructive">{eksikSayisi} eksik</Badge>
                  ) : (
                    <Badge tone="success">Tamam</Badge>
                  )}
                </button>
                {acik ? (
                  <div className="grid grid-cols-1 gap-2 border-t border-border px-4 py-3 sm:grid-cols-2 lg:grid-cols-3">
                    {durumlar.map((d) => (
                      <div
                        key={d.tur}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2"
                      >
                        <span className="text-xs font-medium text-foreground">{d.tur}</span>
                        <DurumRozeti durum={d.durum} />
                      </div>
                    ))}
                  </div>
                ) : null}
              </Card>
            );
          })}
          {matris.length === 0 ? (
            <p className="px-1 text-sm text-muted-text">Portföyünüzde henüz mükellef yok.</p>
          ) : null}
        </div>
      ) : (
        <YatayKaydirma className="rounded-xl border border-border">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-muted-bg">
                <th className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-muted-text">Tür</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-muted-text">Toplam Mükellef</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-muted-text">Gönderildi</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-muted-text">Eksik</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-muted-text">Pasif</th>
              </tr>
            </thead>
            <tbody>
              {turOzet.map((o) => (
                <tr key={o.tur} className="border-t border-border hover:bg-muted-bg/60">
                  <td className="whitespace-nowrap px-4 py-2.5 font-semibold text-foreground">{o.tur}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-foreground">{o.toplam}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <Badge tone="success">{o.gonderildi}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <Badge tone="destructive">{o.eksik}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <Badge tone="muted">{o.pasif}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </YatayKaydirma>
      )}
    </div>
  );
}
