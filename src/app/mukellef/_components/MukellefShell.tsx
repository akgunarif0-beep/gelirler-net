"use client";

import { useState } from "react";
import { MUKELLEF_NAV } from "@/lib/nav-config";
import type { Session } from "@/lib/auth";
import { Sidebar } from "@/components/panel/Sidebar";
import { MukellefHeader } from "./MukellefHeader";
import { HatirlaticiPopup } from "./Hatirlaticilar";
import { KurOtomatikGuncelleme } from "./KurOtomatikGuncelleme";

export function MukellefShell({
  session,
  children,
}: {
  session: Session;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <div
        className="shrink-0 overflow-hidden transition-[width] duration-200 ease-out"
        style={{ width: collapsed ? 0 : 256 }}
      >
        <div className="h-full w-64">
          <Sidebar role={MUKELLEF_NAV.role} />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <MukellefHeader
          session={session}
          collapsed={collapsed}
          onToggleCollapsed={() => setCollapsed((v) => !v)}
        />
        <main className="flex-1 overflow-y-auto px-7 py-6">{children}</main>
        <HatirlaticiPopup />
        <KurOtomatikGuncelleme />
      </div>
    </div>
  );
}
