$ErrorActionPreference = 'Stop'
$projectRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$destination = Join-Path ([System.IO.Directory]::GetParent($projectRoot).FullName) 'CIS3339_Homework1_Project.zip'
Add-Type -AssemblyName System.IO.Compression.FileSystem

if (Test-Path -LiteralPath $destination) { Remove-Item -LiteralPath $destination }
$archive = [System.IO.Compression.ZipFile]::Open($destination, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    $files = Get-ChildItem -LiteralPath $projectRoot -Recurse -File -Force | Where-Object {
        $relative = [System.IO.Path]::GetRelativePath($projectRoot, $_.FullName)
        $parts = $relative -split '[\\/]'
        -not ($parts | Where-Object { $_ -in @('node_modules', '.git', 'dist', 'test-results') })
    }
    foreach ($file in $files) {
        $relative = [System.IO.Path]::GetRelativePath($projectRoot, $file.FullName).Replace('\', '/')
        [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file.FullName, $relative, [System.IO.Compression.CompressionLevel]::Optimal)
    }
} finally { $archive.Dispose() }

$archive = [System.IO.Compression.ZipFile]::OpenRead($destination)
try {
    $names = @($archive.Entries | ForEach-Object FullName)
    if ($names -match '(^|/)node_modules(/|$)') { throw 'node_modules must not be in the submission.' }
    foreach ($required in @('.env', '.gitignore', 'package.json', 'package-lock.json', 'README.md', 'backend/server.js', 'src/main.js')) {
        if ($required -notin $names) { throw "Missing required submission file: $required" }
    }
    Write-Output "PASS: $($names.Count) files archived; .env and lockfile included; node_modules excluded."
    Write-Output $destination
} finally { $archive.Dispose() }
