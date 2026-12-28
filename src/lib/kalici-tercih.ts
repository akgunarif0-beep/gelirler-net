"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

/**
 * Tarayıcıda kalıcı küçük kullanıcı tercihleri (ör. listelerde "Satır Sayısı"). Değer bu tarayıcının
 * localStorage'ında tutulur; sayfa değiştirip geri dönünce ya da yenileyince korunur. localStorage
 * kullanılamazsa (gizli mod vb.) varsayılan değerle çalışmaya devam eder.
 */
const OLAY = "gn-tercih-degisti";

/** localStorage kullanılamadığında (gizli mod, kota) değerler bu sayfa açık kaldıkça bellekte tutulur. */
const bellek = new Map<string, string>();

function oku(anahtar: string): string | null {
  try {
    return window.localStorage.getItem(anahtar) ?? bellek.get(anahtar) ?? null;
  } catch {
    return bellek.get(anahtar) ?? null;
  }
}

function abone(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(OLAY, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(OLAY, cb);
  };
}

/** Kalıcı sayı tercihi; yalnızca `gecerli` listesindeki değerler kabul edilir. */
export function useKaliciSayi(anahtar: string, varsayilan: number, gecerli: readonly number[]): [number, (n: number) => void] {
  const tamAnahtar = `gn:${anahtar}`;
  const ham = useSyncExternalStore(
    abone,
    () => oku(tamAnahtar),
    () => null,
  );
  const n = Number(ham);
  const deger = ham !== null && gecerli.includes(n) ? n : varsayilan;
  const yaz = useCallback(
    (yeni: number) => {
      try {
        window.localStorage.setItem(tamAnahtar, String(yeni));
      } catch {
        /* kaydedilemese de bu oturumda geçerli olsun diye olay yine de tetiklenir */
      }
      window.dispatchEvent(new Event(OLAY));
    },
    [tamAnahtar],
  );
  return [deger, yaz];
}

/**
 * Kalıcı JSON tercihi (ör. bir listedeki filtre/arama/sıralama durumu). `duzelt` okunan değeri doğrular ve
 * eksik alanları tamamlar; bozuk ya da eski biçimli kayıt varsayılana döner. Güncelleyici fonksiyon kabul eder.
 */
export function useKaliciDeger<T>(
  anahtar: string,
  varsayilan: T,
  duzelt: (ham: unknown) => T | null,
): [T, (yeni: T | ((onceki: T) => T)) => void] {
  const tamAnahtar = `gn:${anahtar}`;
  const ham = useSyncExternalStore(
    abone,
    () => oku(tamAnahtar),
    () => null,
  );
  const deger = useMemo(() => {
    if (ham === null) return varsayilan;
    try {
      return duzelt(JSON.parse(ham)) ?? varsayilan;
    } catch {
      return varsayilan;
    }
    // varsayilan/duzelt çağıranda sabit tutulur; yalnızca kayıtlı metin değişince yeniden çözülür
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ham]);
  const yaz = useCallback(
    (yeni: T | ((onceki: T) => T)) => {
      let onceki = varsayilan;
      const mevcut = oku(tamAnahtar);
      if (mevcut !== null) {
        try {
          onceki = duzelt(JSON.parse(mevcut)) ?? varsayilan;
        } catch {
          /* bozuk kayıt: varsayılandan devam */
        }
      }
      const sonuc = typeof yeni === "function" ? (yeni as (o: T) => T)(onceki) : yeni;
      const metin = JSON.stringify(sonuc);
      try {
        window.localStorage.setItem(tamAnahtar, metin);
        bellek.delete(tamAnahtar);
      } catch {
        bellek.set(tamAnahtar, metin); // kalıcı olmasa da bu sayfada çalışmaya devam etsin
      }
      window.dispatchEvent(new Event(OLAY));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tamAnahtar],
  );
  return [deger, yaz];
}
