-- Manual PostgreSQL provisioning script for MidasCore (run as PostgreSQL superuser, e.g. postgres).
-- Replace the placeholder password before executing. Do not commit real passwords.

CREATE USER midascore_app WITH PASSWORD 'REPLACE_WITH_STRONG_PASSWORD';

CREATE DATABASE midascore OWNER midascore_app;
CREATE DATABASE midascore_test OWNER midascore_app;

\connect midascore
GRANT ALL ON SCHEMA public TO midascore_app;

\connect midascore_test
GRANT ALL ON SCHEMA public TO midascore_app;
