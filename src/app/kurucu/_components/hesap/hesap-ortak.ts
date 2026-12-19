import { ROLES } from "@/lib/roles";

/** Sektörel hesap türleri (Kurucu > Sektörler ile aynı liste). */
export const SEKTORLER: { slug: string; label: string; color: string }[] = ROLES.filter(
  (r) => !["kurucu", "mukellef", "smmm", "ymm"].includes(r.slug),
).map((r) => ({ slug: r.slug, label: r.label.replace(/ Paneli$/, ""), color: r.color }));

export const sektorAdi = (slug: string | null | undefined) => SEKTORLER.find((s) => s.slug === slug)?.label ?? slug ?? "";

export const PLANLAR = ["Başlangıç", "Profesyonel", "Kurumsal"];

export const DURUM_ETIKETI: Record<string, string> = {
  aktif: "Aktif",
  pasif: "Pasif",
  onay_bekliyor: "Onay Bekliyor",
};

export const telefonGoster = (t: string | null | undefined) => {
  const d = (t ?? "").replace(/\D/g, "");
  return d.length === 10 ? `0${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8)}` : t || "—";
};

export const tarihGoster = (iso: string | null | undefined, saat = false) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return saat
    ? d.toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("tr-TR");
};

/** "YYYY-MM-DD" (İstanbul saatine göre) */
export const isoGun = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" }) : "";

export const gunSonuIso = (gun: string) => new Date(`${gun}T23:59:59+03:00`).toISOString();
