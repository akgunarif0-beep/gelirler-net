import type { NextConfig } from "next";

/**
 * İçerik Güvenlik Politikası (CSP): sayfanın yalnızca kendi sitemizden ve
 * açıkça izin verilen yerlerden (PayTR ödeme formu, Google Fonts) betik,
 * stil ve çerçeve yüklemesine izin verir. XSS ile araya sokulan dış betikler
 * ve sitenin başka sitelerde çerçeveye alınması (clickjacking) engellenir.
 * Geliştirme sunucusu eval kullandığı için yalnızca üretimde uygulanır.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.paytr.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self'",
  "frame-src 'self' https://www.paytr.com https://www.google.com https://maps.google.com",
  "worker-src 'self' blob:",
  "media-src 'self' blob: data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://www.paytr.com",
  "frame-ancestors 'self'",
  "upgrade-insecure-requests",
].join("; ");

const URETIM = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  // "X-Powered-By: Next.js" başlığı saldırganlara sürüm ipucu vermesin
  poweredByHeader: false,
  experimental: {
    // Destek taleplerine eklenen dosyalar (mesaj başına en fazla 20 MB, bkz.
    // src/lib/destek.ts) Server Action ile gönderildiği için varsayılan 1 MB
    // (Server Action) ve 10 MB (proxy) gövde sınırları yükseltilir.
    serverActions: { bodySizeLimit: "25mb" },
    proxyClientMaxBodySize: "25mb",
  },
  // Temel güvenlik başlıkları: clickjacking (X-Frame-Options), MIME-sniffing
  // (X-Content-Type-Options), yönlendirici sızıntısı (Referrer-Policy) ve
  // tarayıcı özelliklerinin izinsiz kullanımına (Permissions-Policy) karşı.
  // Strict-Transport-Security yalnızca gerçek bir HTTPS dağıtımında anlamlıdır
  // ve yerel http://localhost geliştirmesini etkilemez (tarayıcılar HSTS'i
  // yalnızca https üzerinden gelen yanıtlarda uygular).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "X-DNS-Prefetch-Control", value: "off" },
          { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
          ...(URETIM ? [{ key: "Content-Security-Policy", value: CSP }] : []),
        ],
      },
      {
        // PayTR ödeme formu (iFrame) sonuçta bu sayfaya yönlendirir; sayfa
        // kendi sitemizdeki iFrame içinde açılıp üst pencereye geçebilsin.
        source: "/lisans-satin-al/sonuc",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
      },
    ];
  },
};

export default nextConfig;
