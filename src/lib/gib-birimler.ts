/**
 * GİB UBL-TR kod listelerindeki birim kodları (InvoicedQuantity/@unitCode) ve
 * kap/ambalaj kodları, Stok > Birimler ekranındaki birim setleri olarak.
 *
 * Çarpan1, setin anabirimine göre karşılıktır (ör. 1 Gram = 0,001 Kilogram).
 * Ay = 720 saat (30 gün) ve Yıl = 8760 saat (365 gün) yaklaşık değerlerdir.
 * Kap/ambalaj birimlerinin içerik adedi ürüne göre değiştiği için çarpanları 1
 * bırakılmıştır; ürüne göre güncellenebilir.
 * Kaynak: GİB UBL-TR Kod Listeleri (birim ve kap/ambalaj kodları).
 */

export interface GibBirim {
  kod: string;
  ad: string;
  kisaltma: string;
  set: string;
  carpan: string;
  ana: boolean;
  sira: number;
}

export const GIB_BIRIM_SETLERI = [
  "Miktar Birim Seti",
  "Ağırlık Birim Seti",
  "Uzunluk Birim Seti",
  "Alan Birim Seti",
  "Hacim Birim Seti",
  "Zaman Birim Seti",
  "Enerji Birim Seti",
  "Özel Ölçü Birimleri (GİB)",
  "Kap / Ambalaj Birim Seti",
] as const;

