# Run only after verifying the selected subscription has included quota.
param(
    [Parameter(Mandatory)][ValidateSet('codex','cursor','antigravity')][string]$Harness,
    [switch]$IncludedQuotaVerified
)
$ErrorActionPreference = 'Stop'
if (!$IncludedQuotaVerified) { throw 'Verify subscription, quota and additional spending controls first.' }
if ($env:OPENAI_API_KEY -or $env:CURSOR_API_KEY -or $env:GEMINI_API_KEY -or $env:GOOGLE_API_KEY) {
    throw 'API key detected. Use a subscription-only environment.'
}
node scripts/doctor.mjs --all
if ($LASTEXITCODE) { throw 'Check the managed install.' }
$skill = if ($Harness -eq 'cursor') { '.claude/skills/ac-engineer' } else { '.agents/skills/ac-engineer' }
$root = "$HOME/$skill"
$log = Join-Path $PWD ('.tmp/' + $Harness + '-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $log | Out-Null
Write-Host "Private traces in $log"
foreach ($case in 'direct','auto','strict','0','1','2','3') {
    $request = (node scripts/behavior.mjs $Harness $case $root | Out-String).Trim()
    if ($LASTEXITCODE -or !$request) { throw 'Invalid benchmark request' }
    $dir = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ('ac-qual-' + [guid]::NewGuid()))
    Push-Location $dir.FullName
    try {
        git init -q
        if ($LASTEXITCODE) { throw 'Git init failed' }
        $before = git status --porcelain --untracked-files=all
        if ($LASTEXITCODE -or $before) { throw 'Expected an empty repository' }
        switch ($Harness) {
            'codex' {
                codex exec --ignore-user-config --ephemeral --skip-git-repo-check -s read-only -m gpt-5.6-luna -c 'service_tier="default"' -c 'model_reasoning_effort="low"' --json $request > "$log/$case.jsonl" 2> "$log/$case.err"
            }
            'cursor' {
                cursor-agent -p --mode ask --trust --model 'composer-2.5[fast=false]' --output-format stream-json $request > "$log/$case.jsonl" 2> "$log/$case.err"
            }
            'antigravity' {
                agy --add-dir $root -p $request --model gemini-helium-low --mode plan --output-format stream-json --print-timeout 180s > "$log/$case.jsonl" 2> "$log/$case.err"
            }
        }
        if ($LASTEXITCODE) { throw "Native request failed for $case" }
        $after = git status --porcelain --untracked-files=all
        if ($LASTEXITCODE -or $after) { throw "Workspace drift in $dir" }
    } finally { Pop-Location }
}
node scripts/record-behavior.mjs $Harness $log --verified-clean > "$log/record.json"
exit $LASTEXITCODE
