"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2, UserPlus } from "lucide-react";
import { SatirDuzenleModal } from "@/components/panel/SatirDuzenleModal";
import { PageHeading, Card } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { DataTable } from "@/components/ui/Table";
import { useMukellefStore } from "@/lib/mukellef-store";
import { genericModuleRows } from "@/lib/mock-data";

const BAKIYE_DURUMLARI = ["Alacaklı", "Borçlu", "Sıfır"];
const PROJE_OPTIONS = ["Proje Seçilmedi", "Merkez Ofis Projesi", "Şube Açılışı Projesi", "Depo Genişletme Projesi"];
const KATEGORI_OPTIONS = ["Satış", "Muhasebe", "Depo", "Yönetim", "İnsan Kaynakları"];
const ETIKET_OPTIONS = ["Tam Zamanlı", "Yarı Zamanlı", "Stajyer", "Uzaktan"];

function seedPersonel() {
  return genericModuleRows("personel-liste-seed", ["Ad Soyad", "Telefon", "Bakiye"], 10).map((r, i) => ({
    __rowId: `personel-seed-${i}`,
    "Adı Soyadı": r["Ad Soyad"],
    İletişim: r.Telefon,
    Bakiye: i % 4 === 0 ? `-${r.Bakiye}` : r.Bakiye,
  }));
}

export function PersonelSection({ activeSlug = "personel-ekle" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Personel" subtitle="Personel ekleme ve personel listesi yönetimi" />
      <SubNavTabs
        basePath="/mukellef/personel"
        items={[
          { slug: "personel-ekle", label: "Personel Ekle" },
          { slug: "personel-listesi", label: "Personel Listesi" },
        ]}
      />
      {activeSlug === "personel-listesi" ? <PersonelListesi /> : <PersonelEkleForm />}
    </div>
  );
}

