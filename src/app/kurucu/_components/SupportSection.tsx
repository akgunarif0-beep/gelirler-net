import { talepNoCoz } from "@/lib/destek";
import { getMesajlar, isDestekConfigured, listTumTalepler } from "@/lib/destek-store";
import { KurucuDestekPanel } from "./KurucuDestekPanel";

/** Yönetici (Kurucu) destek ekranı — tüm müşterilerin talepleri. */
export async function SupportSection({ talep }: { talep?: string }) {
  const talepler = await listTumTalepler();
  const no = talepNoCoz(talep);
  const secili =
    (no !== null ? talepler.find((t) => t.no === no) : undefined) ??
    talepler.find((t) => t.durum === "Açık") ??
    talepler[0] ??
    null;
  const mesajlar = secili ? await getMesajlar(secili.id) : [];

  return (
    <KurucuDestekPanel
      key={secili?.id ?? "yok"}
      talepler={talepler}
      secili={secili}
      mesajlar={mesajlar}
      yapilandirildi={isDestekConfigured}
    />
  );
}
