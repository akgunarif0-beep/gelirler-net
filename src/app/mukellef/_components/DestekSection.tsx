"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Send,
  Plus,
  Headphones,
  Loader2,
  TriangleAlert,
  Clock,
} from "lucide-react";
import { PageHeading, Card, SectionLabel } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { useMukellefStore } from "@/lib/mukellef-store";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = ["Açık", "İşlemde", "Kapalı"];
const PRIORITY_OPTIONS = ["Düşük", "Orta", "Yüksek"];
const CATEGORY_OPTIONS = [
  "E-Fatura / e-Arşiv",
  "Faturalama & Ödeme",
  "Muhasebe & Raporlama",
  "Cari / Stok",
  "Teknik Sorun",
  "Diğer",
];

const PRIORITY_TONE: Record<string, string> = {
  Yüksek: "text-destructive-text",
  Orta: "text-warning-text",
  Düşük: "text-muted-text",
};

const PRIORITY_DOT: Record<string, string> = {
  Yüksek: "bg-destructive-text",
  Orta: "bg-warning-text",
  Düşük: "bg-muted-text",
};

/** Her destek talebinin mesaj geçmişi, genel extraRows mekanizması
 * üzerinden tutulur — diğer modüllerle (Gider, Stok vb.) aynı mimari. */
function destekMesajStoreKey(ticketId: string) {
  return `destek/mesajlar/${ticketId}`;
}

interface DestekMesajSeed {
  gonderen: "Siz" | "Destek Ekibi";
  mesaj: string;
  tarih: string;
}

/** Mevcut üç örnek talebin, durumlarıyla tutarlı geçmiş konuşması. Yeni
 * oluşturulan taleplerde bu sabit kullanılmaz — ilk mesaj, talep formundaki
 * açıklamadan türetilir.
 *
 * ÖNEMLİ: Burada mesajlar EN YENİDEN EN ESKİYE doğru sıralanır — tıpkı
 * GiderEkle.tsx'teki SEED_GIDERLER gibi, bu projede extraRows ile tutulan
 * tüm listeler bu sırayla yazılır, çünkü store.addExtraRow() yeni satırı
 * dizinin BAŞINA ekler (prepend). Böylece canlı bir mesaj gönderildiğinde de
 * dizi tutarlı şekilde "en yeni en başta" kalır; ekranda doğru kronolojik
 * sırada (en eski üstte) göstermek için render anında dizi ters çevrilir
 * (bkz. aşağıdaki mesajlar.slice().reverse()). */
const SEED_MESAJLAR: Record<string, DestekMesajSeed[]> = {
  "MDST-201": [
    {
      gonderen: "Siz",
      mesaj:
        "Merhaba, son 2 gündür kestiğimiz e-faturalar GİB'e iletiliyor ama müşteri tarafında 10-15 dakika gecikmeli görünüyor. Bir entegrasyon sorunu mu var?",
      tarih: "05.11.2026 09:14",
    },
  ],
  "MDST-198": [
    {
      gonderen: "Destek Ekibi",
      mesaj:
        "Merhabalar, talebinizi aldık. Fatura kesim limitiniz, Ayarlar > Paketler sayfasından paket yükseltmesi yapılmadan da geçici olarak artırılabilir. Hesabınızı kontrol ediyoruz, kısa süre içinde dönüş yapacağız.",
      tarih: "28.10.2026 14:47",
    },
    {
      gonderen: "Siz",
      mesaj: "Aylık fatura kesim limitimiz doldu, bir üst pakete geçmeden limiti nasıl artırabilirim?",
      tarih: "28.10.2026 11:02",
    },
  ],
  "MDST-190": [
    {
      gonderen: "Destek Ekibi",
      mesaj: "Talebiniz çözümlendiği için kapatılmıştır. Başka bir sorunuz olursa yeni bir talep açabilirsiniz.",
      tarih: "15.10.2026 09:00",
    },
    {
      gonderen: "Destek Ekibi",
      mesaj:
        "Merhaba, Kullanıcı > Kullanıcı Ekle sayfasından rol bazlı yetkilendirme yapabilirsiniz; ilgili ekran görüntüsünü e-posta adresinize de ilettik.",
      tarih: "14.10.2026 16:05",
    },
    {
      gonderen: "Siz",
      mesaj: "Muhasebecimize sadece Raporlar ve Beyannameler modüllerini görebileceği bir kullanıcı açmak istiyorum, bu mümkün mü?",
      tarih: "14.10.2026 10:20",
    },
  ],
};

