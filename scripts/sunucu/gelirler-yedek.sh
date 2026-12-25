#!/usr/bin/env bash
# gelirler.net günlük yedekleme
#
#   bash gelirler-yedek.sh kur        → kurar / günceller (bir kez, root olarak)
#   gelirler-yedek yedekle            → tam yedek alır (her gece 03:30 zamanlayıcı çalıştırır)
#   gelirler-yedek yedekle --test     → tam yedek + geri yükleme testi (pazar günleri kendiliğinden)
#   gelirler-yedek kontrol            → yalnızca sunucu güvenlik/sağlık durumunu panele yazar
#   gelirler-yedek istek              → Kurucu Paneli'nden gelen "Şimdi Yedekle" isteklerini işler (5 dk'da bir)
#   gelirler-yedek durum              → son yedekleri listeler
#   gelirler-yedek uyari "mesaj"      → uyarı e-postası gönderir (systemd OnFailure kullanır)
#
# Her yedekte:
#   1) Veritabanı (public + auth şeması) pg_dump → bütünlük kontrolü (tüm tablolar dökümde mi?)
#   2) Supabase Storage dosyaları (tüm kovalar, ör. destek ekleri)
#   3) Sunucu ayarları (.env.local, Caddyfile, systemd birimleri, güvenlik duvarı, SSH anahtarları...)
#   Hepsi age ile ŞİFRELENİR (açık anahtar /etc/gelirler-backup.pub; gizli anahtar yalnızca sizin
#   bilgisayarınızda). Sunucuda 7 gün, Cloudflare R2'de 30 gün + her ayın 1'i "aylik/" klasöründe 1 yıl.
#   4) Pazar günleri: döküm, geçici bir PostgreSQL'e gerçekten geri yüklenir ve satır sayıları
#      canlı veritabanıyla karşılaştırılır (geri yükleme testi).
#   5) Sonuç Kurucu Paneli > Ayarlar > Yedekleme & Güvenlik ekranına yazılır; hata olursa ya da
#      26 saattir başarılı yedek yoksa e-posta uyarısı gönderilir.

set -Eeuo pipefail
umask 077

