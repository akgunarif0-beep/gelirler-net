/**
 * TCKN / VKN biçim doğrulaması (resmi MERNİS / GİB kontrol basamağı
 * algoritmaları) ve GİB mükellef sorgusunun ortak tipleri. Hem tarayıcıda
 * hem sunucuda kullanılır.
 */

export interface GibKimlikSonucu {
  /** 11 hane → "gercek" (TCKN), 10 hane → "tuzel" (VKN) */
  tip: "gercek" | "tuzel";
  /** Sorgulanan, boşluklardan arındırılmış numara */
  numara: string;
  /** GİB e-Fatura / e-İrsaliye kayıtlı kullanıcı listesinde bulundu mu */
  kayitli: boolean;
  /** Listede kayıtlıysa GİB'deki ünvan / ad soyad; değilse boş */
  adSoyadVeyaUnvan: string;
  /** GİB listesindeki tür, ör. "Özel" / "Kamu" */
  kurumTuru: string;
  eFaturaMukellefi: boolean;
  eIrsaliyeMukellefi: boolean;
  /** GİB'e ilk kayıt tarihi (YYYY-MM-DD) */
  ilkKayitTarihi: string;
  /** Posta kutusu (PK) etiketleri — e-Fatura gönderirken alıcı adresi */
  pkEtiketleri: string[];
  /** Gönderici birim (GB) etiketleri */
  gbEtiketleri: string[];
  /** GİB listesinin sunucuya en son indirildiği zaman (ISO) */
  listeTarihi: string | null;
  /** Sorgunun yapıldığı an (ISO) */
  sorguZamani: string;
}

export type GibSorguSonucu = { ok: true; data: GibKimlikSonucu } | { ok: false; hata: string };

// --- TCKN / VKN doğrulama (gerçek GİB/MERNİS algoritmaları) -------------

/** T.C. Kimlik No 11 haneli checksum doğrulaması (resmi MERNİS algoritması). */
export function tcknGecerliMi(tckn: string): boolean {
  if (!/^\d{11}$/.test(tckn)) return false;
  if (tckn[0] === "0") return false;
  const d = tckn.split("").map(Number);
  const oddSum = d[0] + d[2] + d[4] + d[6] + d[8];
  const evenSum = d[1] + d[3] + d[5] + d[7];
  const d10 = ((oddSum * 7 - evenSum) % 10 + 10) % 10;
  const d11 = (oddSum + evenSum + d10) % 10;
  return d[9] === d10 && d[10] === d11;
}

/** Vergi Kimlik No 10 haneli checksum doğrulaması (resmi GİB algoritması). */
export function vknGecerliMi(vkn: string): boolean {
  if (!/^\d{10}$/.test(vkn)) return false;
  const d = vkn.split("").map(Number);
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    const tmp = (d[i] + (9 - i)) % 10;
    let c: number;
    if (tmp === 0) {
      c = tmp;
    } else {
      c = (tmp * Math.pow(2, 9 - i)) % 9;
      if (c === 0) c = 9;
    }
    sum += c;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return d[9] === checkDigit;
}

export function numaraTipiVeGecerliligi(numaraRaw: string): {
  tip: "tckn" | "vkn" | null;
  gecerli: boolean;
  temiz: string;
} {
  const temiz = (numaraRaw ?? "").replace(/\D/g, "");
  if (temiz.length === 11) return { tip: "tckn", gecerli: tcknGecerliMi(temiz), temiz };
  if (temiz.length === 10) return { tip: "vkn", gecerli: vknGecerliMi(temiz), temiz };
  return { tip: null, gecerli: false, temiz };
}

export const ORNEK_TCKN = "11111111110";
export const ORNEK_VKN = "1234567890";

/** Sorgu sonucunu kullanıcıya gösterilecek tek satırlık özete çevirir. */
export function gibSonucOzeti(d: GibKimlikSonucu): string {
  if (!d.kayitli) {
    return "GİB e-Fatura listesinde kayıtlı değil — e-Arşiv Fatura kesilmeli. Ünvan ve diğer bilgileri elle girin.";
  }
  const tur = d.tip === "tuzel" ? "Tüzel kişi" : "Gerçek kişi";
  if (d.eFaturaMukellefi) {
    return `${tur} — GİB'de kayıtlı e-Fatura mükellefi${d.eIrsaliyeMukellefi ? " (e-İrsaliye de kayıtlı)" : ""}; faturayı e-Fatura olarak kesin.`;
  }
  return `${tur} — e-İrsaliye kayıtlı ama e-Fatura kaydı yok; e-Arşiv Fatura kesilmeli.`;
}

/** "GİB listesi 13.12.2026 tarihli" gibi kısa bilgi (liste tarihi yoksa boş) */
export function gibListeTarihiMetni(d: GibKimlikSonucu): string {
  if (!d.listeTarihi) return "";
  const t = new Date(d.listeTarihi);
  return Number.isNaN(t.getTime()) ? "" : `GİB listesi ${t.toLocaleDateString("tr-TR")} tarihli`;
}
