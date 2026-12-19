"use client";

import { useMemo, useState } from "react";
import { Building2, Download, Landmark, Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

const STORE_KEY = "nakit/banka-entegrasyonlari";

const BANKA_OPTIONS = [
  "QNB Finansbank",
  "Garanti BBVA (API Store)",
  "Garanti BBVA (Web Servis)",
  "Ziraat Bankası",
  "Halkbank",
  "VakıfBank",
  "Akbank",
  "Yapı Kredi",
  "İş Bankası",
  "Kuveyt Türk",
  "DenizBank",
];

const OTOMATIK_CEKIM_OPTIONS = ["Açık", "Kapalı"];

interface Entegrasyon {
  [key: string]: string;
  __rowId: string;
  Banka: string;
  "Çekim Başlangıcı": string;
  "Otomatik Çekim": string;
  Durum: string;
}

export function BankaEntegrasyonlari() {
  const store = useMukellefStore();
  const seed = useMemo<Entegrasyon[]>(() => [], []);
  const rows = (store?.getExtraRows(STORE_KEY, seed) ?? seed) as Entegrasyon[];

  const [showForm, setShowForm] = useState(false);
  const [banka, setBanka] = useState(BANKA_OPTIONS[0]);
  const [cekimBaslangici, setCekimBaslangici] = useState("2026-09-23");
  const [otomatikCekim, setOtomatikCekim] = useState(OTOMATIK_CEKIM_OPTIONS[0]);
  const [kullaniciAdi, setKullaniciAdi] = useState("");
  const [parola, setParola] = useState("");

  const isHalkbank = banka === "Halkbank";

  const sil = (rowId: string) => store?.deleteExtraRow(STORE_KEY, rowId, seed);

  const formuIndir = () => {
    store?.pushToast("Bu bir demo ortamıdır; başvuru formu indirme işlemi gerçek bir dosya üretmez.", "info");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isHalkbank && (!kullaniciAdi.trim() || !parola.trim())) {
      store?.pushToast("Halkbank entegrasyonu için kullanıcı adı ve parola girin.", "destructive");
      return;
    }
    store?.addExtraRow(
      STORE_KEY,
      {
        __rowId: `entegrasyon-${Date.now()}`,
        Banka: banka,
        "Çekim Başlangıcı": new Date(cekimBaslangici).toLocaleDateString("tr-TR"),
        "Otomatik Çekim": otomatikCekim,
        Durum: "Aktif",
      },
      seed,
    );
    store?.pushToast("Banka entegrasyonu kaydedildi.", "success");
    setShowForm(false);
    setBanka(BANKA_OPTIONS[0]);
    setCekimBaslangici("2026-09-23");
    setOtomatikCekim(OTOMATIK_CEKIM_OPTIONS[0]);
    setKullaniciAdi("");
    setParola("");
  };

  if (!showForm) {
    return (
      <Card className="flex flex-col gap-3 p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
          <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Banka Entegrasyonları</h3>
          <button type="button" onClick={() => setShowForm(true)} className={primaryButtonClass}>
            <Plus size={13} />
            Yeni Entegrasyon
          </button>
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EFF6FF] text-primary">
              <Landmark size={18} />
            </div>
            <p className="text-sm font-medium text-foreground">Henüz tanımlı banka entegrasyonu yok</p>
            <p className="max-w-sm text-xs text-muted-text">
              Hesap hareketlerinizi otomatik çekmek için bankanızı seçip entegrasyon kurulumunu tamamlayın.
            </p>
          </div>
        ) : (
          <YatayKaydirma>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                  <th className="px-5 py-2.5">Banka</th>
                  <th className="px-5 py-2.5">Çekim Başlangıcı</th>
                  <th className="px-5 py-2.5">Otomatik Çekim</th>
                  <th className="px-5 py-2.5">Durum</th>
                  <th className="px-5 py-2.5 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.__rowId} className="border-t border-border">
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
                          <Building2 size={15} />
                        </div>
                        <span className="font-semibold text-foreground">{r.Banka}</span>
                      </div>
                    </td>
                    <td className="px-5 py-2.5 text-muted-text">{r["Çekim Başlangıcı"]}</td>
                    <td className="px-5 py-2.5 text-muted-text">{r["Otomatik Çekim"]}</td>
                    <td className="px-5 py-2.5">
                      <span className="rounded-full bg-success-bg px-2.5 py-1 text-xs font-semibold text-success-text">{r.Durum}</span>
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => sil(r.__rowId)}
                        aria-label={`${r.Banka} entegrasyonunu sil`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </YatayKaydirma>
        )}
        <div className="h-1" />
      </Card>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-4">
      <Card className="flex flex-col gap-3.5">
        <h3 className="text-sm font-bold text-foreground">Yeni Banka Entegrasyonu</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Banka</span>
            <select value={banka} onChange={(e) => setBanka(e.target.value)} className={inputClass}>
              {BANKA_OPTIONS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Hareket Çekim Başlangıcı</span>
            <input type="date" value={cekimBaslangici} onChange={(e) => setCekimBaslangici(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Otomatik Çekim</span>
            <select value={otomatikCekim} onChange={(e) => setOtomatikCekim(e.target.value)} className={inputClass}>
              {OTOMATIK_CEKIM_OPTIONS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
        </div>
      </Card>

      {isHalkbank ? (
        <Card className="flex flex-col gap-3.5 border border-primary/20 bg-[#F5F8FF]">
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-bold text-foreground">Halkbank Entegrasyon Kurulumu</h3>
            <p className="text-xs text-muted-text">
              Halkbank hesap hareketlerinizi otomatik çekebilmemiz için önce başvuru formunu indirip bankanıza iletmeniz, ardından size
              tanımlanan API kullanıcı adı ve parolayı aşağıya girmeniz gerekir.
            </p>
          </div>
          <button type="button" onClick={formuIndir} className={secondaryButtonClass}>
            <Download size={13} />
            Başvuru Formunu İndir
          </button>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Kullanıcı Adı</span>
              <input value={kullaniciAdi} onChange={(e) => setKullaniciAdi(e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Parola</span>
              <input type="password" value={parola} onChange={(e) => setParola(e.target.value)} className={inputClass} />
            </label>
          </div>
        </Card>
      ) : null}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => setShowForm(false)} className={secondaryButtonClass}>
          Vazgeç
        </button>
        <button type="submit" className={primaryButtonClass}>
          Kaydet ve Devam Et
        </button>
      </div>
    </form>
  );
}
