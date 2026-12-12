import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { MukellefStoreProvider } from "@/lib/mukellef-store";
import { MukellefShell } from "./_components/MukellefShell";
import { isDestekConfigured, listTaleplerByMusteri } from "@/lib/destek-store";
import { formatTarih } from "@/lib/destek";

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

  // Sidebar/üst bar sayaçları için gerçek destek talepleri
  const gercekDestekTicketleri = isDestekConfigured
    ? (await listTaleplerByMusteri(session.email, "mukellef")).map((t) => ({
        id: t.kod,
        subject: t.konu,
        priority: t.oncelik,
        status: t.durum,
        Kategori: t.kategori,
        "Oluşturma Tarihi": formatTarih(t.createdAt),
      }))
    : undefined;

  return (
    <MukellefStoreProvider gercekDestekTicketleri={gercekDestekTicketleri}>
      <MukellefShell session={session}>{children}</MukellefShell>
    </MukellefStoreProvider>
  );
}
