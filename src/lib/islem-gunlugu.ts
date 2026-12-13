"use client";

import { sistemLoguGonder } from "@/app/actions/sistem-log";
import type { SistemLogGirdisi } from "@/lib/sistem-log-store";

/**
 * Paneldeki kayıt ekleme/güncelleme/silme işlemlerini toplayıp birkaç
 * saniyede bir sunucuya (Ayarlar > Sistem Logları) gönderir.
 */

const MODUL_ADLARI: Record<string, string> = {
  gelirler: "Gelirler",
  giderler: "Giderler",
  stok: "Stok",
  "musteri-tedarikci": "Müşteri/Tedarikçi",
  teklif: "Teklif",
  siparis: "Sipariş",
  nakit: "Nakit",
  "e-faturalar": "e-Fatura",
  "e-arsiv-faturalari": "e-Arşiv",
  irsaliye: "İrsaliye",
  "e-irsaliyeler": "e-İrsaliye",
  "personel-listesi": "Personel",
  tanimlar: "Tanımlar",
  "cek-senet": "Çek/Senet",
  kullanici: "Kullanıcı",
};

export function modulAdi(anahtar: string): string {
  const [kok, alt] = anahtar.split("/");
  const ad = MODUL_ADLARI[kok] ?? kok.replace(/-/g, " ").replace(/^./, (c) => c.toLocaleUpperCase("tr-TR"));
  if (!alt) return ad;
  const altAd = alt.replace(/-/g, " ");
  return `${ad} › ${altAd.charAt(0).toLocaleUpperCase("tr-TR")}${altAd.slice(1)}`;
}

const ETIKET_ALANLARI = [
  "faturaNo",
  "irsaliyeSeriNo",
  "Teklif No",
  "Sipariş No",
  "Cari Ünvan",
  "Stok Adı",
  "Adı Soyadı",
  "Hesap Adı",
  "Birim Adı",
  "Başlık",
  "Fiş No",
  "Ad",
  "Açıklama",
];

export function kayitEtiketi(satir?: Record<string, string>): string {
  if (!satir) return "";
  const parcalar: string[] = [];
  for (const a of ETIKET_ALANLARI) {
    const v = satir[a];
    if (v && v !== "—") {
      parcalar.push(v);
      if (parcalar.length === 2) break;
    }
  }
  const tutar = satir.tutar ?? satir.odenecekTutar ?? satir.Tutar;
  if (tutar && tutar !== "—") parcalar.push(tutar);
  return parcalar.join(" · ").slice(0, 280);
}

let kuyruk: SistemLogGirdisi[] = [];
let zamanlayici: ReturnType<typeof setTimeout> | null = null;

function gonder() {
  zamanlayici = null;
  const paket = kuyruk.splice(0, 50);
  if (paket.length) void sistemLoguGonder(paket).catch(() => {});
  if (kuyruk.length) zamanlayici = setTimeout(gonder, 1000);
}

export function islemKaydet(girdi: SistemLogGirdisi) {
  // Aynı kayıtta art arda gelen güncellemeleri (ör. miktar +/-) tek satırda topla.
  const son = kuyruk[kuyruk.length - 1];
  if (son && son.islem === girdi.islem && son.islemId && son.islemId === girdi.islemId) {
    kuyruk[kuyruk.length - 1] = girdi;
  } else {
    kuyruk.push(girdi);
  }
  if (kuyruk.length > 200) kuyruk = kuyruk.slice(-200);
  if (!zamanlayici) zamanlayici = setTimeout(gonder, 3000);
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    if (kuyruk.length) gonder();
  });
}