export const GIB_BIRIMLERI: GibBirim[] = [
  { kod: "C62", ad: "Adet", kisaltma: "Ad", set: "Miktar Birim Seti", carpan: "1", ana: true, sira: 1 },
  { kod: "PR", ad: "Çift", kisaltma: "Çft", set: "Miktar Birim Seti", carpan: "2", ana: false, sira: 2 },
  { kod: "SET", ad: "Set", kisaltma: "Set", set: "Miktar Birim Seti", carpan: "1", ana: false, sira: 3 },
  { kod: "CEN", ad: "Yüz Adet", kisaltma: "100 Ad", set: "Miktar Birim Seti", carpan: "100", ana: false, sira: 4 },
  { kod: "T3", ad: "Bin Adet", kisaltma: "1000 Ad", set: "Miktar Birim Seti", carpan: "1000", ana: false, sira: 5 },
  { kod: "NCL", ad: "Hücre Adedi", kisaltma: "Hücre", set: "Miktar Birim Seti", carpan: "1", ana: false, sira: 6 },
  { kod: "KGM", ad: "Kilogram", kisaltma: "Kg", set: "Ağırlık Birim Seti", carpan: "1", ana: true, sira: 1 },
  { kod: "GRM", ad: "Gram", kisaltma: "Gr", set: "Ağırlık Birim Seti", carpan: "0,001", ana: false, sira: 2 },
  { kod: "MGM", ad: "Miligram", kisaltma: "Mg", set: "Ağırlık Birim Seti", carpan: "0,000001", ana: false, sira: 3 },
  { kod: "NT", ad: "Net Ton", kisaltma: "Ton", set: "Ağırlık Birim Seti", carpan: "1000", ana: false, sira: 4 },
  { kod: "CTM", ad: "Karat", kisaltma: "Ct", set: "Ağırlık Birim Seti", carpan: "0,0002", ana: false, sira: 5 },
  { kod: "MTR", ad: "Metre", kisaltma: "M", set: "Uzunluk Birim Seti", carpan: "1", ana: true, sira: 1 },
  { kod: "CMT", ad: "Santimetre", kisaltma: "Cm", set: "Uzunluk Birim Seti", carpan: "0,01", ana: false, sira: 2 },
  { kod: "MMT", ad: "Milimetre", kisaltma: "Mm", set: "Uzunluk Birim Seti", carpan: "0,001", ana: false, sira: 3 },
  { kod: "KTM", ad: "Kilometre", kisaltma: "Km", set: "Uzunluk Birim Seti", carpan: "1000", ana: false, sira: 4 },
  { kod: "MTK", ad: "Metrekare", kisaltma: "M²", set: "Alan Birim Seti", carpan: "1", ana: true, sira: 1 },
  { kod: "DMK", ad: "Desimetrekare", kisaltma: "Dm²", set: "Alan Birim Seti", carpan: "0,01", ana: false, sira: 2 },
  { kod: "CMK", ad: "Santimetrekare", kisaltma: "Cm²", set: "Alan Birim Seti", carpan: "0,0001", ana: false, sira: 3 },
  { kod: "LTR", ad: "Litre", kisaltma: "Lt", set: "Hacim Birim Seti", carpan: "1", ana: true, sira: 1 },
  { kod: "MLT", ad: "Mililitre", kisaltma: "Ml", set: "Hacim Birim Seti", carpan: "0,001", ana: false, sira: 2 },
  { kod: "CLT", ad: "Santilitre", kisaltma: "Cl", set: "Hacim Birim Seti", carpan: "0,01", ana: false, sira: 3 },
  { kod: "D40", ad: "Bin Litre", kisaltma: "1000 Lt", set: "Hacim Birim Seti", carpan: "1000", ana: false, sira: 4 },
  { kod: "MTQ", ad: "Metreküp", kisaltma: "M³", set: "Hacim Birim Seti", carpan: "1000", ana: false, sira: 5 },
  { kod: "CMQ", ad: "Santimetreküp", kisaltma: "Cm³", set: "Hacim Birim Seti", carpan: "0,001", ana: false, sira: 6 },
  { kod: "MMQ", ad: "Milimetreküp", kisaltma: "Mm³", set: "Hacim Birim Seti", carpan: "0,000001", ana: false, sira: 7 },
  { kod: "SM3", ad: "Standart Metreküp", kisaltma: "Sm³", set: "Hacim Birim Seti", carpan: "1000", ana: false, sira: 8 },
  { kod: "R9", ad: "Bin Metreküp", kisaltma: "1000 M³", set: "Hacim Birim Seti", carpan: "1000000", ana: false, sira: 9 },
  { kod: "HUR", ad: "Saat", kisaltma: "Sa", set: "Zaman Birim Seti", carpan: "1", ana: true, sira: 1 },
  { kod: "D61", ad: "Dakika", kisaltma: "Dk", set: "Zaman Birim Seti", carpan: "0,0166667", ana: false, sira: 2 },
  { kod: "D62", ad: "Saniye", kisaltma: "Sn", set: "Zaman Birim Seti", carpan: "0,000277778", ana: false, sira: 3 },
  { kod: "DAY", ad: "Gün", kisaltma: "Gün", set: "Zaman Birim Seti", carpan: "24", ana: false, sira: 4 },
  { kod: "MON", ad: "Ay", kisaltma: "Ay", set: "Zaman Birim Seti", carpan: "720", ana: false, sira: 5 },
  { kod: "ANN", ad: "Yıl", kisaltma: "Yıl", set: "Zaman Birim Seti", carpan: "8760", ana: false, sira: 6 },
  { kod: "KWH", ad: "Kilowatt-Saat", kisaltma: "kWh", set: "Enerji Birim Seti", carpan: "1", ana: true, sira: 1 },
  { kod: "MWH", ad: "Megawatt-Saat", kisaltma: "MWh", set: "Enerji Birim Seti", carpan: "1000", ana: false, sira: 2 },
  { kod: "GWH", ad: "Gigawatt-Saat", kisaltma: "GWh", set: "Enerji Birim Seti", carpan: "1000000", ana: false, sira: 3 },
  { kod: "D32", ad: "Terawatt-Saat", kisaltma: "TWh", set: "Enerji Birim Seti", carpan: "1000000000", ana: false, sira: 4 },
  { kod: "KJO", ad: "Kilojoule", kisaltma: "kJ", set: "Enerji Birim Seti", carpan: "0,000277778", ana: false, sira: 5 },
  { kod: "KWT", ad: "Kilowatt", kisaltma: "kW", set: "Enerji Birim Seti", carpan: "1", ana: false, sira: 6 },
  { kod: "D30", ad: "Brüt Kalori Değeri", kisaltma: "BKD", set: "Enerji Birim Seti", carpan: "1", ana: false, sira: 7 },
  { kod: "LPA", ad: "Saf Alkol Litresi", kisaltma: "LPA", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 1 },
  { kod: "MND", ad: "Kurutulmuş Net Kilogram", kisaltma: "Kg (kuru)", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 2 },
  { kod: "3I", ad: "Kilogram-Adet", kisaltma: "Kg-Ad", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 3 },
  { kod: "B32", ad: "Kilogram-Metrekare", kisaltma: "Kg·M²", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 4 },
  { kod: "GT", ad: "Gross Ton", kisaltma: "GT", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 5 },
  { kod: "CCT", ad: "Ton Başına Taşıma Kapasitesi", kisaltma: "CCT", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 6 },
  { kod: "GFI", ad: "Fissile İzotop Gramı", kisaltma: "GFI", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 7 },
  { kod: "KFO", ad: "Difosfor Pentaoksit Kilogramı", kisaltma: "KFO", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 8 },
  { kod: "KNI", ad: "Azot Kilogramı", kisaltma: "KNI", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 9 },
  { kod: "KPO", ad: "Potasyum Oksit Kilogramı", kisaltma: "KPO", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 10 },
  { kod: "KPH", ad: "Potasyum Hidroksit Kilogramı", kisaltma: "KPH", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 11 },
  { kod: "KSH", ad: "Sodyum Hidroksit Kilogramı", kisaltma: "KSH", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 12 },
  { kod: "KSD", ad: "%90 Kuru Ürün Kilogramı", kisaltma: "KSD", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 13 },
  { kod: "KHY", ad: "Hidrojen Peroksit Kilogramı", kisaltma: "KHY", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 14 },
  { kod: "KMA", ad: "Metil Aminler Kilogramı", kisaltma: "KMA", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 15 },
  { kod: "KUR", ad: "Uranyum Kilogramı", kisaltma: "KUR", set: "Özel Ölçü Birimleri (GİB)", carpan: "1", ana: false, sira: 16 },
  { kod: "PA", ad: "Paket", kisaltma: "Pk", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 1 },
  { kod: "BX", ad: "Kutu", kisaltma: "Kt", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 2 },
  { kod: "PC", ad: "Koli", kisaltma: "Kl", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 3 },
  { kod: "PK", ad: "Ambalaj", kisaltma: "Amb", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 4 },
  { kod: "CT", ad: "Mukavva Kutu", kisaltma: "MKt", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 5 },
  { kod: "CR", ad: "Kasa", kisaltma: "Ks", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 6 },
  { kod: "CS", ad: "Sandık", kisaltma: "Snd", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 7 },
  { kod: "CF", ad: "Sandık (CF)", kisaltma: "Snd", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 8 },
  { kod: "FC", ad: "Meyve Kasası", kisaltma: "MKs", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 9 },
  { kod: "FD", ad: "Çerçeveli Kasa", kisaltma: "ÇKs", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 10 },
  { kod: "CB", ad: "Bira Kasası", kisaltma: "BKs", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 11 },
  { kod: "FO", ad: "Küçük Sandık", kisaltma: "KSnd", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 12 },
  { kod: "PAL", ad: "Palet", kisaltma: "Plt", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 13 },
  { kod: "RO", ad: "Rulo", kisaltma: "Rl", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 14 },
  { kod: "RL", ad: "Makara", kisaltma: "Mkr", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 15 },
  { kod: "BB", ad: "Bobin", kisaltma: "Bbn", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 16 },
  { kod: "BG", ad: "Torba", kisaltma: "Trb", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 17 },
  { kod: "SA", ad: "Çuval", kisaltma: "Çvl", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 18 },
  { kod: "BE", ad: "Deste", kisaltma: "Dst", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 19 },
  { kod: "BH", ad: "Demet", kisaltma: "Dmt", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 20 },
  { kod: "DR", ad: "Bidon", kisaltma: "Bdn", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 21 },
  { kod: "BA", ad: "Varil", kisaltma: "Vrl", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 22 },
  { kod: "BU", ad: "Büyük Fıçı", kisaltma: "BFç", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 23 },
  { kod: "KG", ad: "Küçük Fıçı", kisaltma: "KFç", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 24 },
  { kod: "CK", ad: "Ahşap Varil", kisaltma: "AVrl", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 25 },
  { kod: "HG", ad: "Büyük Fıçı (250 Lt)", kisaltma: "Fç250", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 26 },
  { kod: "JC", ad: "Dikdörtgen Bidon (20 Lt)", kisaltma: "DBdn", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 27 },
  { kod: "JY", ad: "Silindirik Bidon (20 Lt)", kisaltma: "SBdn", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 28 },
  { kod: "CA", ad: "Dikdörtgen Madeni Kap", kisaltma: "MKp", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 29 },
  { kod: "CX", ad: "Silindirik Teneke Kutu", kisaltma: "STnk", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 30 },
  { kod: "TN", ad: "Teneke", kisaltma: "Tnk", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 31 },
  { kod: "CY", ad: "Silindirik Kap", kisaltma: "SKp", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 32 },
  { kod: "TK", ad: "Dikdörtgen Tank", kisaltma: "DTnk", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 33 },
  { kod: "TY", ad: "Silindirik Tank", kisaltma: "STank", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 34 },
  { kod: "GB", ad: "Gaz Şişesi", kisaltma: "GŞş", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 35 },
  { kod: "VI", ad: "Cam Şişe", kisaltma: "CŞş", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 36 },
  { kod: "BO", ad: "Şişe", kisaltma: "Şş", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 37 },
  { kod: "BQ", ad: "Korumalı Şişe", kisaltma: "KŞş", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 38 },
  { kod: "JR", ad: "Kavanoz", kisaltma: "Kvnz", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 39 },
  { kod: "JG", ad: "Sürahi", kisaltma: "Srh", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 40 },
  { kod: "CU", ad: "Fincan", kisaltma: "Fnc", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 41 },
  { kod: "PO", ad: "Kese", kisaltma: "Ks", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 42 },
  { kod: "EN", ad: "Zarf", kisaltma: "Zrf", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 43 },
  { kod: "MX", ad: "Kibrit Kutusu", kisaltma: "KbK", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 44 },
  { kod: "BK", ad: "Sepet", kisaltma: "Spt", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 45 },
  { kod: "HR", ad: "Kapaklı Sepet", kisaltma: "KSpt", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 46 },
  { kod: "KN", ad: "Konteyner", kisaltma: "Knt", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 47 },
  { kod: "SU", ad: "Bavul", kisaltma: "Bvl", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 48 },
  { kod: "TU", ad: "Tüp", kisaltma: "Tp", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 49 },
  { kod: "PI", ad: "Boru", kisaltma: "Br", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 50 },
  { kod: "RG", ad: "Halka", kisaltma: "Hlk", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 51 },
  { kod: "CL", ad: "Kangal", kisaltma: "Kngl", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 52 },
  { kod: "VB", ad: "Vakumlu Paket", kisaltma: "VPk", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 53 },
  { kod: "NE", ad: "Ambalajsız", kisaltma: "—", set: "Kap / Ambalaj Birim Seti", carpan: "1", ana: false, sira: 54 },
];

/** Birim adından GİB birim kodunu bulur (bulamazsa "C62" — Adet). */
export function gibBirimKodu(ad: string): string {
  const a = ad.trim().toLocaleLowerCase("tr-TR");
  const eslesen = GIB_BIRIMLERI.find(
    (b) => b.ad.toLocaleLowerCase("tr-TR") === a || b.kisaltma.toLocaleLowerCase("tr-TR") === a || b.kod.toLowerCase() === a,
  );
  return eslesen?.kod ?? "C62";
}

/** Fatura / teklif / sipariş satırlarındaki birim listesi (sık kullanılanlar önde). */
export const SIK_BIRIMLER = [
  "Adet", "Kilogram", "Gram", "Net Ton", "Litre", "Metre", "Metrekare", "Metreküp", "Saat", "Gün", "Ay", "Yıl",
  "Paket", "Kutu", "Koli", "Set", "Çift", "Kilowatt-Saat", "Dakika", "Santimetre", "Milimetre", "Kilometre",
  "Mililitre", "Bin Adet", "Yüz Adet", "Palet", "Rulo", "Çuval", "Varil", "Bidon", "Şişe", "Torba",
];
