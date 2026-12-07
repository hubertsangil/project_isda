#!/usr/bin/env bash
# Runs the #96 database checks: a throwaway Postgres container, the test-only Supabase
# shim, every migration in order, then backup_policies_test.sql.
#
#   bash supabase/tests/run-db-tests.sh
#
# Needs Docker. Nothing touches a real Supabase project.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/.." && pwd)"
image="${LINAW_TEST_PG_IMAGE:-postgres:17-alpine}"
name="linaw-db-test-$$"

cleanup() { docker rm -f "$name" >/dev/null 2>&1 || true; }
trap cleanup EXIT

docker run -d --name "$name" -e POSTGRES_PASSWORD=postgres "$image" >/dev/null
for _ in $(seq 1 60); do
  if docker exec "$name" pg_isready -U postgres -q 2>/dev/null; then break; fi
  sleep 1
done
# pg_isready can report ready during the image's init restart; wait for a real query.
for _ in $(seq 1 30); do
  if docker exec "$name" psql -U postgres -tAc 'select 1' >/dev/null 2>&1; then break; fi
  sleep 1
done

# Query results go to /dev/null; the "ok - ..." notices and errors go to stderr.
run_sql() {
  echo "==> $(basename "$1")"
  docker exec -i "$name" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -q -X -o /dev/null < "$1"
}

run_sql "$here/supabase_shim.sql"
for migration in "$root"/migrations/*.sql; do
  run_sql "$migration"
done
run_sql "$here/backup_policies_test.sql"