function PersonelEkleForm() {
  const store = useMukellefStore();
  const [isim, setIsim] = useState("");
  const [soyisim, setSoyisim] = useState("");
  const [eposta, setEposta] = useState("");
  const [telefon, setTelefon] = useState("");
  const [tcKimlik, setTcKimlik] = useState("");
  const [iban, setIban] = useState("");
  const [brutUcret, setBrutUcret] = useState("");
  const [iseGiris, setIseGiris] = useState("");

  const [bakiyeTarihi, setBakiyeTarihi] = useState("2026-09-22");
  const [bakiyeTutar, setBakiyeTutar] = useState("0");
  const [bakiyeDurum, setBakiyeDurum] = useState(BAKIYE_DURUMLARI[2]);
  const [bakiyeAciklama, setBakiyeAciklama] = useState("");

  const [aciklama, setAciklama] = useState("");
  const [proje, setProje] = useState(PROJE_OPTIONS[0]);
  const [kategori, setKategori] = useState(KATEGORI_OPTIONS[0]);
  const [etiket, setEtiket] = useState(ETIKET_OPTIONS[0]);

  const seed = useMemo(() => seedPersonel(), []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isim.trim() || !soyisim.trim()) {
      store?.pushToast("Lütfen isim ve soyisim girin.", "destructive");
      return;
    }
    const bakiyeDisplay =
      bakiyeDurum === "Borçlu" ? `-₺${bakiyeTutar}` : bakiyeDurum === "Alacaklı" ? `₺${bakiyeTutar}` : "₺0";
    store?.addExtraRow(
      "personel-listesi",
      {
        __rowId: `personel-${Date.now()}`,
        "Adı Soyadı": `${isim.trim()} ${soyisim.trim()}`,
        İletişim: telefon.trim() || eposta.trim() || "—",
        Bakiye: bakiyeDisplay,
        "Brüt Ücret": brutUcret.trim(),
        "İşe Giriş": iseGiris,
        "T.C. Kimlik No": tcKimlik.trim(),
        "E-Posta": eposta.trim(),
        Telefon: telefon.trim(),
        IBAN: iban.trim(),
      },
      seed,
    );
    store?.pushToast("Personel kaydı oluşturuldu.", "success");
    setIsim("");
    setSoyisim("");
    setEposta("");
    setTelefon("");
    setTcKimlik("");
    setIban("");
    setBrutUcret("");
    setIseGiris("");
    setBakiyeTutar("0");
    setBakiyeAciklama("");
    setAciklama("");
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-4">
      <Card className="flex flex-col gap-4">
        <h3 className="text-sm font-bold text-foreground">Personel Bilgileri</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">İsim</span>
            <input
              value={isim}
              onChange={(e) => setIsim(e.target.value)}
              required
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Soyisim</span>
            <input
              value={soyisim}
              onChange={(e) => setSoyisim(e.target.value)}
              required
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">E-Posta</span>
            <input
              type="email"
              value={eposta}
              onChange={(e) => setEposta(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Telefon No</span>
            <input
              value={telefon}
              onChange={(e) => setTelefon(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">T.C Kimlik No</span>
            <input
              value={tcKimlik}
              onChange={(e) => setTcKimlik(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">IBAN Numarası</span>
            <input
              value={iban}
              onChange={(e) => setIban(e.target.value)}
              placeholder="TR__ ____ ____ ____ ____ ____ __"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Aylık Brüt Ücret (₺)</span>
            <input
              type="number"
              min={0}
              step="0.01"
              value={brutUcret}
              onChange={(e) => setBrutUcret(e.target.value)}
              placeholder="Bordro hesabında kullanılır"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">İşe Giriş Tarihi</span>
            <input
              type="date"
              value={iseGiris}
              onChange={(e) => setIseGiris(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <h3 className="text-sm font-bold text-foreground">Açılış Bakiyesi</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Bakiye Tarihi</span>
            <input
              type="date"
              value={bakiyeTarihi}
              onChange={(e) => setBakiyeTarihi(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Tutar</span>
            <input
              type="number"
              value={bakiyeTutar}
              onChange={(e) => setBakiyeTutar(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Bakiye Durum</span>
            <select
              value={bakiyeDurum}
              onChange={(e) => setBakiyeDurum(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {BAKIYE_DURUMLARI.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
            <span className="font-medium text-foreground">Açıklama</span>
            <input
              value={bakiyeAciklama}
              onChange={(e) => setBakiyeAciklama(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <h3 className="text-sm font-bold text-foreground">Ek Bilgiler</h3>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Açıklama</span>
          <textarea
            value={aciklama}
            onChange={(e) => setAciklama(e.target.value)}
            rows={2}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Proje Seçimi</span>
            <select
              value={proje}
              onChange={(e) => setProje(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {PROJE_OPTIONS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Kategori</span>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {KATEGORI_OPTIONS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Etiket</span>
            <select
              value={etiket}
              onChange={(e) => setEtiket(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {ETIKET_OPTIONS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
        </div>
      </Card>

      <button
        type="submit"
        className="flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
      >
        <UserPlus size={14} />
        Personel Kaydet
      </button>
    </form>
  );
}

function PersonelListesi() {
  const store = useMukellefStore();
  const seed = useMemo(() => seedPersonel(), []);
  const rows = store?.getExtraRows("personel-listesi", seed) ?? seed;
  const [duzenlenen, setDuzenlenen] = useState<Record<string, string> | null>(null);

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <h3 className="text-sm font-bold text-foreground">Personel Listesi</h3>
        <Link
          href="/mukellef/personel/personel-ekle"
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <Plus size={13} />
          Personel Ekle
        </Link>
      </div>
      <div className="px-5 pb-4">
        <DataTable
          searchable
          searchPlaceholder="Personel ara..."
          columns={["Adı Soyadı", "İletişim", "Brüt Ücret", "Bakiye"]}
          rows={rows}
          rowKey={(r, i) => r.__rowId ?? String(i)}
          renderRowActions={(row) => (
            <div className="flex justify-end gap-1">
              <button
                type="button"
                onClick={() => setDuzenlenen(row)}
                aria-label="Düzenle"
                title="Düzenle"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-primary/10 hover:text-primary"
              >
                <Pencil size={14} />
              </button>
              <button
                type="button"
                onClick={() => store?.deleteExtraRow("personel-listesi", row.__rowId, seed)}
                aria-label="Sil"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
              >
                <Trash2 size={14} />
              </button>
            </div>
          )}
        />
      </div>
      {duzenlenen ? (
        <SatirDuzenleModal
          baslik="Personeli Düzenle"
          satir={duzenlenen}
          alanlar={[
            { key: "Adı Soyadı", label: "Adı Soyadı", zorunlu: true, genis: true },
            { key: "T.C. Kimlik No", label: "T.C. Kimlik No" },
            { key: "İşe Giriş", label: "İşe Giriş Tarihi", tur: "tarihIso" },
            { key: "Telefon", label: "Telefon" },
            { key: "E-Posta", label: "E-Posta" },
            { key: "Brüt Ücret", label: "Aylık Brüt Ücret (₺)", tur: "sayi" },
            { key: "IBAN", label: "IBAN", genis: true },
          ]}
          onKaydet={(patch) => {
            const tel = patch.Telefon && patch.Telefon !== "—" ? patch.Telefon : "";
            const ep = patch["E-Posta"] && patch["E-Posta"] !== "—" ? patch["E-Posta"] : "";
            store?.updateExtraRow(
              "personel-listesi",
              duzenlenen.__rowId!,
              { ...patch, İletişim: tel || ep || "—" },
              seed,
            );
            store?.pushToast("Personel kaydı güncellendi.", "success");
            setDuzenlenen(null);
          }}
          onClose={() => setDuzenlenen(null)}
        />
      ) : null}
    </Card>
  );
}