MOD="${1:-yedekle}"; [ $# -gt 0 ] && shift
YEDEK_ENV=/root/.gelirler-backup.env
APP_ENV=/home/gelirler/shared/.env.local
PUB=/etc/gelirler-backup.pub
DIR=/var/backups/gelirler
DURUM_DIR=/var/lib/gelirler-yedek
KILIT=/run/gelirler-yedek.lock
UZAK=yedek:gelirler-yedek
YEREL_SAKLA=7
KENDI=/usr/local/sbin/gelirler-yedek

[ "$(id -u)" -eq 0 ] || { echo "Bu betik root olarak çalışmalı."; exit 1; }

log() { echo "[$(date '+%F %T')] $*"; }

# .env dosyasından tek bir değeri okur (dosyayı kabukta çalıştırmadan)
envoku() {
  local f="$1" k="$2" v
  [ -r "$f" ] || return 0
  v=$(grep -E "^[[:space:]]*(export[[:space:]]+)?${k}=" "$f" | tail -1 | cut -d= -f2- | tr -d '\r') || true
  v="${v#\"}"; v="${v%\"}"; v="${v#\'}"; v="${v%\'}"
  printf '%s' "$v"
}

ayarlari_yukle() {
  DB_URL="${DB_URL:-$(envoku "$YEDEK_ENV" DB_URL)}"
  SB_URL="$(envoku "$APP_ENV" NEXT_PUBLIC_SUPABASE_URL)"; SB_URL="${SB_URL%/}"
  SB_KEY="$(envoku "$APP_ENV" SUPABASE_SECRET_KEY)"
  RESEND_KEY="$(envoku "$APP_ENV" RESEND_API_KEY)"
  MAIL_FROM="$(envoku "$APP_ENV" EMAIL_FROM)"; MAIL_FROM="${MAIL_FROM:-gelirler.net <dogrulama@gelirler.net>}"
  UYARI_EMAIL="$(envoku "$YEDEK_ENV" YEDEK_UYARI_EMAIL)"
  if [ -z "$UYARI_EMAIL" ]; then UYARI_EMAIL="$(envoku "$APP_ENV" DESTEK_BILDIRIM_EMAIL | cut -d, -f1 | tr -d ' ')"; fi
  export SB_URL SB_KEY
}

# ---------------------------------------------------------------- Supabase REST
sb() { # sb METHOD /rest/v1/... [json]
  local m="$1" p="$2" ek=()
  [ -n "$SB_URL" ] && [ -n "$SB_KEY" ] || return 1
  case "$SB_KEY" in eyJ*) ek+=(-H "Authorization: Bearer $SB_KEY");; esac
  [ $# -ge 3 ] && ek+=(--data-binary "$3")
  curl -fsS -m 20 -X "$m" "$SB_URL$p" -H "apikey: $SB_KEY" "${ek[@]}" \
    -H "Content-Type: application/json" -H "Prefer: return=representation"
}

# Anahtar=değer çiftlerinden JSON üretir: json k1 v1 k2 v2 ...  (değer "@sayi:", "@bool:", "@json:" önekli olabilir)
json() {
  python3 -I -c '
import json, sys
a = sys.argv[1:]; o = {}
for k, v in zip(a[::2], a[1::2]):
    if v.startswith("@sayi:"): v = v[6:]; o[k] = int(v) if v not in ("", "null") else None
    elif v.startswith("@bool:"): o[k] = v[6:] == "1"
    elif v.startswith("@json:"): o[k] = json.loads(v[6:] or "null")
    elif v == "@null": o[k] = None
    else: o[k] = v
print(json.dumps(o, ensure_ascii=False))' "$@"
}

simdi() { date -u +%Y-%m-%dT%H:%M:%SZ; }

kayit_ac() { # kayit_ac tur → KAYIT_ID
  local tur="$1" r
  r=$(sb POST /rest/v1/yedek_kayitlari "$(json tur "$tur" durum calisiyor basladi "$(simdi)" istek_eden sunucu)" 2>/dev/null) || { KAYIT_ID=""; return 0; }
  KAYIT_ID=$(printf '%s' "$r" | python3 -I -c 'import json,sys; print(json.load(sys.stdin)[0]["id"])' 2>/dev/null || true)
}
kayit_guncelle() { # kayit_guncelle json
  [ -n "${KAYIT_ID:-}" ] || return 0
  sb PATCH "/rest/v1/yedek_kayitlari?id=eq.$KAYIT_ID" "$1" >/dev/null 2>&1 || log "Panel kaydı güncellenemedi (yedek etkilenmez)."
}

# ---------------------------------------------------------------- E-posta
eposta() { # eposta konu metin
  local konu="$1" metin="$2"
  if [ -z "$RESEND_KEY" ] || [ -z "$UYARI_EMAIL" ]; then log "E-posta gönderilemedi: RESEND_API_KEY ya da uyarı adresi yok."; return 0; fi
  local govde
  govde=$(python3 -I -c 'import json,sys; print(json.dumps({"from":sys.argv[1],"to":[sys.argv[2]],"subject":sys.argv[3],"text":sys.argv[4]}, ensure_ascii=False))' \
    "$MAIL_FROM" "$UYARI_EMAIL" "$konu" "$metin")
  curl -fsS -m 20 https://api.resend.com/emails -H "Authorization: Bearer $RESEND_KEY" \
    -H "Content-Type: application/json" --data-binary "$govde" >/dev/null 2>&1 \
    && log "Uyarı e-postası gönderildi." || log "Uyarı e-postası gönderilemedi."
}

# ---------------------------------------------------------------- Sağlık / güvenlik durumu
saglik_json() {
  local ufw="yok" cf=0 acik=0 f2b="yok" yasak=0 sshp="bilinmiyor" oto=0 gunc="" guv="" reboot=0 disk bellek caddy uyg sert="" uptime_s kalkan=0
  if command -v ufw >/dev/null; then
    local st; st=$(ufw status 2>/dev/null || true)
    echo "$st" | head -1 | grep -q 'Status: active' && ufw=aktif || ufw=pasif
    cf=$(echo "$st" | grep -c -i cloudflare || true)
    acik=$(echo "$st" | grep -E '^(80|443)(/tcp)?[[:space:]]+(ALLOW|LIMIT)' | grep -vic cloudflare || true)
  fi
  if command -v fail2ban-client >/dev/null; then
    systemctl is-active -q fail2ban && f2b=aktif || f2b=pasif
    yasak=$(fail2ban-client status sshd 2>/dev/null | grep -i 'Total banned' | grep -oE '[0-9]+' | tail -1 || true)
  fi
  sshp=$(sshd -T 2>/dev/null | awk 'tolower($1)=="passwordauthentication"{print $2}' || true)
  grep -qs 'Unattended-Upgrade "1"' /etc/apt/apt.conf.d/20auto-upgrades && oto=1
  if [ -x /usr/lib/update-notifier/apt-check ]; then
    local ac; ac=$(/usr/lib/update-notifier/apt-check 2>&1 || true); gunc="${ac%%;*}"; guv="${ac##*;}"
  fi
  [ -f /var/run/reboot-required ] && reboot=1
  disk=$(df --output=pcent / | tail -1 | tr -dc '0-9')
  bellek=$(free | awk '/^Mem:/{printf "%d", ($2-$7)*100/$2}')
  systemctl is-active -q caddy && caddy=aktif || caddy=pasif
  uyg=$(curl -s -o /dev/null -w '%{http_code}' -m 8 http://127.0.0.1:3000/ || true)
  sert=$(echo | timeout 8 openssl s_client -connect 127.0.0.1:443 -servername gelirler.net 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2 || true)
  [ -n "$sert" ] && sert=$(date -u -d "$sert" +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || true)
  uptime_s=$(cut -d. -f1 /proc/uptime)
  [ -f /etc/cron.d/gelirler-kalkan ] && kalkan=1
  json ufw "$ufw" cloudflare_kurali "@sayi:${cf:-0}" acik_web_kurali "@sayi:${acik:-0}" fail2ban "$f2b" yasakli_ip "@sayi:${yasak:-0}" \
    ssh_sifre_girisi "${sshp:-bilinmiyor}" otomatik_guncelleme "@bool:$oto" bekleyen_guncelleme "@sayi:${gunc:-null}" \
    bekleyen_guvenlik "@sayi:${guv:-null}" yeniden_baslatma "@bool:$reboot" disk_yuzde "@sayi:${disk:-null}" bellek_yuzde "@sayi:${bellek:-null}" \
    caddy "$caddy" uygulama_http "@sayi:${uyg:-0}" sertifika_bitis "${sert:-@null}" calisma_sn "@sayi:${uptime_s:-0}" \
    kalkan_cron "@bool:$kalkan" olcum "$(simdi)"
}

# ---------------------------------------------------------------- Hata yönetimi
ADIM="başlangıç"; WORK=""; PGT=""
temizle() {
  if [ -n "$PGT" ] && [ -d "$PGT" ]; then
    runuser -u postgres -- "$PGBIN/pg_ctl" -D "$PGT/data" -m immediate stop >/dev/null 2>&1 || true
    rm -rf "$PGT"
  fi
  [ -n "$WORK" ] && rm -rf "$WORK"
  return 0
}
hata_yakala() {
  local kod=$? satir="$1" komut="$2"
  trap - ERR
  # Alt kabukta yakalanan hata üst kabuğa bırakılır (çift kayıt/e-posta olmasın)
  [ "$BASH_SUBSHELL" -gt 0 ] && exit "$kod"
  local mesaj="Yedek başarısız: $ADIM adımında hata (satır $satir, çıkış $kod): $komut"
  log "$mesaj"
  kayit_guncelle "$(json durum hatali bitti "$(simdi)" mesaj "$mesaj")"
  mkdir -p "$DURUM_DIR"; date +%s > "$DURUM_DIR/son-uyari"
  eposta "gelirler.net: YEDEK ALINAMADI" "$(hostname) sunucusunda $(date '+%d.%m.%Y %H:%M') yedeği başarısız oldu.

$mesaj

Son satırlar için sunucuda: journalctl -u gelirler-db-backup -n 50 --no-pager"
  temizle
  exit 1
}

# ---------------------------------------------------------------- Geri yükleme testi
PGBIN=""
pg_bin_bul() {
  local maj; maj=$(pg_dump --version | grep -oE '[0-9]+' | head -1)
  PGBIN="/usr/lib/postgresql/$maj/bin"
  [ -x "$PGBIN/initdb" ] && [ -x "$PGBIN/pg_ctl" ]
}

geri_yukleme_testi() { # dump_dosyasi canli_satir → TEST_SONUC, TEST_MESAJ, TEST_SATIR
  local dump="$1" canli="$2"
  TEST_SONUC=hatali; TEST_SATIR=""; TEST_MESAJ=""
  if ! pg_bin_bul; then TEST_MESAJ="PostgreSQL sunucu paketi yok (gelirler-yedek kur çalıştırın)"; return 0; fi
  PGT=$(mktemp -d /var/tmp/gelirler-geri-test.XXXXXX); chmod 700 "$PGT"; chown postgres: "$PGT"
  runuser -u postgres -- "$PGBIN/initdb" -D "$PGT/data" -A trust -U postgres -E UTF8 --no-sync >/dev/null
  runuser -u postgres -- "$PGBIN/pg_ctl" -D "$PGT/data" -l "$PGT/pg.log" -w -t 60 \
    -o "-k $PGT -c listen_addresses='' -c shared_buffers=32MB -c fsync=off -c max_connections=10" start >/dev/null
  local p=(psql -X -q -h "$PGT" -U postgres -v ON_ERROR_STOP=1)
  "${p[@]}" -d postgres -c "create role anon nologin; create role authenticated nologin; create role service_role nologin;" -c "create database geritest"
  local hatalar=0
  pg_restore -h "$PGT" -U postgres -d geritest -n public --no-owner --no-privileges "$dump" 2> "$PGT/restore.err" || true
  hatalar=$(grep -c 'error:' "$PGT/restore.err" || true)
  local beklenen geri satir
  beklenen=$(pg_restore -l "$dump" | grep -cE ' TABLE public ' || true)
  geri=$("${p[@]}" -d geritest -Atc "select count(*) from pg_tables where schemaname='public'")
  satir=$("${p[@]}" -d geritest -Atc "select coalesce(sum((xpath('/row/c/text()', query_to_xml(format('select count(*) c from %I.%I', schemaname, tablename), false, true, '')))[1]::text::bigint),0) from pg_tables where schemaname='public'")
  TEST_SATIR="$satir"
  local fark=$(( satir > canli ? satir - canli : canli - satir )) tolerans=$(( canli / 50 > 20 ? canli / 50 : 20 ))
  if [ "$geri" -eq "$beklenen" ] && [ "$geri" -gt 0 ] && [ "$fark" -le "$tolerans" ]; then
    TEST_SONUC=basarili; TEST_MESAJ="Geri yükleme testi başarılı: $geri/$beklenen tablo, $satir satır (canlı $canli)"
    [ "$hatalar" -gt 0 ] && TEST_MESAJ="$TEST_MESAJ, $hatalar önemsiz uyarı"
  else
    TEST_MESAJ="Geri yükleme testi SORUNLU: $geri/$beklenen tablo, $satir satır (canlı $canli), $hatalar hata. $(grep 'error:' "$PGT/restore.err" | head -2 | tr '\n' ' ')"
  fi
  runuser -u postgres -- "$PGBIN/pg_ctl" -D "$PGT/data" -m fast -w stop >/dev/null 2>&1 || true
  rm -rf "$PGT"; PGT=""
}

# ---------------------------------------------------------------- Storage dosyaları
depo_indir() { # depo_indir hedef_klasor → stdout: dosya_sayisi
  python3 -I - "$1" <<'PY'
import json, os, sys, urllib.request, urllib.parse
url, key, hedef = os.environ["SB_URL"], os.environ["SB_KEY"], sys.argv[1]
h = {"apikey": key}
if key.startswith("eyJ"): h["Authorization"] = "Bearer " + key
def istek(yol, govde=None):
    v = None if govde is None else json.dumps(govde).encode()
    r = urllib.request.Request(url + yol, data=v, headers={**h, "Content-Type": "application/json"}, method="POST" if v else "GET")
    with urllib.request.urlopen(r, timeout=60) as y: return y.read()
sayi = 0
for kova in json.loads(istek("/storage/v1/bucket")):
    kid = kova["id"]; yigin = [""]
    os.makedirs(os.path.join(hedef, kid), exist_ok=True)
    while yigin:
        onek = yigin.pop(); ofs = 0
        while True:
            liste = json.loads(istek("/storage/v1/object/list/" + urllib.parse.quote(kid), {"prefix": onek, "limit": 1000, "offset": ofs}))
            for o in liste:
                yol = (onek + "/" if onek else "") + o["name"]
                if o.get("id") is None: yigin.append(yol); continue
                yerel = os.path.normpath(os.path.join(hedef, kid, yol))
                if not yerel.startswith(os.path.join(hedef, kid)): continue
                os.makedirs(os.path.dirname(yerel), exist_ok=True)
                with open(yerel, "wb") as f: f.write(istek("/storage/v1/object/" + urllib.parse.quote(kid) + "/" + urllib.parse.quote(yol)))
                sayi += 1
            if len(liste) < 1000: break
            ofs += 1000
print(sayi)
PY
}

AYAR_YOLLARI=(
  /home/gelirler/shared/.env.local /etc/caddy /root/.gelirler-backup.env /root/.config/rclone/rclone.conf
  /etc/gelirler-backup.pub /etc/systemd/system/gelirler-db-backup.service /etc/systemd/system/gelirler-db-backup.timer
  /etc/systemd/system/gelirler-db-backup.service.d /etc/systemd/system/gelirler-db-backup.timer.d
  /etc/systemd/system/gelirler-yedek-istek.service /etc/systemd/system/gelirler-yedek-istek.timer
  /etc/systemd/system/gelirler-yedek-uyari.service /usr/local/bin/gelirler-db-backup /usr/local/sbin/gelirler-yedek
  /usr/local/sbin/gelirler-kalkan /usr/local/bin/gelirler-deploy /etc/cron.d/gelirler-kalkan
  /etc/ufw/user.rules /etc/ufw/user6.rules /etc/fail2ban/jail.d/gelirler.local /etc/sysctl.d/99-gelirler-kalkan.conf
  /etc/ssh/sshd_config /etc/ssh/sshd_config.d /root/.ssh/authorized_keys /etc/systemd/system/gelirler.service
)

sifrele() { age -R "$PUB" -o "$2.tmp" "$1"; mv "$2.tmp" "$2"; }
boyut() { stat -c %s "$1"; }

# ---------------------------------------------------------------- Ana yedek
yedekle() {
  local tur=otomatik test=0
  while [ $# -gt 0 ]; do case "$1" in --tur) tur="$2"; shift 2;; --kayit) KAYIT_ID="$2"; shift 2;; --test) test=1; shift;; *) shift;; esac; done
  [ "$(date +%u)" = 7 ] && test=1
  ayarlari_yukle
  trap 'hata_yakala $LINENO "$BASH_COMMAND"' ERR
  trap temizle EXIT
  local bas; bas=$(date +%s)
  if [ -n "${KAYIT_ID:-}" ]; then kayit_guncelle "$(json durum calisiyor basladi "$(simdi)")"; else kayit_ac "$tur"; fi

  ADIM="hazırlık ($YEDEK_ENV içinde DB_URL yok)"
  [ -n "$DB_URL" ] || { false; }
  for k in pg_dump pg_restore psql age python3 curl; do ADIM="hazırlık ($k komutu bulunamadı)"; command -v "$k" >/dev/null; done
  ADIM="hazırlık (age açık anahtarı $PUB yok)"
  [ -s "$PUB" ]
  mkdir -p "$DIR" "$DURUM_DIR"; chmod 700 "$DIR"
  WORK=$(mktemp -d "$DIR/.is.XXXXXX")
  local tarih; tarih=$(date +%Y-%m-%d_%H%M)
  local DB_OUT="$DIR/gelirler-db-$tarih.dump.age" DOSYA_OUT="$DIR/gelirler-dosya-$tarih.tar.gz.age" AYAR_OUT="$DIR/gelirler-ayar-$tarih.tar.gz.age"

  ADIM="canlı veritabanı sayımı"
  local canli_tablo canli_satir
  canli_tablo=$(psql "$DB_URL" -X -Atc "select count(*) from pg_tables where schemaname='public'")
  canli_satir=$(psql "$DB_URL" -X -Atc "select coalesce(sum((xpath('/row/c/text()', query_to_xml(format('select count(*) c from %I.%I', schemaname, tablename), false, true, '')))[1]::text::bigint),0) from pg_tables where schemaname='public'")

  ADIM="veritabanı dökümü"
  pg_dump "$DB_URL" -Fc --no-owner --no-privileges -n public -n auth -f "$WORK/db.dump"

  ADIM="döküm bütünlük kontrolü"
  local dokum_tablo
  dokum_tablo=$(pg_restore -l "$WORK/db.dump" | grep -cE ' TABLE DATA public ' || true)
  if [ "$dokum_tablo" -lt "$canli_tablo" ]; then ADIM="döküm bütünlük kontrolü ($dokum_tablo/$canli_tablo tablo)"; false; fi

  local TEST_SONUC="" TEST_MESAJ="" TEST_SATIR=""
  if [ "$test" = 1 ]; then ADIM="geri yükleme testi"; geri_yukleme_testi "$WORK/db.dump" "$canli_satir"; log "$TEST_MESAJ"; fi

  ADIM="veritabanı şifreleme"
  sifrele "$WORK/db.dump" "$DB_OUT"
  rm -f "$WORK/db.dump"

  ADIM="Storage dosyaları"
  local dosya_sayisi=0
  if [ -n "$SB_URL" ] && [ -n "$SB_KEY" ]; then
    mkdir -p "$WORK/dosyalar"
    dosya_sayisi=$(depo_indir "$WORK/dosyalar")
    tar -C "$WORK" -czf "$WORK/dosya.tar.gz" dosyalar
    sifrele "$WORK/dosya.tar.gz" "$DOSYA_OUT"
  fi

  ADIM="sunucu ayarları"
  local mevcut=() y
  for y in "${AYAR_YOLLARI[@]}"; do [ -e "$y" ] && mevcut+=("$y"); done
  tar -czf "$WORK/ayar.tar.gz" --absolute-names "${mevcut[@]}" 2>/dev/null || [ -s "$WORK/ayar.tar.gz" ]
  sifrele "$WORK/ayar.tar.gz" "$AYAR_OUT"

  ADIM="sunucudaki eski yedekleri temizleme"
  local on
  for on in gelirler-db gelirler-dosya gelirler-ayar; do
    find "$DIR" -maxdepth 1 -name "$on-*.age" -printf '%T@ %p\n' | sort -rn | tail -n +$((YEREL_SAKLA + 1)) | cut -d' ' -f2- | xargs -r rm -f
  done

  ADIM="Cloudflare R2'ye kopyalama"
  local bulut=0 dosyalar=("$DB_OUT" "$AYAR_OUT") f
  [ -f "$DOSYA_OUT" ] && dosyalar+=("$DOSYA_OUT")
  if command -v rclone >/dev/null && rclone listremotes 2>/dev/null | grep -q '^yedek:'; then
    printf '%s\n' "${dosyalar[@]##*/}" > "$WORK/liste"
    rclone copy --files-from "$WORK/liste" "$DIR" "$UZAK/" --retries 3
    ADIM="R2 doğrulama"
    rclone check --one-way --size-only --files-from "$WORK/liste" "$DIR" "$UZAK/" 2>/dev/null
    if [ "$(date +%d)" = 01 ]; then rclone copy --files-from "$WORK/liste" "$DIR" "$UZAK/aylik/" --retries 3; fi
    ADIM="R2 eski yedekleri temizleme"
    rclone delete --min-age 30d --exclude "aylik/**" "$UZAK/"
    bulut=1
  else
    ADIM="R2 bağlantısı (rclone 'yedek' tanımlı değil)"; false
  fi

  ADIM="panele yazma"
  local sure=$(( $(date +%s) - bas )) saglik mesaj
  saglik=$(set +e; trap - ERR; saglik_json) || saglik='{}'
  [ -n "$saglik" ] || saglik='{}'
  mesaj="Veritabanı $dokum_tablo tablo, $dosya_sayisi dosya, sunucu ayarları; R2'ye kopyalandı ve doğrulandı (${sure} sn)."
  [ -n "$TEST_MESAJ" ] && mesaj="$mesaj $TEST_MESAJ"
  kayit_guncelle "$(json durum basarili bitti "$(simdi)" db_boyut "@sayi:$(boyut "$DB_OUT")" \
    dosya_boyut "@sayi:$([ -f "$DOSYA_OUT" ] && boyut "$DOSYA_OUT" || echo null)" ayar_boyut "@sayi:$(boyut "$AYAR_OUT")" \
    dosya_sayisi "@sayi:$dosya_sayisi" tablo_sayisi "@sayi:$dokum_tablo" satir_sayisi "@sayi:${TEST_SATIR:-$canli_satir}" \
    geri_yukleme_testi "${TEST_SONUC:-@null}" bulut "@bool:$bulut" mesaj "$mesaj" saglik "@json:$saglik")"
  sb DELETE "/rest/v1/yedek_kayitlari?istendi=lt.$(date -u -d '400 days ago' +%Y-%m-%dT%H:%M:%SZ)" >/dev/null 2>&1 || true
  date +%s > "$DURUM_DIR/son-basarili"
  trap - ERR

  if [ "$TEST_SONUC" = hatali ]; then
    eposta "gelirler.net: geri yükleme testi sorunlu" "Yedek alındı ve R2'ye kopyalandı, ancak haftalık geri yükleme testi sorun buldu:

$TEST_MESAJ"
  fi
  log "Yedek tamam: $(basename "$DB_OUT") ($(du -h "$DB_OUT" | cut -f1)), $dosya_sayisi dosya, ayarlar; R2 doğrulandı. ${TEST_MESAJ}"
}

kontrol() {
  ayarlari_yukle
  [ -n "${KAYIT_ID:-}" ] || kayit_ac kontrol
  kayit_guncelle "$(json durum basarili basladi "$(simdi)" bitti "$(simdi)" mesaj "Sunucu güvenlik ve sağlık kontrolü" saglik "@json:$(saglik_json)")"
  log "Kontrol panele yazıldı."
}

# ---------------------------------------------------------------- Panel istekleri + gecikme bekçisi
istek() {
  ayarlari_yukle
  [ -n "$SB_URL" ] && [ -n "$SB_KEY" ] || exit 0
  # 2 saatten uzun "çalışıyor" kalan kayıtlar yarıda kesilmiştir
  sb PATCH "/rest/v1/yedek_kayitlari?durum=eq.calisiyor&basladi=lt.$(date -u -d '2 hours ago' +%Y-%m-%dT%H:%M:%SZ)" \
    "$(json durum hatali bitti "$(simdi)" mesaj "Yedekleme yarıda kesildi (sunucu yeniden başlamış olabilir).")" >/dev/null 2>&1 || true
  local r id tur
  r=$(sb GET "/rest/v1/yedek_kayitlari?durum=eq.bekliyor&order=istendi.asc&limit=1&select=id,tur" 2>/dev/null || echo '[]')
  read -r id tur < <(printf '%s' "$r" | python3 -I -c 'import json,sys
d=json.load(sys.stdin)
print(d[0]["id"], d[0]["tur"]) if d else print("")' 2>/dev/null || true) || true
  if [ -n "${id:-}" ]; then
    log "Panel isteği #$id ($tur) işleniyor"
    if [ "$tur" = kontrol ]; then KAYIT_ID="$id" kontrol; else "$0" yedekle --tur manuel --kayit "$id"; fi
  fi
  # Gecikme bekçisi: 26 saattir başarılı yedek yoksa günde bir kez uyar
  local son; son=$(cat "$DURUM_DIR/son-basarili" 2>/dev/null || echo 0)
  if [ "$son" -gt 0 ] && [ $(( $(date +%s) - son )) -gt 93600 ]; then
    local isaret; isaret="$DURUM_DIR/gecikme-$(date +%F)"
    if [ ! -f "$isaret" ]; then
      touch "$isaret"
      eposta "gelirler.net: 26 saattir yedek alınmadı" "Son başarılı yedek: $(date -d "@$son" '+%d.%m.%Y %H:%M'). Sunucuda kontrol edin: systemctl status gelirler-db-backup.timer"
    fi
  fi
  find "$DURUM_DIR" -name 'gecikme-*' -mtime +7 -delete 2>/dev/null || true
}

uyari() {
  ayarlari_yukle
  local son; son=$(cat "$DURUM_DIR/son-uyari" 2>/dev/null || echo 0)
  # Betik hatayı zaten bildirdiyse (son 15 dk) tekrar e-posta atma
  [ $(( $(date +%s) - son )) -lt 900 ] && exit 0
  eposta "gelirler.net: YEDEK SERVİSİ ÇÖKTÜ" "${1:-Yedek servisi başarısız oldu.} Sunucuda: journalctl -u gelirler-db-backup -n 50 --no-pager"
}

durum() {
  echo "Sunucudaki yedekler ($DIR):"
  ls -lh "$DIR"/*.age 2>/dev/null | awk '{print "  "$5"\t"$9}' | sed "s#$DIR/##" | tail -21 || echo "  (yok)"
  local son; son=$(cat "$DURUM_DIR/son-basarili" 2>/dev/null || echo 0)
  [ "$son" -gt 0 ] && echo "Son başarılı yedek: $(date -d "@$son" '+%d.%m.%Y %H:%M')" || echo "Bu betikle henüz başarılı yedek alınmadı."
  systemctl list-timers --all --no-pager 2>/dev/null | grep -E 'gelirler-(db-backup|yedek)' | sed 's/^/  /' || true
}

# ---------------------------------------------------------------- Kurulum
kur() {
  echo "== gelirler.net yedekleme kurulumu =="
  [ -s "$PUB" ] || { echo "HATA: $PUB yok (age açık anahtarı). Mevcut yedek kurulumu bulunamadı."; exit 1; }
  [ -r "$YEDEK_ENV" ] || { echo "HATA: $YEDEK_ENV yok."; exit 1; }
  ayarlari_yukle
  [ -n "$DB_URL" ] || { echo "HATA: $YEDEK_ENV içinde DB_URL yok."; exit 1; }

  echo "-> Gerekli paketler"
  local maj; maj=$(pg_dump --version | grep -oE '[0-9]+' | head -1)
  if [ ! -x "/usr/lib/postgresql/$maj/bin/initdb" ]; then
    # Paket kurulunca kalıcı bir veritabanı sunucusu açılmasın: yalnızca test için ikili dosyalar gerekli
    mkdir -p /etc/postgresql-common
    grep -qs '^create_main_cluster' /etc/postgresql-common/createcluster.conf \
      && sed -i 's/^create_main_cluster.*/create_main_cluster = false/' /etc/postgresql-common/createcluster.conf \
      || echo 'create_main_cluster = false' >> /etc/postgresql-common/createcluster.conf
    DEBIAN_FRONTEND=noninteractive apt-get install -y -qq -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold "postgresql-$maj" >/dev/null \
      || echo "  ! postgresql-$maj kurulamadı; geri yükleme testi atlanacak."
    systemctl disable --now postgresql >/dev/null 2>&1 || true
  fi
  for k in age python3 curl openssl; do command -v "$k" >/dev/null || DEBIAN_FRONTEND=noninteractive apt-get install -y -qq "$k" >/dev/null; done
  command -v rclone >/dev/null && rclone listremotes | grep -q '^yedek:' || echo "  ! rclone 'yedek' (R2) tanımlı değil — yedekler hata verecek."

  echo "-> Uyarı e-posta adresi"
  if [ -z "$(envoku "$YEDEK_ENV" YEDEK_UYARI_EMAIL)" ]; then
    local adres=""
    if [ -t 0 ]; then read -rp "  Yedek hatalarında uyarı gidecek e-posta adresi (boş: ${UYARI_EMAIL:-yok}): " adres; fi
    adres="${adres:-$UYARI_EMAIL}"
    if [ -n "$adres" ]; then printf '\nYEDEK_UYARI_EMAIL=%s\n' "$adres" >> "$YEDEK_ENV"; chmod 600 "$YEDEK_ENV"; UYARI_EMAIL="$adres"; fi
  fi
  echo "  Uyarılar: ${UYARI_EMAIL:-(adres yok — e-posta gönderilmeyecek)}"
  [ -n "$RESEND_KEY" ] || echo "  ! RESEND_API_KEY yok — e-posta gönderilemez."

  echo "-> Betik"
  if [ "$(readlink -f "$0")" != "$KENDI" ]; then install -m 700 "$0" "$KENDI"; fi
  ln -sf "$KENDI" /usr/local/bin/gelirler-yedek
  if [ -f /usr/local/bin/gelirler-db-backup ] && ! grep -q 'gelirler-yedek' /usr/local/bin/gelirler-db-backup; then
    cp -p /usr/local/bin/gelirler-db-backup /usr/local/bin/gelirler-db-backup.eski
  fi
  printf '#!/bin/sh\n# Yeni yedek betiğine yönlendirir (eski sürüm: gelirler-db-backup.eski)\nexec %s yedekle --tur otomatik "$@"\n' "$KENDI" > /usr/local/bin/gelirler-db-backup
  chmod 700 /usr/local/bin/gelirler-db-backup

  echo "-> Zamanlayıcılar"
  if [ ! -f /etc/systemd/system/gelirler-db-backup.timer ]; then
    cat > /etc/systemd/system/gelirler-db-backup.service <<'U'
[Unit]
Description=gelirler.net gecelik yedek
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/local/bin/gelirler-db-backup
U
    cat > /etc/systemd/system/gelirler-db-backup.timer <<'U'
[Unit]
Description=gelirler.net gecelik yedek zamanlayıcısı

[Timer]
OnCalendar=*-*-* 03:30:00

[Install]
WantedBy=timers.target
U
  fi
  mkdir -p /etc/systemd/system/gelirler-db-backup.service.d /etc/systemd/system/gelirler-db-backup.timer.d
  cat > /etc/systemd/system/gelirler-db-backup.service.d/gelirler.conf <<'U'
[Unit]
OnFailure=gelirler-yedek-uyari.service

[Service]
ExecStart=
ExecStart=/usr/local/sbin/gelirler-yedek yedekle --tur otomatik
TimeoutStartSec=45min
Nice=10
IOSchedulingClass=best-effort
IOSchedulingPriority=7
U
  cat > /etc/systemd/system/gelirler-db-backup.timer.d/gelirler.conf <<'U'
[Timer]
# Sunucu 03:30'da kapalıysa açılınca kaçırılan yedeği alır
Persistent=true
RandomizedDelaySec=0
U
  cat > /etc/systemd/system/gelirler-yedek-uyari.service <<'U'
[Unit]
Description=gelirler.net yedek hatası e-posta uyarısı

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/gelirler-yedek uyari "Gecelik yedek servisi (gelirler-db-backup) başarısız oldu ya da zaman aşımına uğradı."
U
  cat > /etc/systemd/system/gelirler-yedek-istek.service <<'U'
[Unit]
Description=gelirler.net Kurucu Paneli yedek istekleri ve gecikme bekçisi
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/bin/flock -n /run/gelirler-yedek.lock /usr/local/sbin/gelirler-yedek istek
TimeoutStartSec=45min
Nice=10
U
  cat > /etc/systemd/system/gelirler-yedek-istek.timer <<'U'
[Unit]
Description=gelirler.net yedek istekleri (5 dakikada bir)

[Timer]
OnBootSec=3min
OnUnitActiveSec=5min

[Install]
WantedBy=timers.target
U
  # Gece yedeği de aynı kilidi kullansın (panel isteğiyle çakışmasın)
  sed -i 's#^ExecStart=/usr/local/sbin/gelirler-yedek yedekle --tur otomatik#ExecStart=/usr/bin/flock -w 1800 /run/gelirler-yedek.lock /usr/local/sbin/gelirler-yedek yedekle --tur otomatik#' \
    /etc/systemd/system/gelirler-db-backup.service.d/gelirler.conf
  systemctl daemon-reload
  systemctl enable --now gelirler-db-backup.timer gelirler-yedek-istek.timer >/dev/null
  mkdir -p "$DURUM_DIR"

  echo "-> İlk yedek + geri yükleme testi çalıştırılıyor (1-2 dk)..."
  echo
  if flock -w 600 "$KILIT" "$KENDI" yedekle --tur manuel --test; then
    echo; echo "KURULUM TAMAM ✓"
  else
    echo; echo "KURULUM BİTTİ ama ilk yedek HATA verdi — yukarıdaki satırları gönderin."
  fi
  durum
}

case "$MOD" in
  yedekle) yedekle "$@";;
  kontrol) kontrol;;
  istek) istek;;
  uyari) uyari "${1:-}";;
  durum) durum;;
  kur) kur;;
  *) echo "Kullanım: $0 {kur|yedekle [--test]|kontrol|istek|durum}"; exit 2;;
esac
