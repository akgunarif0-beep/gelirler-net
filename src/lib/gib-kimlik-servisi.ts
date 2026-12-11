/**
 * GİB e-Beyan / e-Fatura Entegratör "Kimlik & MERSİS Sorgulama" servisinin
 * MOCK (demo) istemcisi.
 *
 * Kaynak: kullanıcının paylaştığı GİB e-Beyan Entegratör uç noktaları
 *   - https://ebeyan.gib.gov.tr/api/kullanici/swagger-resources/redoc
 *   - https://ebeyan.gib.gov.tr/entegrator/docs/giris
 *
 * gelirler.net şu an için gerçek bir backend'e sahip değildir (mock/demo
 * proje). Bu dosya, yukarıdaki uç noktalara GERÇEKTE nasıl bağlanılacağını
 * simüle eder — gerçek GİB API'sini ÇAĞIRMAZ:
 *
 *  - Gerçek entegrasyonda bu servise yalnızca GİB'in onayladığı bir
 *    "özel entegratör" yetkilendirmesi, mali mühür/e-imza tabanlı bir
 *    istemci sertifikası ve GİB'in verdiği bir API anahtarı ile erişilir.
 *  - Bu kimlik bilgileri (sertifika, API anahtarı) ASLA tarayıcı/istemci
 *    kodunda tutulmaz; gerçek bir sunucu tarafı proxy (örn. bir Next.js
 *    Route Handler / Server Action) üzerinden, sertifika yalnızca sunucuda
 *    saklanarak çağrılır.
 *  - Aşağıdaki `gibKimlikMersisSorgula` fonksiyonu, o gerçek çağrının
 *    dönebileceği alanlarla (unvan/ad-soyad, vergi dairesi, MERSİS no,
 *    ticaret sicil no, adres, e-Fatura/e-Arşiv mükellefiyeti vb.) birebir
 *    aynı şekle sahip ama tamamen SAHTE/örnek veriler üretir; ağ
 *    gecikmesini de simüle eder. Gerçek API anahtarınız/mali mühürünüz
 *    olduğunda, bu fonksiyonun gövdesini gerçek bir `fetch(...)`
 *    çağrısıyla değiştirmeniz yeterlidir — dönüş tipi (arayüz) aynı
 *    kalacak şekilde tasarlandı.
 */

export interface GibKimlikSonucu {
  /** "gercek" = T.C. Kimlik No ile sorgulanan gerçek kişi, "tuzel" = Vergi
   * Kimlik No ile sorgulanan tüzel kişi/kurum. */
  tip: "gercek" | "tuzel";
  /** Sorgulanan, boşluklardan arındırılmış 11 haneli TCKN veya 10 haneli VKN. */
  numara: string;
  adSoyadVeyaUnvan: string;
  vergiDairesi: string;
  /** Yalnızca tüzel kişiler için — MERSİS numarası. */
  mersisNo?: string;
  /** Yalnızca tüzel kişiler için — Ticaret Sicil No. */
  ticaretSicilNo?: string;
  il: string;
  ilce: string;
  adres: string;
  /** KEP (Kayıtlı Elektronik Posta) adresi. */
  kayitliEPosta?: string;
  eFaturaMukellefi: boolean;
  eArsivMukellefi: boolean;
  /** Sorgunun yapıldığı an (ISO 8601). */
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

// --- Deterministik sahte veri üretimi ------------------------------------

function seededRandom(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 1000) / 1000;
  };
}

