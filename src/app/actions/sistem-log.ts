"use server";

import { istemciIpBul } from "@/lib/istemci-ip";

import { headers } from "next/headers";
import { getSession } from "@/lib/auth";
import { sistemLoglariniOku, sistemLoguYaz, type SistemLogGirdisi, type SistemLogKaydi } from "@/lib/sistem-log-store";

async function istemciIp(): Promise<string | null> {
  const h = await headers();
  return istemciIpBul(h);
}

const PANELLER = new Set(["mukellef", "smmm"]);

/** Panelde yapılan işlemleri günlüğe yazar (istemci toplu gönderir). */
export async function sistemLoguGonder(girdiler: SistemLogGirdisi[]): Promise<void> {
  const session = await getSession();
  if (!session || session.isKurucu || !PANELLER.has(session.role)) return;
  if (!Array.isArray(girdiler)) return;
  const temiz = girdiler
    .filter((g) => g && typeof g.modul === "string" && typeof g.islem === "string")
    .slice(0, 50);
  await sistemLoguYaz(
    { email: session.email, panel: session.role, kullaniciAdi: session.name, kullaniciTipi: "Yönetici", ip: await istemciIp() },
    temiz,
  );
}

export async function sistemLoglariniGetir(): Promise<SistemLogKaydi[]> {
  const session = await getSession();
  if (!session || session.isKurucu || !PANELLER.has(session.role)) return [];
  return sistemLoglariniOku(session.email, session.role);
}