function buildSeedMesajlar(ticketId: string): Record<string, string>[] {
  const seeds = SEED_MESAJLAR[ticketId];
  if (!seeds) return [];
  return seeds.map((m, i) => ({
    __rowId: `${ticketId}-seed-${i}`,
    Gönderen: m.gonderen,
    Mesaj: m.mesaj,
    Tarih: m.tarih,
  }));
}

function formatNow() {
  const d = new Date();
  const tarih = d.toLocaleDateString("tr-TR");
  const saat = d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  return `${tarih} ${saat}`;
}

const CANNED_REPLIES = [
  "Merhaba, talebinizi aldık ve inceliyoruz. En kısa sürede size dönüş yapacağız.",
  "Mesajınız destek ekibimize ulaştı, konuyla ilgili uzman arkadaşımıza yönlendirildi.",
  "Talebiniz kaydedildi, ilgili ekibimiz kontrol ettikten sonra buradan bilgi verecek.",
];

function pickCannedReply(priority: string): string {
  if (priority === "Yüksek") {
    return "Talebinizi öncelikli olarak işleme aldık, ilgili ekibimiz en kısa sürede sizinle iletişime geçecek.";
  }
  return CANNED_REPLIES[Math.floor(Math.random() * CANNED_REPLIES.length)];
}

