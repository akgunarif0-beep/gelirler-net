export function BarList({
  data,
}: {
  data: { label: string; value: number; color: string }[];
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex flex-col gap-3">
      {data.map((d) => (
        <div key={d.label} className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-foreground">{d.label}</span>
            <span className="text-muted-text">{d.value.toLocaleString("tr-TR")}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted-bg">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.max((d.value / max) * 100, 4)}%`,
                background: d.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ColumnChart({
  data,
}: {
  data: { label: string; value: number }[];
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex h-32 items-end gap-3">
      {data.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-2">
          <div className="flex h-24 w-full items-end">
            <div
              className="w-full rounded-t-md bg-primary/85"
              style={{ height: `${Math.max((d.value / max) * 100, 6)}%` }}
              title={`${d.label}: ${d.value}`}
            />
          </div>
          <span className="text-[11px] text-muted-text">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** İki segmentli (örn. eksik / gönderilen) yığılmış sütun grafiği. Beyanname
 * Kontrol gibi "toplam içindeki eksik oranı" gösteren panolarda ColumnChart
 * yerine kullanılır. */
export function StackedColumnChart({
  data,
  segmentLabels,
}: {
  data: { label: string; a: number; b: number }[];
  segmentLabels: [string, string];
}) {
  const max = Math.max(...data.map((d) => d.a + d.b), 1);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-32 items-end gap-3">
        {data.map((d) => {
          const total = d.a + d.b;
          const totalPct = Math.max((total / max) * 100, total > 0 ? 6 : 0);
          const aPct = total > 0 ? (d.a / total) * 100 : 0;
          const bPct = total > 0 ? (d.b / total) * 100 : 0;
          return (
            <div key={d.label} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-24 w-full items-end">
                <div
                  className="flex w-full flex-col overflow-hidden rounded-t-md"
                  style={{ height: `${totalPct}%` }}
                  title={`${d.label}: ${segmentLabels[0]} ${d.a}, ${segmentLabels[1]} ${d.b}`}
                >
                  <div className="w-full bg-warning-text/80" style={{ height: `${aPct}%` }} />
                  <div className="w-full bg-[#0D9488]" style={{ height: `${bPct}%` }} />
                </div>
              </div>
              <span className="text-[11px] text-muted-text">{d.label}</span>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 text-[11px] text-muted-text">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-warning-text/80" />
          {segmentLabels[0]}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
          {segmentLabels[1]}
        </span>
      </div>
    </div>
  );
}

/** Simple conic-gradient donut chart with a center label and a color-coded
 * legend. Used by the Satış Raporu's category/etiket breakdown charts. */
export function DonutChart({
  title,
  data,
  centerLabel,
}: {
  title: string;
  data: { label: string; value: number; color: string }[];
  centerLabel?: string;
}) {
  const total = data.reduce((sum, d) => sum + d.value, 0) || 1;
  let cursor = 0;
  const stops = data
    .map((d) => {
      const start = (cursor / total) * 360;
      cursor += d.value;
      const end = (cursor / total) * 360;
      return `${d.color} ${start}deg ${end}deg`;
    })
    .join(", ");

  return (
    <div className="flex flex-col items-center gap-3">
      <span className="text-sm font-semibold text-foreground">{title}</span>
      <div
        className="relative flex h-36 w-36 items-center justify-center rounded-full"
        style={{ background: data.length ? `conic-gradient(${stops})` : "#f1f5fd" }}
      >
        <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-card text-center">
          <span className="text-base font-bold text-foreground">{centerLabel ?? total.toLocaleString("tr-TR")}</span>
          <span className="text-[10px] text-muted-text">Toplam</span>
        </div>
      </div>
      <div className="flex w-full flex-col gap-1.5">
        {data.map((d) => (
          <div key={d.label} className="flex items-center justify-between gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-muted-text">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: d.color }} />
              {d.label}
            </span>
            <span className="font-semibold text-foreground">
              %{total ? Math.round((d.value / total) * 100) : 0}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StatTile({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "success" | "destructive" | "primary" | "muted";
}) {
  const toneClass =
    tone === "success"
      ? "text-success-text"
      : tone === "destructive"
        ? "text-destructive-text"
        : tone === "primary"
          ? "text-primary"
          : "text-foreground";
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-4">
      <span className="text-xs font-medium text-muted-text">{label}</span>
      <span className={`text-lg font-bold ${toneClass}`}>{value}</span>
      {sub ? <span className="text-[11px] text-muted-text">{sub}</span> : null}
    </div>
  );
}

export function ProgressStat({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="text-muted-text">%{value}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted-bg">
        <div
          className="h-full rounded-full"
          style={{ width: `${value}%`, background: color }}
        />
      </div>
    </div>
  );
}
