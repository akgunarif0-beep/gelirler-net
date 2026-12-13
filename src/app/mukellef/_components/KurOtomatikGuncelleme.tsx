"use client";

import { useEffect, useRef } from "react";
import { tcmbKurlariniGetir } from "@/app/actions/doviz-kuru";
import { tcmbKurlariniBirlestir } from "@/lib/doviz-kuru-yardimci";
import { useMukellefStore } from "@/lib/mukellef-store";

/**
 * Panel açıldığında, "Kurları TCMB'den Otomatik Güncelle" açıksa ve kurlar
 * bugünün TCMB bülteninden değilse, kurları arka planda bir kez günceller.
 * Böylece faturalarda döviz seçilince güncel kur gelir.
 */
export function KurOtomatikGuncelleme() {
  const store = useMukellefStore();
  const calisti = useRef(false);
  const demo = store?.demo ?? true;
  const acik = store?.genelAyarlar?.otoKurGuncelle ?? true;

  useEffect(() => {
    if (!store || demo || !acik || calisti.current) return;
    calisti.current = true;
    const bugun = new Date().toLocaleDateString("tr-TR");
    const kurlar = store.genelAyarlar?.kurlar ?? [];
    // TCMB bülteni hafta sonu/tatilde değişmez; günde bir kez denemek yeterli.
    if (kurlar.some((k) => k.kaynak === "TCMB" && k.tarih === bugun)) return;
    void tcmbKurlariniGetir().then((sonuc) => {
      if (!sonuc.ok) return;
      store.setGenelAyarlar({ kurlar: tcmbKurlariniBirlestir(store.genelAyarlar?.kurlar ?? [], sonuc.bulten) });
    });
  }, [store, demo, acik]);

  return null;
}