export function DestekSection() {
  const store = useMukellefStore();
  const tickets = store?.destekTicketleri ?? [];
  // ?ticket=<id> ile bildirim zilinden gelindiğinde ilgili talep otomatik
  // seçili başlasın — EticaretSiparisleri.tsx'teki ?highlight= ile aynı
  // desen. URL parametresi yoksa `selected` zaten tickets[0]'a düşer (bkz.
  // aşağıdaki `selected` ataması), bu yüzden ayrıca bir effect gerekmez.
  const [selectedId, setSelectedId] = useState<string | undefined>(() =>
    typeof window === "undefined"
      ? undefined
      : (new URLSearchParams(window.location.search).get("ticket") ?? undefined),
  );
  const [reply, setReply] = useState("");
  // Hangi talep için "Destek Ekibi yazıyor..." göstergesi aktif olduğunu
  // tutar — kullanıcı yanıt beklerken başka bir talebe geçerse gösterge
  // yanlış talepte görünmesin diye bir boolean değil, talep id'si tutulur.
  const [agentTypingFor, setAgentTypingFor] = useState<string | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const [newOpen, setNewOpen] = useState(false);
  const [newSubject, setNewSubject] = useState("");
  const [newPriority, setNewPriority] = useState("Orta");
  const [newCategory, setNewCategory] = useState(CATEGORY_OPTIONS[0]);
  const [newDescription, setNewDescription] = useState("");

  useEffect(() => {
    return () => {
      if (typingTimer.current) clearTimeout(typingTimer.current);
    };
  }, []);

  const selected = tickets.find((t) => t.id === selectedId) ?? tickets[0];

  const mesajSeed = useMemo(() => (selected ? buildSeedMesajlar(selected.id) : []), [selected?.id]);
  const mesajlar = store?.getExtraRows(selected ? destekMesajStoreKey(selected.id) : "__none__", mesajSeed) ?? mesajSeed;

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [mesajlar.length, agentTypingFor]);

  /** Mesaj gönderildikten sonra, gerçek bir insan destek temsilcisi yokken
   * de akışın canlı hissetmesi için kısa bir gecikmeyle otomatik bir onay
   * mesajı ekler ve talebi "İşlemde" durumuna taşır. */
  const scheduleAgentReply = (ticketId: string, priority: string, alreadyIslemde: boolean) => {
    setAgentTypingFor(ticketId);
    typingTimer.current = setTimeout(() => {
      store?.addExtraRow(
        destekMesajStoreKey(ticketId),
        {
          __rowId: `msg-${Date.now()}-agent`,
          Gönderen: "Destek Ekibi",
          Mesaj: pickCannedReply(priority),
          Tarih: formatNow(),
        },
        [],
      );
      if (!alreadyIslemde) {
        store?.updateTicketStatus(ticketId, "İşlemde");
      }
      setAgentTypingFor((prev) => (prev === ticketId ? null : prev));
    }, 1400);
  };

  const gonder = () => {
    if (!selected || !reply.trim()) return;
    const wasKapali = selected.status === "Kapalı";
    const wasIslemde = selected.status === "İşlemde";
    store?.addExtraRow(
      destekMesajStoreKey(selected.id),
      {
        __rowId: `msg-${Date.now()}`,
        Gönderen: "Siz",
        Mesaj: reply.trim(),
        Tarih: formatNow(),
      },
      mesajSeed,
    );
    setReply("");
    if (wasKapali) {
      store?.updateTicketStatus(selected.id, "Açık");
    } else {
      store?.pushToast("Mesajınız iletildi.", "success");
    }
    scheduleAgentReply(selected.id, selected.priority, wasIslemde);
  };

  const submitNewTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim() || !store) return;
    const id = store.createTicket(newSubject.trim(), newPriority, newCategory);
    if (newDescription.trim()) {
      store.addExtraRow(
        destekMesajStoreKey(id),
        {
          __rowId: `msg-${Date.now()}`,
          Gönderen: "Siz",
          Mesaj: newDescription.trim(),
          Tarih: formatNow(),
        },
        [],
      );
    }
    setSelectedId(id);
    scheduleAgentReply(id, newPriority, false);
    setNewSubject("");
    setNewPriority("Orta");
    setNewCategory(CATEGORY_OPTIONS[0]);
    setNewDescription("");
    setNewOpen(false);
  };

  const tableRows = tickets.map((t) => ({
    ...t,
    Durum: t.status,
    Kategori: t.Kategori ?? "Diğer",
  }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <PageHeading
          title="Destek Taleplerim"
          subtitle="gelirler.net ekibine ilettiğiniz destek taleplerini ve mesaj geçmişinizi buradan takip edin"
        />
        <button
          type="button"
          onClick={() => setNewOpen(true)}
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <Plus size={13} />
          Yeni Talep Oluştur
        </button>
      </div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <DataTable
            searchable
            searchPlaceholder="Talep no, konu veya kategori ara..."
            columns={[
              { key: "id", label: "Talep No" },
              { key: "subject", label: "Konu" },
              { key: "Kategori", label: "Kategori" },
              { key: "Oluşturma Tarihi", label: "Tarih" },
              { key: "Durum", label: "Durum" },
            ]}
            rows={tableRows}
            rowKey={(row) => row.id}
            activeRowKey={selected?.id}
            onRowClick={(row) => {
              setSelectedId(row.id);
              setReply("");
            }}
            emptyMessage="Henüz destek talebiniz yok."
          />
        </div>

        <div className="w-full shrink-0 lg:w-[380px]">
          {selected ? (
            <Card className="flex flex-col gap-0 overflow-hidden p-0">
              <div className="flex items-start justify-between gap-2 border-b border-border p-4">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-muted-text">{selected.id}</span>
                  <span className="text-sm font-bold text-foreground">{selected.subject}</span>
                  <div className="flex items-center gap-3 text-[11px] text-muted-text">
                    <span>{selected.Kategori ?? "Diğer"}</span>
                    <span className="flex items-center gap-1">
                      <span className={cn("h-1.5 w-1.5 rounded-full", PRIORITY_DOT[selected.priority] ?? "bg-muted-text")} />
                      <span className={PRIORITY_TONE[selected.priority] ?? "text-foreground"}>{selected.priority} öncelik</span>
                    </span>
                  </div>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              <div className="flex max-h-[360px] min-h-[220px] flex-col gap-3 overflow-y-auto bg-muted-bg/40 p-4">
                {mesajlar.length === 0 ? (
                  <p className="m-auto text-center text-xs text-muted-text">
                    Bu talep için henüz mesaj yok. Aşağıdan ilk mesajınızı gönderin.
                  </p>
                ) : (
                  // store.addExtraRow yeni mesajı dizinin başına eklediği için
                  // mesajlar "en yeni en başta" tutulur — sohbet akışında en
                  // eski mesaj üstte görünsün diye burada ters çevrilir.
                  [...mesajlar].reverse().map((m) => {
                    const siz = m.Gönderen === "Siz";
                    return (
                      <div key={m.__rowId} className={cn("flex items-end gap-2", siz ? "justify-end" : "justify-start")}>
                        {!siz ? (
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                            <Headphones size={13} />
                          </div>
                        ) : null}
                        <div
                          className={cn(
                            "max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-snug",
                            siz ? "rounded-br-sm bg-primary text-white" : "rounded-bl-sm bg-card text-foreground",
                          )}
                        >
                          <p className="whitespace-pre-wrap">{m.Mesaj}</p>
                          <span className={cn("mt-1 block text-[10px]", siz ? "text-white/70" : "text-muted-text")}>
                            {siz ? "Siz" : "Destek Ekibi"} · {m.Tarih}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
                {agentTypingFor === selected.id ? (
                  <div className="flex items-end gap-2">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                      <Headphones size={13} />
                    </div>
                    <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-card px-3.5 py-2.5 text-xs text-muted-text">
                      <Loader2 size={12} className="animate-spin" />
                      Destek Ekibi yazıyor...
                    </div>
                  </div>
                ) : null}
                <div ref={threadEndRef} />
              </div>

              <div className="flex items-start gap-2 border-t border-border bg-amber-50 px-4 py-2 text-[11px] text-amber-900">
                <TriangleAlert size={13} className="mt-0.5 shrink-0" />
                <span>
                  <strong>Demo/Simülasyon:</strong> Bu ortamda gerçek bir destek temsilcisi bulunmuyor — &quot;Destek
                  Ekibi&quot; yanıtları otomatik üretilen örnek mesajlardır.
                </span>
              </div>

              <div className="flex flex-col gap-2 border-t border-border p-3">
                <label className="flex flex-col gap-1.5 text-sm">
                  <SectionLabel>DURUM</SectionLabel>
                  <select
                    value={selected.status}
                    onChange={(e) => store?.updateTicketStatus(selected.id, e.target.value)}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex items-end gap-2">
                  <textarea
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        gonder();
                      }
                    }}
                    rows={2}
                    placeholder="gelirler.net destek ekibine yaz... (Enter ile gönder)"
                    className="flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    disabled={!reply.trim()}
                    onClick={gonder}
                    aria-label="Gönder"
                    className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg bg-primary text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send size={14} />
                  </button>
                </div>
                {selected.status === "Kapalı" ? (
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-text">
                    <Clock size={11} />
                    Bu talep kapatıldı — mesaj gönderdiğinizde otomatik olarak yeniden açılır.
                  </p>
                ) : null}
              </div>
            </Card>
          ) : (
            <Card className="text-center text-sm text-muted-text">Görüntülenecek talep yok.</Card>
          )}
        </div>
      </div>

      {newOpen ? (
        <Modal title="Yeni Destek Talebi" onClose={() => setNewOpen(false)}>
          <form onSubmit={submitNewTicket} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Konu</span>
              <input
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Sorununuzu kısaca özetleyin"
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Kategori</span>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Öncelik</span>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Açıklama</span>
              <textarea
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                rows={4}
                placeholder="Sorununuzu detaylandırın — bu metin talebin ilk mesajı olarak kaydedilir"
                className="resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <button
              type="submit"
              disabled={!newSubject.trim()}
              className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={14} />
              Talebi Oluştur
            </button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
