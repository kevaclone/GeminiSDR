# RTL-SDR Studio - Build & Native Windows Per-User Installer
# Run in PowerShell: powershell -ExecutionPolicy Bypass -File .\build_and_install.ps1

$ErrorActionPreference = "Stop"
$AppName    = "RTL-SDR Studio"
$ExeName    = "RtlSdrStudio.exe"
$InstallDir = Join-Path $env:LOCALAPPDATA "RtlSdrStudio"
$PublishDir = Join-Path $PSScriptRoot "bin\Release\net8.0-windows\win-x64\publish"

Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host "  Building $AppName (C# .NET 8 WPF, win-x64)" -ForegroundColor Cyan
Write-Host "=====================================================" -ForegroundColor Cyan

dotnet publish "$PSScriptRoot\RtlSdrStudio.csproj" `
    -c Release `
    -r win-x64 `
    --self-contained true `
    -p:PublishSingleFile=true `
    -p:IncludeNativeLibrariesForSelfExtract=true `
    -p:EnableCompressionInSingleFile=true `
    -o "$PublishDir"

Write-Host "Installing to $InstallDir ..." -ForegroundColor Green
if (-not (Test-Path $InstallDir)) {
    New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
}
Copy-Item -Path "$PublishDir\*" -Destination $InstallDir -Recurse -Force

# Copy optional rtlsdr.dll if present
$LibDir = Join-Path $PSScriptRoot "lib"
if (Test-Path $LibDir) {
    Copy-Item -Path "$LibDir\*" -Destination $InstallDir -Recurse -Force
}

# Copy uninstaller script
$UninstallSrc = Join-Path $PSScriptRoot "uninstall.ps1"
if (Test-Path $UninstallSrc) {
    Copy-Item -Path $UninstallSrc -Destination $InstallDir -Force
}

# Create Start Menu & Desktop Shortcuts via Windows Script Host
$WshShell = New-Object -ComObject WScript.Shell
$TargetExe = Join-Path $InstallDir $ExeName

$StartMenuPath = Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs\$AppName.lnk"
$Shortcut = $WshShell.CreateShortcut($StartMenuPath)
$Shortcut.TargetPath = $TargetExe
$Shortcut.WorkingDirectory = $InstallDir
$Shortcut.Description = "RTL-SDR Studio - Digital Radio & Spectrum Analyzer"
$Shortcut.Save()

$DesktopPath = Join-Path ([Environment]::GetFolderPath("Desktop")) "$AppName.lnk"
$DeskShortcut = $WshShell.CreateShortcut($DesktopPath)
$DeskShortcut.TargetPath = $TargetExe
$DeskShortcut.WorkingDirectory = $InstallDir
$DeskShortcut.Description = "RTL-SDR Studio - Digital Radio & Spectrum Analyzer"
$DeskShortcut.Save()

# Register in Windows Settings -> Installed Apps (Per-User HKCU, no Admin needed)
$RegPath = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\RtlSdrStudio"
New-Item -Path $RegPath -Force | Out-Null
Set-ItemProperty -Path $RegPath -Name "DisplayName" -Value $AppName
Set-ItemProperty -Path $RegPath -Name "DisplayVersion" -Value "2.0.0"
Set-ItemProperty -Path $RegPath -Name "Publisher" -Value "RTL-SDR Studio"
Set-ItemProperty -Path $RegPath -Name "InstallLocation" -Value $InstallDir
Set-ItemProperty -Path $RegPath -Name "DisplayIcon" -Value $TargetExe
Set-ItemProperty -Path $RegPath -Name "UninstallString" -Value "powershell.exe -ExecutionPolicy Bypass -File `"$InstallDir\uninstall.ps1`""
Set-ItemProperty -Path $RegPath -Name "NoModify" -Value 1 -Type DWord
Set-ItemProperty -Path $RegPath -Name "NoRepair" -Value 1 -Type DWord

Write-Host ""
Write-Host "Installation complete! Launching $AppName..." -ForegroundColor Green
Start-Process -FilePath $TargetExe
