import { PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { TopluGonderimTab } from "./iletisim/TopluGonderim";
import { GonderimGecmisiTab } from "./iletisim/GonderimGecmisi";
import { ZamanlanmisGonderimlerTab } from "./iletisim/ZamanlanmisGonderimler";
import { MesajSablonlariTab } from "./iletisim/MesajSablonlari";

/**
 * İletişim Merkezi — e-mükellef.com.tr/ozellikler incelemesinde tespit
 * edilen ve panelimizde eksik olan "toplu e-posta/SMS/WhatsApp gönderimi +
 * okunma takibi + ileri tarihli gönderim" özelliğinin karşılığı. Durum
 * src/lib/smmm-store.tsx'te tutulur (SmmmStoreProvider, src/app/smmm/layout.tsx
 * içinde sağlanır).
 */
export function IletisimMerkeziSection({ activeSlug = "toplu-gonderim" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        title="İletişim Merkezi"
        subtitle="Mükelleflerinize e-posta, SMS ve WhatsApp üzerinden toplu evrak/duyuru gönderin, görülme durumunu takip edin"
      />
      <SubNavTabs
        basePath="/smmm/iletisim-merkezi"
        items={[
          { slug: "toplu-gonderim", label: "Toplu Gönderim" },
          { slug: "gonderim-gecmisi", label: "Gönderim Geçmişi" },
          { slug: "zamanlanmis-gonderimler", label: "Zamanlanmış Gönderimler" },
          { slug: "mesaj-sablonlari", label: "Mesaj Şablonları" },
        ]}
      />

      {activeSlug === "gonderim-gecmisi" ? (
        <GonderimGecmisiTab />
      ) : activeSlug === "zamanlanmis-gonderimler" ? (
        <ZamanlanmisGonderimlerTab />
      ) : activeSlug === "mesaj-sablonlari" ? (
        <MesajSablonlariTab />
      ) : (
        <TopluGonderimTab />
      )}
    </div>
  );
}
