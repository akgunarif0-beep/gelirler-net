import { ILETISIM } from "@/lib/iletisim-bilgileri";
import { SOZLESME_SURUMU, yasalLink } from "@/lib/yasal-sabitler";

export { SOZLESME_SURUMU, yasalLink };

/**
 * Sitenin yasal metinleri (/yasal/<slug>). Metinler gelirler.net'in gerçek işleyişine göre yazılmıştır
 * (kullanılan altyapı ve hizmet sağlayıcılar, çerezler, ödeme akışı). Değişiklik yapıldığında
 * `guncelleme` tarihi ve sözleşmeler için SOZLESME_SURUMU güncellenmelidir.
 */

export const SATICI = {
  unvan: "AKGÜN İO TEKNOLOJİ VE SANAYİ ANONİM ŞİRKETİ",
  kisaAd: "Akgun.io Teknoloji ve Sanayi A.Ş.",
  vergiDairesi: "Karadeniz Vergi Dairesi",
  vergiNo: "0251177494",
  adres: ILETISIM.adres,
  telefon: ILETISIM.telefon,
  eposta: ILETISIM.eposta,
  web: "https://gelirler.net",
} as const;


export type Paragraf = string | { maddeler: string[] };

export interface YasalBolum {
  baslik: string;
  icerik: Paragraf[];
}

export interface YasalMetin {
  slug: string;
  baslik: string;
  ozet: string;
  guncelleme: string;
  bolumler: YasalBolum[];
}

const saticiBilgisi: Paragraf = {
  maddeler: [
    `Unvan: ${SATICI.unvan}`,
    `Adres: ${SATICI.adres}`,
    `Vergi Dairesi / No: ${SATICI.vergiDairesi} / ${SATICI.vergiNo}`,
    `Telefon: ${SATICI.telefon}`,
    `E-posta: ${SATICI.eposta}`,
    `Web: ${SATICI.web}`,
  ],
};

const HIZMET_TANIMI =
  "gelirler.net; ön muhasebe, faturalama, cari hesap, stok, kasa/banka, raporlama ve SMMM-mükellef iletişimi işlevleri sunan, internet üzerinden erişilen bir yazılım hizmetidir (SaaS). Hizmet, seçilen plan ve süre (aylık ya da yıllık) boyunca kullanıcının hesabına tanımlanan lisansla sağlanır; fiziksel bir ürün teslimatı yoktur.";

