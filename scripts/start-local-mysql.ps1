<#
.SYNOPSIS
  Runs a throw-away MySQL 8 server from the project folder (no Windows service needed).

.DESCRIPTION
  Useful when MySQL binaries are installed but no server/service is configured.
  Data lives in .mysqldata/ (git-ignored). Root has an empty password, for local dev only.
  Stop it with Ctrl+C.
#>
param(
  [string]$MysqlBin = "C:\Program Files\MySQL\MySQL Server 8.4\bin",
  [int]$Port = 3306
)

$root = Split-Path -Parent $PSScriptRoot
$dataDir = Join-Path $root ".mysqldata\data"
$mysqld = Join-Path $MysqlBin "mysqld.exe"

if (-not (Test-Path $mysqld)) {
  Write-Error "mysqld.exe not found at $mysqld. Pass -MysqlBin <path to MySQL bin folder>."
  exit 1
}

if (-not (Test-Path $dataDir)) {
  Write-Host "Initialising data directory at $dataDir ..."
  & $mysqld --initialize-insecure --datadir="$dataDir" --console
}

Write-Host "Starting MySQL on port $Port (Ctrl+C to stop) ..."
& $mysqld --datadir="$dataDir" --port=$Port --console
