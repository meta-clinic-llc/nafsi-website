#!/usr/bin/env bash
set -euo pipefail

domain=audit.nafsihealth.com
webroot=/var/www/certbot
config=$(dirname "$(realpath "$0")")/$domain.conf
available=/etc/nginx/sites-available/$domain
enabled=/etc/nginx/sites-enabled/$domain

for path in "$available" "$enabled"; do
  if [[ -e "$path" || -L "$path" ]]; then
    printf 'An Nginx configuration already exists at %s\n' "$path" >&2
    exit 1
  fi
done

curl -fsS --max-time 8 -o /dev/null http://127.0.0.1:3107/
scratch=$(mktemp -d)
probe=
candidate=
created_available=0
created_enabled=0

cleanup() {
  local result=$?
  set +e
  if [[ -n "$probe" && -e "$probe" ]]; then sudo -n unlink "$probe"; fi
  if [[ -n "$candidate" && -e "$candidate" ]]; then sudo -n unlink "$candidate"; fi
  for file in "$scratch/http.conf" "$scratch/headers" "$scratch/home.html"; do
    if [[ -f "$file" ]]; then unlink "$file"; fi
  done
  rmdir "$scratch"
  if (( result != 0 )); then
    if (( created_enabled )); then sudo -n unlink "$enabled"; fi
    if (( created_available )); then sudo -n unlink "$available"; fi
    if (( created_enabled )); then
      sudo -n nginx -t && sudo -n systemctl reload nginx
    fi
  fi
  exit "$result"
}
trap cleanup EXIT

install_site() {
  candidate=$(sudo -n mktemp /etc/nginx/sites-available/.nafsi-audit.XXXXXXXX)
  sudo -n install -m 644 "$1" "$candidate"
  sudo -n mv -T "$candidate" "$available"
  created_available=1
  if (( ! created_enabled )); then
    sudo -n ln -s "$available" "$enabled"
    created_enabled=1
  fi
  sudo -n nginx -t
  sudo -n systemctl reload nginx
}

challenge_directory="$webroot/.well-known/acme-challenge"
sudo -n mkdir -p "$challenge_directory"
probe=$(sudo -n mktemp "$challenge_directory/nafsi-audit.XXXXXXXX")
token=$(basename "$probe")
printf '%s' "$token" | sudo -n tee "$probe" >/dev/null
sudo -n chmod 644 "$probe"

read_probe() {
  curl -fsS --max-time 8 --resolve "$domain:80:127.0.0.1" \
    "http://$domain/.well-known/acme-challenge/$token"
}

if [[ $(read_probe 2>/dev/null || true) != "$token" ]]; then
  awk '{print} /^}/ {exit}' "$config" |
    sed 's@return 301 https://audit\.nafsihealth\.com\$request_uri;@return 404;@' >"$scratch/http.conf"
  install_site "$scratch/http.conf"
  for _ in {1..10}; do
    if [[ $(read_probe 2>/dev/null || true) == "$token" ]]; then break; fi
    sleep 1
  done
  [[ $(read_probe) == "$token" ]]
fi

sudo -n certbot certonly --webroot -w "$webroot" -d "$domain" \
  --cert-name "$domain" --non-interactive --keep-until-expiring \
  --config /dev/null --no-directory-hooks

install_site "$config"
curl -fsS --retry 3 --retry-all-errors --retry-delay 2 --max-time 12 \
  --resolve "$domain:443:127.0.0.1" -D "$scratch/headers" -o "$scratch/home.html" "https://$domain/"
grep -qi '^x-robots-tag: noindex, nofollow' "$scratch/headers"
grep -Fq "https://$domain/wp-content/" "$scratch/home.html"
curl -fsS --max-time 8 --resolve nafsihealth.com:443:127.0.0.1 \
  -o /dev/null -w 'WordPress HTTP %{http_code}\n' https://nafsihealth.com/
printf 'HTTPS ready for %s\n' "$domain"
