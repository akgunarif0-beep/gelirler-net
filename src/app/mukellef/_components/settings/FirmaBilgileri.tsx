"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, MapPin, Plus } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore, type FirmaAdresi } from "@/lib/mukellef-store";

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-bold text-foreground">{title}</h3>
        {description ? <p className="text-xs text-muted-text">{description}</p> : null}
      </div>
      <div className="flex flex-col gap-3">{children}</div>
    </Card>
  );
}

function TextField({
  label,
  value,
  onChange,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1.5 text-sm ${className ?? ""}`}>
      <span className="font-medium text-foreground">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
      />
    </label>
  );
}

const TANITIM_URL = "https://firma.gelirler.net/ornek-isletme-ltd-sti";

export function FirmaBilgileriTab() {
  const store = useMukellefStore();
  const kayitli = store?.firmaBilgileri;

  const [unvan, setUnvan] = useState(kayitli?.unvan ?? "Örnek İşletme Ltd. Şti.");
  const [vergiNo, setVergiNo] = useState(kayitli?.vergiNo ?? "1234567890");
  const [vergiDairesi, setVergiDairesi] = useState(kayitli?.vergiDairesi ?? "Kadıköy Vergi Dairesi");
  const [mersisNo, setMersisNo] = useState(kayitli?.mersisNo ?? "0123456789000010");
  const [sicilNo, setSicilNo] = useState(kayitli?.sicilNo ?? "İST-482910");
  const [kurulusTarihi, setKurulusTarihi] = useState(kayitli?.kurulusTarihi ?? "2018-04-12");

  const [telefon, setTelefon] = useState(kayitli?.telefon ?? "0216 555 12 34");
  const [eposta, setEposta] = useState(kayitli?.eposta ?? "info@ornekisletme.com");
  const [website, setWebsite] = useState(kayitli?.website ?? "www.ornekisletme.com");
  const [bankaHesap, setBankaHesap] = useState(
    kayitli?.bankaHesap ??
      "Garanti BBVA — TR12 0006 2000 0000 0012 3456 78\nİş Bankası — TR34 0006 4000 0000 0098 7654 32",
  );
  const [adresler, setAdresler] = useState<FirmaAdresi[]>(
    kayitli?.adresler ?? [
      { id: "a1", baslik: "Merkez Ofis", detay: "Caferağa Mah. Moda Cd. No:14, Kadıköy / İstanbul" },
    ],
  );
  const [yeniAdresBaslik, setYeniAdresBaslik] = useState("");
  const [yeniAdresDetay, setYeniAdresDetay] = useState("");

  const [instagram, setInstagram] = useState(kayitli?.instagram ?? "instagram.com/ornekisletme");
  const [linkedin, setLinkedin] = useState(kayitli?.linkedin ?? "linkedin.com/company/ornekisletme");
  const [facebook, setFacebook] = useState(kayitli?.facebook ?? "");
  const [x, setX] = useState(kayitli?.x ?? "");

  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const touch = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setDirty(true);
  };

  const addAdres = () => {
    if (!yeniAdresBaslik.trim() || !yeniAdresDetay.trim()) return;
    setAdresler((prev) => [...prev, { id: `a-${Date.now()}`, baslik: yeniAdresBaslik.trim(), detay: yeniAdresDetay.trim() }]);
    setYeniAdresBaslik("");
    setYeniAdresDetay("");
    setDirty(true);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(TANITIM_URL);
      store?.pushToast("Bağlantı panoya kopyalandı.", "success");
    } catch {
      store?.pushToast("Bağlantı kopyalanamadı.", "destructive");
    }
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      store?.setFirmaBilgileri({
        unvan,
        vergiNo,
        vergiDairesi,
        mersisNo,
        sicilNo,
        kurulusTarihi,
        telefon,
        eposta,
        website,
        bankaHesap,
        adresler,
        instagram,
        linkedin,
        facebook,
        x,
      });
      setSaving(false);
      setDirty(false);
      store?.pushToast("Firma bilgileri kaydedildi.", "success");
    }, 450);
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-4 pb-4">
      <Section title="Genel Bilgiler">
        <TextField label="Ticaret Unvanı" value={unvan} onChange={touch(setUnvan)} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextField label="Vergi No" value={vergiNo} onChange={touch(setVergiNo)} />
          <TextField label="Vergi Dairesi" value={vergiDairesi} onChange={touch(setVergiDairesi)} />
          <TextField label="Mersis No" value={mersisNo} onChange={touch(setMersisNo)} />
          <TextField label="Ticaret Sicil No" value={sicilNo} onChange={touch(setSicilNo)} />
          <TextField label="Kuruluş Tarihi" value={kurulusTarihi} onChange={touch(setKurulusTarihi)} />
        </div>
      </Section>

      <Section title="İletişim Bilgileri">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextField label="Telefon" value={telefon} onChange={touch(setTelefon)} />
          <TextField label="E-posta" value={eposta} onChange={touch(setEposta)} />
          <TextField label="Web Sitesi" value={website} onChange={touch(setWebsite)} className="sm:col-span-2" />
        </div>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Banka Hesap Bilgileri</span>
          <textarea
            value={bankaHesap}
            onChange={(e) => touch(setBankaHesap)(e.target.value)}
            rows={3}
            placeholder="Banka adı — IBAN, her satıra bir hesap"
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-foreground">Adresler</span>
          {adresler.map((a) => (
            <div key={a.id} className="flex items-start gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm">
              <MapPin size={14} className="mt-0.5 shrink-0 text-primary" />
              <div>
                <p className="font-medium text-foreground">{a.baslik}</p>
                <p className="text-xs text-muted-text">{a.detay}</p>
              </div>
            </div>
          ))}
          <div className="flex flex-wrap items-end gap-2">
            <TextField label="Adres Başlığı" value={yeniAdresBaslik} onChange={setYeniAdresBaslik} className="w-48" />
            <TextField label="Adres Detayı / Harita Konumu" value={yeniAdresDetay} onChange={setYeniAdresDetay} className="flex-1 min-w-[220px]" />
            <button
              type="button"
              onClick={addAdres}
              className="flex h-[38px] items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary"
            >
              <Plus size={13} />
              Adres Ekle
            </button>
          </div>
        </div>
      </Section>

      <Section title="Sosyal Medya Bilgileri">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextField label="Instagram" value={instagram} onChange={touch(setInstagram)} />
          <TextField label="LinkedIn" value={linkedin} onChange={touch(setLinkedin)} />
          <TextField label="Facebook" value={facebook} onChange={touch(setFacebook)} />
          <TextField label="X (Twitter)" value={x} onChange={touch(setX)} />
        </div>
      </Section>

      <Section title="Firma Tanıtım Sayfası" description="Müşterilerinizle paylaşabileceğiniz genel firma tanıtım bağlantınız.">
        <div className="flex flex-wrap items-center gap-2">
          <code className="flex-1 min-w-[240px] truncate rounded-lg border border-border bg-background px-3 py-2 text-xs text-muted-text">
            {TANITIM_URL}
          </code>
          <button
            type="button"
            onClick={copyLink}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary"
          >
            <Copy size={13} />
            Kopyala
          </button>
          <a
            href={TANITIM_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-lg bg-success px-3 py-2 text-xs font-semibold text-white transition-colors hover:opacity-90"
            style={{ background: "#059669" }}
          >
            <ExternalLink size={13} />
            Firma Tanıtım Sayfası
          </a>
        </div>
      </Section>

      <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3">
        <button
          type="submit"
          disabled={saving || !dirty}
          className="flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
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
  );
}
