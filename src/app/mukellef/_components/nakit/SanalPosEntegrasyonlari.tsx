"use client";

import Link from "next/link";
import { useState } from "react";
import { CreditCard, ExternalLink, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass } from "../tanimlar/shared";

const ODEME_ARACI_OPTIONS = ["Kapalı (online tahsilat yok)", "(QNBpay) Online Tahsilat Modülü"];

export function SanalPosEntegrasyonlari() {
  const store = useMukellefStore();
  const [odemeAraci, setOdemeAraci] = useState(ODEME_ARACI_OPTIONS[1]);

  const kaydet = () => {
    store?.pushToast("Ödeme aracı ayarı kaydedildi.", "success");
  };

  const isQnbpayActive = odemeAraci === ODEME_ARACI_OPTIONS[1];

  return (
    <div className="flex flex-col gap-4 pb-4">
      <Card className="flex flex-col gap-3.5">
        <h3 className="text-sm font-bold text-foreground">Ödeme Araçları</h3>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Varsayılan Ödeme Aracı</span>
          <select value={odemeAraci} onChange={(e) => setOdemeAraci(e.target.value)} className={`${inputClass} max-w-md`}>
            {ODEME_ARACI_OPTIONS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>

        {isQnbpayActive ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted-bg px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
                <CreditCard size={16} />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-foreground">QNBpay</span>
                <span className="text-xs text-muted-text">Online Tahsilat Modülü</span>
              </div>
            </div>
            <span className="flex items-center gap-1 rounded-full bg-success-bg px-2.5 py-1 text-xs font-semibold text-success-text">
              <ShieldCheck size={12} />
              Aktif
            </span>
          </div>
        ) : null}

        <div>
          <button type="button" onClick={kaydet} className={primaryButtonClass}>
            Kaydet
          </button>
        </div>
      </Card>

      <Card className="flex flex-col gap-3.5">
        <h3 className="text-sm font-bold text-foreground">Banka POS&apos;ları</h3>
        <div className="flex items-start gap-2.5 rounded-xl border border-primary/20 bg-[#F5F8FF] px-4 py-3 text-xs text-muted-text">
          <span>
            Banka POS entegrasyonlarını etkinleştirmek için Market&apos;i ziyaret edin.{" "}
            <Link href="/mukellef/ayarlar/market" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
              Market&apos;e git
              <ExternalLink size={11} />
            </Link>
          </span>
        </div>
        <div className="flex flex-col items-center gap-1 px-5 py-8 text-center">
          <p className="text-sm text-muted-text">Tanımlı banka POS&apos;u yok.</p>
        </div>
      </Card>
    </div>
  );
}
