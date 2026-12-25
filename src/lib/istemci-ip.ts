/**
 * Ziyaretçinin gerçek IP adresi. Site Cloudflare arkasında olduğu için en
 * güvenilir kaynak Cloudflare'in yazdığı CF-Connecting-IP başlığıdır
 * (sunucu güvenlik duvarı yalnızca Cloudflare'den gelen bağlantıları kabul
 * ettiğinden bu başlık dışarıdan taklit edilemez). X-Forwarded-For'un ilk
 * değeri ise istemci tarafından uydurulabilir; yalnızca son çare olarak okunur.
 */
export function istemciIpBul(h: Headers): string | null {
  const cf = h.get("cf-connecting-ip")?.trim();
  if (cf) return cf.slice(0, 64);
  const gercek = h.get("x-real-ip")?.trim();
  if (gercek) return gercek.slice(0, 64);
  const xff = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return xff ? xff.slice(0, 64) : null;
}