const AD_LISTESI = ["Ahmet", "Mehmet", "Ayşe", "Fatma", "Mustafa", "Zeynep", "Emre", "Elif", "Can", "Deniz"];
const SOYAD_LISTESI = ["Yılmaz", "Kaya", "Demir", "Şahin", "Çelik", "Yıldız", "Aydın", "Öztürk", "Arslan", "Doğan"];
const SIRKET_ADI_LISTESI = ["Yıldız", "Deniz", "Anadolu", "Marmara", "Ege", "Toros", "Boğaziçi", "Vadi", "Zirve", "Pusula"];
const SIRKET_SEKTOR_LISTESI = ["Teknoloji", "Tekstil", "İnşaat", "Gıda", "Lojistik", "Danışmanlık", "Turizm", "Enerji"];
const SIRKET_TIP_LISTESI = ["Anonim Şirketi", "Limited Şirketi"];
const VERGI_DAIRESI_LISTESI = [
  "Kadıköy", "Beşiktaş", "Şişli", "Üsküdar", "Bakırköy", "Çankaya", "Konak", "Nilüfer", "Muratpaşa", "İzmit",
];
const IL_ILCE_LISTESI: { il: string; ilce: string }[] = [
  { il: "İstanbul", ilce: "Kadıköy" },
  { il: "İstanbul", ilce: "Beşiktaş" },
  { il: "İstanbul", ilce: "Şişli" },
  { il: "Ankara", ilce: "Çankaya" },
  { il: "İzmir", ilce: "Konak" },
  { il: "Bursa", ilce: "Nilüfer" },
  { il: "Antalya", ilce: "Muratpaşa" },
  { il: "Kocaeli", ilce: "İzmit" },
];
const SOKAK_LISTESI = ["Atatürk Cad.", "Cumhuriyet Sok.", "Bağdat Cad.", "İnönü Bulvarı", "Gül Sok.", "Fevzi Çakmak Cad."];

/** Kullanıcının hızlıca deneyebileceği, checksum'ı geçerli iki örnek numara
 * (gerçek bir kişi/kuruma ait değildir — yaygın olarak kullanılan test
 * kalıplarıdır). Sorgu formlarında ipucu/placeholder olarak gösterilir. */
export const ORNEK_TCKN = "11111111110";
export const ORNEK_VKN = "1234567890";

const KURATE_KAYITLAR: Record<string, GibKimlikSonucu> = {
  [ORNEK_TCKN]: {
    tip: "gercek",
    numara: ORNEK_TCKN,
    adSoyadVeyaUnvan: "Ahmet YILMAZ",
    vergiDairesi: "Kadıköy Vergi Dairesi",
    il: "İstanbul",
    ilce: "Kadıköy",
    adres: "Bağdat Cad. No:12 Kadıköy/İstanbul",
    kayitliEPosta: "ahmet.yilmaz@hs01.kep.tr",
    eFaturaMukellefi: false,
    eArsivMukellefi: true,
    sorguZamani: "",
  },
  [ORNEK_VKN]: {
    tip: "tuzel",
    numara: ORNEK_VKN,
    adSoyadVeyaUnvan: "Yıldız Teknoloji Anonim Şirketi",
    vergiDairesi: "Beşiktaş Vergi Dairesi",
    mersisNo: "0123456789000017",
    ticaretSicilNo: "İstanbul 482910",
    il: "İstanbul",
    ilce: "Beşiktaş",
    adres: "Barbaros Bulvarı No:45 Beşiktaş/İstanbul",
    kayitliEPosta: "yildizteknoloji@hs02.kep.tr",
    eFaturaMukellefi: true,
    eArsivMukellefi: true,
    sorguZamani: "",
  },
};

function uretGercekKisi(numara: string, rand: () => number): GibKimlikSonucu {
  const ad = AD_LISTESI[Math.floor(rand() * AD_LISTESI.length)];
  const soyad = SOYAD_LISTESI[Math.floor(rand() * SOYAD_LISTESI.length)];
  const yer = IL_ILCE_LISTESI[Math.floor(rand() * IL_ILCE_LISTESI.length)];
  const vd = VERGI_DAIRESI_LISTESI[Math.floor(rand() * VERGI_DAIRESI_LISTESI.length)];
  const sokak = SOKAK_LISTESI[Math.floor(rand() * SOKAK_LISTESI.length)];
  const kapiNo = 1 + Math.floor(rand() * 150);
  return {
    tip: "gercek",
    numara,
    adSoyadVeyaUnvan: `${ad} ${soyad}`.toUpperCase(),
    vergiDairesi: `${vd} Vergi Dairesi`,
    il: yer.il,
    ilce: yer.ilce,
    adres: `${sokak} No:${kapiNo} ${yer.ilce}/${yer.il}`,
    eFaturaMukellefi: rand() > 0.75,
    eArsivMukellefi: true,
    sorguZamani: "",
  };
}

