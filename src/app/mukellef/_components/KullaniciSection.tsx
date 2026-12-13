"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Mail, Pencil, Plus, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { SatirDuzenleModal } from "@/components/panel/SatirDuzenleModal";
import { PageHeading, Card } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { DataTable } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { useMukellefStore } from "@/lib/mukellef-store";
import { genericModuleRows, mukellefler } from "@/lib/mock-data";

const KULLANICI_TIPLERI = ["Yönetici", "Muhasebeci", "Satış Personeli", "Depo Personeli", "Salt Okunur"];
const PARA_BIRIMLERI = ["TRY (₺)", "USD ($)", "EUR (€)"];
const STOK_DEPOLARI = ["Merkez Depo", "Şube Depo"];
const BANKA_HESAPLARI = ["Garanti BBVA Vadesiz", "İş Bankası Ticari"];
const KASA_HESAPLARI = ["Merkez Kasa", "Şube Kasa"];
const FIYAT_LISTELERI = ["Genel Fiyat Listesi", "Bayi Fiyat Listesi", "VIP Fiyat Listesi"];

function seedKullanicilar() {
  return genericModuleRows("kullanici-listesi-seed", ["Ad Soyad", "E-posta", "Son Görülme"], 8).map((r, i) => ({
    __rowId: `kullanici-seed-${i}`,
    "Ad Soyad": r["Ad Soyad"],
    "E-posta": `${r["Ad Soyad"].toLowerCase().replace(/\s+/g, ".")}@ornekisletme.com`,
    "K.Tipi": KULLANICI_TIPLERI[i % KULLANICI_TIPLERI.length],
    "Cari Ünvan": mukellefler[i % mukellefler.length]?.name ?? "—",
    "Son Görülme": r["Son Görülme"],
    Durum: i % 5 === 0 ? "Pasif" : "Aktif",
  }));
}

function seedBayilikBasvurulari() {
  return genericModuleRows("bayilik-basvuru-seed", ["Firma/Kişi", "Yetkili", "Telefon", "Tarih"], 6).map((r, i) => ({
    __rowId: `bayilik-seed-${i}`,
    "Başvuru No": `BAY-${2026000 + i}`,
    "Firma/Kişi": r["Firma/Kişi"],
    Yetkili: r.Yetkili,
    İletişim: r.Telefon,
    "İl/İlçe": ["İstanbul / Kadıköy", "Ankara / Çankaya", "İzmir / Bornova", "Bursa / Nilüfer"][i % 4],
    Tarih: r.Tarih,
    Durum: ["Onay Bekliyor", "Onaylandı", "Reddedildi"][i % 3],
  }));
}

export function KullaniciSection({ activeSlug = "kullanici-ekle" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Kullanıcı" subtitle="Kullanıcı ekleme, yönetimi ve bayilik başvuruları" />
      <SubNavTabs
        basePath="/mukellef/kullanici"
        items={[
          { slug: "kullanici-ekle", label: "Kullanıcı Ekle" },
          { slug: "kullanici-listesi", label: "Kullanıcı Listesi" },
          { slug: "bayilik-basvurulari", label: "Bayilik Başvuru Listesi" },
        ]}
      />
      {activeSlug === "kullanici-listesi" ? (
        <KullaniciListesi />
      ) : activeSlug === "bayilik-basvurulari" ? (
        <BayilikBasvuruListesi />
      ) : (
        <KullaniciEkleForm />
      )}
    </div>
  );
}

