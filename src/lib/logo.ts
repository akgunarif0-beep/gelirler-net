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
