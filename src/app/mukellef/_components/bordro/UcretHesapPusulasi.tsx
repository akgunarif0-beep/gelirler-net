"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Printer } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { downloadStub } from "@/lib/utils";
import { BORDRO_DONEMLERI, hesaplaBordro, personelBrutUcret, seedBordroPersonelListesi } from "./bordro-utils";
import { PusulaDetay } from "./BordrolarListesi";

export function UcretHesapPusulasi() {
  const store = useMukellefStore();
  const demo = store?.demo ?? true;
  // Bordro, Personel > Personel Listesi'ndeki kayıtlarla çalışır.
  const personelSeed = useMemo(() => seedBordroPersonelListesi(), []);
  const personel = store?.getExtraRows("personel-listesi", personelSeed) ?? personelSeed;
  const [personelId, setPersonelId] = useState(personel[0]?.__rowId ?? "");
  const [donemKey, setDonemKey] = useState(BORDRO_DONEMLERI[BORDRO_DONEMLERI.length - 1].key);

  const secilenPersonel = personel.find((p) => p.__rowId === personelId) ?? personel[0];
  const donem = BORDRO_DONEMLERI.find((d) => d.key === donemKey) ?? BORDRO_DONEMLERI[0];

  const hesap = useMemo(
    () =>
      secilenPersonel
        ? hesaplaBordro(
            secilenPersonel.__rowId,
            secilenPersonel["Adı Soyadı"],
            donem.key,
            donem.label,
            demo && !(secilenPersonel as Record<string, string>)["Brüt Ücret"] ? undefined : personelBrutUcret(secilenPersonel),
          )
        : null,
    [secilenPersonel, donem, demo],
  );
  if (!secilenPersonel || !hesap) return <PersonelYok />;

  const yazdir = () => {
    downloadStub(
      `ucret-hesap-pusulasi-${hesap.personelId}-${hesap.donem}.pdf`,
      `Ücret Hesap Pusulası — ${hesap.adSoyad} — ${hesap.donemLabel}`,
      `Brüt Ücret: ₺${hesap.brutUcret.toLocaleString("tr-TR")}\nNet Ücret: ₺${hesap.netUcret.toLocaleString("tr-TR")}\n\nBu demo projede gerçek bir PDF oluşturulmaz; indirilen dosya yer tutucu bir metin dosyasıdır.`,
    );
    store?.pushToast("Pusula indirildi (demo PDF yer tutucusu).", "success");
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Personel</span>
          <select
            value={personelId}
            onChange={(e) => setPersonelId(e.target.value)}
            className="min-w-[220px] rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          >
            {personel.map((p) => (
              <option key={p.__rowId} value={p.__rowId}>
                {p["Adı Soyadı"]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Dönem</span>
          <select
            value={donemKey}
            onChange={(e) => setDonemKey(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          >
            {BORDRO_DONEMLERI.map((d) => (
              <option key={d.key} value={d.key}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={yazdir}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <Printer size={14} />
          Yazdır / PDF (demo)
        </button>
      </Card>

      <Card className="max-w-lg">
        <h3 className="mb-3 text-sm font-bold text-foreground">Ücret Hesap Pusulası — {hesap.adSoyad}</h3>
        <PusulaDetay hesap={hesap} />
      </Card>
    </div>
  );
}

function PersonelYok() {
  return (
    <Card className="flex flex-col items-center gap-3 py-10 text-center">
      <p className="text-sm font-semibold text-foreground">Henüz personel kaydı yok</p>
      <p className="max-w-md text-xs text-muted-text">
        Bordro ve ücret hesap pusulası, Personel &gt; Personel Listesi&apos;ndeki kayıtlardan ve personel kartına
        girilen brüt ücretten hesaplanır.
      </p>
      <Link
        href="/mukellef/personel/personel-ekle"
        className="rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
      >
        Personel Ekle
      </Link>
    </Card>
  );
}
