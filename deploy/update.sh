#!/usr/bin/env sh
# Cập nhật website trên VPS: kéo code mới, build lại image, khởi động lại
# Đang dùng Caddy (HTTPS)? Chạy:  COMPOSE_PROFILES=https ./deploy/update.sh
set -e
cd "$(dirname "$0")/.."
git pull --ff-only
docker compose up -d --build
docker image prune -f
docker compose ps
