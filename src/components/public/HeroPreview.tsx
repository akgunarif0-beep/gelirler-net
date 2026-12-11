"use client";

import { useEffect, useState } from "react";

interface PreviewData {
  label: string;
  badge: string;
  dotColor: string;
  stats: { label: string; value: string }[];
  bars: number[];
  rows: { label: string; value: string; dotColor: string }[];
}

const PREVIEWS: PreviewData[] = [
  {
    label: "SMMM Paneli · Genel Görünüm",
    badge: "+18,2% bu ay",
    dotColor: "#0D9488",
    stats: [
      { label: "Aktif Mükellef", value: "1.240" },
      { label: "Bu Ay Beyanname", value: "386" },
    ],
    bars: [38, 55, 44, 68, 60, 88, 100],
    rows: [
      { label: "SGK / e-Bildirge", value: "212", dotColor: "#0D9488" },
      { label: "e-Fatura / e-Arşiv", value: "1.084", dotColor: "#EA580C" },
    ],
  },
  {
    label: "Kuyumcu Paneli · Genel Görünüm",
    badge: "+9,4% bu ay",
    dotColor: "#EA580C",
    stats: [
      { label: "Anlık Gram Altın", value: "₺3.842" },
      { label: "Vitrin Stok Değeri", value: "₺2,1M" },
    ],
    bars: [50, 42, 66, 58, 74, 64, 92],
    rows: [
      { label: "Kasa Mutabakatı", value: "Tamam", dotColor: "#059669" },
      { label: "Bekleyen Ayar Girişi", value: "6", dotColor: "#EA580C" },
    ],
  },
  {
    label: "Doktor Paneli · Genel Görünüm",
    badge: "+12,7% bu ay",
    dotColor: "#059669",
    stats: [
      { label: "Bugünkü Randevu", value: "34" },
      { label: "Aktif Hasta Dosyası", value: "1.512" },
    ],
    bars: [44, 60, 52, 78, 66, 84, 96],
    rows: [
      { label: "e-Reçete Bugün", value: "28", dotColor: "#059669" },
      { label: "Bekleyen Onay", value: "3", dotColor: "#7C3AED" },
    ],
  },
  {
    label: "Avukat Paneli · Genel Görünüm",
    badge: "+6,8% bu ay",
    dotColor: "#7C3AED",
    stats: [
      { label: "Açık Dava Dosyası", value: "268" },
      { label: "Bu Hafta Duruşma", value: "17" },
    ],
    bars: [40, 48, 70, 54, 62, 80, 100],
    rows: [
      { label: "UYAP Bildirimi", value: "9 yeni", dotColor: "#7C3AED" },
      { label: "Süre Takibi", value: "Güncel", dotColor: "#059669" },
    ],
  },
];

const BAR_TONES = ["#DBEAFE", "#DBEAFE", "#BFDBFE", "#93C5FD", "#60A5FA"];

export function HeroPreview() {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      const swap = setTimeout(() => {
        setIndex((i) => (i + 1) % PREVIEWS.length);
        setVisible(true);
      }, 280);
      return () => clearTimeout(swap);
    }, 3800);
    return () => clearInterval(interval);
  }, []);

  const data = PREVIEWS[index];

  return (
    <div className="w-full max-w-[520px] rounded-[20px] border border-border bg-card p-7 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.18)]">
      <div
        className={`transition-opacity duration-300 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="mb-5 flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-semibold text-muted-text">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: data.dotColor }}
            ></span>
            {data.label}
          </span>
          <span className="rounded-full bg-success-bg px-2.5 py-1 text-xs font-bold text-success-text">
            {data.badge}
          </span>
        </div>
        <div className="mb-5 grid grid-cols-2 gap-3">
          {data.stats.map((stat) => (
            <div key={stat.label} className="rounded-[10px] bg-background p-3.5">
              <div className="mb-1 text-xs text-muted-text">{stat.label}</div>
              <div className="text-[22px] font-bold text-foreground">
                {stat.value}
              </div>
            </div>
          ))}
        </div>
        <div className="mb-5 flex h-[100px] items-end gap-2.5">
          {data.bars.map((height, i) => (
            <div
              key={i}
              className="flex-1 rounded-t-[6px]"
              style={{
                height: `${height}%`,
                background:
                  i === data.bars.length - 1
                    ? "#059669"
                    : i === data.bars.length - 2
                      ? "#1E40AF"
                      : BAR_TONES[i] ?? "#DBEAFE",
              }}
            ></div>
          ))}
        </div>
        <div className="flex flex-col gap-2.5">
          {data.rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between rounded-[10px] bg-background px-3.5 py-3"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: row.dotColor }}
                ></span>
                {row.label}
              </span>
              <span className="text-sm font-semibold text-foreground">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
