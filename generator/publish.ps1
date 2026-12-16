param(
  [string]$Site = 'all',
  [switch]$Push,
  [switch]$SkipAudit,
  [switch]$DryRun,
  [switch]$VerifyOnline,
  [string]$TokenFile = ''
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$git = (Get-Command git -ErrorAction SilentlyContinue).Source
if (-not $git) {
  $git = Get-ChildItem 'C:\Program Files\WorkBuddy\versions\*\resources\vendor\PortableGit\mingw64\bin\git.exe' -ErrorAction SilentlyContinue |
    Select-Object -First 1 -ExpandProperty FullName
}
if (-not $git) { $git = 'C:\Program Files\Git\cmd\git.exe' }
if (-not (Test-Path -LiteralPath $git)) { throw 'git executable not found' }
$sites = @('main','story','shoot','post','ai','animation','formats','tools','context')

if (-not $SkipAudit) {
  node (Join-Path $root 'generator\qa-sites.mjs')
  if ($LASTEXITCODE -ne 0) { throw 'site QA failed' }
  node (Join-Path $root 'generator\qa-links.mjs')
  if ($LASTEXITCODE -ne 0) { throw 'link QA failed' }
}

$targets = if ($Site -eq 'all') { $sites } else { @($Site) }
foreach ($id in $targets) {
  $src = Join-Path $root "out\$id"
  $dst = Join-Path $root "deploy\$id"
  if (-not (Test-Path -LiteralPath (Join-Path $src 'index.html'))) { throw "missing out build: $id" }
  if (-not (Test-Path -LiteralPath (Join-Path $dst '.git'))) { throw "missing deploy git: $id" }

  $tmpGit = Join-Path $root ("deploy\.publish-git-" + $id)
  if ($DryRun) {
    Write-Output "DRYRUN=$id src=$src dst=$dst push=$([bool]$Push) verifyOnline=$([bool]$VerifyOnline)"
    continue
  }
  if (Test-Path -LiteralPath $tmpGit) { Remove-Item -LiteralPath $tmpGit -Recurse -Force }
  Move-Item -LiteralPath (Join-Path $dst '.git') -Destination $tmpGit
  & 'C:\Windows\System32\robocopy.exe' $src $dst /MIR /NFL /NDL /NJH /NJS /NP | Out-Null
  if ($LASTEXITCODE -ge 8) { throw "robocopy failed: $id ($LASTEXITCODE)" }
  Move-Item -LiteralPath $tmpGit -Destination (Join-Path $dst '.git')

  & $git -C $dst config user.name 'TVCN Publisher'
  & $git -C $dst config user.email 'tvcn@users.noreply.github.com'
  & $git -C $dst add -A
  $status = & $git -C $dst status --porcelain
  if ($status) { & $git -C $dst commit -m "Publish $id per-site build" | Out-Null }
  else { Write-Output "NO_CHANGES=$id" }

  if ($Push) {
    if (-not $TokenFile) { throw 'TokenFile is required with -Push (pass -TokenFile <path outside the repo>)' }
    if (-not (Test-Path -LiteralPath $TokenFile)) { throw "token file not found: $TokenFile" }
    $envLines = @(Get-Content -LiteralPath $TokenFile)
    $kvLine = @($envLines | Where-Object { $_ -match '^\s*(?:GH_TOKEN|GITHUB_TOKEN|TOKEN|PAT)\s*=' } | Select-Object -First 1)
    if ($kvLine.Count -gt 0) {
      $token = ($kvLine[0] -replace '^\s*[A-Za-z_]+\s*=\s*', '').Trim().Trim('"', "'")
    } else {
      $token = (@($envLines | Where-Object { $_ -match '^(ghp_|github_pat_)' } | Select-Object -First 1)).Trim()
    }
    if (-not $token) { throw 'GitHub token not found' }
    $basic = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("x-access-token:$token"))
    $pushArgs = @('-C', $dst, "-c", "http.extraheader=Authorization: Basic $basic")
    # Use Windows system proxy when available; fall back to direct connection.
    try {
      $sysProxy = [System.Net.WebRequest]::GetSystemWebProxy().GetProxy('https://github.com').AbsoluteUri
    } catch { $sysProxy = $null }
    if ($sysProxy) {
      $pushArgs += @('-c', "http.proxy=$sysProxy", '-c', "https.proxy=$sysProxy")
    }
    $pushArgs += @('push', '-u', 'origin', 'main')
    & $git @pushArgs
    if ($LASTEXITCODE -ne 0) {
      # Retry once with a clean direct connection in case the proxy is stale.
      & $git -C $dst -c "http.extraheader=Authorization: Basic $basic" -c 'http.proxy=' -c 'https.proxy=' push -u origin main
      if ($LASTEXITCODE -ne 0) { throw "push failed: $id" }
    }
    Write-Output "PUSHED=$id"
  } else {
    Write-Output "STAGED=$id"
  }
}
if ($VerifyOnline -and -not $DryRun) {
  # Read-only live check after publishing; Pages can lag behind push by a few minutes.
  node (Join-Path $root 'generator\verify-online.mjs')
  if ($LASTEXITCODE -ne 0) { throw 'online verification failed (see generator/audits/online-verify.json)' }
}
Write-Output 'DONE'
