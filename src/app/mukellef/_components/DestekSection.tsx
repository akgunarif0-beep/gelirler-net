import type { Session } from "@/lib/auth";
import { talepNoCoz } from "@/lib/destek";
import { getMesajlar, isDestekConfigured, listTaleplerByMusteri } from "@/lib/destek-store";
import { DestekPanel } from "./DestekPanel";

/**
 * Müşterinin destek talepleri — veriler sunucuda okunur. Seçili talep
 * ?talep=DST-1001 parametresiyle belirlenir (e-postalardaki bağlantılar da
 * bu biçimdedir).
 */
export async function DestekSection({ session, talep }: { session: Session; talep?: string }) {
  const talepler = await listTaleplerByMusteri(session.email);
  const no = talepNoCoz(talep);
  const secili = (no !== null ? talepler.find((t) => t.no === no) : undefined) ?? talepler[0] ?? null;
  const mesajlar = secili ? await getMesajlar(secili.id) : [];

  return (
    <DestekPanel
      key={secili?.id ?? "yok"}
      talepler={talepler}
      secili={secili}
      mesajlar={mesajlar}
      yapilandirildi={isDestekConfigured}
    />
  );
}
