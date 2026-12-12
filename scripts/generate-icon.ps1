param(
    [string]$OutputPath,
    [string]$RendererPath
)

$ErrorActionPreference = "Stop"

$sourcePath = Join-Path $PSScriptRoot "..\assets\icon.svg"
if ([string]::IsNullOrWhiteSpace($OutputPath)) {
    $OutputPath = Join-Path $PSScriptRoot "..\assets\icon.png"
}

if (-not (Test-Path -LiteralPath $sourcePath)) {
    throw "Icon SVG not found: $sourcePath"
}

if ([string]::IsNullOrWhiteSpace($RendererPath)) {
    $rendererCandidates = @(
        "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
        "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
        "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
        "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
    )
    $RendererPath = $rendererCandidates |
        Where-Object { Test-Path -LiteralPath $_ } |
        Select-Object -First 1
}

if ([string]::IsNullOrWhiteSpace($RendererPath) -or -not (Test-Path -LiteralPath $RendererPath)) {
    throw "Chrome or Edge is required to render assets/icon.svg to PNG."
}

$outputDirectory = Split-Path -Parent $OutputPath
New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null

$temporaryProfile = Join-Path ([System.IO.Path]::GetTempPath()) "ccmake-icon-$PID"
New-Item -ItemType Directory -Path $temporaryProfile -Force | Out-Null

try {
    $sourceUri = ([System.Uri]$sourcePath).AbsoluteUri
    & $RendererPath `
        --headless=new `
        --disable-gpu `
        --disable-breakpad `
        --disable-crash-reporter `
        --no-first-run `
        --no-default-browser-check `
        --hide-scrollbars `
        --window-size=128,128 `
        --force-device-scale-factor=1 `
        --default-background-color=00000000 `
        --user-data-dir=$temporaryProfile `
        --screenshot=$OutputPath `
        $sourceUri

    if (-not (Test-Path -LiteralPath $OutputPath)) {
        throw "Icon renderer did not create: $OutputPath"
    }

    $bytes = [System.IO.File]::ReadAllBytes($OutputPath)
    if ($bytes.Length -lt 24 -or
        $bytes[0] -ne 0x89 -or $bytes[1] -ne 0x50 -or
        $bytes[2] -ne 0x4e -or $bytes[3] -ne 0x47) {
        throw "Icon renderer did not create a valid PNG."
    }

    $width = [System.Net.IPAddress]::NetworkToHostOrder(
        [System.BitConverter]::ToInt32($bytes, 16)
    )
    $height = [System.Net.IPAddress]::NetworkToHostOrder(
        [System.BitConverter]::ToInt32($bytes, 20)
    )
    if ($width -ne 128 -or $height -ne 128) {
        throw "Icon must be 128x128, but renderer produced ${width}x${height}."
    }
}
finally {
    if (Test-Path -LiteralPath $temporaryProfile) {
        Remove-Item -LiteralPath $temporaryProfile -Recurse -Force
    }
}

Write-Output $OutputPath
