$AppName    = "RTL-SDR Studio"
$InstallDir = Join-Path $env:LOCALAPPDATA "RtlSdrStudio"
$RegPath    = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\RtlSdrStudio"

Get-Process -Name "RtlSdrStudio" -ErrorAction SilentlyContinue | Stop-Process -Force

$StartMenuPath = Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs\$AppName.lnk"
$DesktopPath   = Join-Path ([Environment]::GetFolderPath("Desktop")) "$AppName.lnk"

Remove-Item -Path $StartMenuPath -Force -ErrorAction SilentlyContinue
Remove-Item -Path $DesktopPath -Force -ErrorAction SilentlyContinue
Remove-Item -Path $RegPath -Recurse -Force -ErrorAction SilentlyContinue

Write-Host "$AppName shortcuts and Windows registration removed." -ForegroundColor Yellow
Write-Host "You can now delete $InstallDir if desired."
