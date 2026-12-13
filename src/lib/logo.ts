"use client";

/** Logoyu en fazla 800x320 piksele küçültüp PNG data URL'ine çevirir (kayıt
 * boyutunu küçük tutmak ve PDF'te net görünmesi için). */
export function logoKucult(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const okuyucu = new FileReader();
    okuyucu.onerror = () => reject(new Error("okunamadı"));
    okuyucu.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("resim değil"));
      img.onload = () => {
        const oran = Math.min(1, 800 / (img.naturalWidth || 800), 320 / (img.naturalHeight || 320));
        const w = Math.max(1, Math.round((img.naturalWidth || 800) * oran));
        const h = Math.max(1, Math.round((img.naturalHeight || 320) * oran));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("canvas"));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/png"));
      };
      img.src = String(okuyucu.result);
    };
    okuyucu.readAsDataURL(file);
  });
}

/** Teklif kalemi görselini en fazla 300x300 piksele küçültüp beyaz zeminli
 * JPEG data URL'ine çevirir. Teklif kaydında saklandığı için küçük tutulur
 * (genelde 10-30 KB); PDF'teki ~2 cm'lik hücre için fazlasıyla nettir. */
export function urunGorseliKucult(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const okuyucu = new FileReader();
    okuyucu.onerror = () => reject(new Error("okunamadı"));
    okuyucu.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("resim değil"));
      img.onload = () => {
        const nw = img.naturalWidth || 300;
        const nh = img.naturalHeight || 300;
        const oran = Math.min(1, 300 / nw, 300 / nh);
        const w = Math.max(1, Math.round(nw * oran));
        const h = Math.max(1, Math.round(nh * oran));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("canvas"));
        // Şeffaf PNG'ler (logolar) JPEG'de siyaha dönmesin diye beyaz zemin.
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(okuyucu.result);
    };
    okuyucu.readAsDataURL(file);
  });
}

/** Yapay zeka ile okunacak fiş/fatura dosyasını hazırlar: görseller en fazla
 * 1800 px'e küçültülüp JPEG'e çevrilir, PDF olduğu gibi gönderilir. */
export function fisDosyasiHazirla(file: File): Promise<{ turu: string; base64: string }> {
  return new Promise((resolve, reject) => {
    const okuyucu = new FileReader();
    okuyucu.onerror = () => reject(new Error("okunamadı"));
    if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
      okuyucu.onload = () => {
        const url = String(okuyucu.result);
        resolve({ turu: "application/pdf", base64: url.slice(url.indexOf(",") + 1) });
      };
      okuyucu.readAsDataURL(file);
      return;
    }
    okuyucu.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("resim değil"));
      img.onload = () => {
        const nw = img.naturalWidth || 1800;
        const nh = img.naturalHeight || 1800;
        const oran = Math.min(1, 1800 / Math.max(nw, nh));
        const w = Math.max(1, Math.round(nw * oran));
        const h = Math.max(1, Math.round(nh * oran));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("canvas"));
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const url = canvas.toDataURL("image/jpeg", 0.85);
        resolve({ turu: "image/jpeg", base64: url.slice(url.indexOf(",") + 1) });
      };
      img.src = String(okuyucu.result);
    };
    okuyucu.readAsDataURL(file);
  });
}
