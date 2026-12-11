"use client";

import { useState } from "react";
import { Check, Plus, Trash2, Users2 } from "lucide-react";
import { PageHeading, Card } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { OfisEntegrasyonlariTab } from "./settings/OfisEntegrasyonlari";
import { useSmmmStore, BILDIRIM_TERCIHLERI_ETIKETLERI } from "@/lib/smmm-store";

export function SettingsSection({ activeSlug = "genel" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Ayarlar" subtitle="Genel ayarlar, bildirimler ve entegrasyonlar" />
      <SubNavTabs
        basePath="/smmm/ayarlar"
        items={[
          { slug: "genel", label: "Genel" },
          { slug: "bildirim-tercihleri", label: "Bildirim Tercihleri" },
          { slug: "entegrasyon-ayarlari", label: "Entegrasyon Ayarları" },
          { slug: "mukellef-gruplari", label: "Mükellef Grupları" },
        ]}
      />

      {activeSlug === "bildirim-tercihleri" ? (
        <BildirimTercihleriTab />
      ) : activeSlug === "entegrasyon-ayarlari" ? (
        <OfisEntegrasyonlariTab />
      ) : activeSlug === "mukellef-gruplari" ? (
        <MukellefGruplariTab />
      ) : (
        <GenelAyarlarTab />
      )}
    </div>
  );
}

function MukellefGruplariTab() {
  const store = useSmmmStore();
  const gruplar = store?.mukellefGruplari ?? [];
  const [yeniGrup, setYeniGrup] = useState("");

  const ekle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!yeniGrup.trim()) return;
    store?.addMukellefGrubu(yeniGrup);
    setYeniGrup("");
  };

  return (
    <Card className="flex max-w-xl flex-col gap-3.5">
      <p className="text-xs text-muted-text">
        Mükelleflerinizi etiketlemek için kullanabileceğiniz gruplar — örn. &quot;VIP Müşteriler&quot;,
        &quot;Kurumlar Vergisi Mükellefleri&quot;. Toplu gönderim ve raporlarda filtre olarak kullanılabilir.
      </p>
      <form onSubmit={ekle} className="flex items-center gap-2">
        <input
          value={yeniGrup}
          onChange={(e) => setYeniGrup(e.target.value)}
          placeholder="Yeni grup adı"
          className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
        />
        <button
          type="submit"
          disabled={!yeniGrup.trim()}
          className="flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B7A70] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={13} />
          Ekle
        </button>
      </form>
      <div className="flex flex-col gap-2">
        {gruplar.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-text">Henüz grup tanımlanmadı.</p>
        ) : (
          gruplar.map((g) => (
            <div
              key={g}
              className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2"
            >
              <span className="flex items-center gap-2 text-sm text-foreground">
                <Users2 size={13} className="text-muted-text" />
                {g}
              </span>
              <button
                type="button"
                onClick={() => store?.removeMukellefGrubu(g)}
                aria-label={`${g} grubunu sil`}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}

function BildirimTercihleriTab() {
  const store = useSmmmStore();
  const tercihler = store?.bildirimTercihleri ?? {};

  return (
    <Card className="flex max-w-xl flex-col gap-3">
      {BILDIRIM_TERCIHLERI_ETIKETLERI.map((label) => (
        <label key={label} className="flex items-center justify-between gap-3 text-sm">
          <span className="text-foreground">{label}</span>
          <input
            type="checkbox"
            checked={tercihler[label] ?? true}
            onChange={(e) => store?.setBildirimTercihi(label, e.target.checked)}
            className="h-4 w-4 accent-[#0D9488]"
          />
        </label>
      ))}
      <p className="text-xs text-muted-text">Tercihleriniz anında kaydedilir.</p>
    </Card>
  );
}

function GenelAyarlarTab() {
  const store = useSmmmStore();
  const kayitli = store?.ofisAyarlari;

  const [ofisAdi, setOfisAdi] = useState(kayitli?.ofisAdi ?? "Örnek Mali Müşavirlik");
  const [iletisimEpostasi, setIletisimEpostasi] = useState(kayitli?.iletisimEpostasi ?? "arif@gelirler.net");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      store?.setOfisAyarlari({ ofisAdi, iletisimEpostasi });
      setSaving(false);
      setDirty(false);
      store?.pushToast("Ayarlar kaydedildi.", "success");
    }, 350);
  };

  return (
    <Card className="max-w-xl">
      <form onSubmit={kaydet} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Ofis Adı</span>
          <input
            value={ofisAdi}
            onChange={(e) => {
              setOfisAdi(e.target.value);
              setDirty(true);
            }}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">İletişim E-postası</span>
          <input
            value={iletisimEpostasi}
            onChange={(e) => {
              setIletisimEpostasi(e.target.value);
              setDirty(true);
            }}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
          />
        </label>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving || !dirty}
            className="flex w-fit items-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B7A70] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              "Kaydediliyor..."
            ) : (
              <>
                <Check size={14} />
                Kaydet
              </>
            )}
          </button>
          {!dirty && !saving ? <span className="text-xs text-muted-text">Tüm değişiklikler kaydedildi.</span> : null}
        </div>
      </form>
    </Card>
  );
}
