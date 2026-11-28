#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
chat="$root/dev/demo.db"
contacts="$root/dev/demo-contacts/demo/AddressBook-v22.abcddb"

mkdir -p "$(dirname "$contacts")"
rm -f "$chat" "$contacts"

grep -v '^CREATE TABLE sqlite_' "$root/../schema/chat-db.sql" | sqlite3 -bail "$chat"
sqlite3 -bail "$chat" < "$root/fixtures/demo.sql"
sqlite3 -bail "$contacts" < "$root/fixtures/demo-contacts.sql"

echo "$chat"
echo "$(dirname "$(dirname "$contacts")")"
