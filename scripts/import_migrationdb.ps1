param(
        [string]$DbName = "ourcasts",
        [string]$DbUser = "ourcasts",
        [string]$DbHost = "localhost",
        [int]$DbPort = 5432,
        [string]$DbPassword
)

$ErrorActionPreference = "Stop"

function Run-SqlFile {
        param(
                [string]$FilePath,
                [string]$DbPassword
        )

        if (-not (Test-Path $FilePath)) {
                Write-Host "[SKIP] File not found: $FilePath" -ForegroundColor Yellow
                return
        }

        Write-Host "[RUN ] $FilePath" -ForegroundColor Cyan

        $psqlArgs = @(
                "-v", "ON_ERROR_STOP=1",
                "-h", $DbHost,
                "-p", $DbPort,
                "-U", $DbUser,
                "-d", $DbName,
                "-f", $FilePath
        )

        $env:PGCLIENTENCODING = "UTF8"
        if ($DbPassword -and $DbPassword.Trim() -ne "") {
                $env:PGPASSWORD = $DbPassword
        }

        $processInfo = New-Object System.Diagnostics.ProcessStartInfo
        $processInfo.FileName = "psql"
        $processInfo.Arguments = ($psqlArgs -join " ")
        $processInfo.RedirectStandardError = $true
        $processInfo.RedirectStandardOutput = $true
        $processInfo.UseShellExecute = $false

        $process = New-Object System.Diagnostics.Process
        $process.StartInfo = $processInfo
        [void]$process.Start()
        $stdout = $process.StandardOutput.ReadToEnd()
        $stderr = $process.StandardError.ReadToEnd()
        $process.WaitForExit()

        if ($process.ExitCode -ne 0) {
                Write-Host "[FAIL] $FilePath" -ForegroundColor Red
                if ($stdout) { Write-Host $stdout }
                if ($stderr) { Write-Host $stderr }
                throw "psql exited with code $($process.ExitCode) for file $FilePath"
        }
        else {
                Write-Host "[OK  ] $FilePath" -ForegroundColor Green
        }
}

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = Split-Path -Parent $scriptDir
$migrationDir = Join-Path $rootDir "MIGRATIONDB"

Write-Host "Using migration directory: $migrationDir" -ForegroundColor Gray

$filesInOrder = @(
        "bootstrap_schema.sql",
        "site_settings.sql",
        "statistics.sql",
        "permissions.sql",
        "page_permissions.sql",
        "menu_items.sql",
        "categories.sql",
        "counties.sql",
        "creeks.sql",
        "users.sql",
        "creators.sql",
        "creator_followers.sql",
        "creator_verification_requests.sql",
        "casts.sql",
        "collections.sql",
        "collection_items.sql",
        "collection_follows.sql",
        "comments.sql",
        "comment_votes.sql",
        "blogs.sql",
        "blog_categories.sql",
        "award_types.sql",
        "awards.sql",
        "bass_coins_settings.sql",
        "bass_coins_balance.sql",
        "bass_coins_feature_rewards.sql",
        "bass_coins_transactions.sql",
        "notifications.sql",
        "lure_sources_seed.sql"
)

if (-not $DbPassword -and $env:PGPASSWORD) {
        $DbPassword = $env:PGPASSWORD
}

foreach ($file in $filesInOrder) {
        $fullPath = Join-Path $migrationDir $file
        Run-SqlFile -FilePath $fullPath -DbPassword $DbPassword
}

