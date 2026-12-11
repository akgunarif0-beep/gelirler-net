export type CekSenetKind = "cek" | "senet";

export const BANKA_OPTIONS = [
  "Ziraat Bankası",
  "Halkbank",
  "VakıfBank",
  "Akbank",
  "Yapı Kredi",
  "İş Bankası",
  "Garanti BBVA",
  "QNB Finansbank",
  "Kuveyt Türk",
  "DenizBank",
  "Diğer",
];

export const CARI_OPTIONS = [
  "Yurtiçi Kargo Servisi Anonim Şirketi",
  "Elektrik Dağıtım A.Ş.",
  "Ofis Kırtasiye Ltd. Şti.",
  "Polat Gıda San. Tic.",
  "Kılıç İnşaat Ltd. Şti.",
  "Toprak Lojistik Ltd. Şti.",
  "Deniz Otomotiv A.Ş.",
];

export const DURUM_OPTIONS = ["Portföyde", "Tahsil Edildi", "Karşılıksız", "Ciro Edildi", "İade Edildi"];

export const PARA_BIRIMI_OPTIONS = ["TRY", "USD", "EUR"];

export function parseDdMmYyyy(value: string | undefined): Date | null {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value ?? "");
  if (!m) return null;
  return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
}

export function parseTl(value: string | undefined) {
  if (!value) return 0;
  const cleaned = value.replace(/[₺\s]/g, "").replace(/\./g, "").replace(",", ".");
  const n = Number(cleaned);
  return Number.isNaN(n) ? 0 : n;
}

export function formatTl(n: number) {
  return `${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`;
}

export function labelFor(kind: CekSenetKind) {
  return kind === "cek"
    ? {
        baslik: "Çekler",
        tekil: "Çek",
        numaraLabel: "Çek Numarası",
        siraliBaslik: "Sıralı Çek Oluştur",
        devirBaslik: "Devir Çeki",
        yeniBaslik: "Çek Girişi Oluştur",
        storeKey: "cek-senet/cekler",
      }
    : {
        baslik: "Senetler",
        tekil: "Senet",
        numaraLabel: "Senet Numarası",
        siraliBaslik: "Sıralı Senet Oluştur",
        devirBaslik: "Devir Seneti",
        yeniBaslik: "Senet Girişi Ekle",
        storeKey: "cek-senet/senetler",
      };
}
