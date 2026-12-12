import type { Session } from "@/lib/auth";
import { talepNoCoz, type DestekPaneli } from "@/lib/destek";
import { getMesajlar, isDestekConfigured, listTaleplerByMusteri } from "@/lib/destek-store";
import { DestekPanel } from "./DestekPanel";

/**
 * Müşterinin (mükellef veya SMMM) destek talepleri — veriler sunucuda okunur. Seçili talep
 * ?talep=DST-1001 parametresiyle belirlenir (e-postalardaki bağlantılar da
 * bu biçimdedir).
 */
export async function DestekSection({
  session,
  talep,
  panel = "mukellef",
}: {
  session: Session;
  talep?: string;
  panel?: DestekPaneli;
}) {
  const talepler = await listTaleplerByMusteri(session.email, panel);
  const no = talepNoCoz(talep);
  const secili = (no !== null ? talepler.find((t) => t.no === no) : undefined) ?? talepler[0] ?? null;
  const mesajlar = secili ? await getMesajlar(secili.id) : [];

  return (
    <DestekPanel
      key={secili?.id ?? "yok"}
      panel={panel}
      talepler={talepler}
      secili={secili}
      mesajlar={mesajlar}
      yapilandirildi={isDestekConfigured}
    />
  );
}