export const YASAL_METINLER: YasalMetin[] = [
  {
    slug: "on-bilgilendirme-formu",
    baslik: "Ön Bilgilendirme Formu",
    ozet: "Mesafeli Sözleşmeler Yönetmeliği uyarınca satın alma öncesi bilgilendirme.",
    guncelleme: SOZLESME_SURUMU,
    bolumler: [
      { baslik: "1. Satıcı Bilgileri", icerik: [saticiBilgisi] },
      {
        baslik: "2. Alıcı Bilgileri",
        icerik: ["Alıcı, gelirler.net'te hesap açarken bildirdiği ad-soyad/unvan, e-posta, telefon ve vergi bilgileriyle tanımlanan kişidir. Satın alma, bu hesapla giriş yapılarak gerçekleştirilir."],
      },
      {
        baslik: "3. Sözleşme Konusu Hizmetin Temel Nitelikleri",
        icerik: [
          HIZMET_TANIMI,
          "Planların içerdiği özellikler ve kullanım sınırları, fiyatlandırma sayfasında (https://gelirler.net/fiyatlandirma) ve ödeme ekranında belirtilir.",
        ],
      },
      {
        baslik: "4. Fiyat ve Ödeme",
        icerik: [
          "Hizmetin toplam bedeli, seçilen plan ve süreye göre ödeme ekranında gösterilir. Ödeme ekranında gösterilen tutar, tüm vergiler dahil ödenecek toplam tutardır; ayrıca kargo, kurulum ya da başka bir ücret alınmaz.",
          "Ödeme, lisanslı ödeme kuruluşu PayTR Ödeme ve Elektronik Para Kuruluşu A.Ş. altyapısı üzerinden kredi kartı/banka kartı ile alınır. Kart bilgileri PayTR'nin güvenli ödeme sayfasında girilir; gelirler.net kart bilgisine erişmez ve saklamaz. Yıllık ödemelerde, ödeme ekranında sunulması hâlinde taksit seçilebilir; taksit farkı bankanızca/PayTR'ce ödeme ekranında gösterilir.",
        ],
      },
      {
        baslik: "5. Hizmetin İfası",
        icerik: [
          "Ödemenin PayTR tarafından onaylanmasıyla lisans, alıcının hesabına derhâl ve otomatik olarak tanımlanır. Mevcut lisans süresi devam ediyorsa yeni süre, mevcut sürenin sonuna eklenir. Lisans süresi bittiğinde otomatik yenileme ve otomatik ödeme yapılmaz.",
        ],
      },
      {
        baslik: "6. Cayma Hakkı",
        icerik: [
          "Tüketici sıfatına sahip alıcı, sözleşmenin kurulduğu (ödemenin onaylandığı) tarihten itibaren 14 (on dört) gün içinde herhangi bir gerekçe göstermeksizin ve cezai şart ödemeksizin cayma hakkını kullanabilir. Cayma bildirimi destek@gelirler.net adresine, hesaba kayıtlı e-posta adresinden gönderilecek e-posta ile ya da telefonla yapılabilir. Ayrıntılar İptal ve İade Koşulları'nda yer alır.",
        ],
      },
      {
        baslik: "7. Şikâyet ve İtirazlar",
        icerik: [
          `Talep ve şikâyetler için ${SATICI.eposta} adresine ya da ${SATICI.telefon} numarasına başvurulabilir. Alıcı, Ticaret Bakanlığı'nca ilan edilen parasal sınırlar dâhilinde yerleşim yerindeki ya da işlemin yapıldığı yerdeki Tüketici Hakem Heyetine veya Tüketici Mahkemesine başvurabilir.`,
        ],
      },
    ],
  },
  {
    slug: "mesafeli-satis-sozlesmesi",
    baslik: "Mesafeli Satış Sözleşmesi",
    ozet: "gelirler.net lisans satın alımlarına ilişkin sözleşme.",
    guncelleme: SOZLESME_SURUMU,
    bolumler: [
      { baslik: "1. Taraflar", icerik: ["SATICI:", saticiBilgisi, "ALICI: gelirler.net'te kayıtlı hesabıyla satın alma işlemini gerçekleştiren kişi. Alıcının bilgileri hesap kaydında bildirdiği bilgilerdir."] },
      {
        baslik: "2. Konu",
        icerik: [
          "İşbu sözleşmenin konusu, alıcının gelirler.net internet sitesi üzerinden elektronik ortamda satın aldığı yazılım hizmeti lisansının satışı ve ifasına ilişkin olarak, 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği hükümleri uyarınca tarafların hak ve yükümlülüklerinin belirlenmesidir.",
        ],
      },
      {
        baslik: "3. Hizmet, Bedel ve Ödeme",
        icerik: [
          HIZMET_TANIMI,
          "Satın alınan plan, süre ve tüm vergiler dahil toplam bedel, ödeme ekranında ve sipariş özetinde gösterilir; bu bilgiler sözleşmenin ayrılmaz parçasıdır. Ödeme, PayTR güvenli ödeme altyapısı ile kredi kartı/banka kartıyla yapılır.",
        ],
      },
      {
        baslik: "4. İfa ve Süre",
        icerik: [
          "Lisans, ödemenin onaylanmasıyla alıcının hesabına derhâl tanımlanır ve seçilen süre (1 ay ya da 1 yıl) boyunca geçerlidir. Süre bitiminde otomatik yenileme yapılmaz; alıcı dilerse yeniden satın alma yapar.",
        ],
      },
      {
        baslik: "5. Tarafların Yükümlülükleri",
        icerik: [
          {
            maddeler: [
              "Satıcı, hizmeti lisans süresi boyunca makul özen ve süreklilikle sunmayı, planlı bakım çalışmalarını mümkün olduğunca önceden duyurmayı ve verileri günlük olarak yedeklemeyi taahhüt eder.",
              "Alıcı, hesap bilgilerinin doğruluğundan ve gizliliğinden, hizmeti mevzuata ve Kullanım Şartları'na uygun kullanmaktan sorumludur.",
              "Alıcının hizmete girdiği veriler alıcıya aittir; alıcı dilediği zaman verilerini dışa aktarabilir.",
            ],
          },
        ],
      },
      {
        baslik: "6. Cayma Hakkı",
        icerik: [
          "Tüketici sıfatına sahip alıcı, sözleşmenin kurulduğu tarihten itibaren 14 gün içinde gerekçe göstermeksizin cayma hakkını kullanabilir. Cayma bildirimi süresi içinde yapıldığında ödenen bedel, bildirimin satıcıya ulaşmasından itibaren en geç 14 gün içinde, ödemenin yapıldığı karta iade edilir ve lisans sonlandırılır.",
        ],
      },
      {
        baslik: "7. Uyuşmazlıkların Çözümü",
        icerik: [
          "Uyuşmazlıklarda, Ticaret Bakanlığı'nca ilan edilen parasal sınırlar dâhilinde Tüketici Hakem Heyetleri, bu sınırları aşan durumlarda Tüketici Mahkemeleri yetkilidir. Alıcının tüketici olmadığı (tacir) durumlarda Trabzon Mahkemeleri ve İcra Daireleri yetkilidir.",
        ],
      },
      {
        baslik: "8. Yürürlük",
        icerik: [
          "Alıcı, ödeme ekranında Ön Bilgilendirme Formu'nu ve işbu sözleşmeyi okuyup onayladığını beyan eder. Sözleşme, ödemenin onaylanmasıyla kurulur; onay tarihi ve sürümü sipariş kaydıyla birlikte saklanır.",
        ],
      },
    ],
  },
  {
    slug: "iptal-ve-iade",
    baslik: "İptal ve İade Koşulları",
    ozet: "Abonelik iptali, cayma hakkı ve ücret iadesi.",
    guncelleme: SOZLESME_SURUMU,
    bolumler: [
      {
        baslik: "14 Gün İçinde Koşulsuz İade",
        icerik: [
          "Satın aldığınız lisansı, ödemenin onaylandığı tarihten itibaren 14 gün içinde gerekçe göstermeden iptal edebilirsiniz. Bu durumda ödediğiniz tutarın tamamı, ödemeyi yaptığınız karta iade edilir ve lisansınız iptal tarihinde sona erer.",
        ],
      },
      {
        baslik: "14 Günden Sonra",
        icerik: [
          "14 günlük süre geçtikten sonra yapılan iptallerde kalan süre için ücret iadesi yapılmaz; lisansınız, ödediğiniz sürenin sonuna kadar kullanılabilir. Abonelikler otomatik yenilenmediği için ayrıca bir iptal işlemi yapmanıza gerek yoktur.",
        ],
      },
      {
        baslik: "İade Nasıl Talep Edilir?",
        icerik: [
          {
            maddeler: [
              `${SATICI.eposta} adresine, hesabınıza kayıtlı e-posta adresinden "İade talebi" konulu bir e-posta gönderin ya da ${SATICI.telefon} numarasından bize ulaşın.`,
              "Talebiniz en geç 3 iş günü içinde sonuçlandırılır; iade, PayTR üzerinden ödeme yaptığınız karta yapılır.",
              "İadenin hesabınıza yansıma süresi bankanıza göre değişir (genellikle 2–10 iş günü). Taksitli ödemelerde iade, bankanızca taksitler hâlinde yansıtılabilir.",
            ],
          },
        ],
      },
      {
        baslik: "Hatalı ya da Mükerrer Çekim",
        icerik: ["Aynı sipariş için birden fazla çekim yapılması ya da hatalı tutar çekilmesi hâlinde fazla tutar, süre şartı aranmaksızın derhâl iade edilir."],
      },
      {
        baslik: "Verileriniz",
        icerik: [
          "Lisansınız iptal edildiğinde ya da süresi dolduğunda verileriniz silinmez; verilerinizi dışa aktarabilir ya da yeniden lisans alarak kaldığınız yerden devam edebilirsiniz. Hesabınızın ve verilerinizin silinmesini talep ederseniz, yasal saklama yükümlülükleri saklı kalmak üzere silinir.",
        ],
      },
    ],
  },
  {
    slug: "kvkk-aydinlatma-metni",
    baslik: "KVKK Aydınlatma Metni",
    ozet: "6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında aydınlatma.",
    guncelleme: SOZLESME_SURUMU,
    bolumler: [
      {
        baslik: "1. Veri Sorumlusu",
        icerik: [`Kişisel verileriniz, veri sorumlusu sıfatıyla ${SATICI.unvan} ("Şirket") tarafından aşağıda açıklanan kapsamda işlenmektedir.`, saticiBilgisi],
      },
      {
        baslik: "2. İşlenen Kişisel Veriler",
        icerik: [
          {
            maddeler: [
              "Kimlik ve iletişim: ad-soyad/unvan, T.C. kimlik/vergi numarası, vergi dairesi, e-posta, telefon, adres.",
              "Hesap ve işlem güvenliği: şifre (yalnızca şifrelenmiş özet olarak), oturum bilgileri, IP adresi, giriş ve işlem kayıtları.",
              "Müşteri işlem: lisans/plan bilgisi, sipariş ve ödeme kayıtları (kart bilgileri hariç), destek talepleri ve yazışmalar.",
              "Hizmet içi veriler: kullanıcının hizmete kendisinin girdiği cari, fatura, stok, kasa-banka vb. ticari kayıtlar ile yüklediği belgeler (bu verilerde kullanıcı kendi müşterileri açısından veri sorumlusudur; Şirket veri işleyen sıfatıyla hareket eder).",
            ],
          },
        ],
      },
      {
        baslik: "3. İşleme Amaçları ve Hukuki Sebepler",
        icerik: [
          {
            maddeler: [
              "Üyelik ve hizmet sözleşmesinin kurulması ve ifası, lisans tanımlanması, ödeme alınması, faturalandırma (KVKK m.5/2-c: sözleşmenin ifası).",
              "Vergi, ticaret ve elektronik ticaret mevzuatından doğan yükümlülüklerin yerine getirilmesi (m.5/2-ç: hukuki yükümlülük).",
              "Hesap ve bilgi güvenliğinin sağlanması, kötüye kullanımın ve saldırıların önlenmesi, işlem kayıtlarının tutulması (m.5/2-f: meşru menfaat; 5651 sayılı Kanun).",
              "Doğrulama kodları, hizmet bildirimleri ve destek taleplerine yanıt verilmesi (m.5/2-c).",
            ],
          },
        ],
      },
      {
        baslik: "4. Kişisel Verilerin Aktarıldığı Taraflar",
        icerik: [
          "Kişisel verileriniz yalnızca yukarıdaki amaçlarla ve gerekli olduğu ölçüde aşağıdaki hizmet sağlayıcılara aktarılır:",
          {
            maddeler: [
              "PayTR Ödeme ve Elektronik Para Kuruluşu A.Ş. — ödeme işlemleri (Türkiye).",
              "Supabase Inc. — veritabanı ve kimlik doğrulama altyapısı (sunucular Avrupa Birliği, İrlanda).",
              "Cloudflare Inc. — içerik dağıtımı, saldırı koruması ve şifreli yedek depolama (Avrupa Birliği ve küresel ağ).",
              "Sunucu barındırma hizmet sağlayıcısı — uygulama sunucusu.",
              "Resend — e-posta gönderimi; NetGSM — SMS ile doğrulama kodu gönderimi.",
              "e-Fatura/e-Arşiv entegratörleri (İşNet, Nilvera vb.) — yalnızca kullanıcı e-belge göndermeyi seçtiğinde.",
              "Anthropic PBC — yalnızca kullanıcı yapay zekâ ile fiş/fatura okuma özelliğini kullandığında, yüklenen belge görüntüsünün okunması için (ABD).",
              "Yetkili kamu kurum ve kuruluşları — kanunen talep edilmesi hâlinde.",
            ],
          },
          "Yurt dışında bulunan hizmet sağlayıcılara aktarım, KVKK'nın 9. maddesinde öngörülen şartlara uygun olarak gerçekleştirilir.",
        ],
      },
      {
        baslik: "5. Toplama Yöntemi",
        icerik: ["Kişisel verileriniz; internet sitesi ve uygulama üzerindeki kayıt, ödeme ve iletişim formları, destek talepleri ve hizmetin kullanımı sırasında elektronik ortamda toplanır."],
      },
      {
        baslik: "6. Saklama Süresi",
        icerik: [
          "Kişisel verileriniz hizmet ilişkisi süresince ve ilgili mevzuatta öngörülen süreler boyunca (örneğin fatura ve ödeme kayıtları için vergi mevzuatındaki süreler) saklanır; sistem işlem günlükleri 1 yıl tutulur. Süresi dolan veriler silinir, yok edilir ya da anonim hâle getirilir.",
        ],
      },
      {
        baslik: "7. Haklarınız",
        icerik: [
          "KVKK'nın 11. maddesi uyarınca; kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, aktarıldığı üçüncü kişileri bilme, eksik/yanlış işlenmişse düzeltilmesini, şartları oluştuğunda silinmesini veya yok edilmesini isteme, bu işlemlerin aktarılan üçüncü kişilere bildirilmesini isteme, otomatik sistemlerle analiz sonucu aleyhinize bir sonuç çıkmasına itiraz etme ve kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme haklarına sahipsiniz.",
          `Başvurularınızı ${SATICI.eposta} adresine, hesabınıza kayıtlı e-posta adresinizden ya da yazılı olarak ${SATICI.adres} adresine iletebilirsiniz. Başvurular en geç 30 gün içinde ücretsiz olarak sonuçlandırılır.`,
        ],
      },
    ],
  },
  {
    slug: "gizlilik-politikasi",
    baslik: "Gizlilik Politikası",
    ozet: "Verilerinizi nasıl koruduğumuz ve kullandığımız.",
    guncelleme: SOZLESME_SURUMU,
    bolumler: [
      {
        baslik: "Genel",
        icerik: [
          `Bu politika, ${SATICI.kisaAd} tarafından işletilen gelirler.net'in kişisel verileri ve hizmete girilen verileri nasıl koruduğunu açıklar. Kişisel verilerin işlenmesine ilişkin ayrıntılı bilgi KVKK Aydınlatma Metni'nde yer alır.`,
        ],
      },
      {
        baslik: "Verilerinizin Sahibi Sizsiniz",
        icerik: [
          "Hizmete girdiğiniz cari, fatura, stok ve diğer ticari kayıtlar size aittir. Bu verileri satmayız, reklam amacıyla kullanmayız ve hizmetin sunulması dışında bir amaçla üçüncü kişilerle paylaşmayız. Verilerinizi dilediğiniz zaman Excel/PDF olarak dışa aktarabilirsiniz.",
        ],
      },
      {
        baslik: "Güvenlik Önlemleri",
        icerik: [
          {
            maddeler: [
              "Tüm bağlantılar 256-bit SSL/TLS ile şifrelenir; site Cloudflare saldırı koruması arkasında çalışır.",
              "Şifreler geri döndürülemez biçimde (özetlenerek) saklanır; oturum çerezleri imzalıdır.",
              "Veriler her gün şifrelenerek yedeklenir; yedekler ayrı bir konumda saklanır ve düzenli olarak geri yükleme testinden geçirilir.",
              "Ödeme sırasında kart bilgileri yalnızca PayTR'nin güvenli sayfasında girilir; gelirler.net kart bilgisi görmez ve saklamaz.",
              "Sunuculara erişim yalnızca yetkili personelle ve anahtar tabanlı kimlik doğrulamayla sınırlıdır.",
            ],
          },
        ],
      },
      {
        baslik: "Çerezler",
        icerik: ["gelirler.net yalnızca oturum ve güvenlik için zorunlu çerezler kullanır; reklam ya da takip çerezi kullanılmaz. Ayrıntılar Çerez Politikası'nda yer alır."],
      },
      {
        baslik: "İletişim",
        icerik: [`Gizlilikle ilgili sorularınız için ${SATICI.eposta} adresine yazabilir ya da ${SATICI.telefon} numarasından bize ulaşabilirsiniz.`],
      },
    ],
  },
  {
    slug: "cerez-politikasi",
    baslik: "Çerez Politikası",
    ozet: "Sitede kullanılan çerezler.",
    guncelleme: SOZLESME_SURUMU,
    bolumler: [
      {
        baslik: "Kullandığımız Çerezler",
        icerik: [
          "gelirler.net yalnızca hizmetin çalışması ve hesabınızın güvenliği için zorunlu olan birinci taraf çerezleri kullanır. Analiz, reklam ya da sosyal medya takip çerezi kullanılmaz; bu nedenle ayrıca onay istenmez.",
          {
            maddeler: [
              "Oturum çerezleri (gn_user, gn_role ve kimlik doğrulama çerezleri): giriş yapmış olduğunuzu ve hangi panele eriştiğinizi tanır; çıkış yaptığınızda silinir.",
              "Lisans ve deneme çerezleri (gn_license_until, gn_trial_start): lisans/deneme sürenizin panelde doğru gösterilmesini sağlar.",
              "Kayıt çerezleri (gn_pending_kayit): kayıt sırasında doğrulama adımının tamamlanması için kısa süreli kullanılır.",
              "Güvenlik çerezleri: Cloudflare tarafından saldırı ve bot koruması için kullanılabilir.",
            ],
          },
          "Ayrıca listelerde seçtiğiniz satır sayısı gibi küçük tercihler, yalnızca tarayıcınızda (yerel depolama) tutulur ve sunucuya gönderilmez.",
        ],
      },
      {
        baslik: "Çerezleri Yönetme",
        icerik: ["Tarayıcı ayarlarınızdan çerezleri silebilir ya da engelleyebilirsiniz; ancak zorunlu çerezler engellendiğinde panele giriş yapılamaz."],
      },
    ],
  },
  {
    slug: "kullanim-sartlari",
    baslik: "Kullanım Şartları",
    ozet: "gelirler.net hizmetini kullanma koşulları.",
    guncelleme: SOZLESME_SURUMU,
    bolumler: [
      {
        baslik: "1. Taraflar ve Kabul",
        icerik: [`gelirler.net, ${SATICI.unvan} tarafından işletilir. Hesap oluşturarak ya da hizmeti kullanarak bu şartları kabul etmiş sayılırsınız.`],
      },
      { baslik: "2. Hizmet", icerik: [HIZMET_TANIMI, "Yeni hesaplara 7 günlük ücretsiz deneme süresi tanınır; deneme sonunda hizmete devam etmek için lisans satın alınması gerekir."] },
      {
        baslik: "3. Hesap ve Güvenlik",
        icerik: [
          {
            maddeler: [
              "Kayıt sırasında doğru ve güncel bilgi vermeniz gerekir; bilgilerinizi panelden güncel tutmak sizin sorumluluğunuzdadır.",
              "Şifrenizin gizliliğinden ve hesabınızla yapılan işlemlerden siz sorumlusunuz; yetkisiz kullanımı fark ederseniz derhâl bize bildirin.",
            ],
          },
        ],
      },
      {
        baslik: "4. Kullanım Kuralları",
        icerik: [
          "Hizmeti; yürürlükteki mevzuata aykırı işlemler, sahte ya da yanıltıcı belge düzenlenmesi, başkalarının haklarının ihlali, sisteme yetkisiz erişim denemesi, aşırı yük oluşturma ya da hizmetin tersine mühendisliği amacıyla kullanamazsınız. Bu kurallara aykırılık hâlinde hesap askıya alınabilir.",
        ],
      },
      {
        baslik: "5. Verileriniz ve Sorumluluk",
        icerik: [
          "Hizmete girdiğiniz kayıtların doğruluğu ve bunlara dayanarak yapılan beyan, bildirim ve ödemeler sizin sorumluluğunuzdadır. gelirler.net bir yazılım aracıdır; mali müşavirlik ya da hukuki danışmanlık hizmeti yerine geçmez.",
          "Şirket, hizmeti makul özen ve süreklilikle sunar ve verileri günlük yedekler; ancak mücbir sebepler, üçüncü taraf altyapı kesintileri ya da kullanıcı hatasından doğan dolaylı zararlardan, kanunun izin verdiği ölçüde sorumlu değildir.",
        ],
      },
      {
        baslik: "6. Ücretler",
        icerik: ["Lisans bedelleri ve ödeme koşulları fiyatlandırma sayfasında, Ön Bilgilendirme Formu'nda ve Mesafeli Satış Sözleşmesi'nde; iptal ve iade koşulları İptal ve İade Koşulları sayfasında yer alır."],
      },
      {
        baslik: "7. Değişiklikler",
        icerik: ["Şirket bu şartları güncelleyebilir; önemli değişiklikler yürürlüğe girmeden önce e-posta ya da panel üzerinden duyurulur."],
      },
      {
        baslik: "8. Uygulanacak Hukuk",
        icerik: ["Bu şartlar Türkiye Cumhuriyeti hukukuna tabidir. Tüketici işlemlerinde tüketici mevzuatındaki yetki kuralları, diğer durumlarda Trabzon Mahkemeleri ve İcra Daireleri yetkilidir."],
      },
    ],
  },
];

export function yasalMetin(slug: string): YasalMetin | undefined {
  return YASAL_METINLER.find((m) => m.slug === slug);
}
