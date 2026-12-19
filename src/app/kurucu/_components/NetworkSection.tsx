"use client";

import { useState } from "react";
import { Check, UserPlus, X } from "lucide-react";
import { TabbedTablePage } from "@/components/panel/TabbedTablePage";
import { useKurucuStore } from "@/lib/kurucu-store";
import { HesapYonetimModal, type HesapSekmesi } from "./hesap/HesapYonetimModal";
import { HesapIslemleri } from "./hesap/HesapIslemleri";
import { YeniHesapModal } from "./hesap/YeniHesapModal";
import { tarihGoster, telefonGoster } from "./hesap/hesap-ortak";

export function NetworkSection({ activeSlug }: { activeSlug?: string }) {
  const store = useKurucuStore();
  const [acik, setAcik] = useState<{ email: string; sekme: HesapSekmesi } | null>(null);
  const [yeni, setYeni] = useState(false);
  const gercek = store?.gercekVeri ?? false;
  const pendingApprovals = store?.pendingApprovals ?? [];
  const activeAdvisors = store?.activeAdvisors ?? [];
  const ac = (email: string, sekme: HesapSekmesi) => setAcik({ email, sekme });

  const danismanlar = (store?.hesaplar ?? []).filter((h) => h.rol === "smmm" && h.durum !== "onay_bekliyor");
  const bekleyenler = (store?.hesaplar ?? []).filter((h) => h.durum === "onay_bekliyor");

  return (
    <>
      <TabbedTablePage
        title="SMMM / YMM Ağı"
        subtitle="Ekosisteme katılan danışmanları onayla ve yönet"
        basePath="/kurucu/smmm-ymm-agi"
        activeSlug={activeSlug}
        headerActions={
          gercek ? (
            <button type="button" onClick={() => setYeni(true)} className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1B3696]">
              <UserPlus size={14} /> Danışman Ekle
            </button>
          ) : null
        }
        tabs={[
          {
            slug: "onay-bekleyenler",
            label: "Onay Bekleyenler",
            badge: pendingApprovals.length ? String(pendingApprovals.length) : undefined,
            columns: gercek
              ? [
                  { key: "name", label: "Ad Soyad / Unvan" },
                  { key: "role", label: "Tür" },
                  { key: "email", label: "E-posta" },
                  { key: "telefon", label: "Telefon" },
                  { key: "submitted", label: "Başvuru Tarihi" },
                ]
              : [
                  { key: "name", label: "Ad Soyad" },
                  { key: "role", label: "Unvan" },
                  { key: "office", label: "Ofis / Firma" },
                  { key: "submitted", label: "Başvuru Tarihi" },
                ],
            rows: gercek
              ? bekleyenler.map((h) => ({
                  name: h.adSoyadUnvan,
                  role: h.rol === "smmm" ? (h.meslek ?? "SMMM") : "Mükellef",
                  email: h.email,
                  telefon: telefonGoster(h.telefon),
                  submitted: tarihGoster(h.createdAt),
                }))
              : pendingApprovals,
            rowKey: (row) => row.email || row.name,
            onRowClick: gercek ? (row) => ac(row.email, "genel") : undefined,
            emptyMessage: "Onay bekleyen başvuru yok.",
            renderRowActions: (row) =>
              gercek ? (
                <HesapIslemleri email={row.email} durum="onay_bekliyor" onAc={ac} />
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => store?.approveAdvisor(row.name)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#A7F3D0] bg-success-bg text-success-text transition-colors hover:bg-success hover:text-white"
                    aria-label={`${row.name} onayla`}
                    title="Onayla"
                  >
                    <Check size={14} strokeWidth={2.6} />
                  </button>
                  <button
                    type="button"
                    onClick={() => store?.rejectAdvisor(row.name)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#FECACA] bg-destructive-bg text-destructive-text transition-colors hover:bg-destructive hover:text-white"
                    aria-label={`${row.name} reddet`}
                    title="Reddet"
                  >
                    <X size={14} strokeWidth={2.6} />
                  </button>
                </>
              ),
          },
          {
            slug: "aktif-danismanlar",
            label: "Aktif Danışmanlar",
            searchable: true,
            searchPlaceholder: "Danışman, e-posta veya telefon ara...",
            columns: gercek
              ? [
                  { key: "name", label: "Ad Soyad / Ofis" },
                  { key: "meslek", label: "Unvan" },
                  { key: "email", label: "E-posta" },
                  { key: "telefon", label: "Telefon" },
                  { key: "plan", label: "Plan" },
                  { key: "since", label: "Katılım Tarihi" },
                  { key: "Durum", label: "Durum" },
                ]
              : [
                  { key: "name", label: "Ad Soyad" },
                  { key: "office", label: "Ofis / Firma" },
                  { key: "clients", label: "Mükellef Sayısı" },
                  { key: "since", label: "Katılım Tarihi" },
                ],
            rows: gercek
              ? danismanlar.map((h) => ({
                  name: h.adSoyadUnvan,
                  meslek: h.meslek ?? "SMMM",
                  email: h.email,
                  telefon: telefonGoster(h.telefon),
                  plan: h.plan ?? "Deneme",
                  since: tarihGoster(h.createdAt),
                  Durum: h.durum === "pasif" ? "Pasif" : "Aktif",
                  __durum: h.durum,
                }))
              : activeAdvisors.map((a) => ({ ...a, clients: String(a.clients) })),
            rowKey: (row) => row.email || row.name,
            onRowClick: gercek ? (row) => ac(row.email, "genel") : undefined,
            emptyMessage: "Kayıtlı danışman yok.",
            renderRowActions: gercek ? (row) => <HesapIslemleri email={row.email} durum={row.__durum} onAc={ac} /> : undefined,
          },
        ]}
      />
      {acik ? <HesapYonetimModal key={acik.email} email={acik.email} sekme={acik.sekme} onClose={() => setAcik(null)} /> : null}
      {yeni ? <YeniHesapModal tur="smmm" onClose={() => setYeni(false)} /> : null}
    </>
  );
}
