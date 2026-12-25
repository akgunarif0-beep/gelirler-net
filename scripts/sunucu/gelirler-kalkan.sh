#!/usr/bin/env bash
# gelirler.net sunucu koruma kalkanı
#
#   bash gelirler-kalkan.sh            → yalnızca KONTROL eder, hiçbir şeyi değiştirmez (rapor)
#   bash gelirler-kalkan.sh uygula     → korumaları kurar
#   bash gelirler-kalkan.sh cf-guncelle→ güvenlik duvarındaki Cloudflare IP listesini tazeler (haftalık cron)
#
# Kurulanlar:
#   1) Güvenlik duvarı (ufw): 80/443 yalnızca Cloudflare'den kabul edilir → sunucu IP'sini bulan
#      saldırgan Cloudflare'i atlayıp doğrudan saldıramaz. 3000 (Next.js) dışarıya kapanır.
#      SSH açık kalır (bağlantı denemesi sınırlı).
#   2) fail2ban: SSH'ye kaba kuvvet deneyen IP'leri otomatik yasaklar.
#   3) Otomatik güvenlik güncellemeleri (unattended-upgrades).
#   4) Çekirdek ağ sertleştirmesi (SYN flood koruması, sahte kaynak IP engeli vb.).
#   5) Cloudflare IP listesini haftalık tazeleyen cron.
#
# Güvenli tasarım: SSH portu hem sshd ayarından hem mevcut bağlantıdan okunup her zaman açık bırakılır;
# hiçbir adım parola girişini kapatmaz (bunu siz bilinçli yapmalısınız, rapor öneri verir).

set -uo pipefail
MOD="${1:-kontrol}"
LOG=/var/log/gelirler-kalkan.log

[ "$(id -u)" -eq 0 ] || { echo "Bu betik root olarak çalışmalı (sudo bash $0 $MOD)"; exit 1; }

renk() { printf '\033[%sm%s\033[0m\n' "$1" "$2"; }
baslik() { echo; renk "1;34" "== $1 =="; }
tamam() { renk "32" "  ✓ $1"; }
uyari() { renk "33" "  ! $1"; }
hata() { renk "31" "  ✗ $1"; }

CF_V4_YEDEK="173.245.48.0/20 103.21.244.0/22 103.22.200.0/22 103.31.4.0/22 141.101.64.0/18 108.162.192.0/18 190.93.240.0/20 188.114.96.0/20 197.234.240.0/22 198.41.128.0/17 162.158.0.0/15 104.16.0.0/13 104.24.0.0/14 172.64.0.0/13 131.0.72.0/22"
CF_V6_YEDEK="2400:cb00::/32 2606:4700::/32 2803:f800::/32 2405:b500::/32 2405:8100::/32 2a06:98c0::/29 2c0f:f248::/32"

