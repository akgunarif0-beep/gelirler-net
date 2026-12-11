/**
 * e-Arşiv Fatura'ya özgü işlemlerin MOCK (demo) istemcisi — İsNet e-Arşiv
 * Web Servis Arayüz Dokümanı'ndaki (v2.0) SOAP operasyonlarını model alır:
 * SendArchiveInvoice / SendArchiveInvoiceXml (arşiv faturası gönderimi —
 * genel gönderim akışı zaten isnetBelgeGonder içinde simüle edilir),
 * SendArchiveInvoiceMail (gönderilmiş bir arşiv faturasını müşteriye
 * e-posta ile iletme), SendArchiveInvoiceReport / SearchArchiveInvoiceReport
 * (arşiv faturalarının GİB'e GÜNLÜK RAPOR olarak toplu bildirimi — gerçek
 * serviste bu rapor her gece 00:00'da otomatik oluşturulur, ayrıca gün
 * içinde talep üzerine de tetiklenebilir) ve CancelArchiveInvoice (bir
 * arşiv faturasının iptali).
 *
 * e-Fatura'dan farkı: e-Fatura her belge için GİB ile anlık (senkron)
 * bir alışveriştir; e-Arşiv Fatura ise doğrudan müşteriye iletilir
 * (posta/e-posta) ve GİB'e yalnızca toplu bir rapor olarak bildirilir.
 *
 * Kimlik doğrulama modeli e-Fatura ile aynıdır — CompanyTaxCode (VKN) +
 * IP beyaz listeye alma (bkz. Ayarlar > E-Fatura Entegratör Ayarları).
 * Bu dosyadaki hiçbir fonksiyon gerçek bir ağ çağrısı yapmaz.
 */

export type ArsivRaporDurumu =
  | "Rapor Hazırlanıyor"
  | "GİB'e Gönderiliyor"
  | "GİB Kabul Etti"
  | "GİB Tarafında Hata Oluştu";

export interface ArsivRaporAdimi {
  durum: ArsivRaporDurumu;
  aciklama: string;
}

/** SendArchiveInvoiceReport + SearchArchiveInvoiceReport'un simüle edilmiş
 * ardışık akışı — gerçek serviste rapor XML'inin oluşturulup imzalanması,
 * ziplenmesi ve GİB'e gönderilmesi aşamalarından oluşur. `onAdim`, UI'da her
 * aşamayı sırayla göstermek için çağrılır. */
export async function isnetArsivRaporuGonder(
  onAdim?: (adim: ArsivRaporAdimi) => void,
): Promise<{ ok: true; durum: "GİB Kabul Etti"; raporNo: string; tarih: string } | { ok: false; hata: string }> {
  const adimlar: ArsivRaporAdimi[] = [
    { durum: "Rapor Hazırlanıyor", aciklama: "Rapor XML'i oluşturuluyor ve imzalanıyor..." },
    { durum: "GİB'e Gönderiliyor", aciklama: "Ziplenen rapor GİB'e gönderiliyor..." },
    { durum: "GİB Kabul Etti", aciklama: "GİB raporu kabul etti." },
  ];
  for (const adim of adimlar) {
    await new Promise((resolve) => setTimeout(resolve, 650));
    onAdim?.(adim);
  }
  const raporNo = `AR${new Date().getFullYear()}${String(Math.floor(100000 + Math.random() * 900000))}`;
  return { ok: true, durum: "GİB Kabul Etti", raporNo, tarih: new Date().toISOString() };
}

/** SendArchiveInvoiceMail simülasyonu — ETTN'si belli, zaten gönderilmiş
 * bir arşiv faturasını verilen e-posta adresine "gönderir". İsNet'te bu
 * çağrı yalnızca CompanyTaxCode + ETTN + Email alır; PDF'i İsNet üretip
 * ekler (çağıran taraf PDF yüklemez). */
export async function isnetArsivFaturaMailGonder(
  ettn: string,
  email: string,
): Promise<{ ok: true } | { ok: false; hata: string }> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (!ettn) return { ok: false, hata: "Geçersiz ETTN — önce faturanın gönderilmiş olması gerekir." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, hata: "Lütfen geçerli bir e-posta adresi girin." };
  return { ok: true };
}

/** CancelArchiveInvoice simülasyonu — bir arşiv faturasını ETTN + iptal
 * nedeniyle iptal eder. */
export async function isnetArsivFaturaIptalEt(
  ettn: string,
  neden: string,
): Promise<{ ok: true } | { ok: false; hata: string }> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (!ettn) return { ok: false, hata: "Geçersiz ETTN." };
  if (!neden.trim()) return { ok: false, hata: "Lütfen iptal nedeni girin." };
  return { ok: true };
}
