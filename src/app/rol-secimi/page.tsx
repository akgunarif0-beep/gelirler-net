import { redirect } from "next/navigation";
import { ROLES, getSession } from "@/lib/auth";
import { selectRole } from "@/app/actions/auth";

/**
 * Bu ekran artık yalnızca Kurucu'nun (dahili ekip) farklı panelleri önizlemek
 * için kullandığı bir araçtır. Gerçek bir müşteri hesabının rolü kayıt
 * sırasında kalıcıdır ve buradan değiştirilemez (bkz. selectRole'daki
 * kurucu-only koruması) — bu yüzden gerçek bir müşteri buraya gelirse
 * doğrudan kendi paneline yönlendirilir, seçim ızgarası hiç gösterilmez.
 */
export default async function RolSecimiPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/giris");
  }
  if (!session.isKurucu) {
    redirect(`/${session.role}`);
  }
  const { error } = await searchParams;

  return (
    <div className="flex flex-1 items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-2xl rounded-2xl border border-border bg-card p-7">
        <div className="mb-5 flex flex-col gap-1 text-center">
          <h1 className="text-lg font-bold text-foreground">Rolünü Seç</h1>
          <p className="text-sm text-muted-text">
            Hangi panelle devam etmek istiyorsun?
          </p>
        </div>

        {error === "not-implemented" ? (
          <p className="mb-4 rounded-lg bg-warning-bg-strong px-3 py-2 text-center text-xs font-medium text-warning-text">
            Bu panel henüz kodlanmadı — sırada Kurucu ve SMMM panellerinden
            sonra geliyor.
          </p>
        ) : null}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {ROLES.filter((role) => role.slug !== "kurucu").map((role) => (
            <form key={role.slug} action={selectRole.bind(null, role.slug)}>
              <button
                type="submit"
                disabled={!role.implemented}
                className="flex h-full w-full flex-col items-start gap-2 rounded-xl border border-border bg-background p-3.5 text-left transition-all enabled:hover:-translate-y-0.5 enabled:hover:border-primary enabled:hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
              >
                <div className="flex w-full items-center justify-between">
                  <div
                    className="h-7 w-7 rounded-lg"
                    style={{ background: role.color }}
                  />
                  {!role.implemented ? (
                    <span className="rounded-full bg-muted-bg px-2 py-0.5 text-[10px] font-semibold text-muted-text">
                      Yakında
                    </span>
                  ) : null}
                </div>
                <span className="text-sm font-bold text-foreground">
                  {role.label}
                </span>
                <span className="text-xs text-muted-text">
                  {role.description}
                </span>
              </button>
            </form>
          ))}
        </div>
      </div>
    </div>
  );
}
