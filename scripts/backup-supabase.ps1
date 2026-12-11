<#
.SYNOPSIS
  Backup externo complementar do PostgreSQL (Supabase) — PRETO BULLS KENNELS.
.DESCRIPTION
  Gera dump compactado do PostgreSQL usando pg_dump.
  Requer a variável de ambiente SUPABASE_DB_URL configurada na sessão local segura
  (NUNCA salve esta string no Git!).
.EXAMPLE
  $env:SUPABASE_DB_URL = "postgresql://postgres:[SENHA]@db.[PROJETO].supabase.co:5432/postgres"
  .\scripts\backup-supabase.ps1
#>

$ErrorActionPreference = "Stop"

if (-not $env:SUPABASE_DB_URL) {
  Write-Error "Defina a variável de ambiente SUPABASE_DB_URL antes de executar o backup."
  exit 1
}

if (-not (Get-Command pg_dump -ErrorAction SilentlyContinue)) {
  Write-Error "pg_dump não encontrado. Instale o PostgreSQL Client Tools."
  exit 1
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupDir = Join-Path $PSScriptRoot "..\backups"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

$dumpFile = Join-Path $backupDir "pbk-db-$timestamp.dump"
Write-Host "Iniciando backup do banco PostgreSQL para $dumpFile ..."

pg_dump --format=custom --no-owner --no-privileges --schema=public --dbname="$env:SUPABASE_DB_URL" --file="$dumpFile"

if (-not (Test-Path $dumpFile) -or (Get-Item $dumpFile).Length -eq 0) {
  Write-Error "Falha na geração do arquivo de backup."
  exit 1
}

Write-Host "Backup concluído com sucesso! Armazene o arquivo em mídia externa criptografada."
