"use client";

import { useEffect, useState } from "react";
import {
  BarChart4,
  Boxes,
  Check,
  CreditCard,
  Factory,
  FileSignature,
  Info,
  Landmark,
  Lock,
  Mail,
  MessageSquare,
  Plug,
  QrCode,
  Receipt,
  Send,
  Signature,
  Smartphone,
  Stamp,
  Truck,
  Unlock,
  Users2,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Card, SectionLabel } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/Badge";
import { KrediKartiOdemeModal } from "@/components/ui/KrediKartiOdemeModal";
import { useMukellefStore } from "@/lib/mukellef-store";
import {
  MARKET_KIND_LABELS,
  useMarketCatalog,
  type KontorTier,
  type MarketProduct,
} from "@/lib/market-catalog";
import { useMarketTeklifleri, type TeklifSuresi } from "@/lib/teklif-talep-store";
import { formatCurrency, formatDate } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  Factory,
  QrCode,
  Users2,
  BarChart4,
  Truck,
  Smartphone,
  CreditCard,
  Boxes,
  MessageSquare,
  Receipt,
  Signature,
  Stamp,
  Mail,
  Plug,
  Zap,
  Landmark,
  Send,
};

function formatTl(n: number) {
  return `₺${n.toLocaleString("tr-TR")}`;
}

const FILTERS = ["Tümü", "Modül", "Entegrasyon", "Kontör Paketi", "Sertifika"] as const;

const TEKLIF_SURELERI: TeklifSuresi[] = ["1 Yıl", "3 Yıl"];

function emptyTeklifForm(telefon: string, eposta: string) {
  return {
    sure: "1 Yıl" as TeklifSuresi,
    personelSayisi: "",
    yetkiliAdSoyad: "",
    telefon,
    eposta,
    not: "",
  };
}

