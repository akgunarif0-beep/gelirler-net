import type { ReactNode } from "react";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";

function CheckItem({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-[14.5px] leading-relaxed text-[#334155]">
      <span className="text-success">✓</span>
      <span>{children}</span>
    </li>
  );
}

function CrossItem({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-[14.5px] leading-relaxed text-[#CBD5E1]">
      <span className="font-bold text-[#F87171]">✕</span>
      <span>{children}</span>
    </li>
  );
}

function FeatureCard({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={
        "box-border w-full max-w-[480px] rounded-2xl border border-border bg-card p-7 " +
        (className ?? "")
      }
    >
      {children}
    </div>
  );
}

function StatusRow({ label, status }: { label: string; status: ReactNode }) {
  return (
    <div className="flex items-center justify-between rounded-[10px] bg-background px-3.5 py-3">
      <span className="text-[13.5px] font-semibold text-foreground">{label}</span>
      {status}
    </div>
  );
}

function ConnectedBadge() {
  return (
    <span className="flex items-center gap-1.5 text-[12.5px] font-bold text-success">
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#059669"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
      Bağlı
    </span>
  );
}

function MiniTile({
  bg,
  stroke,
  label,
  path,
}: {
  bg: string;
  stroke: string;
  label: string;
  path: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-xl border border-border bg-background p-3.5">
      <div
        className="flex h-8 w-8 items-center justify-center rounded-lg"
        style={{ background: bg }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {path}
        </svg>
      </div>
      <span className="text-xs font-bold text-foreground">{label}</span>
    </div>
  );
}

function FeatureSection({
  id,
  reverse,
  shaded,
  iconBg,
  icon,
  title,
  description,
  bullets,
  panel,
}: {
  id?: string;
  reverse?: boolean;
  shaded?: boolean;
  iconBg: string;
  icon: ReactNode;
  title: string;
  description: string;
  bullets: ReactNode[];
  panel: ReactNode;
}) {
  return (
    <section
      id={id}
      className={
        "shrink-0 scroll-mt-24 px-8 py-16 lg:px-16" +
        (shaded ? " border-y border-border bg-card" : "")
      }
    >
      <div
        className={
          "flex flex-col items-center gap-10 lg:gap-16 " +
          (reverse ? "lg:flex-row-reverse" : "lg:flex-row")
        }
      >
        <div className="flex flex-1 flex-col gap-4">
          <div
            className="flex h-[46px] w-[46px] items-center justify-center rounded-xl"
            style={{ background: iconBg }}
          >
            {icon}
          </div>
          <h2 className="text-[28px] font-bold text-foreground">{title}</h2>
          <p className="max-w-[520px] text-[15.5px] leading-relaxed text-muted-text">
            {description}
          </p>
          <ul className="mt-2 flex max-w-[520px] flex-col gap-3 list-none p-0">
            {bullets}
          </ul>
        </div>
        <div className="flex flex-1 justify-center">{panel}</div>
      </div>
    </section>
  );
}

export default function OzelliklerPage() {
  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />

      {/* HERO */}
      <section className="shrink-0 px-8 pb-14 pt-16 text-center lg:px-16 lg:pt-[72px]">
        <div className="mx-auto mb-[22px] flex w-fit items-center gap-2 rounded-full bg-success-bg px-3.5 py-[7px] text-[13px] font-semibold text-success-text">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
          Tüm Özellikler
        </div>
        <h1 className="mx-auto mb-[18px] max-w-[760px] text-[34px] font-bold leading-tight tracking-[-0.5px] text-foreground sm:text-[44px]">
          Ofisiniz için ihtiyacınız olan her şey
        </h1>
        <p className="mx-auto max-w-[620px] text-[17px] leading-relaxed text-muted-text">
          Mükellef yönetiminden resmi entegrasyonlara, sektörel panellerden
          raporlamaya kadar — SMMM ofisinizi ve bağlı ekosisteminizi tek
          platformdan yönetmeniz için gereken her modül burada.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
          <Link
            href="/kayit-ol"
            className="rounded-[10px] bg-primary px-7 py-[15px] text-base font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            Ücretsiz Başla
          </Link>
          <Link
            href="/#fiyatlandirma"
            className="rounded-[10px] border-[1.5px] border-[#BFDBFE] bg-card px-7 py-[15px] text-base font-semibold text-primary"
          >
            Fiyatlandırmayı Gör
          </Link>
        </div>
      </section>

      {/* FEATURE 1: MÜKELLEF & EKOSİSTEM YÖNETİMİ */}
      <FeatureSection
        id="mukellef-ekosistem"
        shaded
        iconBg="#EFF6FF"
        icon={
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#1E40AF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
        }
        title="Mükellef & Ekosistem Yönetimi"
        description="Ofisinize bağlı tüm mükellefleri, ekip üyelerinizi ve hesap türlerini tek merkezden yönetin. Kim hangi mükellefe bakıyor, hangi işlem ne aşamada — tamamı anlık olarak görünür."
        bullets={[
          <CheckItem key="1">
            Sınırsız mükellef kartı: vergi no, sektör, sorumlu personel ve
            sözleşme durumu tek ekranda
          </CheckItem>,
          <CheckItem key="2">
            Mükellef bazlı yetkilendirme — her ekip üyesi yalnızca kendi
            portföyünü görür
          </CheckItem>,
          <CheckItem key="3">
            Hesap türü ayrımı: gerçek kişi, tüzel kişi, basit usul ve şirket
          </CheckItem>,
          <CheckItem key="4">
            Doküman ve sözleşme arşivi mükellef kartına otomatik bağlanır
          </CheckItem>,
          <CheckItem key="5">
            Personel değişikliğinde mükellef devir/teslim işlemi tek tıkla
            tamamlanır
          </CheckItem>,
        ]}
        panel={
          <FeatureCard>
            <div className="mb-[18px] flex items-center justify-between">
              <span className="text-sm font-semibold text-muted-text">
                Mükellef Portföyü
              </span>
              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-1 text-xs font-bold text-primary">
                128 mükellef
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {[
                { initials: "AY", color: "#1E40AF", name: "Aydın Tekstil Ltd. Şti.", status: "Aktif" },
                { initials: "DK", color: "#EA580C", name: "Demir Kuyumculuk", status: "Aktif" },
                { initials: "OK", color: "#7C3AED", name: "Oktay Hukuk Bürosu", status: "İnceleniyor" },
                { initials: "CM", color: "#059669", name: "Cem Medikal A.Ş.", status: "Aktif" },
              ].map((row) => (
                <div
                  key={row.name}
                  className="flex items-center justify-between rounded-[10px] bg-background px-3.5 py-3"
                >
                  <span className="flex items-center gap-2.5 text-[13.5px] font-semibold text-foreground">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white"
                      style={{ background: row.color }}
                    >
                      {row.initials}
                    </span>
                    {row.name}
                  </span>
                  <span
                    className={
                      "rounded-full px-2.5 py-[3px] text-[11.5px] font-bold " +
                      (row.status === "Aktif"
                        ? "bg-success-bg text-success-text"
                        : "bg-warning-bg text-warning-text")
                    }
                  >
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          </FeatureCard>
        }
      />

      {/* FEATURE 2: RESMİ ENTEGRASYONLAR */}
      <FeatureSection
        id="entegrasyonlar"
        reverse
        iconBg="#ECFDF5"
        icon={
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#059669"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 12l2 2 4-4"></path>
            <path d="M12 3a9 9 0 1 0 9 9c0-1.5-.4-3-1-4"></path>
          </svg>
        }
        title="Resmi Entegrasyonlar"
        description="SGK, GİB ve e-Devlet süreçlerinizi ayrı ayrı sistemlerde takip etmek yerine, tüm resmi işlemleri gelirler.net panelinden yönetin ve durumlarını anlık izleyin."
        bullets={[
          <CheckItem key="1">
            <b>SGK e-Bildirge:</b> aylık prim bildirgesi durumlarını ve
            tahakkukları panelden takip edin
          </CheckItem>,
          <CheckItem key="2">
            <b>GİB e-Beyanname:</b> KDV, muhtasar, gelir ve kurumlar
            beyannamelerinin süreç takibi
          </CheckItem>,
          <CheckItem key="3">
            <b>e-Fatura / e-Arşiv:</b> mükellef bazlı fatura akışını ve
            gönderim durumunu görün
          </CheckItem>,
          <CheckItem key="4">
            <b>e-Tebligat:</b> resmi tebligatlar geldiğinde ekibinize otomatik
            bildirim
          </CheckItem>,
          <CheckItem key="5">
            <b>e-Defter:</b> defter beratı yükleme takvimini ve onay durumunu
            izleyin
          </CheckItem>,
        ]}
        panel={
          <FeatureCard>
            <div className="mb-[18px] text-sm font-semibold text-muted-text">
              Entegrasyon Durumu
            </div>
            <div className="flex flex-col gap-2.5">
              <StatusRow label="SGK e-Bildirge" status={<ConnectedBadge />} />
              <StatusRow label="GİB e-Beyanname" status={<ConnectedBadge />} />
              <StatusRow label="e-Fatura / e-Arşiv" status={<ConnectedBadge />} />
              <StatusRow label="e-Tebligat" status={<ConnectedBadge />} />
              <StatusRow label="e-Defter" status={<ConnectedBadge />} />
            </div>
          </FeatureCard>
        }
      />

      {/* FEATURE 3: 10+ SEKTÖREL PANEL */}
      <FeatureSection
        id="sektorel-panel"
        shaded
        iconBg="#FFF7ED"
        icon={
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#EA580C"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="3" width="7" height="7" rx="1.5"></rect>
            <rect x="14" y="3" width="7" height="7" rx="1.5"></rect>
            <rect x="3" y="14" width="7" height="7" rx="1.5"></rect>
            <rect x="14" y="14" width="7" height="7" rx="1.5"></rect>
          </svg>
        }
        title="10+ Sektörel Panel"
        description="Her sektörün iş akışı farklıdır. Kuyumcudan doktora, avukattan oto kiralamaya kadar her iş koluna özel hazır panel şablonlarıyla, ofisiniz mükelleflerinize sektöre özel hizmet sunar."
        bullets={[
          <CheckItem key="1">
            Kuyumcu, dövizci, doktor, avukat, hal, oto kiralama, turizm
            acentesi, oto tamir ve daha fazlası
          </CheckItem>,
          <CheckItem key="2">
            Her panel, sektörün mevzuatına ve günlük iş akışına göre önceden
            yapılandırılmış
          </CheckItem>,
          <CheckItem key="3">
            Sektöre özel raporlama: kur takibi, stok, randevu, sözleşme —
            ihtiyaca göre değişir
          </CheckItem>,
          <CheckItem key="4">
            Yeni bir sektörel panel eklemek mevcut mükellef verinizi
            etkilemez
          </CheckItem>,
          <CheckItem key="5">
            Kurucu panelinden tüm sektörel panellerin lisans ve kullanım
            durumu tek ekranda
          </CheckItem>,
        ]}
        panel={
          <FeatureCard>
            <div className="mb-4 text-sm font-semibold text-muted-text">
              Sektörel Paneller
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <MiniTile
                bg="#FFF7ED"
                stroke="#EA580C"
                label="Kuyumcu"
                path={<path d="M6 3h12l4 6-10 12L2 9z"></path>}
              />
              <MiniTile
                bg="#EEF2FF"
                stroke="#4F46E5"
                label="Dövizci"
                path={<circle cx="12" cy="12" r="9"></circle>}
              />
              <MiniTile
                bg="#ECFDF5"
                stroke="#059669"
                label="Doktor"
                path={
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7z"></path>
                }
              />
              <MiniTile
                bg="#F5F3FF"
                stroke="#7C3AED"
                label="Avukat"
                path={
                  <>
                    <path d="M12 3v18"></path>
                    <path d="M5 7l-3 6a3 3 0 0 0 6 0z"></path>
                  </>
                }
              />
              <MiniTile
                bg="#FFFBEB"
                stroke="#D97706"
                label="Hal"
                path={
                  <>
                    <path d="M3 9l1-5h16l1 5"></path>
                    <path d="M4 9h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"></path>
                  </>
                }
              />
              <MiniTile
                bg="#EFF6FF"
                stroke="#2563EB"
                label="Oto Kiralama"
                path={
                  <path d="M5 17h14M5 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm14 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0z"></path>
                }
              />
              <MiniTile
                bg="#F0FDF4"
                stroke="#16A34A"
                label="Turizm"
                path={<circle cx="12" cy="12" r="10"></circle>}
              />
              <MiniTile
                bg="#FAF5FF"
                stroke="#9333EA"
                label="Oto Tamir"
                path={
                  <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"></path>
                }
              />
              <div className="flex items-center justify-center rounded-xl border border-sidebar bg-sidebar p-3.5">
                <span className="text-xs font-bold text-white">
                  +2 Daha
                </span>
              </div>
            </div>
          </FeatureCard>
        }
      />

      {/* FEATURE 4: RAPORLAMA & ANALİTİK */}
      <FeatureSection
        id="raporlama"
        reverse
        iconBg="#F5F3FF"
        icon={
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#7C3AED"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="20" x2="12" y2="10"></line>
            <line x1="18" y1="20" x2="18" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="16"></line>
          </svg>
        }
        title="Raporlama & Analitik"
        description="Ofisinizin ve bağlı işletmelerin mali durumunu tahmin etmeyin, görün. Gerçek zamanlı özetler ve özelleştirilebilir dashboardlarla doğru kararları hızla alın."
        bullets={[
          <CheckItem key="1">
            Gerçek zamanlı finansal özet: tahsilat, gider ve mükellef bazlı
            gelir dağılımı
          </CheckItem>,
          <CheckItem key="2">
            Lisans ve faturalama takibi — hangi ofis/işletme hangi planda, ne
            zaman yenileniyor
          </CheckItem>,
          <CheckItem key="3">
            Özelleştirilebilir dashboardlar: kendi KPI&apos;larınızı ekleyip
            çıkarabilirsiniz
          </CheckItem>,
          <CheckItem key="4">
            Sektörel işletmeler arası kıyaslamalı raporlar (kurucu panelinde)
          </CheckItem>,
          <CheckItem key="5">Tüm raporları PDF veya Excel olarak dışa aktarın</CheckItem>,
        ]}
        panel={
          <FeatureCard>
            <div className="mb-[18px] flex items-center justify-between">
              <span className="text-sm font-semibold text-muted-text">
                Aylık Finansal Özet
              </span>
              <span className="rounded-full bg-success-bg px-2.5 py-1 text-xs font-bold text-success-text">
                +12,4%
              </span>
            </div>
            <div className="mb-5 grid grid-cols-2 gap-3">
              <div className="rounded-[10px] bg-background p-3.5">
                <div className="mb-1 text-xs text-muted-text">
                  Toplam Tahsilat
                </div>
                <div className="text-xl font-bold text-foreground">
                  ₺486.200
                </div>
              </div>
              <div className="rounded-[10px] bg-background p-3.5">
                <div className="mb-1 text-xs text-muted-text">
                  Aktif Lisans
                </div>
                <div className="text-xl font-bold text-foreground">1.940</div>
              </div>
            </div>
            <div className="flex h-[90px] items-end gap-2.5">
              {[
                { h: "38%", c: "#DBEAFE" },
                { h: "55%", c: "#DBEAFE" },
                { h: "44%", c: "#BFDBFE" },
                { h: "68%", c: "#93C5FD" },
                { h: "60%", c: "#60A5FA" },
                { h: "88%", c: "#1E40AF" },
                { h: "100%", c: "#059669" },
              ].map((bar, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t-[6px]"
                  style={{ height: bar.h, background: bar.c }}
                />
              ))}
            </div>
          </FeatureCard>
        }
      />

      {/* FEATURE 5: GÖREV & SÜREÇ YÖNETİMİ */}
      <FeatureSection
        id="gorev-surec"
        shaded
        iconBg="#F0FDFA"
        icon={
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#0D9488"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="4" width="18" height="18" rx="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
        }
        title="Görev & Süreç Yönetimi"
        description="Hangi beyannamenin ne zaman verileceğini, hangi mükellefte hangi işin bekletildiğini ekibinize hatırlatmak artık sizin işiniz değil — gelirler.net bunu otomatik yapar."
        bullets={[
          <CheckItem key="1">
            Otomatik beyanname takvimi: KDV, muhtasar, geçici vergi ve yıllık
            beyan tarihleri önceden işlenir
          </CheckItem>,
          <CheckItem key="2">
            Süresi yaklaşan işler için ekibe ve mükellefe otomatik hatırlatma
          </CheckItem>,
          <CheckItem key="3">
            Görevleri ekip üyelerine atayın, önceliklendirin ve son tarih
            tanımlayın
          </CheckItem>,
          <CheckItem key="4">
            Durum takibi: Bekliyor, Devam Ediyor, Tamamlandı — tek bakışta
            ofis genel görünümü
          </CheckItem>,
          <CheckItem key="5">
            Gecikme riski taşıyan işler kırmızı etiketle otomatik öne çıkar
          </CheckItem>,
        ]}
        panel={
          <FeatureCard>
            <div className="mb-4 text-sm font-semibold text-muted-text">
              Bu Haftaki Görevler
            </div>
            <div className="flex flex-col gap-2.5">
              {[
                {
                  label: "KDV Beyannamesi — Aydın Tekstil",
                  status: "Bugün",
                  className: "bg-destructive-bg text-destructive",
                },
                {
                  label: "SGK Bildirgesi — Demir Kuyumculuk",
                  status: "2 gün kaldı",
                  className: "bg-warning-bg text-warning-text",
                },
                {
                  label: "Muhtasar Beyan — Cem Medikal",
                  status: "Devam Ediyor",
                  className: "bg-[#EFF6FF] text-primary",
                },
                {
                  label: "e-Defter Berat Yükleme — Oktay Hukuk",
                  status: "Tamamlandı",
                  className: "bg-success-bg text-success-text",
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between rounded-[10px] bg-background px-3.5 py-3"
                >
                  <span className="text-[13px] font-semibold text-foreground">
                    {row.label}
                  </span>
                  <span
                    className={
                      "rounded-full px-2.5 py-[3px] text-[11px] font-bold " +
                      row.className
                    }
                  >
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          </FeatureCard>
        }
      />

      {/* FEATURE 6: GÜVENLİK & UYUMLULUK */}
      <FeatureSection
        id="guvenlik"
        reverse
        iconBg="#FEF2F2"
        icon={
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#DC2626"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
          </svg>
        }
        title="Güvenlik & Uyumluluk"
        description="Mükelleflerinize ait mali ve kişisel veriler hassastır. gelirler.net verilerinizi KVKK'ya uygun şekilde işler, şifreler ve düzenli olarak yedekler."
        bullets={[
          <CheckItem key="1">KVKK uyumlu veri işleme ve saklama politikaları</CheckItem>,
          <CheckItem key="2">
            Tüm veriler aktarım ve saklama sırasında uçtan uca şifrelenir
          </CheckItem>,
          <CheckItem key="3">
            Otomatik ve düzenli veri yedekleme, felaket kurtarma planı
          </CheckItem>,
          <CheckItem key="4">
            Rol bazlı erişim kontrolü — her kullanıcı yalnızca yetkili olduğu
            alanı görür
          </CheckItem>,
          <CheckItem key="5">Oturum ve işlem kayıtları ile tam izlenebilirlik</CheckItem>,
        ]}
        panel={
          <FeatureCard className="flex flex-col items-center gap-5 p-9">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive-bg">
              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#DC2626"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                <path d="M9 12l2 2 4-4"></path>
              </svg>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              {[
                "KVKK Uyumlu",
                "Uçtan Uca Şifreleme",
                "Günlük Yedekleme",
                "Rol Bazlı Erişim",
                "İşlem Kayıtları",
              ].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-border bg-background px-4 py-2 text-[13px] font-semibold text-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          </FeatureCard>
        }
      />

      {/* ESKİDEN vs GELİRLER.NET İLE */}
      <section className="shrink-0 bg-sidebar px-8 py-[76px] lg:px-16">
        <div className="mx-auto mb-12 max-w-[600px] text-center">
          <h2 className="mb-3.5 text-[32px] font-bold text-white">
            Excel ve WhatsApp&apos;tan gelirler.net&apos;e
          </h2>
          <p className="text-[15.5px] leading-relaxed text-[#94A3B8]">
            Dağınık tablolar ve mesaj grupları yerine, tek panelde düzenli ve
            kontrollü bir ofis yönetimi.
          </p>
        </div>
        <div className="mx-auto grid max-w-[1040px] grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#334155] bg-[#1E293B] p-8">
            <div className="mb-5 text-[13px] font-bold tracking-wide text-[#94A3B8]">
              ESKİDEN
            </div>
            <ul className="flex list-none flex-col gap-4 p-0">
              <CrossItem>
                Excel tablolarında dağınık ve sürüm karmaşası yaşanan mükellef
                bilgileri
              </CrossItem>
              <CrossItem>
                WhatsApp gruplarında kaybolan hatırlatmalar ve talepler
              </CrossItem>
              <CrossItem>
                Beyanname tarihlerini elle takip etme, unutma riski
              </CrossItem>
              <CrossItem>
                Her sektörel işletme için ayrı ayrı manuel çözüm arayışı
              </CrossItem>
              <CrossItem>
                Yetkilendirme olmadan herkesin her mükellefe erişimi
              </CrossItem>
            </ul>
          </div>
          <div className="rounded-2xl border-2 border-primary bg-card p-8 shadow-[0_20px_44px_-24px_rgba(30,64,175,0.5)]">
            <div className="mb-5 text-[13px] font-bold tracking-wide text-primary">
              GELİRLER.NET İLE
            </div>
            <ul className="flex list-none flex-col gap-4 p-0">
              <CheckItem>
                Tüm mükellefler tek panelde, anlık güncel ve tek doğru kaynak
              </CheckItem>
              <CheckItem>
                Görevler ve hatırlatmalar otomatik atanır, kimse bir işi
                kaçırmaz
              </CheckItem>
              <CheckItem>
                Beyanname takvimi otomatik uyarır, gecikme riski sıfıra iner
              </CheckItem>
              <CheckItem>
                10+ sektöre özel hazır panel, ekstra yazılım arayışına gerek
                kalmaz
              </CheckItem>
              <CheckItem>
                Rol bazlı yetkilendirme ile herkes yalnızca görmesi gerekeni
                görür
              </CheckItem>
            </ul>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="shrink-0 px-8 py-[76px] text-center lg:px-16">
        <h2 className="mb-4 text-[30px] font-bold text-foreground">
          Bu özelliklerin hepsini bugün deneyin
        </h2>
        <p className="mb-7 text-base text-muted-text">
          Kurulum 2 dakika sürer, kredi kartı bilgisi istemiyoruz.
        </p>
        <Link
          href="/kayit-ol"
          className="rounded-[10px] bg-primary px-8 py-4 text-base font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          Ücretsiz Hesap Oluştur
        </Link>
      </section>

      <PublicFooter />
    </div>
  );
}
