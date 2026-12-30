import type { PanelConfig } from "@/lib/nav-config";
import type { Session } from "@/lib/auth";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";

export function PanelShell({
  panel,
  session,
  children,
}: {
  panel: PanelConfig;
  session: Session;
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex h-dvh w-full overflow-hidden supports-[overflow:clip]:overflow-clip bg-background">
      <Sidebar role={panel.role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header session={session} accent={panel.accent} />
        <main className="relative flex-1 overflow-y-auto px-7 py-6">{children}</main>
      </div>
    </div>
  );
}
