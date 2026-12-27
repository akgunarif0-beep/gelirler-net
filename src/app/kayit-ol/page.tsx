import Link from "next/link";
import { KayitForm } from "./_components/KayitForm";

const ERROR_MESSAGES: Record<string, string> = {
  "eksik-bilgi": "Lütfen tüm alanları doldur.",
  kosullar: "Devam etmek için Kullanım Şartları'nı kabul edip KVKK Aydınlatma Metni'ni okuduğunu onaylamalısın.",
  "gecersiz-vkn": "VKN / TCKN 11 haneli rakamlardan oluşmalı.",
  "sifre-uyusmuyor": "Girdiğin şifreler birbiriyle uyuşmuyor.",
  "sifre-kisa": "Şifre en az 8 karakter olmalı.",
  "rol-secilmedi": "Lütfen devam etmeden önce bir panel seç.",
  "gecersiz-email": "Lütfen geçerli bir e-posta adresi gir.",
  "gecersiz-telefon": "Lütfen geçerli bir cep telefonu numarası gir (ör. 0532 123 45 67).",
  "hesap-olusturulamadi": "Hesabın oluşturulamadı, lütfen tekrar dene.",
  "sunucu-yapilandirilmadi": "Kayıt şu anda alınamıyor — lütfen daha sonra tekrar dene.",
  "gonderilemedi": "Doğrulama kodu gönderilemedi. Lütfen bilgilerini kontrol edip tekrar dene.",
  "cok-fazla-istek": "Çok fazla deneme yapıldı. Lütfen bir süre sonra tekrar dene.",
  "cok-fazla-deneme": "Çok fazla yanlış kod girildi; güvenliğin için kayıt iptal edildi. Lütfen baştan başla.",
  "sure-doldu": "Kayıt oturumunun süresi doldu. Lütfen baştan başla.",
};

export default async function KayitOlPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="flex flex-1 items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-7">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-base font-bold text-white">
            gn
          </div>
          <h1 className="text-lg font-bold text-foreground">Hesap Oluştur</h1>
          <p className="text-sm text-muted-text">
            7 gün ücretsiz deneyin — kredi kartı gerekmez.
          </p>
        </div>

        {error && ERROR_MESSAGES[error] ? (
          <p className="mb-4 rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">
            {ERROR_MESSAGES[error]}
          </p>
        ) : null}

        <KayitForm />

        <p className="mt-5 text-center text-xs text-muted-text">
          Zaten hesabın var mı?{" "}
          <Link href="/giris" className="font-medium text-primary hover:underline">
            Giriş yap
          </Link>
        </p>
      </div>
    </div>
  );
}
