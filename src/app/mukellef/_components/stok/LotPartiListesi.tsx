"use client";

import { PackageSearch } from "lucide-react";
import { Card } from "@/components/ui/Card";

/**
 * Referans ekranda bu liste hep boş görünüyor (lot/parti takibi açılmış
 * hiçbir stok kartı olmadığından). Bu modülde stok kartları için lot/parti
 * takibi henüz eklenmediğinden, liste kasıtlı olarak salt-okunur ve boş
 * durumda tutuluyor — ileride "Lot Takibi" alanı stok kartına eklenirse
 * burası gerçek verilerle doldurulabilir.
 */
export function LotPartiListesi() {
  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col items-center gap-2 py-14 text-center">
        <PackageSearch size={28} className="text-muted-text" />
        <p className="text-sm font-medium text-muted-text">Lot / Parti Kaydı Bulunamadı.</p>
      </Card>
    </div>
  );
}
