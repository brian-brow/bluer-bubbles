#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
out="$root/dev/fixture.db"

mkdir -p "$root/dev"
rm -f "$out"

grep -v '^CREATE TABLE sqlite_' "$root/../schema/chat-db.sql" | sqlite3 -bail "$out"
sqlite3 -bail "$out" < "$root/fixtures/seed.sql"

echo "$out"
