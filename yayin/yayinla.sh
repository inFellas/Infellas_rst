#!/usr/bin/env bash
# workers.dev yayını: deponun son commit'ini geçici bir klasörde derler. Admin paneli yayına girmez.
# Arkada veritabanı yoktur (yerel önizlemedeki gibi): giriş, kayıt ve listeler çalışmaz.
# Çalıştır: bash yayin/yayinla.sh      (yüklemeden denemek için: DENE=1 bash yayin/yayinla.sh)
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
git archive HEAD | tar x -C "$T"
cd "$T"

rm -rf src/app/yonetim
node -e '
const fs = require("fs");
const edit = (file, from, to) => { const s = fs.readFileSync(file, "utf8"); if (!s.includes(from)) throw new Error("beklenen satır yok: " + file); fs.writeFileSync(file, s.replace(from, to)); };
edit("src/app/robots.ts", "\"/yonetim/\", ", "");
edit("src/lib/supabase/server.ts", "process.env.NODE_ENV === \"development\" && ", "");
'

npm ci --no-audit --no-fund
npm install --no-save --no-audit --no-fund @opennextjs/cloudflare@1.21.2 wrangler@4.177.0
echo 'import { defineCloudflareConfig } from "@opennextjs/cloudflare";
export default defineCloudflareConfig();' > open-next.config.ts
echo '{ "name": "infellas", "main": ".open-next/worker.js", "compatibility_date": "2026-01-01",
  "compatibility_flags": ["nodejs_compat", "global_fetch_strictly_public"],
  "assets": { "directory": ".open-next/assets", "binding": "ASSETS" },
  "workers_dev": true, "preview_urls": false }' > wrangler.jsonc

export NEXT_PUBLIC_SUPABASE_URL=https://yok.invalid
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=local-preview
export NEXT_PUBLIC_SITE_URL=https://infellas.leonimos11.workers.dev
npx opennextjs-cloudflare build
if [ -n "${DENE:-}" ]; then
  npx wrangler deploy --dry-run
  if [ -n "${DENE_KLASOR:-}" ]; then cp -a . "$DENE_KLASOR"; fi
else
  npx wrangler deploy
fi
