#!/bin/sh
# Creates the dedicated test database used by the API integration and
# concurrency suites the first time the Postgres volume is initialized.
set -eu

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-SQL
  SELECT 'CREATE DATABASE "$POSTGRES_TEST_DB"'
  WHERE NOT EXISTS (
    SELECT 1 FROM pg_database WHERE datname = '$POSTGRES_TEST_DB'
  )\gexec
SQL
