#!/bin/sh
# Dumps the database and uploaded files to data/backups. Run daily from cron.
set -e
cd "$(dirname "$0")/.."
URL="${DATABASE_URL:-$(grep -h '^DATABASE_URL=' .env.local .env 2>/dev/null | head -1 | cut -d= -f2-)}"
[ -z "$URL" ] && { echo "DATABASE_URL is not set"; exit 1; }
DUMP="$(command -v pg_dump || ls /usr/local/opt/postgresql@*/bin/pg_dump /opt/homebrew/opt/postgresql@*/bin/pg_dump 2>/dev/null | tail -1)"
mkdir -p data/backups
STAMP="$(date +%Y%m%d-%H%M%S)"
"$DUMP" --no-owner --format=custom --file "data/backups/db-$STAMP.dump" "$URL"
[ -d data/uploads ] && tar -czf "data/backups/uploads-$STAMP.tar.gz" -C data uploads
# keep the newest 14 of each
for p in db- uploads-; do ls -1t data/backups/$p* 2>/dev/null | tail -n +15 | while read -r f; do rm -f "$f"; done; done
echo "Backup written to data/backups (stamp $STAMP)"
