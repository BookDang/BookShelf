#!/bin/sh
# Runs once, when the PostgreSQL container starts with an empty data volume.
# Creates the accounts and the database from the file shared with CI and the
# VPS (docs/architecture/database.md section 6).
set -eu

psql -v ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" --dbname postgres \
  -v migrator_password="$BOOKSHELF_MIGRATOR_PASSWORD" \
  -v app_password="$BOOKSHELF_APP_PASSWORD" \
  -f /bookshelf/create-database.sql
