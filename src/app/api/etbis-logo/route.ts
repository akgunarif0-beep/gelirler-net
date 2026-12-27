import { etbisGorsel } from "@/lib/etbis";

/** ETBİS QR kodlu logo (Kurucu Paneli'nden yüklenir). Adres ?v=<sürüm> ile değiştiği için uzun süre önbelleklenebilir. */
export async function GET() {
  const g = await etbisGorsel();
  if (!g) return new Response("Yok", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(Buffer.from(g.base64, "base64"), {
    headers: { "Content-Type": g.mime, "Cache-Control": "public, max-age=86400" },
  });
}
