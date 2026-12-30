"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { MUKELLEF_NAV } from "@/lib/nav-config";
import type { Session } from "@/lib/auth";
import { Sidebar } from "@/components/panel/Sidebar";
import { MukellefHeader } from "./MukellefHeader";
import { HatirlaticiPopup } from "./Hatirlaticilar";
import { KurOtomatikGuncelleme } from "./KurOtomatikGuncelleme";

/**
 * Panel iskeleti. Geniş ekranda (lg ≥ 1024px) menü sabit solda durur ve
 * daraltılabilir; tablet/telefonda menü varsayılan olarak gizlidir ve
 * soldan kayan bir çekmece olarak açılır (bir sayfaya geçince kapanır).
 */
export function MukellefShell({
  session,
  children,
}: {
  session: Session;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  // Çekmece hangi sayfadayken açıldıysa yalnızca o sayfada açık kalır —
  // menüden bir bağlantıya tıklanınca (sayfa değişince) kendiliğinden kapanır.
  const [cekmeceYolu, setCekmeceYolu] = useState<string | null>(null);
  const cekmeceAcik = cekmeceYolu === pathname;

  const menuyuDegistir = () => {
    if (typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches) {
      setCollapsed((v) => !v);
    } else {
      setCekmeceYolu(cekmeceAcik ? null : pathname);
    }
  };

  return (
    <div className="relative flex h-dvh w-full overflow-hidden supports-[overflow:clip]:overflow-clip bg-background">
      {/* Masaüstü menü */}
      <div
        className="hidden shrink-0 overflow-hidden transition-[width] duration-200 ease-out lg:block"
        style={{ width: collapsed ? 0 : 256 }}
      >
        <div className="h-full w-64">
          <Sidebar role={MUKELLEF_NAV.role} />
        </div>
      </div>

      {/* Tablet / telefon menü çekmecesi */}
      {cekmeceAcik ? (
        <div className="fixed inset-0 z-[90] lg:hidden" role="dialog" aria-modal="true" aria-label="Menü">
          <button
            type="button"
            aria-label="Menüyü kapat"
            onClick={() => setCekmeceYolu(null)}
            className="absolute inset-0 bg-black/40 backdrop-blur-[1px]"
          />
          <div className="absolute inset-y-0 left-0 w-64 max-w-[85vw] overflow-hidden shadow-2xl">
            <Sidebar role={MUKELLEF_NAV.role} />
            <button
              type="button"
              onClick={() => setCekmeceYolu(null)}
              aria-label="Menüyü kapat"
              className="absolute right-2 top-3 flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <MukellefHeader
          session={session}
          collapsed={collapsed}
          onToggleCollapsed={menuyuDegistir}
        />
        <main className="relative flex-1 overflow-y-auto px-3 py-4 sm:px-5 sm:py-5 lg:px-7 lg:py-6">{children}</main>
        <HatirlaticiPopup />
        <KurOtomatikGuncelleme />
      </div>
    </div>
  );
}
