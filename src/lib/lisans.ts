// Deneme süresi / lisans durumu hesaplama — next/headers'a bağımlı değildir,
// bu yüzden hem server component'lerden (src/lib/auth.ts üzerinden) hem de
// "use client" header bileşenlerinden (örn. MukellefHeader.tsx) doğrudan
// import edilebilir. auth.ts bunu re-export eder; mantığın tek kaynağı burasıdır.

export const TRIAL_DAYS = 7;
export const LICENSE_DAYS = 365;

export interface LisansDurumu {
  durum: "deneme" | "lisansli" | "suresi-doldu";
  kalanGun: number;
  bitisTarihi?: string;
}

export function getLisansDurumu(session: { trialStartedAt?: string; licenseUntil?: string }): LisansDurumu {
  const now = Date.now();

  if (session.licenseUntil) {
    const bitis = new Date(session.licenseUntil).getTime();
    if (!Number.isNaN(bitis) && bitis > now) {
      return {
        durum: "lisansli",
        kalanGun: Math.ceil((bitis - now) / 86_400_000),
        bitisTarihi: session.licenseUntil,
      };
    }
  }

  if (session.trialStartedAt) {
    const baslangic = new Date(session.trialStartedAt).getTime();
    if (!Number.isNaN(baslangic)) {
      const gecenGun = Math.floor((now - baslangic) / 86_400_000);
      const kalanGun = TRIAL_DAYS - gecenGun;
      return { durum: kalanGun > 0 ? "deneme" : "suresi-doldu", kalanGun: Math.max(kalanGun, 0) };
    }
  }

  return { durum: "deneme", kalanGun: TRIAL_DAYS };
}