function KullaniciEkleForm() {
  const store = useMukellefStore();
  const [tip, setTip] = useState(KULLANICI_TIPLERI[0]);
  const [personelKaydi, setPersonelKaydi] = useState("Yeni Kullanıcı (Personel Kaydı Yok)");
  const [isim, setIsim] = useState("");
  const [soyisim, setSoyisim] = useState("");
  const [eposta, setEposta] = useState("");
  const [telefon, setTelefon] = useState("");
  const [paraBirimi, setParaBirimi] = useState(PARA_BIRIMLERI[0]);
  const [stokDepo, setStokDepo] = useState(STOK_DEPOLARI[0]);
  const [bankaHesabi, setBankaHesabi] = useState(BANKA_HESAPLARI[0]);
  const [kasaHesabi, setKasaHesabi] = useState(KASA_HESAPLARI[0]);
  const [fiyatListesi, setFiyatListesi] = useState(FIYAT_LISTELERI[0]);
  const [iskontoLimiti, setIskontoLimiti] = useState("10");
  const [fiyatDegistirmeYetkisi, setFiyatDegistirmeYetkisi] = useState(false);
  const [yetkilerOpen, setYetkilerOpen] = useState(false);

  const seed = useMemo(() => seedKullanicilar(), []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isim.trim() || !soyisim.trim() || !eposta.trim()) {
      store?.pushToast("Lütfen zorunlu alanları doldurun.", "destructive");
      return;
    }
    store?.addExtraRow(
      "kullanici-listesi",
      {
        __rowId: `kullanici-${Date.now()}`,
        "Ad Soyad": `${isim.trim()} ${soyisim.trim()}`,
        "E-posta": eposta.trim(),
        "K.Tipi": tip,
        "Cari Ünvan": "—",
        "Son Görülme": "Henüz giriş yapmadı",
        Durum: "Onay Bekliyor",
      },
      seed,
    );
    store?.pushToast("Kullanıcı oluşturuldu, davet e-postası gönderildi.", "success");
    setIsim("");
    setSoyisim("");
    setEposta("");
    setTelefon("");
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-4">
      <Card className="flex flex-col gap-4">
        <h3 className="text-sm font-bold text-foreground">Kullanıcı Bilgileri</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Kullanıcı Tipi</span>
            <select
              value={tip}
              onChange={(e) => setTip(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {KULLANICI_TIPLERI.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Personel Kaydı</span>
            <select
              value={personelKaydi}
              onChange={(e) => setPersonelKaydi(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              <option>Yeni Kullanıcı (Personel Kaydı Yok)</option>
              <option>Ahmet Yılmaz — Satış</option>
              <option>Ayşe Demir — Muhasebe</option>
            </select>
          </label>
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
              required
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
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground">Kullanıcı Verileri</h3>
          <button
            type="button"
            onClick={() => setYetkilerOpen(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <ShieldCheck size={13} />
            Kullanıcı Yetkileri
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Para Birimi</span>
            <select
              value={paraBirimi}
              onChange={(e) => setParaBirimi(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {PARA_BIRIMLERI.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Stok Depo</span>
            <select
              value={stokDepo}
              onChange={(e) => setStokDepo(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {STOK_DEPOLARI.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Banka Hesabı</span>
            <select
              value={bankaHesabi}
              onChange={(e) => setBankaHesabi(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {BANKA_HESAPLARI.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Kasa Hesabı</span>
            <select
              value={kasaHesabi}
              onChange={(e) => setKasaHesabi(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {KASA_HESAPLARI.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Fiyat Listesi</span>
            <select
              value={fiyatListesi}
              onChange={(e) => setFiyatListesi(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {FIYAT_LISTELERI.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Satır/Tutar İskontosu Limiti (%)</span>
            <input
              type="number"
              value={iskontoLimiti}
              onChange={(e) => setIskontoLimiti(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={fiyatDegistirmeYetkisi}
            onChange={(e) => setFiyatDegistirmeYetkisi(e.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          <span className="font-medium text-foreground">Fiyat Değiştirme Yetkisi</span>
        </label>
      </Card>

      <button
        type="submit"
        className="flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
      >
        <UserPlus size={14} />
        Kullanıcı Oluştur
      </button>

      {yetkilerOpen ? (
        <Modal title="Kullanıcı Yetkileri" onClose={() => setYetkilerOpen(false)}>
          <div className="flex flex-col gap-2 text-sm">
            {["Gelirler", "Giderler", "Stok", "Kasa/Banka", "Raporlar", "Ayarlar"].map((mod) => (
              <label
                key={mod}
                className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2"
              >
                <span className="font-medium text-foreground">{mod}</span>
                <input type="checkbox" defaultChecked className="h-4 w-4 accent-primary" />
              </label>
            ))}
          </div>
        </Modal>
      ) : null}
    </form>
  );
}

function KullaniciListesi() {
  const store = useMukellefStore();
  const seed = useMemo(() => seedKullanicilar(), []);
  const rows = store?.getExtraRows("kullanici-listesi", seed) ?? seed;
  const [inviteOpen, setInviteOpen] = useState(false);
  const [duzenlenen, setDuzenlenen] = useState<Record<string, string> | null>(null);

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <h3 className="text-sm font-bold text-foreground">Kullanıcı Listesi</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary"
          >
            <Mail size={13} />
            Davet Listesi
          </button>
          <Link
            href="/mukellef/kullanici/kullanici-ekle"
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            <Plus size={13} />
            Kullanıcı Ekle
          </Link>
        </div>
      </div>
      <div className="px-5 pb-4">
        <DataTable
          searchable
          searchPlaceholder="Kullanıcı ara..."
          columns={["Ad Soyad", "E-posta", "K.Tipi", "Cari Ünvan", "Son Görülme", "Durum"]}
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
                onClick={() => store?.deleteExtraRow("kullanici-listesi", row.__rowId, seed)}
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
          baslik="Kullanıcıyı Düzenle"
          satir={duzenlenen}
          alanlar={[
            { key: "Ad Soyad", label: "Ad Soyad", zorunlu: true, genis: true },
            { key: "E-posta", label: "E-posta", zorunlu: true, genis: true },
            { key: "K.Tipi", label: "Kullanıcı Tipi", tur: "secim", secenekler: KULLANICI_TIPLERI, zorunlu: true },
            {
              key: "Durum",
              label: "Durum",
              tur: "secim",
              secenekler: ["Aktif", "Onay Bekliyor", "Pasif"],
              zorunlu: true,
            },
          ]}
          onKaydet={(patch) => {
            store?.updateExtraRow("kullanici-listesi", duzenlenen.__rowId!, patch, seed);
            store?.pushToast("Kullanıcı güncellendi.", "success");
            setDuzenlenen(null);
          }}
          onClose={() => setDuzenlenen(null)}
        />
      ) : null}

      {inviteOpen ? (
        <Modal title="Davet Listesi" onClose={() => setInviteOpen(false)}>
          <p className="text-sm text-muted-text">
            Bekleyen davet bulunmuyor. Yeni kullanıcı davet etmek için &quot;Kullanıcı Ekle&quot;yi kullanın.
          </p>
        </Modal>
      ) : null}
    </Card>
  );
}

function BayilikBasvuruListesi() {
  const store = useMukellefStore();
  const seed = useMemo(() => seedBayilikBasvurulari(), []);
  const rows = store?.getExtraRows("bayilik-basvurulari", seed) ?? seed;
  const [filter, setFilter] = useState("Tümü");

  const filtered = filter === "Tümü" ? rows : rows.filter((r) => r.Durum === filter);

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <h3 className="text-sm font-bold text-foreground">Bayilik Başvuru Listesi</h3>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs outline-none focus:border-primary"
        >
          <option>Tümü</option>
          <option>Onay Bekliyor</option>
          <option>Onaylandı</option>
          <option>Reddedildi</option>
        </select>
      </div>
      <div className="px-5 pb-4">
        <DataTable
          columns={["Başvuru No", "Firma/Kişi", "Yetkili", "İletişim", "İl/İlçe", "Tarih", "Durum"]}
          rows={filtered}
          rowKey={(r, i) => r.__rowId ?? String(i)}
        />
      </div>
    </Card>
  );
}
