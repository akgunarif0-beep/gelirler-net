"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Receipt } from "lucide-react";
import { Card, PageHeading } from "@/components/ui/Card";
import { KrediKartiOdemeModal } from "@/components/ui/KrediKartiOdemeModal";
import { useMukellefStore } from "@/lib/mukellef-store";
import { useMarketCatalog, type KontorTier } from "@/lib/market-catalog";

const EBELGE_KONTOR_PRODUCT_ID = "efatura-kontor";

function formatTl(n: number) {
  return `₺${n.toLocaleString("tr-TR")}`;
}

/**
 * Dedicated "e-Belge Kontör Satın Al" page — reached by clicking the
 * "E-belge kalan kontör" badge in the header. Shows only the e-Belge
 * Kontör product (not SMS kontör or any other Market item), reads its
 * tiers/prices from the same shared Market catalog Kurucu manages under
 * Kurucu → Market Yönetimi, and — once a (mock) card payment is completed
 * — credits the same kontör balance the Market tab's "Kontör Paketleri"
 * section and the header badge both read from.
 */
export function EBelgeKontorPage() {
  const store = useMukellefStore();
  const { products } = useMarketCatalog();
  const [buyTier, setBuyTier] = useState<KontorTier | null>(null);

  const product = products.find((p) => p.id === EBELGE_KONTOR_PRODUCT_ID);
  const kalan = store?.getKontorBalance(EBELGE_KONTOR_PRODUCT_ID) ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/mukellef/ayarlar/market"
        className="flex w-fit items-center gap-1.5 text-xs font-semibold text-muted-text transition-colors hover:text-primary"
      >
        <ArrowLeft size={13} />
        Market&apos;e dön
      </Link>

      <PageHeading
        title="e-Belge Kontör Satın Al"
        subtitle="e-Fatura, e-Arşiv ve e-İrsaliye gönderimi için kullanılan kontör bakiyenizi buradan yükleyebilirsiniz."
      />

      <Card className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-primary">
            <Receipt size={20} />
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-muted-text">Kalan Bakiye</span>
            <span className="text-2xl font-bold text-foreground">
              {kalan.toLocaleString("tr-TR")} <span className="text-sm font-semibold text-muted-text">kontör</span>
            </span>
          </div>
        </div>
      </Card>

      {product ? (
        <Card className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-bold text-foreground">{product.name}</h3>
            <p className="text-xs text-muted-text">{product.description}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {(product.tiers ?? []).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setBuyTier(t)}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-4 text-center transition-colors hover:border-primary hover:bg-[#EFF6FF]"
              >
                <span className="text-base font-bold text-foreground">
                  {t.miktar.toLocaleString("tr-TR")} {product.unit}
                </span>
                <span className="text-sm font-semibold text-primary">{formatTl(t.fiyat)}</span>
                <span className="mt-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white">
                  Satın Al
                </span>
              </button>
            ))}
          </div>
        </Card>
      ) : (
        <Card>
          <p className="text-sm text-muted-text">e-Belge Kontör ürünü şu anda Market&apos;te tanımlı değil.</p>
        </Card>
      )}

      {buyTier && product ? (
        <KrediKartiOdemeModal
          title={`${buyTier.miktar.toLocaleString("tr-TR")} ${product.unit ?? "kontör"} Satın Al`}
          summaryLabel={`${buyTier.miktar.toLocaleString("tr-TR")} ${product.unit ?? "kontör"} — ${product.name}`}
          amountLabel={formatTl(buyTier.fiyat)}
          onClose={() => setBuyTier(null)}
          onSuccess={() => {
            store?.addKontorBalance(EBELGE_KONTOR_PRODUCT_ID, buyTier.miktar, product.name);
            setBuyTier(null);
          }}
        />
      ) : null}
    </div>
  );
}
