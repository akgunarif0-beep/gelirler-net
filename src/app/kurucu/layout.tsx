import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { KURUCU_NAV } from "@/lib/nav-config";
import { PanelShell } from "@/components/panel/PanelShell";
import { KurucuStoreProvider } from "@/lib/kurucu-store";
import { YENI_KAYIT_COOKIE, type YeniKayitKaydi } from "@/lib/kayit";
import { isDestekConfigured, listTumTalepler } from "@/lib/destek-store";

export default async function KurucuLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/giris");
  }
  // Rol çerezi tek başına yeterli değildir (müşteri kendi tarayıcısında
  // değiştirebilir); gerçek kurucu kimliği imzalı çerezle doğrulanır.
  if (!session.isKurucu) {
    redirect(session.role === "kurucu" ? "/giris" : `/${session.role}`);
  }
  if (session.role !== "kurucu") {
    redirect("/rol-secimi");
  }

  const cookieStore = await cookies();
  let yeniKayitlar: YeniKayitKaydi[] = [];
  try {
    yeniKayitlar = JSON.parse(cookieStore.get(YENI_KAYIT_COOKIE)?.value ?? "[]");
  } catch {
    yeniKayitlar = [];
  }

  const gercekSupportTickets = isDestekConfigured
    ? (await listTumTalepler()).map((t) => ({
        id: t.kod,
        subject: t.konu,
        office: t.musteriAd ?? t.musteriEmail,
        priority: t.oncelik,
        status: t.durum,
      }))
    : undefined;

  return (
    <KurucuStoreProvider initialYeniKayitlar={yeniKayitlar} gercekSupportTickets={gercekSupportTickets}>
      <PanelShell panel={KURUCU_NAV} session={session}>
        {children}
      </PanelShell>
    </KurucuStoreProvider>
  );
}
