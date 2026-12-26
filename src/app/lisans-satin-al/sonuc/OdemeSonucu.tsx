"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { paytrSiparisDurumu } from "@/app/actions/paytr";

const AZAMI_DENEME = 40; // ~80 sn

/**
 * PayTR ödeme sonrası dönüş sayfası. PayTR bu sayfayı ödeme iFrame'inin içinde
 * açar; sayfa önce üst pencereye geçer, sonra siparişin PayTR bildirimiyle
 * onaylanmasını bekler (lisans yalnızca doğrulanmış bildirimle tanımlanır).
 */
export function OdemeSonucu({ merchantOid, ilkDurum }: { merchantOid: string; ilkDurum: "ok" | "hata" }) {
  const [durum, setDurum] = useState<"bekliyor" | "odendi" | "basarisiz" | "yok" | "zaman">("bekliyor");
  const [rol, setRol] = useState("");
  const [hata, setHata] = useState("");
  const [test, setTest] = useState(false);
  useEffect(() => {
    // PayTR iFrame'i içinde açıldıysak üst pencereye geç; sorgulamayı orada yap
    if (window.top && window.top !== window.self) {
      window.top.location.href = window.location.href;
      return;
    }
    let deneme = 0;
    let iptal = false;
    let zamanlayici: ReturnType<typeof setTimeout>;
    const sor = async () => {
      deneme++;
      const s = await paytrSiparisDurumu(merchantOid).catch(() => null);
      if (iptal) return;
      if (s?.rol) setRol(s.rol);
      if (s?.test) setTest(true);
      if (s?.durum === "odendi" || s?.durum === "basarisiz" || s?.durum === "yok") {
        setDurum(s.durum);
        if (s.hata) setHata(s.hata);
        return;
      }
      // PayTR başarısız dönüş adresine yönlendirdiyse ve bildirim gelmediyse kısa bekleyip sonuç göster
      if (deneme >= (ilkDurum === "hata" ? 5 : AZAMI_DENEME)) {
        setDurum(ilkDurum === "hata" ? "basarisiz" : "zaman");
        return;
      }
      zamanlayici = setTimeout(sor, 2000);
    };
    void sor();
    return () => {
      iptal = true;
      clearTimeout(zamanlayici);
    };
  }, [merchantOid, ilkDurum]);

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
      {durum === "bekliyor" ? (
        <>
          <Loader2 size={36} className="animate-spin text-primary" />
          <h1 className="text-lg font-bold">Ödemeniz onaylanıyor…</h1>
          <p className="text-sm text-muted-text">PayTR’den onay bekleniyor, bu birkaç saniye sürebilir. Lütfen sayfayı kapatmayın.</p>
        </>
      ) : durum === "odendi" ? (
        <>
          <CheckCircle2 size={40} className="text-success" />
          <h1 className="text-lg font-bold">{test ? "Test ödemesi başarılı" : "Ödeme alındı, lisansınız tanımlandı"}</h1>
          <p className="text-sm text-muted-text">
            {test
              ? "PayTR test modunda gerçek çekim yapılmaz; bu yüzden lisans süreniz değiştirilmedi. Entegrasyon çalışıyor."
              : "Teşekkür ederiz. Faturanız e-posta adresinize iletilecektir."}
          </p>
          <Link href={`/${rol || "mukellef"}?lisans=aktif`} className="mt-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1B3696]">
            Panele git
          </Link>
        </>
      ) : durum === "zaman" ? (
        <>
          <Loader2 size={36} className="text-muted-text" />
          <h1 className="text-lg font-bold">Onay biraz gecikti</h1>
          <p className="text-sm text-muted-text">
            Ödemeniz başarılıysa lisansınız birkaç dakika içinde otomatik tanımlanır. Kartınızdan çekim yapıldığı halde lisans görünmezse destek@gelirler.net
            adresine yazın.
          </p>
          <Link href={`/${rol || "mukellef"}`} className="mt-2 text-sm font-semibold text-primary hover:underline">Panele dön</Link>
        </>
      ) : (
        <>
          <XCircle size={40} className="text-destructive" />
          <h1 className="text-lg font-bold">{durum === "yok" ? "Sipariş bulunamadı" : "Ödeme tamamlanamadı"}</h1>
          <p className="text-sm text-muted-text">{hata || "Kartınızdan çekim yapılmadı. Bilgilerinizi kontrol edip tekrar deneyebilirsiniz."}</p>
          <Link href="/lisans-satin-al" className="mt-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1B3696]">
            Tekrar dene
          </Link>
        </>
      )}
    </div>
  );
}
