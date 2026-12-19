import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