cf_listeleri() {
  CF_V4=$(curl -fsS --max-time 15 https://www.cloudflare.com/ips-v4 2>/dev/null | tr '\n' ' ' || true)
  CF_V6=$(curl -fsS --max-time 15 https://www.cloudflare.com/ips-v6 2>/dev/null | tr '\n' ' ' || true)
  # İndirilen liste bozuksa gömülü yedek liste kullanılır
  echo "$CF_V4" | grep -qE '^([0-9]+\.){3}[0-9]+/[0-9]+' || CF_V4="$CF_V4_YEDEK"
  echo "$CF_V6" | grep -qE '^[0-9a-f:]+/[0-9]+' || CF_V6="$CF_V6_YEDEK"
}

ssh_portlari() {
  local p
  p=$(sshd -T 2>/dev/null | awk '/^port /{print $2}' | sort -u | tr '\n' ' ')
  # Şu anki SSH bağlantısının portu da (farklıysa) korunur
  if [ -n "${SSH_CONNECTION:-}" ]; then p="$p $(echo "$SSH_CONNECTION" | awk '{print $4}')"; fi
  echo "${p:-22}" | tr ' ' '\n' | grep -E '^[0-9]+$' | sort -u | tr '\n' ' '
}

caddy_hostlari() {
  local f
  for f in /etc/caddy/Caddyfile /etc/caddy/*.caddy /etc/caddy/conf.d/*; do
    [ -f "$f" ] || continue
    grep -oE '^[^#[:space:]{][^{]*\{' "$f" | tr -d '{' | tr ',' '\n' | sed 's/^ *//;s/ *$//' | grep -v '^$' || true
  done 2>/dev/null | sort -u
}

rapor() {
  baslik "Dinlenen portlar"
  ss -tlnpH 2>/dev/null | awk '{print "  " $4 "  " $6}' | sed 's/users:((//;s/,pid.*//' | sort -u
  if ss -tlnH | awk '{print $4}' | grep -qE '(^|:|\*)3000$'; then
    if ss -tlnH | awk '{print $4}' | grep -qE '^(0\.0\.0\.0|\*|\[::\]):3000$'; then uyari "Next.js (3000) tüm arayüzlerde dinliyor; güvenlik duvarı bunu dışarıya kapatacak."; else tamam "Next.js yalnızca yerelde dinliyor."; fi
  fi

  baslik "Güvenlik duvarı (ufw)"
  if command -v ufw >/dev/null; then ufw status verbose | sed 's/^/  /' | head -40; else uyari "ufw kurulu değil."; fi

  baslik "SSH"
  echo "  Portlar: $(ssh_portlari)"
  sshd -T 2>/dev/null | grep -E '^(permitrootlogin|passwordauthentication|pubkeyauthentication|maxauthtries) ' | sed 's/^/  /'
  if sshd -T 2>/dev/null | grep -q '^passwordauthentication yes'; then
    uyari "SSH parola ile girişe açık. Anahtarla girdiğinizi doğruladıktan sonra kapatmanız önerilir (aşağıdaki nota bakın)."
  else tamam "SSH parola girişi kapalı."; fi

  baslik "fail2ban"
  if command -v fail2ban-client >/dev/null; then fail2ban-client status 2>/dev/null | sed 's/^/  /'; else uyari "fail2ban kurulu değil."; fi

  baslik "Otomatik güvenlik güncellemeleri"
  if [ -f /etc/apt/apt.conf.d/20auto-upgrades ] && grep -q 'Unattended-Upgrade "1"' /etc/apt/apt.conf.d/20auto-upgrades; then tamam "Açık."; else uyari "Kapalı ya da kurulu değil."; fi
  if [ -f /var/run/reboot-required ]; then uyari "Bekleyen güncellemeler için yeniden başlatma gerekiyor."; fi

  baslik "Web sunucusu (Caddy)"
  if command -v caddy >/dev/null; then echo "  $(caddy version 2>/dev/null | head -1)"; echo "  Siteler:"; caddy_hostlari | sed 's/^/    /'; else uyari "Caddy bulunamadı."; fi
  if caddy_hostlari | grep -q 'srv\.gelirler\.net'; then uyari "srv.gelirler.net Cloudflare'den geçmiyor (DNS-only); güvenlik duvarı sonrası bu adres 80/443'ten erişilemez olur."; fi

  baslik "Yedekleme"
  local satir
  satir=$( (crontab -l 2>/dev/null; for u in gelirler; do crontab -l -u "$u" 2>/dev/null; done; cat /etc/cron.d/* 2>/dev/null) | grep -iE 'yedek|backup|pg_dump' || true)
  local zamanlayici
  zamanlayici=$(systemctl list-timers --all --no-pager 2>/dev/null | grep -iE 'gelirler.*(yedek|backup)' || true)
  if [ -n "$zamanlayici" ]; then tamam "Zamanlayıcı:"; echo "$zamanlayici" | sed 's/^/    /'; fi
  if [ -n "$satir" ]; then echo "$satir" | sed -E 's/(KEY|SECRET|PASSWORD|PASS|TOKEN)=[^ ]*/\1=***/Ig; s/^/  /'; elif [ -z "$zamanlayici" ]; then uyari "Yedekleme zamanlayıcısı (cron/systemd) bulunamadı."; fi
  if command -v gelirler-yedek >/dev/null; then gelirler-yedek durum 2>/dev/null | sed 's/^/  /'; fi
  for f in $(echo "$satir" | grep -oE '/[^ ]+\.(sh|mjs|js|py)|/usr/local/bin/[A-Za-z0-9_-]+' | sort -u); do
    [ -f "$f" ] && { echo "  --- $f (gizli değerler maskelendi) ---"; sed -E 's/((KEY|SECRET|PASSWORD|PASS|TOKEN)[A-Z_]*=)[^ ]+/\1***/Ig; s#(postgres(ql)?://[^:]+:)[^@]+@#\1***@#g' "$f" | sed 's/^/    /' | head -80; }
  done
  ls -1t /var/log/*yedek* /var/log/*backup* 2>/dev/null | head -3 | while read -r l; do echo "  Son günlük ($l):"; tail -5 "$l" | sed 's/^/    /'; done
}

ufw_kur() {
  baslik "Güvenlik duvarı kuruluyor"
  apt-get install -y -qq ufw >/dev/null || { hata "ufw kurulamadı"; return 1; }
  cf_listeleri
  local portlar; portlar=$(ssh_portlari)
  ufw --force default deny incoming >/dev/null
  ufw --force default allow outgoing >/dev/null
  for p in $portlar; do ufw limit "$p/tcp" comment 'SSH (sinirli)' >/dev/null; tamam "SSH $p açık (dakikada 6 deneme sınırıyla)"; done
  # Herkese açık eski 80/443 kurallarını kaldır (yalnızca Cloudflare'e izin verilecek)
  for kural in "80/tcp" "443/tcp" "80" "443" "http" "https" "Caddy" "WWW Full" "Nginx Full"; do ufw --force delete allow "$kural" >/dev/null 2>&1 || true; done
  ufw --force delete allow 3000 >/dev/null 2>&1 || true
  ufw --force delete allow 3000/tcp >/dev/null 2>&1 || true
  cf_kurallarini_yaz
  ufw --force enable >/dev/null
  tamam "ufw etkin: 80/443 yalnızca Cloudflare'den, 3000 dışarıya kapalı"
}

cf_kurallarini_yaz() {
  # Önce güncel bloklar eklenir (var olanlar atlanır), sonra listede olmayan eski
  # bloklar silinir — böylece güncelleme sırasında site bir an bile kapanmaz.
  local ip istenen
  istenen=" $CF_V4 $CF_V6 "
  for ip in $CF_V4 $CF_V6; do
    ufw allow proto tcp from "$ip" to any port 80,443 comment 'cloudflare' >/dev/null
  done
  ufw status numbered | grep 'cloudflare' | sed -E 's/^\[ *([0-9]+)\].* ALLOW IN +([^ ]+).*/\1 \2/' | sort -rn | while read -r no kaynak; do
    case "$istenen" in *" $kaynak "*) ;; *) ufw --force delete "$no" >/dev/null && uyari "Eski Cloudflare bloğu kaldırıldı: $kaynak" ;; esac
  done
  tamam "$(echo $CF_V4 $CF_V6 | wc -w) Cloudflare IP bloğu izinli"
}

fail2ban_kur() {
  baslik "fail2ban kuruluyor"
  apt-get install -y -qq fail2ban >/dev/null || { hata "fail2ban kurulamadı"; return 1; }
  cat > /etc/fail2ban/jail.d/gelirler.local <<'EOF'
[DEFAULT]
bantime  = 1h
findtime = 10m
maxretry = 5
backend  = systemd

[sshd]
enabled = true

# Tekrar tekrar yasaklanan IP'leri 1 hafta yasakla
[recidive]
enabled  = true
bantime  = 1w
findtime = 1d
maxretry = 3
EOF
  systemctl enable --now fail2ban >/dev/null 2>&1
  systemctl restart fail2ban
  tamam "SSH için 10 dakikada 5 hatalı deneme → 1 saat yasak; tekrarlayanlara 1 hafta"
}

guncelleme_kur() {
  baslik "Otomatik güvenlik güncellemeleri"
  apt-get install -y -qq unattended-upgrades >/dev/null
  cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
EOF
  tamam "Güvenlik güncellemeleri her gün otomatik kurulacak (otomatik yeniden başlatma yok)"
}

sysctl_kur() {
  baslik "Çekirdek ağ sertleştirmesi"
  cat > /etc/sysctl.d/99-gelirler-kalkan.conf <<'EOF'
# SYN flood'a karşı SYN çerezleri ve kuyruk
net.ipv4.tcp_syncookies = 1
net.ipv4.tcp_max_syn_backlog = 4096
net.ipv4.tcp_synack_retries = 3
# Sahte kaynak IP'li paketleri reddet
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1
# Yönlendirme / kaynak yönlendirmeli paketleri kabul etme
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv6.conf.all.accept_redirects = 0
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.all.accept_source_route = 0
net.ipv6.conf.all.accept_source_route = 0
# Yayın ping'lerine ve sahte ICMP hatalarına yanıt verme
net.ipv4.icmp_echo_ignore_broadcasts = 1
net.ipv4.icmp_ignore_bogus_error_responses = 1
net.ipv4.conf.all.log_martians = 1
EOF
  sysctl --system >/dev/null 2>&1 || true
  tamam "Uygulandı"
}

cron_kur() {
  local hedef=/usr/local/sbin/gelirler-kalkan
  install -m 0750 "$0" "$hedef" 2>/dev/null || cp "$0" "$hedef"
  chmod 0750 "$hedef"
  echo "17 4 * * 1 root $hedef cf-guncelle >> $LOG 2>&1" > /etc/cron.d/gelirler-kalkan
  tamam "Cloudflare IP listesi her pazartesi 04:17'de tazelenecek ($hedef)"
}

case "$MOD" in
  kontrol)
    rapor
    echo; renk "1" "Bu yalnızca bir rapordu, hiçbir şey değiştirilmedi. Korumaları kurmak için: bash $0 uygula"
    ;;
  uygula)
    exec > >(tee -a "$LOG") 2>&1
    echo "=== $(date '+%F %T') gelirler-kalkan uygula ==="
    if caddy_hostlari | grep -q 'srv\.gelirler\.net' && [ "${2:-}" != "--srv-kapansin" ]; then
      hata "Caddyfile'da srv.gelirler.net var ve bu adres Cloudflare'den geçmiyor."
      hata "Güvenlik duvarı sonrası erişilemez olur. Bilerek devam etmek için: bash $0 uygula --srv-kapansin"
      exit 2
    fi
    apt-get update -qq
    sysctl_kur
    guncelleme_kur
    fail2ban_kur
    ufw_kur
    cron_kur
    baslik "Son durum"
    rapor
    echo; renk "1;32" "Kalkan kuruldu. Site ve SSH'nin çalıştığını kontrol edin."
    ;;
  cf-guncelle)
    cf_listeleri
    command -v ufw >/dev/null && ufw status | grep -q 'Status: active' && cf_kurallarini_yaz
    ;;
  *)
    echo "Kullanım: bash $0 [kontrol|uygula|cf-guncelle]"; exit 1 ;;
esac
