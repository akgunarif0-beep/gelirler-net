import { bildirimDogrula, HATA_KODLARI } from "@/lib/paytr";
import { paytrYapilandirmasi } from "@/lib/paytr-ayar";
import { bildirimGeldi, siparisGetir, siparisSonuclandir } from "@/lib/paytr-store";
import { odemeyiOnayla } from "@/lib/paytr-onay";

/**
 * PayTR "Bildirim URL" (iFrame API 2. adım) — PayTR Mağaza Paneli > Destek & Kurulum > Ayarlar > Bildirim URL
 * alanına https://gelirler.net/api/odeme/paytr/bildirim yazılır. PayTR buraya yalnızca POST eder; oturum gerektirmez,
 * güvenlik hash doğrulamasıyla sağlanır. Yanıt gövdesi yalnızca "OK" olmalıdır, aksi halde PayTR tekrar dener.
 */
export const dynamic = "force-dynamic";

const ok = () => new Response("OK", { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8" } });

/** Tarayıcıdan açıldığında adresin çalıştığını gösterir (PayTR GET kullanmaz). */
export async function GET() {
  const y = await paytrYapilandirmasi();
  return new Response(
    y.hazir
      ? "PayTR bildirim adresi çalışıyor. Bu adres yalnızca PayTR'nin ödeme bildirimlerini (POST) kabul eder."
      : "PayTR bildirim adresi hazır, ancak mağaza bilgileri henüz tanımlanmadı (Kurucu Paneli > Faturalama & Entegrasyon).",
    { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } },
  );
}

export async function POST(req: Request) {
  const y = await paytrYapilandirmasi();
  if (!y.hazir) return new Response("PAYTR not configured", { status: 503 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("bad request", { status: 400 });
  const al = (k: string) => String(form.get(k) ?? "");
  const b = {
    merchant_oid: al("merchant_oid"),
    status: al("status"),
    total_amount: al("total_amount"),
    hash: al("hash"),
    failed_reason_code: al("failed_reason_code"),
    failed_reason_msg: al("failed_reason_msg"),
    payment_type: al("payment_type"),
  };
  if (!bildirimDogrula(b, y.kimlik)) {
    console.error("[paytr] bildirim hash doğrulanamadı", b.merchant_oid);
    return new Response("PAYTR notification failed: bad hash", { status: 400 });
  }

  const siparis = await siparisGetir(b.merchant_oid);
  // Bilinmeyen sipariş: PayTR'nin tekrar tekrar denememesi için yine OK
  if (!siparis) {
    console.error("[paytr] bilinmeyen sipariş", b.merchant_oid);
    return ok();
  }
  await bildirimGeldi(b.merchant_oid).catch(() => undefined);
  // Aynı ödeme için tekrar gelen bildirim: yalnızca ilki işlenir
  if (siparis.durum !== "bekliyor") return ok();

  if (b.status !== "success") {
    const aciklama = b.failed_reason_msg || HATA_KODLARI[b.failed_reason_code] || "Ödeme başarısız";
    await siparisSonuclandir(b.merchant_oid, { durum: "basarisiz", hata: aciklama.slice(0, 300), hataKodu: b.failed_reason_code || undefined });
    return ok();
  }

  await odemeyiOnayla(siparis, (Number(b.total_amount) || 0) / 100, b.payment_type || "card", "bildirim");
  return ok();
}
