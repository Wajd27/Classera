# Wipes all data: drops public schema, recreates structure + RLS from SQL (no sample_data.sql).
# Requires: psql on PATH or PostgreSQL bin, PGPASSWORD env or .pgpass, database "classera" exists.
# Usage (from repo root):
#   $env:PGPASSWORD = "your_password"
#   .\database\scripts\refresh_no_seed.ps1

$ErrorActionPreference = "Stop"
# PSScriptRoot = .../Classera/database/scripts  -> database folder = parent
$dbDir = Split-Path $PSScriptRoot -Parent
$psql = "psql.exe"
if (Test-Path "C:\Program Files\PostgreSQL\17\bin\psql.exe") {
    $psql = "C:\Program Files\PostgreSQL\17\bin\psql.exe"
}

$argsCommon = @("-U", "postgres", "-h", "localhost", "-d", "classera", "-v", "ON_ERROR_STOP=1")

Write-Host "Dropping and recreating schema public..."
& $psql @argsCommon -c "DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public; GRANT ALL ON SCHEMA public TO postgres; GRANT ALL ON SCHEMA public TO public;"

Write-Host "Enabling uuid-ossp..."
& $psql @argsCommon -f (Join-Path $dbDir "scripts\enable_uuid.sql")

$ordered = @(
    "schema\01_core_tables.sql",
    "schema\02_user_tables.sql",
    "schema\03_educational_tables.sql",
    "schema\04_assessment_tables.sql",
    "schema\05_accounting_tables.sql",
    "schema\06_promotional_tables.sql",
    "schema\07_indexes.sql",
    "schema\08_essential_tables.sql",
    "schema\09_session_management.sql",
    "policies\rls_policies.sql",
    "policies\rls_policies_essential.sql"
)

foreach ($f in $ordered) {
    $path = Join-Path $dbDir $f
    Write-Host "Running $f ..."
    & $psql @argsCommon -f $path
}

Write-Host "Done. Database is empty (no seed). Run: cd web && npx prisma db seed   OR   psql -f database/seeds/sample_data.sql"
