#!/bin/sh
# Project-local Postgres for development. Data lives in data/pg on port 5433,
# so it never touches any other Postgres on this machine.
set -e
cd "$(dirname "$0")/.."
PORT="${PGPORT_LOCAL:-5433}"
PGDATA_DIR="$PWD/data/pg"
BIN=""
if command -v pg_ctl >/dev/null 2>&1; then BIN="$(dirname "$(command -v pg_ctl)")"; fi
for d in /usr/local/opt/postgresql@*/bin /opt/homebrew/opt/postgresql@*/bin /usr/lib/postgresql/*/bin; do
  [ -z "$BIN" ] && [ -x "$d/pg_ctl" ] && BIN="$d"
done
[ -z "$BIN" ] && { echo "Postgres not found. Install it (brew install postgresql@18) or set DATABASE_URL to a hosted database."; exit 1; }
export LC_ALL="en_US.UTF-8"
case "${1:-start}" in
  start)
    if [ ! -f "$PGDATA_DIR/PG_VERSION" ]; then
      mkdir -p "$PGDATA_DIR"
      "$BIN/initdb" -D "$PGDATA_DIR" -U musab --auth=trust --encoding=UTF8 >/dev/null
    fi
    if ! "$BIN/pg_ctl" -D "$PGDATA_DIR" status >/dev/null 2>&1; then
      "$BIN/pg_ctl" -D "$PGDATA_DIR" -l "$PWD/data/pg.log" -o "-p $PORT -c listen_addresses=127.0.0.1 -c unix_socket_directories=''" -w start >/dev/null
    fi
    "$BIN/psql" -h 127.0.0.1 -p "$PORT" -U musab -d postgres -Atc "select 1 from pg_database where datname='musab'" | grep -q 1 || "$BIN/createdb" -h 127.0.0.1 -p "$PORT" -U musab musab
    echo "Postgres running on 127.0.0.1:$PORT (database: musab)" ;;
  stop) "$BIN/pg_ctl" -D "$PGDATA_DIR" -w stop ;;
  *) echo "usage: db.sh start|stop"; exit 1 ;;
esac