function uretTuzelKisi(numara: string, rand: () => number): GibKimlikSonucu {
  const isim = SIRKET_ADI_LISTESI[Math.floor(rand() * SIRKET_ADI_LISTESI.length)];
  const sektor = SIRKET_SEKTOR_LISTESI[Math.floor(rand() * SIRKET_SEKTOR_LISTESI.length)];
  const sirketTip = SIRKET_TIP_LISTESI[Math.floor(rand() * SIRKET_TIP_LISTESI.length)];
  const yer = IL_ILCE_LISTESI[Math.floor(rand() * IL_ILCE_LISTESI.length)];
  const vd = VERGI_DAIRESI_LISTESI[Math.floor(rand() * VERGI_DAIRESI_LISTESI.length)];
  const sokak = SOKAK_LISTESI[Math.floor(rand() * SOKAK_LISTESI.length)];
  const kapiNo = 1 + Math.floor(rand() * 150);
  const mersisSuffix = String(Math.floor(rand() * 100000000000).toString().padStart(11, "0"));
  const sicilNo = 100000 + Math.floor(rand() * 800000);
  return {
    tip: "tuzel",
    numara,
    adSoyadVeyaUnvan: `${isim} ${sektor} ${sirketTip}`,
    vergiDairesi: `${vd} Vergi Dairesi`,
    mersisNo: `0${numara.slice(0, 9)}${mersisSuffix}`.slice(0, 16),
    ticaretSicilNo: `${yer.il} ${sicilNo}`,
    il: yer.il,
    ilce: yer.ilce,
    adres: `${sokak} No:${kapiNo} ${yer.ilce}/${yer.il}`,
    kayitliEPosta: undefined,
    eFaturaMukellefi: rand() > 0.2,
    eArsivMukellefi: true,
    sorguZamani: "",
  };
}

/**
 * GİB e-Beyan Entegratör "kullanıcı/kimlik" servisini simüle eder: bir TCKN
 * (11 hane) veya VKN (10 hane) girildiğinde ad-soyad/unvan, vergi dairesi,
 * MERSİS no, adres ve e-Fatura mükellefiyeti gibi bilgileri döner.
 *
 * Gerçek entegrasyonda bu çağrı bir sunucu route'una (mali mühür/e-imza ile
 * kimliklendirilmiş) yapılır; burada yalnızca ağ gecikmesi simüle edilip
 * deterministik-sahte bir sonuç üretilir.
 */
export async function gibKimlikMersisSorgula(numaraRaw: string): Promise<GibSorguSonucu> {
  const { tip, gecerli, temiz } = numaraTipiVeGecerliligi(numaraRaw);

  // Gerçek bir GİB çağrısının ağ gecikmesini simüle et.
  await new Promise((resolve) => setTimeout(resolve, 700 + Math.random() * 500));

  if (!tip) {
    return { ok: false, hata: "Numara 11 haneli T.C. Kimlik No veya 10 haneli Vergi Kimlik No olmalıdır." };
  }
  if (!gecerli) {
    return {
      ok: false,
      hata:
        tip === "tckn"
          ? "Geçersiz T.C. Kimlik No (kontrol basamağı hatalı)."
          : "Geçersiz Vergi Kimlik No (kontrol basamağı hatalı).",
    };
  }

  const kurate = KURATE_KAYITLAR[temiz];
  const sonuc: GibKimlikSonucu = kurate
    ? { ...kurate }
    : tip === "tckn"
      ? uretGercekKisi(temiz, seededRandom(temiz))
      : uretTuzelKisi(temiz, seededRandom(temiz));

  sonuc.sorguZamani = new Date().toISOString();
  return { ok: true, data: sonuc };
}
