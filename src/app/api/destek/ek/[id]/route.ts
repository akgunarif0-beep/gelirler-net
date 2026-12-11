import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getEk, imzaliEkLinki } from "@/lib/destek-store";

/**
 * Destek talebi ekini indirir / görüntüler. Dosyalar herkese kapalı depoda
 * durur: yalnızca talebin sahibi olan müşteri ya da Kurucu (yönetici) için
 * 60 saniyelik imzalı bir bağlantı üretilip oraya yönlendirilir.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Bulunamadı", { status: 404 });

  const session = await getSession();
  if (!session) return new NextResponse("Oturum gerekli", { status: 401 });

  const ek = await getEk(id);
  const yetkili = ek && (session.isKurucu || ek.musteriEmail === session.email.toLowerCase());
  if (!ek || !yetkili) return new NextResponse("Bulunamadı", { status: 404 });

  const url = await imzaliEkLinki(ek.storagePath, ek.dosyaAdi, ek.mime);
  if (!url) return new NextResponse("Dosya şu anda açılamıyor", { status: 502 });

  return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "no-store" } });
}
