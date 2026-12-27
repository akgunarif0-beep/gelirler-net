"use client";

import { useState } from "react";
import { registerStart } from "@/app/actions/kayit";
import { VERGI_DAIRELERI } from "@/lib/vergi-daireleri";
import { KAYIT_ROLLERI, type RoleSlug } from "@/lib/roles";
// (registerStart aynı server action modülünden geliyor; bu dosya yalnızca
// async fonksiyonları client'a köprü olarak sunar.)

export function KayitForm() {
  const [hesapTuru, setHesapTuru] = useState<"sahis" | "tuzel">("sahis");
  const [vknTckn, setVknTckn] = useState("");
  const [rol, setRol] = useState<RoleSlug>(KAYIT_ROLLERI[0]?.slug ?? "mukellef");

  return (
    <form action={registerStart} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5 text-sm sm:col-span-2">
        <span className="font-medium text-foreground">Hesap Türü</span>
        <div className="grid grid-cols-2 gap-2">
          <label
            className={
              "flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors " +
              (hesapTuru === "sahis"
                ? "border-primary bg-[#EFF6FF] text-primary"
                : "border-border bg-background text-foreground/70")
            }
          >
            <input
              type="radio"
              name="hesapTuru"
              value="sahis"
              checked={hesapTuru === "sahis"}
              onChange={() => setHesapTuru("sahis")}
              className="sr-only"
            />
            Şahıs
          </label>
          <label
            className={
              "flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors " +
              (hesapTuru === "tuzel"
                ? "border-primary bg-[#EFF6FF] text-primary"
                : "border-border bg-background text-foreground/70")
            }
          >
            <input
              type="radio"
              name="hesapTuru"
              value="tuzel"
              checked={hesapTuru === "tuzel"}
              onChange={() => setHesapTuru("tuzel")}
              className="sr-only"
            />
            Tüzel
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 text-sm sm:col-span-2">
        <span className="font-medium text-foreground">Hangi panelle devam etmek istersin?</span>
        <input type="hidden" name="rol" value={rol} />
        <div className="grid grid-cols-2 gap-2">
          {KAYIT_ROLLERI.map((role) => (
            <button
              key={role.slug}
              type="button"
              onClick={() => setRol(role.slug)}
              className={
                "flex flex-col items-start gap-1 rounded-lg border px-3 py-2 text-left transition-colors " +
                (rol === role.slug
                  ? "border-primary bg-[#EFF6FF]"
                  : "border-border bg-background hover:border-primary/40")
              }
            >
              <span
                className={
                  "text-sm font-semibold " +
                  (rol === role.slug ? "text-primary" : "text-foreground")
                }
              >
                {role.label.replace(" Paneli", "")}
              </span>
              <span className="text-[11px] text-muted-text">{role.description}</span>
            </button>
          ))}
        </div>
        <span className="text-[11px] text-muted-text">
          Girişinde doğrudan bu panel açılır — sonradan başka bir panele
          geçiş yapılamaz.
        </span>
      </div>

      <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
        <span className="font-medium text-foreground">{hesapTuru === "tuzel" ? "Firma Unvanı" : "Ad Soyad"}</span>
        <input
          type="text"
          name="adSoyadUnvan"
          required
          placeholder={hesapTuru === "tuzel" ? "Örn. Yıldız Tekstil Ltd. Şti." : "Örn. Ahmet Yıldız"}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-foreground">{hesapTuru === "tuzel" ? "Vergi Kimlik No (VKN)" : "TC Kimlik No (TCKN)"}</span>
        <input
          type="text"
          name="vknTckn"
          value={vknTckn}
          onChange={(e) => setVknTckn(e.target.value.replace(/\D/g, "").slice(0, 11))}
          required
          minLength={11}
          inputMode="numeric"
          placeholder="11 haneli VKN / TCKN"
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-foreground">Vergi Dairesi</span>
        <input
          type="text"
          name="vergiDairesi"
          list="kayit-vergi-daireleri"
          required
          placeholder="Örn. Beşiktaş VD"
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
        <datalist id="kayit-vergi-daireleri">
          {VERGI_DAIRELERI.map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-foreground">E-posta</span>
        <input
          type="email"
          name="email"
          required
          placeholder="ornek@ofisiniz.com"
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-foreground">Telefon</span>
        <input
          type="tel"
          name="telefon"
          required
          placeholder="05XX XXX XX XX"
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-foreground">Şifre</span>
        <input
          type="password"
          name="sifre"
          required
          minLength={8}
          placeholder="••••••••"
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-foreground">Şifre (Tekrar)</span>
        <input
          type="password"
          name="sifreTekrar"
          required
          minLength={8}
          placeholder="••••••••"
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
      </label>

      <label className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-foreground sm:col-span-2">
        <input type="checkbox" name="kosullar" required className="mt-0.5 shrink-0" />
        <span>
          <a href="/yasal/kullanim-sartlari" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">
            Kullanım Şartları
          </a>
          &apos;nı okudum ve kabul ediyorum;{" "}
          <a href="/yasal/kvkk-aydinlatma-metni" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">
            KVKK Aydınlatma Metni
          </a>
          &apos;ni okudum.
        </span>
      </label>

      <button
        type="submit"
        className="mt-1 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] sm:col-span-2"
      >
        Kayıt Ol
      </button>

      <p className="text-center text-[11px] leading-relaxed text-muted-text sm:col-span-2">
        Kayıt olduğunda hesabını doğrulaman için e-posta adresine 6 haneli bir kod gönderilir.
      </p>
    </form>
  );
}
