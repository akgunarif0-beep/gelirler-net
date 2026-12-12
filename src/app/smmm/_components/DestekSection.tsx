import type { Session } from "@/lib/auth";
import { DestekSection as MusteriDestekSection } from "@/app/mukellef/_components/DestekSection";

/** SMMM panelinin destek talepleri — mükellef paneliyle aynı sistem. */
export function DestekSection({ session, talep }: { session: Session; talep?: string }) {
  return <MusteriDestekSection session={session} talep={talep} panel="smmm" />;
}
