import { PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { BordrolarListesi } from "./BordrolarListesi";
import { UcretHesapPusulasi } from "./UcretHesapPusulasi";
import { KepIleGonderim } from "./KepIleGonderim";

export function BordroSection({ activeSlug = "bordrolar" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        title="Bordro"
        subtitle="Bordro hazırlama, ücret hesap pusulası görüntüleme ve KEP ile toplu gönderim"
      />
      <SubNavTabs
        basePath="/mukellef/bordro"
        items={[
          { slug: "bordrolar", label: "Bordrolar" },
          { slug: "ucret-hesap-pusulasi", label: "Ücret Hesap Pusulası" },
          { slug: "kep-ile-gonderim", label: "KEP ile Gönderim" },
        ]}
      />
      {activeSlug === "ucret-hesap-pusulasi" ? (
        <UcretHesapPusulasi />
      ) : activeSlug === "kep-ile-gonderim" ? (
        <KepIleGonderim />
      ) : (
        <BordrolarListesi />
      )}
    </div>
  );
}
