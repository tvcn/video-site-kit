# W7-3 / W1-5 fallback: monthly audit on a Windows machine without GitHub Actions.
# Read-only with respect to deploy/ and the public sites: builds into out/,
# runs gates + live verification, and appends a record to docs/运维记录.md.
#
# Schedule (Task Scheduler, run as the current user):
#   Program: powershell.exe
#   Arguments: -ExecutionPolicy Bypass -File C:\Users\chenhua\Desktop\tvcn\scripts\audit-monthly.ps1
#   Trigger: monthly, day 1, 09:00
param(
  [string]$Root = (Split-Path -Parent $PSScriptRoot),
  [switch]$SkipOnline,
  [switch]$NoBuild
)
$ErrorActionPreference = 'Stop'
$stamp = Get-Date -Format 'yyyy-MM-dd HH:mm'
$logDir = Join-Path $Root 'generator\audits'
$month = Get-Date -Format 'yyyy-MM'
$logFile = Join-Path $logDir "monthly-audit-$month.log"
$record = Join-Path $Root 'docs\审计运行记录.md'
$env:PATH = "C:\Python314;C:\Program Files\nodejs;$env:PATH"
if (-not $env:PYTHONPATH) { $env:PYTHONPATH = 'C:\Users\chenhua\tvcn-pydeps' }

# Locate project-local Python deps if the standard location has them.
$deps = 'C:\Users\chenhua\tvcn-pydeps'
if (Test-Path -LiteralPath $deps) { $env:PYTHONPATH = $deps }

$status = 'OK'
$detail = ''
try {
  if (-not $NoBuild) {
    & node (Join-Path $Root 'generator\build-all.mjs') *> $logFile
    if ($LASTEXITCODE -ne 0) { throw "build-all failed with exit $LASTEXITCODE" }
  }
  if (-not $SkipOnline) {
    & node (Join-Path $Root 'generator\verify-online.mjs') --warn-only *>> $logFile
  }
  $gates = Get-Content -LiteralPath (Join-Path $logDir 'gates.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  $onlineFile = Join-Path $logDir 'online-verify.json'
  $onlineText = '未运行'
  if (Test-Path -LiteralPath $onlineFile) {
    $online = Get-Content -LiteralPath $onlineFile -Raw -Encoding UTF8 | ConvertFrom-Json
    $onlineText = "ok=$($online.ok) issues=$(@($online.issues).Count)"
  }
  $detail = "gates: pass=$($gates.gates_pass) warn=$($gates.gates_warn) fail=$($gates.gates_failed); online: $onlineText"
} catch {
  $status = 'FAIL'
  $detail = $_.Exception.Message
}

if (-not (Test-Path -LiteralPath $record)) {
  Set-Content -LiteralPath $record -Encoding UTF8 -Value "# TVCN 审计运行记录`n`n> 按时间追加；月度由 scripts/audit-monthly.ps1 写入，发布/回滚/季度/半年人工写入。`n> 节奏：月度=build-all+外链+来源逾期+备份哈希；季度=quarterly-review+视觉基线+2 名用户抽测；半年=媒体许可复核（review_due 与证据链抽查）。`n`n| 时间 | 类型 | 结果 | 摘要 |`n|---|---|---|---|"
}
Add-Content -LiteralPath $record -Encoding UTF8 -Value "| $stamp | 月度审计 | $status | $($detail -replace '\|', '/') |"
Write-Output "MONTHLY_AUDIT=$status $detail"
if ($status -ne 'OK') { exit 1 }