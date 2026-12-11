# gelirler.net — Web Uygulaması

Next.js (App Router) + TypeScript + Tailwind CSS v4 + Supabase (hazır, henüz
bağlanmadı) ile kodlanan gelirler.net web uygulaması.

Bu, projenin **1. fazı**: Kurucu Paneli (CRM) ve SMMM Paneli tam olarak
kodlandı, tüm menü/alt modül gezinmesi çalışıyor, veriler şimdilik mock
(örnek) veri. Diğer sektörel paneller (YMM, Kuyumcu, Dövizci, Doktor, Avukat,
Hal, Oto Kiralama, Turizm Acentesi, Oto Tamir) — [tasarım artifact'ında](https://claude.ai/artifact/FBKFCtJpu99GBspMYpvJBB)
zaten tasarlandı — sırada kodlanacak.

## Kurulum ve çalıştırma (VS Code'da)

1. Bu klasörü VS Code'da aç: `Documents/gelirler-net`
2. Terminali aç (Ctrl+`) ve bağımlılıkları kur:

   ```bash
   npm install
   ```

3. Geliştirme sunucusunu başlat:

   ```bash
   npm run dev
   ```

4. Tarayıcıda [http://localhost:3000](http://localhost:3000) adresini aç.

Giriş ekranında (`/giris`) herhangi bir e-posta ile devam edebilirsin —
bu aşamada gerçek şifre kontrolü yok (mock/dev giriş). Ardından rol
seçim ekranından **Kurucu Paneli** veya **SMMM Paneli**'ni seç.

## Proje yapısı

```
src/
  app/
    page.tsx                 → Açılış sayfası (landing)
    giris/                   → Giriş ekranı (mock auth)
    rol-secimi/               → Rol seçim ekranı
    kurucu/                   → Kurucu Paneli (layout + tüm alt sayfalar)
    smmm/                     → SMMM Paneli (layout + tüm alt sayfalar)
    actions/auth.ts           → Server action'lar (login/selectRole/logout)
    middleware.ts (src/)       → Rota koruması (giriş yapılmamışsa yönlendirme)
  components/
    panel/                    → Sidebar, Header, PanelShell, KpiCard, ...
    ui/                       → Badge, Card, Table, Tabs, Charts
  lib/
    nav-config.tsx            → Kurucu ve SMMM panellerinin menü/route yapısı
    mock-data.ts               → Örnek veriler
    module-content.tsx         → SMMM alt modülleri için jenerik tablo içerikleri
    auth.ts                    → Mock/dev oturum yönetimi (cookie tabanlı)
    supabase/                  → Supabase client (henüz bağlı değil, bkz. aşağı)
```

## Sonraki adımlar

- **Supabase bağlantısı**: `.env.local.example` dosyasını `.env.local` olarak
  kopyala, Supabase projenin URL ve anon key değerlerini gir. `src/lib/auth.ts`
  ve `src/app/actions/auth.ts` içindeki mock giriş mantığı gerçek Supabase
  Auth ile değiştirilecek; `src/lib/supabase/client.ts` ve `server.ts` bu geçiş
  için hazır.
- **Resmi entegrasyonlar**: SGK e-Bildirge, GİB e-Beyanname, e-Fatura/e-Arşiv,
  e-Tebligat ve e-Defter şu an mock veriyle çalışıyor
  (bkz. `src/lib/module-content.tsx` ve SMMM → Ayarlar → Entegrasyon Ayarları
  ekranı). API kimlik bilgileri ve e-imza sertifikaları hazır olduğunda bu
  modüller gerçek servislere bağlanacak.
- **Diğer sektörel paneller**: Rol seçim ekranında "Yakında" etiketiyle
  görünüyorlar; Kurucu ve SMMM panelleri onaylandıktan sonra aynı desenle
  (nav-config + mock-data + sayfa bileşenleri) kodlanacaklar.

## Canlıya alma

Her şey tamamlanıp onaylandığında Vercel üzerinden (veya tercih ettiğin başka
bir Node.js hosting'i üzerinden) deploy edilecek — bu adım henüz yapılmadı.
