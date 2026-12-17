# MidasCore Database Directory

## Folder Structure
- `database/setup/create_database.sql` — Manual PostgreSQL provisioning script to create the `midascore_app` role, `midascore` database, and `midascore_test` database.
- `database/queries/` — Read-only SQL reporting and verification queries (`account_summary.sql`, `transaction_summary.sql`, `daily_transactions.sql`, `monthly_transactions.sql`, `top_customers.sql`, `failed_transactions.sql`, `average_transaction.sql`, `transaction_history.sql`).
- `src/main/resources/db/migration/` — Versioned Flyway SQL migrations (`V1` through `V4`) that own table creation, constraints, and indexes.

## Provisioning & Migrations
1. Run `database/setup/create_database.sql` as the PostgreSQL administrator (`postgres`), replacing `REPLACE_WITH_STRONG_PASSWORD` first.
2. Start the application with `--spring.profiles.active=postgres`; Flyway automatically applies `V1`–`V4` and records history in `flyway_schema_history`.
3. Hibernate validates the schema (`ddl-auto: validate`) without modifying tables.

## Inspecting Tables & Running Queries in pgAdmin
1. Open **pgAdmin**, expand **Servers > PostgreSQL > Databases > midascore > Schemas > public > Tables**.
2. Right-click any table (`users`, `transactions`, `transaction_audits`) and choose **View/Edit Data > All Rows**.
3. Open **Query Tool**, paste any file from `database/queries/`, and press **Execute (F5)**.

## Backup & Restore
```powershell
# Backup midascore database to a custom dump file
pg_dump -U midascore_app -h localhost -F c -f midascore_backup.dump midascore

# Restore into a separate test database
createdb -U postgres -O midascore_app midascore_restore_test
pg_restore -U midascore_app -h localhost -d midascore_restore_test midascore_backup.dump
```
