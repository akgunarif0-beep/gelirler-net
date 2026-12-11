"use client";

import { PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { Cekler } from "./cek-senet/Cekler";
import { Senetler } from "./cek-senet/Senetler";

const TABS = [
  { slug: "cekler", label: "Çekler" },
  { slug: "senetler", label: "Senetler" },
];

const SUBTITLES: Record<string, string> = {
  cekler: "Portföyünüzdeki çekleri girin, takip edin ve durumlarını yönetin.",
  senetler: "Portföyünüzdeki senetleri girin, takip edin ve durumlarını yönetin.",
};

export function CekSenetSection({ activeSlug = "cekler" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Çek/Senet" subtitle={SUBTITLES[activeSlug] ?? SUBTITLES.cekler} />
      <SubNavTabs basePath="/mukellef/cek-senet" items={TABS} />

      {activeSlug === "senetler" ? <Senetler /> : <Cekler />}
    </div>
  );
}
