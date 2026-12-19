"use client";

import { useMemo, useState } from "react";
import { Building2, Search } from "lucide-react";
import { Card, SectionLabel } from "@/components/ui/Card";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";
import { cn } from "@/lib/utils";
import { useKurucuStore } from "@/lib/kurucu-store";
import { kurucuKontor } from "@/app/actions/kurucu-hesap";
import { KontorKarti } from "./HesapYonetimModal";

/**
 * Gerçek mükellef hesaplarının e-Belge ve SMS kontör bakiyeleri: firma seçilip
 * artırılır, azaltılır ya da doğrudan yazılır. Bakiye müşterinin panel
 * verisine yazılır; başlıktaki "E-belge kalan kontör" anında güncellenir.
 */
export function KontorYonetimi() {
  const store = useKurucuStore();
  const hesaplar = useMemo(() => (store?.hesaplar ?? []).filter((h) => h.rol === "mukellef"), [store?.hesaplar]);
  const [secili, setSecili] = useState("");
  const [ara, setAra] = useState("");
  const [mesgul, setMesgul] = useState("");
  const aktif = hesaplar.find((h) => h.email === secili) ?? hesaplar[0];
  const liste = hesaplar
    .filter((h) => !ara.trim() || `${h.adSoyadUnvan} ${h.email}`.toLocaleLowerCase("tr-TR").includes(ara.trim().toLocaleLowerCase("tr-TR")))
    .sort((a, b) => a.kontor["efatura-kontor"] - b.kontor["efatura-kontor"]);

  const islem = async (urun: "efatura-kontor" | "sms-kontor", tur: "ekle" | "cikar" | "ayarla", miktar: number) => {
    if (!aktif || !store) return;
    setMesgul(urun);
    try {
      const s = await kurucuKontor(aktif.email, urun, tur, miktar);
      if (s.ok) {
        store.pushToast(`${aktif.adSoyadUnvan}: ${urun === "sms-kontor" ? "SMS" : "e-Belge"} kontörü ${s.eski.toLocaleString("tr-TR")} → ${s.yeni.toLocaleString("tr-TR")}`, "success");
        await store.hesaplariYenile();
      } else store.pushToast(s.hata, "destructive");
    } catch {
      store.pushToast("Sunucuya ulaşılamadı.", "destructive");
    } finally {
      setMesgul("");
    }
  };

  if (hesaplar.length === 0) {
    return (
      <Card className="flex items-center gap-3 text-sm text-muted-text">
        <Building2 size={16} /> Kontör tanımlanabilecek mükellef hesabı yok.
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <SectionLabel>E-BELGE / SMS KONTÖR YÖNETİMİ</SectionLabel>
        <span className="text-xs text-muted-text">Firma seçin; bakiyeyi artırın, azaltın ya da doğrudan yazın. Değişiklik müşterinin paneline anında yansır.</span>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-text" />
            <input value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Firma veya e-posta ara" className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary" />
          </div>
          <YatayKaydirma className="max-h-[320px] overflow-y-auto rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-muted-bg text-left text-xs font-semibold text-muted-text">
                <tr>
                  <th className="px-3 py-2">Firma</th>
                  <th className="px-3 py-2 text-right">e-Belge</th>
                  <th className="px-3 py-2 text-right">SMS</th>
                </tr>
              </thead>
              <tbody>
                {liste.map((h) => (
                  <tr
                    key={h.email}
                    onClick={() => setSecili(h.email)}
                    className={cn("cursor-pointer border-t border-border hover:bg-muted-bg/60", aktif?.email === h.email && "bg-[#EFF6FF]")}
                  >
                    <td className="px-3 py-2">
                      <span className="block max-w-[220px] truncate font-medium" title={h.adSoyadUnvan}>{h.adSoyadUnvan}</span>
                      <span className="block max-w-[220px] truncate text-[11px] text-muted-text">{h.email}</span>
                    </td>
                    <td className={cn("px-3 py-2 text-right tabular-nums", h.kontor["efatura-kontor"] < 20 && "font-semibold text-destructive-text")}>
                      {h.kontor["efatura-kontor"].toLocaleString("tr-TR")}
                    </td>
                    <td className={cn("px-3 py-2 text-right tabular-nums", h.kontor["sms-kontor"] < 20 && "font-semibold text-destructive-text")}>
                      {h.kontor["sms-kontor"].toLocaleString("tr-TR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </YatayKaydirma>
          <span className="text-[11px] text-muted-text">Bakiyesi en düşük olanlar üstte; 20’nin altı kırmızı.</span>
        </div>
        {aktif ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col">
              <span className="text-sm font-semibold">{aktif.adSoyadUnvan}</span>
              <span className="text-xs text-muted-text">{aktif.email}</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <KontorKarti key={`${aktif.email}-e`} baslik="e-Belge kalan kontör" bakiye={aktif.kontor["efatura-kontor"]} hizli={[100, 500, 1000, 2500]} mesgul={mesgul === "efatura-kontor"} onIslem={(t, m) => void islem("efatura-kontor", t, m)} />
              <KontorKarti key={`${aktif.email}-s`} baslik="SMS kontör" bakiye={aktif.kontor["sms-kontor"]} hizli={[100, 500, 1000, 2500]} mesgul={mesgul === "sms-kontor"} onIslem={(t, m) => void islem("sms-kontor", t, m)} />
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
