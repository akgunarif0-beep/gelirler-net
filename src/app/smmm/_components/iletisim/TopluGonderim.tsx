"use client";

import { useMemo, useState } from "react";
import { Calendar, Mail, MessageCircle, Send, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { useSmmmStore, type IletisimKanali } from "@/lib/smmm-store";

const KANALLAR: { kanal: IletisimKanali; icon: React.ElementType }[] = [
  { kanal: "E-posta", icon: Mail },
  { kanal: "SMS", icon: MessageCircle },
  { kanal: "WhatsApp", icon: MessageCircle },
];

export function TopluGonderimTab() {
  const store = useSmmmStore();
  const mukellefler = store?.mukellefListesi ?? [];

  const [kanallar, setKanallar] = useState<IletisimKanali[]>(["E-posta"]);
  const [sablonId, setSablonId] = useState("");
  const [konu, setKonu] = useState("");
  const [mesaj, setMesaj] = useState("");
  const [aliciAdlari, setAliciAdlari] = useState<string[]>([]);
  const [planliMi, setPlanliMi] = useState(false);
  const [planlananZaman, setPlanlananZaman] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);

  const tumuSecili = mukellefler.length > 0 && aliciAdlari.length === mukellefler.length;

  const toggleKanal = (k: IletisimKanali) =>
    setKanallar((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));

  const toggleAlici = (ad: string) =>
    setAliciAdlari((prev) => (prev.includes(ad) ? prev.filter((x) => x !== ad) : [...prev, ad]));

  const tumunuSecToggle = () => setAliciAdlari(tumuSecili ? [] : mukellefler.map((m) => m.name));

  const sablonSec = (id: string) => {
    setSablonId(id);
    const sablon = store?.gonderimSablonlari.find((s) => s.id === id);
    if (sablon) {
      setKonu(sablon.konu ?? "");
      setMesaj(sablon.icerik);
      if (!kanallar.includes(sablon.kanal)) setKanallar((prev) => [...prev, sablon.kanal]);
    }
  };

  const formGecerli = useMemo(
    () => kanallar.length > 0 && mesaj.trim().length > 0 && aliciAdlari.length > 0,
    [kanallar, mesaj, aliciAdlari],
  );

  const sifirla = () => {
    setMesaj("");
    setKonu("");
    setSablonId("");
    setAliciAdlari([]);
    setPlanliMi(false);
    setPlanlananZaman("");
  };

  const gonder = async () => {
    if (!formGecerli) {
      store?.pushToast("Lütfen en az bir kanal, bir alıcı ve bir mesaj girin.", "destructive");
      return;
    }
    if (planliMi) {
      if (!planlananZaman) {
        store?.pushToast("Lütfen bir gönderim tarihi/saati seçin.", "destructive");
        return;
      }
      store?.zamanlaGonder({
        kanallar,
        konu: konu.trim() || "(Konusuz)",
        mesaj: mesaj.trim(),
        aliciAdlari,
        planlananZamanRaw: planlananZaman,
      });
      sifirla();
      return;
    }
    setGonderiliyor(true);
    await new Promise((resolve) => setTimeout(resolve, 700 + Math.random() * 500));
    setGonderiliyor(false);
    store?.topluGonder({ kanallar, konu: konu.trim() || "(Konusuz)", mesaj: mesaj.trim(), aliciAdlari });
    sifirla();
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex items-start gap-2.5 border-amber-300 bg-amber-50 text-amber-900">
        <TriangleAlert size={16} className="mt-0.5 shrink-0" />
        <div className="text-xs leading-relaxed">
          <strong>Demo/Simülasyon:</strong> Bu ekrandan yapılan gönderimler gerçek bir e-posta/SMS/WhatsApp servisine
          bağlı değildir — hiçbir mesaj gerçekte iletilmez. Alıcıların &quot;Görüldü&quot; durumu, cihaz ve IP bilgisi
          (Gönderim Geçmişi sekmesinde) simüle edilmiştir.
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Card className="flex flex-col gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold text-muted-text">Kanal Seçimi</p>
            <div className="flex flex-wrap gap-2">
              {KANALLAR.map(({ kanal, icon: Icon }) => {
                const secili = kanallar.includes(kanal);
                return (
                  <button
                    key={kanal}
                    type="button"
                    onClick={() => toggleKanal(kanal)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                      secili
                        ? "border-[#0D9488] bg-[#0D9488]/10 text-[#0D9488]"
                        : "border-border bg-card text-foreground/70 hover:border-[#0D9488]/50",
                    )}
                  >
                    <Icon size={13} />
                    {kanal}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Şablon (opsiyonel)</span>
            <select
              value={sablonId}
              onChange={(e) => sablonSec(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
            >
              <option value="">Şablon seçmeden yaz</option>
              {(store?.gonderimSablonlari ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.ad} ({s.kanal})
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Konu (yalnızca e-posta için)</span>
            <input
              value={konu}
              onChange={(e) => setKonu(e.target.value)}
              placeholder="Örn. 2026 Yılı Vergi Levhanız Hazır"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Mesaj</span>
            <textarea
              value={mesaj}
              onChange={(e) => setMesaj(e.target.value)}
              rows={6}
              placeholder="Mükelleflerinize göndermek istediğiniz mesajı yazın..."
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
            />
          </label>

          <div className="flex flex-col gap-2 border-t border-border pt-3.5">
            <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <input
                type="checkbox"
                checked={planliMi}
                onChange={(e) => setPlanliMi(e.target.checked)}
                className="h-4 w-4 accent-[#0D9488]"
              />
              <Calendar size={13} />
              İleri tarihli (zamanlanmış) gönderim
            </label>
            {planliMi ? (
              <input
                type="datetime-local"
                value={planlananZaman}
                onChange={(e) => setPlanlananZaman(e.target.value)}
                className="w-fit rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              />
            ) : null}
          </div>

          <button
            type="button"
            onClick={gonder}
            disabled={gonderiliyor}
            className="flex w-fit items-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B7A70] disabled:opacity-60"
          >
            <Send size={14} />
            {gonderiliyor ? "Gönderiliyor..." : planliMi ? "Gönderimi Planla" : "Şimdi Gönder (Demo)"}
          </button>
        </Card>

        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-muted-text">
              Alıcılar {aliciAdlari.length > 0 ? `(${aliciAdlari.length} seçili)` : ""}
            </p>
            <button
              type="button"
              onClick={tumunuSecToggle}
              className="text-xs font-semibold text-[#0D9488] hover:underline"
            >
              {tumuSecili ? "Seçimi Kaldır" : "Tümünü Seç"}
            </button>
          </div>
          <div className="flex flex-col divide-y divide-border">
            {mukellefler.map((m) => (
              <label key={m.name} className="flex items-center gap-2.5 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={aliciAdlari.includes(m.name)}
                  onChange={() => toggleAlici(m.name)}
                  className="h-4 w-4 accent-[#0D9488]"
                />
                <span className="flex-1 text-foreground">{m.name}</span>
                <span className="text-[11px] text-muted-text">{m.vkn}</span>
              </label>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
