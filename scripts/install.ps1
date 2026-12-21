param([switch]$All,[switch]$DryRun,[switch]$Repair,[string]$Profile,[string]$Harness,[string]$Sandbox,[string]$Project)
$ErrorActionPreference='Stop'
$options=@()
foreach ($key in $PSBoundParameters.Keys) {
  $value=$PSBoundParameters[$key]
  if (!$value) {continue}
  $options+='--'+$key.ToLowerInvariant().Replace('dryrun','dry-run')
  if ($value -is [string]) {$options+=$value}
}
Push-Location (Join-Path $PSScriptRoot '..')
try { node scripts/install.mjs @options; if ($LASTEXITCODE) {throw 'Installation failed'} }
finally { Pop-Location }
