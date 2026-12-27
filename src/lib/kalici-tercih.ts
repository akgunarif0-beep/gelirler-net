"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Tarayıcıda kalıcı küçük kullanıcı tercihleri (ör. listelerde "Satır Sayısı"). Değer bu tarayıcının
 * localStorage'ında tutulur; sayfa değiştirip geri dönünce ya da yenileyince korunur. localStorage
 * kullanılamazsa (gizli mod vb.) varsayılan değerle çalışmaya devam eder.
 */
const OLAY = "gn-tercih-degisti";

function oku(anahtar: string): string | null {
  try {
    return window.localStorage.getItem(anahtar);
  } catch {
    return null;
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