export function MarketTab() {
  const store = useMukellefStore();
  const { products } = useMarketCatalog();
  const { teklifler, talepOlustur, teklifKabulEt, teklifReddet, teklifOdendi, teklifGorulduIsaretle } =
    useMarketTeklifleri();
  const activated = store?.activatedModules ?? {};
  const firma = store?.firmaBilgileri;
  const [detail, setDetail] = useState<MarketProduct | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Tümü");
  const [buyState, setBuyState] = useState<{ product: MarketProduct; tier: KontorTier } | null>(null);
  const [teklifUrunu, setTeklifUrunu] = useState<MarketProduct | null>(null);
  const [teklifForm, setTeklifForm] = useState(() => emptyTeklifForm(firma?.telefon ?? "", firma?.eposta ?? ""));
  const [odemeTeklifi, setOdemeTeklifi] = useState<(typeof teklifler)[number] | null>(null);

  // Mükellef bu sayfayı açtığında, kendisine cevaplanmış ama henüz
  // görmediği teklifleri "görüldü" işaretle — bildirim zilindeki kırmızı
  // nokta bu sayfayı açtıktan sonra kaybolur.
  useEffect(() => {
    teklifler.filter((t) => t.durum === "Yanıtlandı" && !t.musteriGordu).forEach((t) => teklifGorulduIsaretle(t.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teklifler]);

  const openTeklifAl = (product: MarketProduct) => {
    setTeklifForm(emptyTeklifForm(firma?.telefon ?? "", firma?.eposta ?? ""));
    setTeklifUrunu(product);
  };

  const submitTeklif = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teklifUrunu) return;
    const personelSayisi = Number(teklifForm.personelSayisi);
    if (!personelSayisi || personelSayisi < 1) return;
    talepOlustur({
      urunId: teklifUrunu.id,
      urunAdi: teklifUrunu.name,
      urunAciklama: teklifUrunu.description,
      sure: teklifForm.sure,
      personelSayisi,
      not: teklifForm.not.trim() || undefined,
      firmaUnvani: firma?.unvan ?? "—",
      vergiNo: firma?.vergiNo ?? "—",
      vergiDairesi: firma?.vergiDairesi ?? "—",
      yetkiliAdSoyad: teklifForm.yetkiliAdSoyad.trim(),
      telefon: teklifForm.telefon.trim(),
      eposta: teklifForm.eposta.trim(),
    });
    store?.pushToast(`${teklifUrunu.name} için teklif talebiniz gönderildi.`, "success");
    setTeklifUrunu(null);
  };

  const toggleActivated = (product: MarketProduct) => {
    const next = !activated[product.id];
    store?.toggleActivatedModule(product.id);
    store?.pushToast(
      next ? `${product.name} etkinleştirildi.` : `${product.name} devre dışı bırakıldı.`,
      next ? "success" : "info",
    );
  };

  const openBuyTier = (product: MarketProduct, tier: KontorTier) => {
    setBuyState({ product, tier });
  };

  const visible = products.filter((p) => p.active && (filter === "Tümü" || MARKET_KIND_LABELS[p.kind] === filter));

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-text">
        İşletmenize ek yetenekler kazandıracak modülleri, entegrasyonları ve kontör paketlerini keşfedin. Fiyatlar
        gelirler.net tarafından merkezi olarak yönetilir.
      </p>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === f
                ? "border-primary bg-[#EFF6FF] text-primary"
                : "border-border bg-card text-foreground/80 hover:border-primary hover:text-primary"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visible
          .filter((p) => p.kind !== "kontor")
          .map((p) => {
            const Icon = ICONS[p.icon] ?? Boxes;
            const isActive = !!activated[p.id];
            return (
              <Card key={p.id} className="flex flex-col gap-3">
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-primary">
                    <Icon size={18} />
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleActivated(p)}
                    aria-label={isActive ? `${p.name} devre dışı bırak` : `${p.name} etkinleştir`}
                    className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                      isActive ? "bg-success-bg text-success-text" : "bg-muted-bg text-muted-text"
                    }`}
                  >
                    {isActive ? <Unlock size={13} /> : <Lock size={13} />}
                  </button>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="w-fit rounded-full bg-muted-bg px-2 py-0.5 text-[10px] font-semibold text-muted-text">
                    {MARKET_KIND_LABELS[p.kind]}
                  </span>
                  <h3 className="text-sm font-bold text-foreground">{p.name}</h3>
                  <p className="text-xs text-muted-text">{p.description}</p>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-semibold text-foreground">
                    {p.price != null ? `${formatTl(p.price)}${p.unit ?? ""}` : "—"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {p.teklifIleSatilir ? (
                      <button
                        type="button"
                        onClick={() => openTeklifAl(p)}
                        className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
                      >
                        <FileSignature size={12} />
                        Teklif Al
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setDetail(p)}
                      className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
                    >
                      Detaylar
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
      </div>

      {teklifler.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-bold text-foreground">Teklif Taleplerim</h3>
          <div className="flex flex-col gap-2.5">
            {teklifler.map((t) => (
              <Card key={t.id} className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-muted-text">
                      {t.id} · {formatDate(t.olusturmaTarihi)}
                    </span>
                    <h4 className="text-sm font-bold text-foreground">{t.urunAdi}</h4>
                    <span className="text-xs text-muted-text">
                      {t.sure} · {t.personelSayisi} personel
                    </span>
                  </div>
                  <StatusBadge status={t.durum} />
                </div>

                {t.durum === "Yanıtlandı" || t.durum === "Kabul Edildi" || t.durum === "Ödendi" ? (
                  <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-background px-3 py-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-text">Teklif Fiyatı</span>
                      <span className="font-bold text-foreground">
                        {t.teklifFiyati != null ? formatCurrency(t.teklifFiyati) : "—"}
                        {t.sure === "1 Yıl" ? " / yıl" : " (3 yıl toplam)"}
                      </span>
                    </div>
                    {t.aciklama ? <p className="text-xs text-muted-text">{t.aciklama}</p> : null}
                  </div>
                ) : t.durum === "Beklemede" ? (
                  <p className="rounded-lg bg-muted-bg px-3 py-2 text-xs text-muted-text">
                    Talebiniz alındı, gelirler.net ekibi değerlendiriyor — kısa sürede dönüş yapılacaktır.
                  </p>
                ) : (
                  <p className="rounded-lg bg-muted-bg px-3 py-2 text-xs text-muted-text">Bu teklifi reddettiniz.</p>
                )}

                {t.durum === "Yanıtlandı" ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        teklifKabulEt(t.id);
                        store?.pushToast("Teklifi kabul ettiniz. Ödemeyi tamamlayarak işlemi başlatabilirsiniz.", "success");
                      }}
                      className="flex items-center gap-1.5 rounded-lg bg-success px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:opacity-90"
                    >
                      <Check size={12} />
                      Kabul Et
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        teklifReddet(t.id);
                        store?.pushToast("Teklifi reddettiniz.", "info");
                      }}
                      className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-destructive hover:text-destructive-text"
                    >
                      <X size={12} />
                      Reddet
                    </button>
                  </div>
                ) : t.durum === "Kabul Edildi" ? (
                  <button
                    type="button"
                    onClick={() => setOdemeTeklifi(t)}
                    className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
                  >
                    <CreditCard size={12} />
                    Ödeme Yap
                  </button>
                ) : null}
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {visible.some((p) => p.kind === "kontor") ? (
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-bold text-foreground">Kontör Paketleri</h3>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {visible
              .filter((p) => p.kind === "kontor")
              .map((p) => {
                const Icon = ICONS[p.icon] ?? Receipt;
                const kalan = store?.getKontorBalance(p.id) ?? 0;
                return (
                  <Card key={p.id} className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
                          <Icon size={16} />
                        </div>
                        <div className="flex flex-col">
                          <h3 className="text-sm font-bold text-foreground">{p.name}</h3>
                          <p className="text-xs text-muted-text">{p.description}</p>
                        </div>
                      </div>
                      <span className="whitespace-nowrap rounded-full bg-muted-bg px-2.5 py-1 text-[11px] font-bold text-foreground">
                        Kalan: {kalan.toLocaleString("tr-TR")} {p.unit}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {(p.tiers ?? []).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => openBuyTier(p, t)}
                          className="flex flex-col items-center gap-0.5 rounded-lg border border-border bg-background px-2 py-2.5 text-center transition-colors hover:border-primary hover:bg-[#EFF6FF]"
                        >
                          <span className="text-xs font-bold text-foreground">
                            {t.miktar.toLocaleString("tr-TR")} {p.unit}
                          </span>
                          <span className="text-[11px] font-semibold text-primary">{formatTl(t.fiyat)}</span>
                        </button>
                      ))}
                    </div>
                  </Card>
                );
              })}
          </div>
        </div>
      ) : null}

      {detail ? (
        <Modal title={detail.name} onClose={() => setDetail(null)}>
          <div className="flex flex-col gap-3 text-sm">
            <p className="text-muted-text">{detail.description}</p>
            <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2">
              <span className="text-muted-text">Fiyat</span>
              <span className="font-semibold text-foreground">
                {detail.price != null ? `${formatTl(detail.price)}${detail.unit ?? ""}` : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2">
              <span className="text-muted-text">Durum</span>
              <span className={`font-semibold ${activated[detail.id] ? "text-success-text" : "text-muted-text"}`}>
                {activated[detail.id] ? "Etkin" : "Etkin Değil"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                toggleActivated(detail);
                setDetail(null);
              }}
              className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              {activated[detail.id] ? "Devre Dışı Bırak" : "Modülü Etkinleştir"}
            </button>
          </div>
        </Modal>
      ) : null}

      {buyState ? (
        <KrediKartiOdemeModal
          title={`${buyState.tier.miktar.toLocaleString("tr-TR")} ${buyState.product.unit ?? "kontör"} Satın Al`}
          summaryLabel={`${buyState.tier.miktar.toLocaleString("tr-TR")} ${buyState.product.unit ?? "kontör"} — ${buyState.product.name}`}
          amountLabel={formatTl(buyState.tier.fiyat)}
          onClose={() => setBuyState(null)}
          onSuccess={() => {
            store?.addKontorBalance(buyState.product.id, buyState.tier.miktar, buyState.product.name);
            setBuyState(null);
          }}
        />
      ) : null}

      {teklifUrunu ? (
        <Modal title={`${teklifUrunu.name} — Teklif Al`} onClose={() => setTeklifUrunu(null)}>
          <form onSubmit={submitTeklif} className="flex flex-col gap-3.5">
            <p className="flex items-start gap-2 rounded-lg bg-[#EFF6FF] px-3 py-2.5 text-xs text-primary">
              <Info size={14} className="mt-0.5 shrink-0" />
              <span>
                Aşağıdaki bilgilerle bir teklif talebi oluşturulur; gelirler.net ekibi personel sayınıza göre
                fiyatlandırıp size dönüş yapar.
              </span>
            </p>

            <div className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Süre</span>
              <div className="flex gap-2">
                {TEKLIF_SURELERI.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setTeklifForm((p) => ({ ...p, sure: s }))}
                    className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                      teklifForm.sure === s
                        ? "border-primary bg-[#EFF6FF] text-primary"
                        : "border-border bg-card text-foreground/80 hover:border-primary hover:text-primary"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Personel Sayısı</span>
              <input
                type="number"
                min={1}
                value={teklifForm.personelSayisi}
                onChange={(e) => setTeklifForm((p) => ({ ...p, personelSayisi: e.target.value }))}
                required
                placeholder="Bordrosu alınacak personel sayısı"
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>

            <SectionLabel>İletişim Bilgileri</SectionLabel>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Yetkili Ad Soyad</span>
              <input
                value={teklifForm.yetkiliAdSoyad}
                onChange={(e) => setTeklifForm((p) => ({ ...p, yetkiliAdSoyad: e.target.value }))}
                required
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Telefon</span>
                <input
                  value={teklifForm.telefon}
                  onChange={(e) => setTeklifForm((p) => ({ ...p, telefon: e.target.value }))}
                  required
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">E-posta</span>
                <input
                  type="email"
                  value={teklifForm.eposta}
                  onChange={(e) => setTeklifForm((p) => ({ ...p, eposta: e.target.value }))}
                  required
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Not (opsiyonel)</span>
              <textarea
                value={teklifForm.not}
                onChange={(e) => setTeklifForm((p) => ({ ...p, not: e.target.value }))}
                rows={2}
                placeholder="Eklemek istediğiniz bir detay varsa yazabilirsiniz"
                className="resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>

            <div className="rounded-lg border border-border bg-background px-3 py-2.5 text-xs text-muted-text">
              <span className="font-semibold text-foreground">{firma?.unvan ?? "—"}</span> · VKN: {firma?.vergiNo ?? "—"}{" "}
              firma bilgileriyle gönderilecek.
            </div>

            <button
              type="submit"
              className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              <Send size={14} />
              Kaydet ve Gönder
            </button>
          </form>
        </Modal>
      ) : null}

      {odemeTeklifi ? (
        <KrediKartiOdemeModal
          title={`${odemeTeklifi.id} için Ödeme Yap`}
          summaryLabel={`${odemeTeklifi.urunAdi} — ${odemeTeklifi.sure}`}
          amountLabel={
            odemeTeklifi.teklifFiyati != null
              ? `${formatCurrency(odemeTeklifi.teklifFiyati)}${odemeTeklifi.sure === "1 Yıl" ? " / yıl" : " (3 yıl toplam)"}`
              : "—"
          }
          onClose={() => setOdemeTeklifi(null)}
          onSuccess={() => {
            teklifOdendi(odemeTeklifi.id);
            store?.pushToast(`${odemeTeklifi.id} ödemesi tamamlandı.`, "success");
            setOdemeTeklifi(null);
          }}
        />
      ) : null}
    </div>
  );
}
