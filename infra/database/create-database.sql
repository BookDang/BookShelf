-- Creates the two PostgreSQL accounts and the bookshelf database
-- (docs/architecture/database.md section 6). The same file is used on a
-- developer machine (Docker init script), in CI and on the VPS, so the three
-- never drift apart. Run it once per environment, as a superuser, with psql:
--
--   psql -v ON_ERROR_STOP=1 \
--     -v migrator_password='...' -v app_password='...' \
--     -f infra/database/create-database.sql
--
-- Passwords differ per environment and never live in the repository
-- (NFR-05-12). Tables and their rights come from the migrations (#34).

CREATE ROLE bookshelf_migrator LOGIN PASSWORD :'migrator_password';
CREATE ROLE bookshelf_app LOGIN PASSWORD :'app_password';
CREATE DATABASE bookshelf OWNER bookshelf_migrator;

\connect bookshelf

-- Only the owner may create objects in public
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO bookshelf_app;
