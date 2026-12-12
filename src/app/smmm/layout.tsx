import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { SMMM_NAV } from "@/lib/nav-config";
import { SmmmStoreProvider } from "@/lib/smmm-store";
import { PanelShell } from "@/components/panel/PanelShell";
import { isDestekConfigured, listTaleplerByMusteri } from "@/lib/destek-store";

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

  // Menüdeki "Destek" sayacı: destek ekibinin yanıtladığı talepler
  const destekCevaplananSayisi = isDestekConfigured
    ? (await listTaleplerByMusteri(session.email, "smmm")).filter((t) => t.durum === "Cevaplandı").length
    : 0;

  return (
    <SmmmStoreProvider destekCevaplananSayisi={destekCevaplananSayisi}>
      <PanelShell panel={SMMM_NAV} session={session}>
        {children}
      </PanelShell>
    </SmmmStoreProvider>
  );
}
