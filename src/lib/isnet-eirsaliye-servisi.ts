/**
 * e-İrsaliye gönderim servisinin MOCK (demo) istemcisi — İsNet e-İrsaliye
 * Web Servis Arayüz Dokümanı'ndaki (v2, InvoiceService) SOAP operasyonlarını
 * model alır: SendDespatchAdvice / SendDespatchAdviceXml (sevk irsaliyesinin
 * gönderimi) ve karşı tarafın gönderdiği SendReceiptAdvice / SendReceiptAdviceXml
 * (malı teslim alan tarafın "irsaliye yanıtı" — kabul/kısmi kabul/red).
 *
 * Gerçek serviste bir irsaliye gönderildikten sonra alıcı taraf malları
 * teslim aldığında (veya eksik/hatalı teslimat durumunda) bir ReceiptAdvice
 * ile yanıt verir — bu, e-Fatura'daki "kabul/red" (SendInvoiceReply) akışının
 * irsaliye karşılığıdır (bkz. src/app/mukellef/_components/e-irsaliyeler/GelenIrsaliyeKabulPaneli.tsx).
 *
 * Kimlik doğrulama modeli e-Fatura ile aynıdır — CompanyTaxCode (VKN) + IP
 * beyaz listeye alma (bkz. Ayarlar > E-Fatura Entegratör Ayarları). Bu
 * dosyadaki hiçbir fonksiyon gerçek bir ağ çağrısı yapmaz; GİB'e veya
 * İsNet'e gerçekte hiçbir belge iletilmez.
 */

export interface IsnetGonderilecekIrsaliye {
  irsaliyeNo: string;
  aliciUnvan: string;
  aliciVknTckn?: string;
  toplamTutar: number;
  paraBirimi: string;
}

export interface IsnetIrsaliyeGonderimBasarili {
  ok: true;
  /** Elektronik Belge Takip Numarası — SendDespatchAdviceXml'in döndüğü ETTN. */
  ettn: string;
  belgeNo: string;
  durum: "Gönderildi";
  gonderimZamani: string;
}

export type IsnetIrsaliyeGonderimSonucu = IsnetIrsaliyeGonderimBasarili | { ok: false; hata: string };

function uuidBenzeri(seed: string): string {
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
  const hex32 = hex(h1) + hex(h2) + hex(h3) + hex(h4);
  return `${hex32.slice(0, 8)}-${hex32.slice(8, 12)}-${hex32.slice(12, 16)}-${hex32.slice(16, 20)}-${hex32.slice(20, 32)}`;
}

/** SendDespatchAdviceXml uç noktasını simüle eder. */
export async function isnetIrsaliyeGonder(irsaliye: IsnetGonderilecekIrsaliye): Promise<IsnetIrsaliyeGonderimSonucu> {
  await new Promise((resolve) => setTimeout(resolve, 900 + Math.random() * 600));

  if (!irsaliye.aliciUnvan?.trim()) {
    return { ok: false, hata: "Alıcı seçilmeden e-İrsaliye gönderilemez." };
  }

  const ettn = uuidBenzeri(`irs|${irsaliye.irsaliyeNo}|${irsaliye.aliciUnvan}`);
  return {
    ok: true,
    ettn,
    belgeNo: irsaliye.irsaliyeNo,
    durum: "Gönderildi",
    gonderimZamani: new Date().toISOString(),
  };
}

export type ReceiptAdviceDurumu = "Kabul Edildi" | "Kısmi Kabul Edildi" | "Reddedildi";

export interface IsnetIrsaliyeYanitiSonucu {
  ok: true;
  yanitEttn: string;
  durum: ReceiptAdviceDurumu;
  gonderimZamani: string;
}

/** SendReceiptAdviceXml uç noktasını simüle eder — malı teslim alan tarafın
 * gönderdiği "irsaliye yanıtı"nı (ReceiptAdvice) temsil eder. */
export async function isnetIrsaliyeYanitGonder(
  ilgiliEttn: string,
  durum: ReceiptAdviceDurumu,
): Promise<IsnetIrsaliyeYanitiSonucu> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  return {
    ok: true,
    yanitEttn: uuidBenzeri(`recadv|${ilgiliEttn}|${durum}`),
    durum,
    gonderimZamani: new Date().toISOString(),
  };
}
