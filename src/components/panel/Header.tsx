import Link from "next/link";
import { Bell, CalendarClock, CircleCheck, LogOut, RefreshCcw, TriangleAlert } from "lucide-react";
import { initials, type Session } from "@/lib/auth";
import { getLisansDurumu } from "@/lib/lisans";
import { logout } from "@/app/actions/auth";

function LisansRozeti({ session }: { session: Session }) {
  if (session.role === "kurucu") return null;
  if (session.isKurucu) {
    // Yönetici bir müşteri panelini önizliyor — gerçek bir müşteri lisansı yok.
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-muted-bg px-3 py-1.5 text-xs font-semibold text-muted-text">
        Yönetici önizlemesi
      </span>
    );
  }
  const lisans = getLisansDurumu(session);

  if (lisans.durum === "lisansli") {
    const bitis = lisans.bitisTarihi
      ? new Date(lisans.bitisTarihi).toLocaleDateString("tr-TR")
      : undefined;
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-success-bg px-3 py-1.5 text-xs font-semibold text-success-text">
        <CircleCheck size={13} />
        Lisans aktif{bitis ? ` · ${bitis} tarihine kadar` : ""}
      </span>
    );
  }

  if (lisans.durum === "suresi-doldu") {
    return (
      <span className="flex items-center gap-2 rounded-full bg-destructive-bg px-3 py-1.5 text-xs font-semibold text-destructive-text">
        <TriangleAlert size={13} />
        Deneme süreniz doldu
        <Link href="/lisans-satin-al" className="underline underline-offset-2 hover:no-underline">
          Ödeme Yap
        </Link>
      </span>
    );
  }

  return (
    <span className="flex items-center gap-2 rounded-full bg-warning-bg-strong px-3 py-1.5 text-xs font-semibold text-warning-text">
      <CalendarClock size={13} />
      Deneme süresi: {lisans.kalanGun} gün kaldı
      <Link href="/lisans-satin-al" className="underline underline-offset-2 hover:no-underline">
        Ödeme Yap
      </Link>
    </span>
  );
}

export function Header({
  session,
  accent,
}: {
  session: Session;
  accent: string;
}) {
  return (
    <header className="flex items-center justify-between border-b border-border bg-card px-6 py-3">
      <LisansRozeti session={session} />
      <div className="flex items-center gap-3">
        {session.isKurucu ? (
          <Link
            href="/rol-secimi"
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-text hover:bg-muted-bg hover:text-foreground"
            title="Rol değiştir"
          >
            <RefreshCcw size={14} />
            Rol Değiştir
          </Link>
        ) : null}
        <button
          type="button"
          className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-text hover:bg-muted-bg"
          aria-label="Bildirimler"
        >
          <Bell size={16} />
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-destructive" />
        </button>
        <div
          className="flex h-[34px] w-[34px] items-center justify-center rounded-full text-xs font-bold text-white"
          style={{ background: accent }}
          title={session.name}
        >
          {initials(session.name)}
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
          >
            <LogOut size={14} />
            Çıkış
          </button>
        </form>
      </div>
    </header>
  );
}
