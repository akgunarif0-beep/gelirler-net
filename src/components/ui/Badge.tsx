import { cn } from "@/lib/utils";

type Tone = "success" | "warning" | "destructive" | "muted" | "info";

const TONE_CLASSES: Record<Tone, string> = {
  success: "bg-success-bg text-success-text",
  warning: "bg-warning-bg-strong text-warning-text",
  destructive: "bg-destructive-bg text-destructive-text",
  muted: "bg-muted-bg text-muted-text",
  info: "bg-[#EFF6FF] text-primary",
};

export function Badge({
  children,
  tone = "muted",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const STATUS_TONE: Record<string, Tone> = {
  "aktif": "success",
  "tamamlandı": "success",
  "ödendi": "success",
  "onay bekliyor": "warning",
  "bekliyor": "warning",
  "beklemede": "warning",
  "yanıtlandı": "info",
  "cevaplandı": "success",
  "deneme": "info",
  "deneme bitti": "destructive",
  "kabul edildi": "success",
  "onaylandı": "success",
  "faturalandı": "info",
  "işlemde": "info",
  "devam ediyor": "info",
  "yenileme yaklaşıyor": "warning",
  "gecikti": "destructive",
  "reddedildi": "destructive",
  "gönderildi": "success",
  "gönderilmedi": "warning",
  "süresi doldu": "destructive",
  "pasif": "muted",
  "kapalı": "muted",
  "açık": "destructive",
  "başarılı": "success",
  "başarısız": "destructive",
  "güvenli": "success",
  "önerilir": "warning",
};

export function StatusBadge({ status }: { status: string }) {
  // "İşlemde" gibi Türkçe noktalı büyük İ ile başlayan durumlarda standart
  // .toLowerCase() "i̇şlemde" üretir (araya görünmez bir birleşik nokta
  // işareti ekler) ve STATUS_TONE'daki "işlemde" anahtarıyla eşleşmez — bu
  // yüzden Türkçe harf kurallarını doğru uygulayan toLocaleLowerCase("tr-TR")
  // kullanılır.
  const tone = STATUS_TONE[status.toLocaleLowerCase("tr-TR")] ?? "muted";
  return <Badge tone={tone}>{status}</Badge>;
}
