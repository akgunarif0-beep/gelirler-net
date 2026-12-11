/**
 * e-Fatura gönderim servisinin MOCK (demo) istemcisi — İsNet'in GERÇEK
 * InvoiceService SOAP web servisini (bkz. İsNet Web Servis Arayüz
 * Dokümanı v2.0) model alır:
 *
 *   Test:  http://einvoiceservicetest.isnet.net.tr/InvoiceService/ServiceContract/InvoiceService.svc
 *   Canlı: http://einvoiceservice.isnet.net.tr/InvoiceService/ServiceContract/InvoiceService.svc
 *
 * Bu serviste ilgili operasyonlar SendInvoiceXml / SendInvoiceXmlWithoutInvoiceNumber
 * (UBL-TR XML gönderimi), SendInvoice (nesne modeliyle gönderim), SearchInvoice /
 * SearchAllInvoice / SearchExternalInvoice (sorgulama), SendInvoiceReply (gelen
 * faturaya kabul/red/iade yanıtı), ArchiveInvoice/DeArchiveInvoice ve
 * GetDocumentViewerLink'tir.
 *
 * ÖNEMLİ — kimlik doğrulama modeli: SOAP çağrısının içinde kullanıcı adı/şifre
 * veya API anahtarı YOKTUR. Her istek yalnızca işlemi yapan firmanın
 * CompanyTaxCode'unu (VKN) taşır; erişim, İsNet'in çağrıyı yapan sunucunun IP
 * adresini o VKN'ye karşı güvenlik duvarında beyaz listeye almasıyla
 * (IP-VKN eşleştirmesi) sağlanır. Bkz. Ayarlar &gt; E-Fatura Entegratör
 * Ayarları'ndaki "Sunucu IP Adresi" ve "Firma VKN" alanları — bu bağlantı
 * demosunun kaynağı budur.
 *
 * gelirler.net'in gerçek bir backend'i yok (mock/demo proje) ve bu ortamda
 * İsNet (veya Uyumsoft/Foriba/Mikro gibi diğer GİB onaylı entegratörlerin)
 * gerçek bir IP-VKN yetkilendirmesi yok. Bu yüzden aşağıdaki
 * `isnetBelgeGonder` fonksiyonu GERÇEK bir belgeyi GİB'e iletmez —
 * SendInvoiceXml'in dönüş şekliyle (ETTN, belge no, InvoiceStatus benzeri
 * durum) birebir aynı şekle sahip SAHTE bir sonuç üretir. Gerçek bir
 * IP-VKN yetkilendirmeniz olduğunda, bu fonksiyonun gövdesi sunucu
 * tarafında gerçek bir SOAP çağrısıyla değiştirilir — imza (dönüş tipi)
 * aynı kalır.
 */

export interface IsnetGonderilecekBelge {
  /** Fatura Bilgileri sekmesindeki seri/no (örn. "SAT-20261000123"). */
  faturaNo: string;
  /** Seçili entegratör (Ayarlar > E-Fatura Entegratör Ayarları). */
  entegrator: string;
  /** Alıcının cari kaydındaki ünvanı/ad-soyadı. */
  aliciUnvan: string;
  /** Alıcının VKN/TCKN'si (Cari kaydında varsa). */
  aliciVknTckn?: string;
  /** GİB kimlik sorgusundan (veya Cari kaydından) gelen e-Fatura
   * mükellefiyet bilgisi — true ise e-Fatura, false ise e-Arşiv Fatura
   * olarak gönderilir (gerçek GİB kuralı budur). */
  aliciEFaturaMukellefi: boolean;
  /** Alıcının GİB e-Fatura posta kutusu/alias etiketi (gerçek serviste
   * ReceiverInboxTag alanı) — örn. "urn:mail:defaultpk@isnet.net.tr". Bu
   * demo ortamında yalnızca gösterim amaçlıdır, gerçek bir posta kutusuna
   * yönlendirme yapılmaz. */
  aliciInboxTag?: string;
  toplamTutar: number;
  paraBirimi: string;
}

export interface IsnetGonderimBasarili {
  ok: true;
  /** Elektronik Belge Takip Numarası — GİB/entegratör tarafında belgeyi
   * benzersiz şekilde tanımlayan UUID. */
  ettn: string;
  belgeNo: string;
  belgeTipi: "e-Fatura" | "e-Arşiv Fatura";
  durum: string;
  gonderimZamani: string;
}

export type IsnetGonderimSonucu = IsnetGonderimBasarili | { ok: false; hata: string };

function uuidBenzeri(seed: string): string {
  // Gerçek bir crypto.randomUUID() burada da kullanılabilir; ETTN'nin
  // gönderilen belgeye göre deterministik/tekrar üretilebilir olması demo
  // senaryolarını (aynı taslağı iki kez göndermeyi test etmek gibi) daha
  // kolay hale getirdiği için basit bir seed'li hash tercih edildi.
  let h1 = 0x9e3779b9 ^ seed.length;
  let h2 = 0x85ebca6b;
  for (let i = 0; i < seed.length; i++) {
    const c = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 2246822519);
  }
  h1 = (h1 ^ (h1 >>> 16)) >>> 0;
  h2 = (h2 ^ (h2 >>> 16)) >>> 0;
  const h3 = (h1 ^ h2 ^ 0x27d4eb2f) >>> 0;
  const h4 = (h1 + h2 + 0x165667b1) >>> 0;
  const hex = (n: number) => n.toString(16).padStart(8, "0");
  // 4x8 = 32 hex hane, standart UUID gruplarına (8-4-4-4-12) bölünür.
  const hex32 = hex(h1) + hex(h2) + hex(h3) + hex(h4);
  return `${hex32.slice(0, 8)}-${hex32.slice(8, 12)}-${hex32.slice(12, 16)}-${hex32.slice(16, 20)}-${hex32.slice(20, 32)}`;
}

/**
 * İsNet SaveDocument uç noktasını simüle eder: bir fatura taslağını
 * "gönderir" ve ETTN + belge tipi (e-Fatura/e-Arşiv) + durum döner.
 */
export async function isnetBelgeGonder(belge: IsnetGonderilecekBelge): Promise<IsnetGonderimSonucu> {
  // Gerçek bir entegratör çağrısının ağ gecikmesini simüle et.
  await new Promise((resolve) => setTimeout(resolve, 900 + Math.random() * 600));

  if (!belge.aliciUnvan?.trim()) {
    return { ok: false, hata: "Alıcı seçilmeden e-Fatura/e-Arşiv Fatura gönderilemez." };
  }
  if (!belge.toplamTutar || belge.toplamTutar <= 0) {
    return { ok: false, hata: "Tutarı 0 olan bir belge gönderilemez — en az bir satır kalemi girin." };
  }

  const ettn = uuidBenzeri(`${belge.faturaNo}|${belge.aliciUnvan}|${belge.toplamTutar}`);
  const belgeTipi: "e-Fatura" | "e-Arşiv Fatura" = belge.aliciEFaturaMukellefi ? "e-Fatura" : "e-Arşiv Fatura";

  return {
    ok: true,
    ettn,
    belgeNo: belge.faturaNo,
    belgeTipi,
    durum: belgeTipi === "e-Fatura" ? "Gönderildi" : "Oluşturuldu",
    gonderimZamani: new Date().toISOString(),
  };
}
