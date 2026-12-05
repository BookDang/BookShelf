#!/bin/sh
# Runs once, when the PostgreSQL container starts with an empty data volume.
# Creates the accounts and the database from the file shared with CI and the
# VPS (docs/architecture/database.md section 6). The passwords come from the
# `postgres` secret that OpenBao Agent renders (compose.yaml).
set -eu

secrets=/run/secrets/postgres

psql -v ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" --dbname postgres \
  -v migrator_password="$(cat "$secrets/migrator_password")" \
  -v app_password="$(cat "$secrets/app_password")" \
  -f /bookshelf/create-database.sql
