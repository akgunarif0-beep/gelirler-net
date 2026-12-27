import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { YASAL_METINLER, yasalLink, yasalMetin, type Paragraf } from "@/lib/yasal-metinler";

export function generateStaticParams() {
  return YASAL_METINLER.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const m = yasalMetin((await params).slug);
  return m ? { title: `${m.baslik} | gelirler.net`, description: m.ozet } : {};
}

function ParagrafGoster({ p }: { p: Paragraf }) {
  if (typeof p === "string") return <p className="text-[14.5px] leading-[1.75] text-foreground/85">{p}</p>;
  return (
    <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[14.5px] leading-[1.7] text-foreground/85">
      {p.maddeler.map((m) => (
        <li key={m}>{m}</li>
      ))}
    </ul>
  );
}

const tarih = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });

export default async function YasalSayfa({ params }: { params: Promise<{ slug: string }> }) {
  const m = yasalMetin((await params).slug);
  if (!m) notFound();
  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />
      <section className="px-6 py-12 lg:px-16">
        <div className="mx-auto grid max-w-[1040px] grid-cols-1 gap-10 lg:grid-cols-[220px_1fr]">
          <nav aria-label="Yasal metinler" className="order-2 lg:order-1">
            <div className="mb-3 text-[11.5px] font-bold uppercase tracking-[0.6px] text-muted-text">Yasal metinler</div>
            <div className="flex flex-col gap-1">
              {YASAL_METINLER.map((x) => (
                <Link
                  key={x.slug}
                  href={yasalLink(x.slug)}
                  className={
                    x.slug === m.slug
                      ? "rounded-lg bg-[#EFF6FF] px-3 py-2 text-[13px] font-semibold text-primary"
                      : "rounded-lg px-3 py-2 text-[13px] text-muted-text hover:bg-muted-bg hover:text-foreground"
                  }
                >
                  {x.baslik}
                </Link>
              ))}
            </div>
          </nav>
          <article className="order-1 flex flex-col gap-6 lg:order-2">
            <header className="flex flex-col gap-2 border-b border-border pb-5">
              <h1 className="text-[26px] font-bold text-foreground sm:text-[30px]">{m.baslik}</h1>
              <p className="text-sm text-muted-text">{m.ozet}</p>
              <p className="text-xs text-muted-text">Son güncelleme: {tarih(m.guncelleme)}</p>
            </header>
            {m.bolumler.map((b) => (
              <section key={b.baslik} className="flex flex-col gap-2.5">
                <h2 className="text-[16.5px] font-bold text-foreground">{b.baslik}</h2>
                {b.icerik.map((p, i) => (
                  <ParagrafGoster key={i} p={p} />
                ))}
              </section>
            ))}
          </article>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
