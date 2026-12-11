import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { SMMM_NAV } from "@/lib/nav-config";
import { SmmmStoreProvider } from "@/lib/smmm-store";
import { PanelShell } from "@/components/panel/PanelShell";

export default async function SmmmLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/giris");
  }
  if (session.role !== "smmm") {
    // Kurucu farklı bir paneli önizliyorken buraya yanlışlıkla geldiyse
    // panel seçme ekranına dönsün; gerçek bir müşteri hesabının rolü
    // sabittir — onu kendi paneline geri gönder.
    redirect(session.isKurucu ? "/rol-secimi" : `/${session.role}`);
  }

  return (
    <SmmmStoreProvider>
      <PanelShell panel={SMMM_NAV} session={session}>
        {children}
      </PanelShell>
    </SmmmStoreProvider>
  );
}
