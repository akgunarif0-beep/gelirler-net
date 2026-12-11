import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { MukellefStoreProvider } from "@/lib/mukellef-store";
import { MukellefShell } from "./_components/MukellefShell";

export default async function MukellefLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/giris");
  }
  if (session.role !== "mukellef") {
    // Kurucu farklı bir paneli önizliyorken buraya yanlışlıkla geldiyse
    // panel seçme ekranına dönsün; gerçek bir müşteri hesabının rolü
    // sabittir — onu kendi paneline geri gönder.
    redirect(session.isKurucu ? "/rol-secimi" : `/${session.role}`);
  }

  return (
    <MukellefStoreProvider>
      <MukellefShell session={session}>{children}</MukellefShell>
    </MukellefStoreProvider>
  );
}
