// Rol tanımları — src/lib/auth.ts'ten ayrı bir dosyada tutulur çünkü auth.ts
// "next/headers" import eder (yalnızca sunucu bileşenlerinde kullanılabilir).
// Bu dosyanın hiçbir sunucuya özgü bağımlılığı yoktur, bu yüzden "use client"
// bileşenlerinden (örn. KayitForm.tsx) doğrudan import edilebilir. auth.ts
// geriye dönük uyumluluk için burayı re-export eder — mantığın tek kaynağı
// burasıdır.

export type RoleSlug =
  | "kurucu"
  | "mukellef"
  | "smmm"
  | "ymm"
  | "kuyumcu"
  | "dovizci"
  | "doktor"
  | "avukat"
  | "hal"
  | "oto-kiralama"
  | "turizm-acentesi"
  | "oto-tamir";

export interface RoleDefinition {
  slug: RoleSlug;
  label: string;
  description: string;
  color: string;
  implemented: boolean;
}

export const ROLES: RoleDefinition[] = [
  {
    slug: "kurucu",
    label: "Kurucu Paneli (CRM)",
    description: "Ekosistem yönetimi, kullanıcılar, lisanslar, faturalama",
    color: "#1E40AF",
    implemented: true,
  },
  {
    slug: "mukellef",
    label: "Mükellef Paneli",
    description: "Faturalarınız, beyannameleriniz ve mali danışmanınız tek ekranda",
    color: "#3B82F6",
    implemented: true,
  },
  {
    slug: "smmm",
    label: "SMMM Paneli",
    description: "Mükellef portföy yönetimi, SGK, vergi, e-fatura",
    color: "#0D9488",
    implemented: true,
  },
  {
    slug: "ymm",
    label: "YMM Paneli",
    description: "Tasdik ve denetim yönetimi",
    color: "#0D9488",
    implemented: false,
  },
  {
    slug: "kuyumcu",
    label: "Kuyumcu Paneli",
    description: "Sektörel stok ve kur yönetimi",
    color: "#EA580C",
    implemented: false,
  },
  {
    slug: "dovizci",
    label: "Dövizci Paneli",
    description: "Sektörel pozisyon ve kur yönetimi",
    color: "#1E40AF",
    implemented: false,
  },
  {
    slug: "doktor",
    label: "Doktor Paneli",
    description: "Randevu ve hasta yönetimi",
    color: "#059669",
    implemented: false,
  },
  {
    slug: "avukat",
    label: "Avukat Paneli",
    description: "Dava ve süre yönetimi",
    color: "#7C3AED",
    implemented: false,
  },
  {
    slug: "hal",
    label: "Hal Paneli",
    description: "Sektörel stok ve fiyat yönetimi",
    color: "#EA580C",
    implemented: false,
  },
  {
    slug: "oto-kiralama",
    label: "Oto Kiralama Paneli",
    description: "Filo ve rezervasyon yönetimi",
    color: "#1E40AF",
    implemented: false,
  },
  {
    slug: "turizm-acentesi",
    label: "Turizm Acentesi Paneli",
    description: "Rezervasyon ve tur yönetimi",
    color: "#059669",
    implemented: false,
  },
  {
    slug: "oto-tamir",
    label: "Oto Tamir Paneli",
    description: "Servis ve yedek parça yönetimi",
    color: "#7C3AED",
    implemented: false,
  },
];

export function getRole(slug: string): RoleDefinition | undefined {
  return ROLES.find((r) => r.slug === slug);
}

/** /kayit-ol akışında gerçekten seçilebilen (kodlanmış) müşteri rolleri. */
export const KAYIT_ROLLERI = ROLES.filter(
  (r) => r.implemented && r.slug !== "kurucu",
);

export function isKayitRolu(value: string): value is "mukellef" | "smmm" {
  return KAYIT_ROLLERI.some((r) => r.slug === value);
}
