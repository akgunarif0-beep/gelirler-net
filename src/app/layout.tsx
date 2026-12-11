import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "gelirler.net",
  description:
    "gelirler.net — SMMM, YMM ve sektörel işletmeler için tek panelden yönetim platformu.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- loaded
            as a plain <link> (not next/font) so the build doesn't depend on
            reaching fonts.googleapis.com at build time. */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      {/* suppressHydrationWarning on <html>/<body>: bazı tarayıcı
          eklentileri (reklam engelleyici, parola yöneticisi, "idle"
          dedektörleri vb.) React yüklenmeden önce <html>/<body>'ye rastgele
          class/attribute enjekte ediyor (ör. "bhdgmht idc0_350" gibi bizim
          Tailwind derlememizde hiç var olmayan sınıflar). Bu, React'in
          "hydration mismatch" uyarısına yol açar ama gerçek bir SSR/client
          tutarsızlığı değildir — sadece bu iki kökteki (children'a değil)
          mismatch'leri sessize alır. Bkz. https://react.dev/link/hydration-mismatch */}
      <body
        className="min-h-full flex flex-col bg-background text-foreground"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
