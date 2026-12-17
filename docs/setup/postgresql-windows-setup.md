# Finoryx — PostgreSQL Windows Setup Guide (Phase 2)

## 1. Install PostgreSQL and pgAdmin on Windows
1. Download the official Windows installer for **PostgreSQL 16** (or newer) from `https://www.postgresql.org/download/windows/`.
2. Run the installer, keep the default port `5432`, and include **pgAdmin 4** and **Command Line Tools** (`psql`).
3. Set a strong administrator password for the `postgres` superuser during installation.

## 2. Verify Installation, Service, and Port
```powershell
# Check psql client version
psql --version

# Check Windows PostgreSQL service status
Get-Service -Name "*postgres*"

# Verify port 5432 is listening
Test-NetConnection -ComputerName localhost -Port 5432
```

## 3. Create Database and Application User
Open **SQL Shell (psql)** or **pgAdmin Query Tool** connected as `postgres`, or run `database/setup/create_database.sql` after replacing the placeholder password:
```sql
CREATE USER midascore_app WITH PASSWORD '<YOUR_APP_PASSWORD>';
CREATE DATABASE midascore OWNER midascore_app;
CREATE DATABASE midascore_test OWNER midascore_app;

\connect midascore
GRANT ALL ON SCHEMA public TO midascore_app;

\connect midascore_test
GRANT ALL ON SCHEMA public TO midascore_app;
```

## 4. Configure Session Environment Variables
Never store real passwords in `application.yml` or commit `.env` files. Set session-level variables in PowerShell (see `.env.example`):
```powershell
$env:SPRING_PROFILES_ACTIVE = "postgres"
$env:DB_URL = "jdbc:postgresql://localhost:5432/midascore"
$env:DB_USERNAME = "midascore_app"
$env:DB_PASSWORD = Read-Host -Prompt "Enter midascore_app DB password" -AsSecureString | ForEach-Object { [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($_)) }
$env:APP_SEED_ENABLED = "true"
```

## 5. Start and Verify MidasCore with PostgreSQL
```powershell
.\mvnw.cmd spring-boot:run
```
- Flyway will run `V1`–`V4` migrations automatically on startup.
- Verify in **pgAdmin** under `midascore > Schemas > public > Tables` (`users`, `transactions`, `transaction_audits`, `flyway_schema_history`).
- Open `http://localhost:33400/`, seed demo accounts, submit a transaction, restart the application, and confirm balances and history persist.

## 6. Common Connection Troubleshooting
- **Connection refused (`localhost:5432`)**: Ensure the Windows `postgresql-x64-*` service is `Running` in `services.msc`.
- **Password authentication failed**: Confirm `DB_USERNAME=midascore_app` and `DB_PASSWORD` matches the password set in `CREATE USER`.
- **Schema validation error**: Ensure `midascore_app` owns the database (`OWNER midascore_app`) and no manual table edits conflict with `V1`–`V4` migrations.
