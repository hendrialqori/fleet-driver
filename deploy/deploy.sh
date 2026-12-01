#!/usr/bin/env bash
# Deploy Fleet Driver PWA di server (docs/DEPLOY.md).
#
#   ./deploy/deploy.sh            git pull + build + aktifkan rilis baru
#   ./deploy/deploy.sh rollback   kembali ke rilis sebelumnya
#
# Variabel (opsional): APP_DIR (default /var/www/fleet-driver),
# BRANCH (default main), KEEP (jumlah rilis disimpan, default 5).
#
# Struktur:
#   $APP_DIR/repo        clone git (berisi .env.production)
#   $APP_DIR/releases/*  hasil build per rilis
#   $APP_DIR/current     symlink ke rilis aktif (root Nginx)

set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/fleet-driver}"
BRANCH="${BRANCH:-main}"
KEEP="${KEEP:-5}"
REPO_DIR="$APP_DIR/repo"
RELEASES_DIR="$APP_DIR/releases"

# Rilis (path lengkap), terbaru dulu. Nama diawali timestamp → urut nama.
list_releases() {
  find "$RELEASES_DIR" -mindepth 1 -maxdepth 1 -type d | sort -r
}

log() { printf '\n\033[1;32m==>\033[0m %s\n' "$*"; }
fail() { printf '\n\033[1;31mGAGAL:\033[0m %s\n' "$*" >&2; exit 1; }

# Ganti symlink `current` secara atomik (tidak ada jeda tanpa situs).
activate() {
  ln -sfn "$1" "$APP_DIR/current.tmp"
  mv -Tf "$APP_DIR/current.tmp" "$APP_DIR/current"
}

deploy() {
  cd "$REPO_DIR" || fail "Repo tidak ada di $REPO_DIR"
  [[ -f .env.production ]] ||
    fail ".env.production belum ada. Salin dari .env.production.example lalu isi."

  log "Ambil kode terbaru ($BRANCH)"
  git fetch --prune origin
  git checkout -q "$BRANCH"
  git pull --ff-only origin "$BRANCH"
  local rev
  rev="$(git rev-parse --short HEAD)"

  log "Pasang dependensi"
  npm ci --no-audit --no-fund

  log "Build (cek tipe + vite build)"
  npm run build

  local release
  release="$RELEASES_DIR/$(date +%Y%m%d-%H%M%S)-$rev"
  mkdir -p "$RELEASES_DIR"
  cp -a dist "$release"

  log "Aktifkan rilis $(basename "$release")"
  activate "$release"

  log "Hapus rilis lama (simpan $KEEP terakhir)"
  list_releases | tail -n +"$((KEEP + 1))" | xargs -r rm -rf

  log "Selesai: $rev aktif. Driver akan melihat toast \"Versi baru tersedia\"."
}

rollback() {
  local current previous
  current="$(basename "$(readlink "$APP_DIR/current")")"
  # Rilis tepat sebelum yang aktif (bukan sekadar yang terbaru).
  previous="$(list_releases | awk -v cur="$current" 'found { print; exit } { n = split($0, p, "/") } p[n] == cur { found = 1 }')"
  [[ -n "$previous" ]] || fail "Tidak ada rilis sebelumnya."
  log "Rollback ke $(basename "$previous")"
  activate "$previous"
  log "Selesai."
}

# Semua logika di dalam fungsi: aman walau file ini ikut berubah saat
# `git pull` (bash sudah membaca seluruh fungsi sebelum menjalankannya).
main() {
  case "${1:-deploy}" in
    deploy) deploy ;;
    rollback) rollback ;;
    *) fail "Pemakaian: $0 [deploy|rollback]" ;;
  esac
}

main "$@"
