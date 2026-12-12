import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { MukellefStoreProvider, type FirmaOnBilgi, type MukellefKaliciVeri } from "@/lib/mukellef-store";
import { getPanelVerisi } from "@/lib/panel-veri-store";
import { getKayitByEmail } from "@/lib/kullanicilar-store";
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

  // Yönetici önizlemesinde demo içerik gösterilir ve hiçbir şey kaydedilmez;
  // gerçek müşteri hesabında veriler veritabanından yüklenir (bkz.
  // src/lib/panel-veri-store.ts). Okuma hatasında boş veriyle açılıp mevcut
  // verinin üzerine yazılmasın diye hata fırlatılır (hata sayfası gösterilir).
  const demo = session.isKurucu;
  const [talepler, kayitli, kayit] = await Promise.all([
    isDestekConfigured ? listTaleplerByMusteri(session.email, "mukellef") : Promise.resolve(null),
    demo ? Promise.resolve(null) : getPanelVerisi(session.email, "mukellef"),
    demo ? Promise.resolve(null) : getKayitByEmail(session.email),
  ]);

  // Sidebar/üst bar sayaçları için gerçek destek talepleri
  const gercekDestekTicketleri = talepler
    ? talepler.map((t) => ({
        id: t.kod,
        subject: t.konu,
        priority: t.oncelik,
        status: t.durum,
        Kategori: t.kategori,
        "Oluşturma Tarihi": formatTarih(t.createdAt),
      }))
    : undefined;

  const firmaOnBilgi: FirmaOnBilgi | null = kayit
    ? {
        unvan: kayit.adSoyadUnvan,
        vergiNo: kayit.vknTckn ?? "",
        vergiDairesi: kayit.vergiDairesi ?? "",
        telefon: kayit.telefon ? `0${kayit.telefon}` : "",
        eposta: kayit.email,
      }
    : null;

  return (
    <MukellefStoreProvider
      gercekDestekTicketleri={gercekDestekTicketleri}
      demo={demo}
      kayitliVeri={kayitli ? { veri: kayitli.veri as Partial<MukellefKaliciVeri>, surum: kayitli.surum } : null}
      firmaOnBilgi={firmaOnBilgi}
    >
      <MukellefShell session={session}>{children}</MukellefShell>
    </MukellefStoreProvider>
  );
}
