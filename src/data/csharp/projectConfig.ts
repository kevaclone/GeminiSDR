import { CSharpProjectFile } from '../../types';

export const PROJECT_CONFIG_FILES: CSharpProjectFile[] = [
  {
    path: 'RtlSdrStudio.sln',
    title: 'RtlSdrStudio.sln (Visual Studio 2022 C# Solution)',
    category: 'solution',
    description: 'Visual Studio 2022 solution configured for .NET 8 WPF on Windows x64.',
    content: `Microsoft Visual Studio Solution File, Format Version 12.00
# Visual Studio Version 17
VisualStudioVersion = 17.10.35027.167
MinimumVisualStudioVersion = 10.0.40219.1
Project("{FAE04EC0-301F-11D3-BF4B-00C04F79EFBC}") = "RtlSdrStudio", "RtlSdrStudio.csproj", "{A82F4E1C-6D93-4B2A-9F71-0C1B8E2D5A11}"
EndProject
Global
\tGlobalSection(SolutionConfigurationPlatforms) = preSolution
\t\tDebug|Any CPU = Debug|Any CPU
\t\tDebug|x64 = Debug|x64
\t\tRelease|Any CPU = Release|Any CPU
\t\tRelease|x64 = Release|x64
\tEndGlobalSection
\tGlobalSection(ProjectConfigurationPlatforms) = postSolution
\t\t{A82F4E1C-6D93-4B2A-9F71-0C1B8E2D5A11}.Debug|Any CPU.ActiveCfg = Debug|Any CPU
\t\t{A82F4E1C-6D93-4B2A-9F71-0C1B8E2D5A11}.Debug|Any CPU.Build.0 = Debug|Any CPU
\t\t{A82F4E1C-6D93-4B2A-9F71-0C1B8E2D5A11}.Debug|x64.ActiveCfg = Debug|x64
\t\t{A82F4E1C-6D93-4B2A-9F71-0C1B8E2D5A11}.Debug|x64.Build.0 = Debug|x64
\t\t{A82F4E1C-6D93-4B2A-9F71-0C1B8E2D5A11}.Release|Any CPU.ActiveCfg = Release|Any CPU
\t\t{A82F4E1C-6D93-4B2A-9F71-0C1B8E2D5A11}.Release|Any CPU.Build.0 = Release|Any CPU
\t\t{A82F4E1C-6D93-4B2A-9F71-0C1B8E2D5A11}.Release|x64.ActiveCfg = Release|x64
\t\t{A82F4E1C-6D93-4B2A-9F71-0C1B8E2D5A11}.Release|x64.Build.0 = Release|x64
\tEndGlobalSection
\tGlobalSection(SolutionProperties) = preSolution
\t\tHideSolutionNode = FALSE
\tEndGlobalSection
EndGlobal
`,
  },
  {
    path: 'RtlSdrStudio.csproj',
    title: 'RtlSdrStudio.csproj (.NET 8 WPF, Zero NuGet Dependencies)',
    category: 'solution',
    description: 'SDK-style .NET 8 WPF project with unsafe fast waterfall rendering and ClickOnce installer metadata.',
    content: `<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net8.0-windows</TargetFramework>
    <UseWPF>true</UseWPF>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <AllowUnsafeBlocks>true</AllowUnsafeBlocks>
    <Platforms>AnyCPU;x64</Platforms>
    <PlatformTarget>x64</PlatformTarget>

    <!-- Application Identity & Native Windows Installer Metadata -->
    <AssemblyName>RtlSdrStudio</AssemblyName>
    <RootNamespace>RtlSdrStudio</RootNamespace>
    <Product>RTL-SDR Studio</Product>
    <Title>RTL-SDR Studio</Title>
    <Company>RTL-SDR Studio</Company>
    <Authors>RTL-SDR Studio</Authors>
    <Description>Standalone C# WPF RTL-SDR Receiver with 60 FPS Spectrum/Waterfall, Live Analog Demodulation, Band III RF Analyzer with AbracaDABra Handoff, and Australian Memory Banks.</Description>
    <Version>2.0.0</Version>
    <AssemblyVersion>2.0.0.0</AssemblyVersion>
    <FileVersion>2.0.0.0</FileVersion>

    <!-- ClickOnce Native Windows Installer Defaults -->
    <IsWebBootstrapper>false</IsWebBootstrapper>
    <Install>true</Install>
    <InstallFrom>Disk</InstallFrom>
    <UpdateEnabled>false</UpdateEnabled>
    <CreateDesktopShortcut>true</CreateDesktopShortcut>
    <CreateWebPageOnPublish>false</CreateWebPageOnPublish>
    <PublisherName>RTL-SDR Studio</PublisherName>
    <ProductName>RTL-SDR Studio</ProductName>
  </PropertyGroup>

  <ItemGroup>
    <!-- Drop optional rtlsdr.dll / libusb-1.0.dll into lib\\ to auto-copy beside the executable -->
    <Content Include="lib\\**\\*.*" CopyToOutputDirectory="PreserveNewest" Condition="Exists('lib')" />
  </ItemGroup>

</Project>
`,
  },
  {
    path: 'Properties/PublishProfiles/ClickOnceProfile.pubxml',
    title: 'ClickOnceProfile.pubxml (Native Windows setup.exe Installer)',
    category: 'installer',
    description: 'Publish profile for Visual Studio built-in ClickOnce Windows Installer (creates setup.exe + Start Menu & Uninstall entry).',
    content: `<?xml version="1.0" encoding="utf-8"?>
<Project>
  <PropertyGroup>
    <ApplicationRevision>1</ApplicationRevision>
    <ApplicationVersion>2.0.0.*</ApplicationVersion>
    <BootstrapperEnabled>True</BootstrapperEnabled>
    <Configuration>Release</Configuration>
    <CreateDesktopShortcut>True</CreateDesktopShortcut>
    <CreateWebPageOnPublish>False</CreateWebPageOnPublish>
    <Install>True</Install>
    <InstallFrom>Disk</InstallFrom>
    <IsRevisionIncremented>True</IsRevisionIncremented>
    <IsWebBootstrapper>False</IsWebBootstrapper>
    <MapFileExtensions>True</MapFileExtensions>
    <OpenBrowserOnPublish>False</OpenBrowserOnPublish>
    <Platform>x64</Platform>
    <PublishDir>bin\\Release\\net8.0-windows\\publish\\ClickOnce\\</PublishDir>
    <PublishProtocol>ClickOnce</PublishProtocol>
    <PublishReadyToRun>False</PublishReadyToRun>
    <PublishSingleFile>False</PublishSingleFile>
    <RuntimeIdentifier>win-x64</RuntimeIdentifier>
    <SelfContained>True</SelfContained>
    <SignatureAlgorithm>(none)</SignatureAlgorithm>
    <SignManifests>False</SignManifests>
    <TargetFramework>net8.0-windows</TargetFramework>
    <UpdateEnabled>False</UpdateEnabled>
    <UpdateMode>Foreground</UpdateMode>
  </PropertyGroup>
</Project>
`,
  },
  {
    path: 'Properties/PublishProfiles/SingleFileWinX64.pubxml',
    title: 'SingleFileWinX64.pubxml (Standalone Self-Contained .exe)',
    category: 'installer',
    description: 'Publishes a single self-contained Windows x64 executable requiring no external .NET runtime.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<Project>
  <PropertyGroup>
    <Configuration>Release</Configuration>
    <Platform>x64</Platform>
    <PublishDir>bin\\Release\\net8.0-windows\\publish\\SingleFile\\</PublishDir>
    <PublishProtocol>FileSystem</PublishProtocol>
    <TargetFramework>net8.0-windows</TargetFramework>
    <RuntimeIdentifier>win-x64</RuntimeIdentifier>
    <SelfContained>true</SelfContained>
    <PublishSingleFile>true</PublishSingleFile>
    <IncludeNativeLibrariesForSelfExtract>true</IncludeNativeLibrariesForSelfExtract>
    <EnableCompressionInSingleFile>true</EnableCompressionInSingleFile>
    <PublishReadyToRun>true</PublishReadyToRun>
  </PropertyGroup>
</Project>
`,
  },
  {
    path: 'Package.appxmanifest',
    title: 'Package.appxmanifest (Windows MSIX App Installer Manifest)',
    category: 'installer',
    description: 'Native Windows MSIX package manifest for Windows App Installer / Add-AppxPackage deployment.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<Package
  xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
  xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
  xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
  IgnorableNamespaces="uap rescap">

  <Identity
    Name="RtlSdrStudio.Desktop"
    Publisher="CN=RtlSdrStudio"
    Version="2.0.0.0"
    ProcessorArchitecture="x64" />

  <Properties>
    <DisplayName>RTL-SDR Studio</DisplayName>
    <PublisherDisplayName>RTL-SDR Studio</PublisherDisplayName>
    <Logo>Assets\\StoreLogo.png</Logo>
  </Properties>

  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.22621.0" />
  </Dependencies>

  <Resources>
    <Resource Language="en-US" />
  </Resources>

  <Applications>
    <Application Id="App" Executable="RtlSdrStudio.exe" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements
        DisplayName="RTL-SDR Studio"
        Description="RTL-SDR Receiver with 60 FPS Spectrum, Waterfall, AbracaDABra DAB+ Handoff, and Australian Memory Banks"
        BackgroundColor="#070A0F"
        Square150x150Logo="Assets\\Square150x150Logo.png"
        Square44x44Logo="Assets\\Square44x44Logo.png" />
    </Application>
  </Applications>

  <Capabilities>
    <rescap:Capability Name="runFullTrust" />
  </Capabilities>
</Package>
`,
  },
  {
    path: 'build_and_install.ps1',
    title: 'build_and_install.ps1 (1-Click Native Windows Installer Script)',
    category: 'installer',
    description: 'Builds self-contained Release x64, installs to %LocalAppData%\\RtlSdrStudio, registers Windows Uninstall entry, and creates Start Menu + Desktop shortcuts.',
    content: `# RTL-SDR Studio - Build & Native Windows Per-User Installer
# Run in PowerShell: powershell -ExecutionPolicy Bypass -File .\\build_and_install.ps1

$ErrorActionPreference = "Stop"
$AppName    = "RTL-SDR Studio"
$ExeName    = "RtlSdrStudio.exe"
$InstallDir = Join-Path $env:LOCALAPPDATA "RtlSdrStudio"
$PublishDir = Join-Path $PSScriptRoot "bin\\Release\\net8.0-windows\\win-x64\\publish"

Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host "  Building $AppName (C# .NET 8 WPF, win-x64)" -ForegroundColor Cyan
Write-Host "=====================================================" -ForegroundColor Cyan

dotnet publish "$PSScriptRoot\\RtlSdrStudio.csproj" \`
    -c Release \`
    -r win-x64 \`
    --self-contained true \`
    -p:PublishSingleFile=true \`
    -p:IncludeNativeLibrariesForSelfExtract=true \`
    -p:EnableCompressionInSingleFile=true \`
    -o "$PublishDir"

Write-Host "Installing to $InstallDir ..." -ForegroundColor Green
if (-not (Test-Path $InstallDir)) {
    New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
}
Copy-Item -Path "$PublishDir\\*" -Destination $InstallDir -Recurse -Force

# Copy optional rtlsdr.dll if present
$LibDir = Join-Path $PSScriptRoot "lib"
if (Test-Path $LibDir) {
    Copy-Item -Path "$LibDir\\*" -Destination $InstallDir -Recurse -Force
}

# Copy uninstaller script
$UninstallSrc = Join-Path $PSScriptRoot "uninstall.ps1"
if (Test-Path $UninstallSrc) {
    Copy-Item -Path $UninstallSrc -Destination $InstallDir -Force
}

# Create Start Menu & Desktop Shortcuts via Windows Script Host
$WshShell = New-Object -ComObject WScript.Shell
$TargetExe = Join-Path $InstallDir $ExeName

$StartMenuPath = Join-Path $env:APPDATA "Microsoft\\Windows\\Start Menu\\Programs\\$AppName.lnk"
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
$RegPath = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\RtlSdrStudio"
New-Item -Path $RegPath -Force | Out-Null
Set-ItemProperty -Path $RegPath -Name "DisplayName" -Value $AppName
Set-ItemProperty -Path $RegPath -Name "DisplayVersion" -Value "2.0.0"
Set-ItemProperty -Path $RegPath -Name "Publisher" -Value "RTL-SDR Studio"
Set-ItemProperty -Path $RegPath -Name "InstallLocation" -Value $InstallDir
Set-ItemProperty -Path $RegPath -Name "DisplayIcon" -Value $TargetExe
Set-ItemProperty -Path $RegPath -Name "UninstallString" -Value "powershell.exe -ExecutionPolicy Bypass -File \`"$InstallDir\\uninstall.ps1\`""
Set-ItemProperty -Path $RegPath -Name "NoModify" -Value 1 -Type DWord
Set-ItemProperty -Path $RegPath -Name "NoRepair" -Value 1 -Type DWord

Write-Host ""
Write-Host "Installation complete! Launching $AppName..." -ForegroundColor Green
Start-Process -FilePath $TargetExe
`,
  },
  {
    path: 'uninstall.ps1',
    title: 'uninstall.ps1 (Clean Windows Uninstaller)',
    category: 'installer',
    description: 'Removes shortcuts, Windows Uninstall registry entry, and installed application folder.',
    content: `$AppName    = "RTL-SDR Studio"
$InstallDir = Join-Path $env:LOCALAPPDATA "RtlSdrStudio"
$RegPath    = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\RtlSdrStudio"

Get-Process -Name "RtlSdrStudio" -ErrorAction SilentlyContinue | Stop-Process -Force

$StartMenuPath = Join-Path $env:APPDATA "Microsoft\\Windows\\Start Menu\\Programs\\$AppName.lnk"
$DesktopPath   = Join-Path ([Environment]::GetFolderPath("Desktop")) "$AppName.lnk"

Remove-Item -Path $StartMenuPath -Force -ErrorAction SilentlyContinue
Remove-Item -Path $DesktopPath -Force -ErrorAction SilentlyContinue
Remove-Item -Path $RegPath -Recurse -Force -ErrorAction SilentlyContinue

Write-Host "$AppName shortcuts and Windows registration removed." -ForegroundColor Yellow
Write-Host "You can now delete $InstallDir if desired."
`,
  },
  {
    path: 'README.md',
    title: 'README.md (GitHub Overview, Features, Build & Setup Guide)',
    category: 'docs',
    description: 'Complete GitHub README covering features, OpenStreetMap basemaps, async USB streaming, Visual Studio/CLI build, ClickOnce installer, Zadig drivers, and troubleshooting.',
    content: `# RTL-SDR Studio

A fast, clean Windows desktop SDR receiver written in **C# .NET 8 WPF** with **zero external NuGet dependencies**.

- **60 FPS spectrum & Turbo waterfall** with smooth VFO tuning, peak hold, and S-meter/SNR
- **Continuous zero-gap USB streaming** via \`rtlsdr_read_async\` (\`16 × 64 KB\` queued URBs + \`4 MB\` ring buffer)
- **Live analog audio** (WBFM, NBFM, AM, USB, LSB, CW) via native Windows \`winmm.dll\` with device picker & test chime
- **Real offline RF data decoders** — **FM-RDS**, **ADS-B (1090 MHz)**, **Marine AIS (Ch A + Ch B)**, and **HFDL** — with interactive **OpenStreetMap** basemaps
- **Band III DAB+ RF Analyzer** with **AbracaDABra** handoff & auto-reclaim
- **10 Australian Memory Banks (103 frequencies)** with full add/edit/delete & CSV export

> No fake aircraft, no fake vessels, and no hidden internet radio streams. When no \`rtlsdr.dll\` dongle is detected, the app cleanly labels **RF Simulator** mode so you can still explore the UI.

---

## Features

### Spectrum, Waterfall & Audio
- Midnight-slate dark UI with sky-blue spectrum trace, emerald VFO cursor & S-meter, amber Peak Hold/BW/Step controls, and rose Clear/Backspace controls.
- \`WriteableBitmap\` waterfall rendered directly in unsafe memory at up to 60 FPS (Turbo, Classic SDR, Viridis, Plasma, Fire palettes).
- Live analog demodulation (WBFM, NBFM, AM, USB, LSB, CW) using native \`winmm.dll\` \`waveOut\` with selectable output device and built-in speaker test chime.

### Live Hardware Streaming
- Dedicated high-priority background thread calling \`rtlsdr_read_async\` (\`16 × 64 KB\` queued USB buffers = 1 MB headroom) into a \`4 MB\` even-byte-aligned circular ring buffer (~1 second at 2.048 MSPS).
- Eliminates USB packet drops during FFT/UI/GC pauses so long bursts like 26.7 ms Marine AIS packets arrive intact.
- Automatically falls back to \`rtlsdr_read_sync\` if an older \`rtlsdr.dll\` lacks async exports.

### Built-in Data Decoders
- **FM-RDS** (IEC 62106 / RBDS 57 kHz BPSK subcarrier) — live compact readout in **WBFM** mode showing 19 kHz pilot lock, PI code, PS station name, PTY, TP/TA, RadioText, and UTC clock time.
- **ADS-B (1090 MHz)** — Mode-S DF17/DF18 decoder with 8 µs preamble detection, Manchester PPM, ICAO CRC-24 (\`0xFFF409\`), callsign, baro/GNSS altitude, velocity, and global even/odd CPR positions plotted with trails. Auto-tunes 1090 MHz at 2.0 MSPS and restores your previous frequency on close.
- **Marine AIS (161.975 / 162.025 MHz)** — simultaneous dual-channel 9600 bps GMSK decoder with 4th-order Butterworth 8.0 kHz LPF, 1-bit boxcar matched filter, 15-offset DC slicer bank (\`-7..+7 kHz\`), HDLC bit-destuffing, CRC-16 X.25, and strict ITU-R M.1371 validation (**Msg 1, 2, 3, 4, 5, 18, 19, 21, 24** including Extended Class B and AtoN buoys/markers). Displays longest burst duration (ms), offset (kHz), SNR (dB), HDLC flags, rejects, and USB \`Drop:\` count. Auto-tunes 162.000 MHz and restores on close.
- **HFDL (HF Aviation)** — ARINC 635-3 channel quick-tune bar, live 1440 Hz carrier SNR monitor, and local UDP JSON listener (default port \`5555\`) for real \`dumphfdl\` decoded aircraft positions.

### Interactive OpenStreetMap Basemaps
All three decoder map windows (**ADS-B**, **Marine AIS**, **HFDL**) share a zero-NuGet EPSG:3857 Web Mercator map control:
- **Basemap switcher**: **OpenStreetMap**, **Carto Voyager**, **Carto Dark**, and **Offline Vector**.
- **Marine AIS defaults**: **OpenStreetMap** (shows bays, rivers, creeks, marinas, and boat ramps in full detail) plus a toggleable **Seamarks** overlay (**OpenSeaMap** buoys, beacons, and lighthouses at \`z9+\`).
- **ADS-B & HFDL defaults**: **Carto Dark** for high-contrast night-radar readability.
- **Deep zoom & range rings**: cursor-centered zooming up to \`z17.5\`, with automatic \`0.5 / 1 / 2 nm\` maritime rings when zoomed into rivers and moorings.
- **Local tile caching**: downloaded tiles are atomically cached under \`%LOCALAPPDATA%\\RtlSdrStudio\\MapTiles\` so previously viewed areas load instantaneously and continue working offline.

### Offline DAB+ Handoff (AbracaDABra)
- Docked Band III Mode I RF analyzer with live **DQPSK constellation** drawer and Brisbane 9A/9B/9C multiplex presets.
- Clicking **Open AbracaDABra** cleanly stops streaming and releases the RTL-SDR WinUSB handle so **AbracaDABra** can decode real over-the-air DAB+ audio, then automatically reclaims the dongle when AbracaDABra exits (or when you click **Return & Resume**).

### Memory Banks
- 10 built-in Australian banks (**103 frequencies**): Brisbane DAB+ (9A/9B/9C), Brisbane & SE QLD Air, Australian UHF CB, Outback HF & RFDS, Aust Marine & AIS, Amateur HF/VHF/UHF, HF Utilities, QLD Rail & Public Transport, Satellites/Space/ADS-B, and Commercial Broadcast & Shortwave.
- Custom memories and edits save to \`%AppData%\\RtlSdrStudio\\user_memories.json\` with CSV export.

---

## Requirements

- **Windows 10 / 11 (x64)**
- **.NET 8 SDK** (or **Visual Studio 2022** with the **.NET desktop development** workload)
- *(Optional)* **RTL2832U USB dongle** (e.g., RTL-SDR Blog V3/V4, Nooelec NESDR) with **x64** \`rtlsdr.dll\` and \`libusb-1.0.dll\`
- *(Optional)* **AbracaDABra** for live over-the-air DAB+ audio
- *(Optional)* **dumphfdl** for piping decoded HFDL JSON frames over local UDP

---

## Quick Start

### Option 1: Visual Studio 2022
1. Open \`RtlSdrStudio.sln\`.
2. Ensure configuration is **Debug** or **Release** (\`x64\` or \`Any CPU\`).
3. Press **F5** (or **Ctrl+F5**) to build and run.

### Option 2: .NET 8 CLI
\`\`\`powershell
dotnet build RtlSdrStudio.sln -c Release
dotnet run --project RtlSdrStudio.csproj -c Release
\`\`\`

### Option 3: ClickOnce Windows Installer
1. Right-click **RtlSdrStudio** in Visual Studio Solution Explorer -> **Publish...**
2. Select **ClickOnceProfile** -> click **Publish**.
3. Run \`setup.exe\` inside \`bin\\Release\\net8.0-windows\\publish\\ClickOnce\\\`.

### Option 4: 1-Click PowerShell Build & Per-User Install
\`\`\`powershell
powershell -ExecutionPolicy Bypass -File .\\build_and_install.ps1
\`\`\`
Builds a self-contained single-file \`win-x64\` executable, installs to \`%LOCALAPPDATA%\\RtlSdrStudio\`, adds Start Menu & Desktop shortcuts, and registers an uninstall entry in Windows Installed Apps (no admin rights required). To remove shortcuts and registry entry later, run \`uninstall.ps1\`.

---

## RTL-SDR Hardware Driver Setup (Zadig)

1. Plug in your RTL2832U dongle.
2. Download and run **Zadig** (<https://zadig.akeo.ie>).
3. Enable **Options -> List All Devices**.
4. Select **Bulk-In, Interface (Interface 0)** and click **Replace Driver** with **WinUSB**.
5. Copy **64-bit (x64)** \`rtlsdr.dll\` and \`libusb-1.0.dll\` into the \`lib\\\` folder (or right beside \`RtlSdrStudio.exe\`).
   > Note: Do not commit third-party \`.dll\` binaries to Git; \`lib/*.dll\` is ignored by \`.gitignore\`.
6. Open **Hardware -> Detect Dongle** inside RTL-SDR Studio to switch from RF Simulator to Live Hardware.

### Optional: AbracaDABra (Over-the-Air DAB+ Audio)
1. Download the latest Windows release from <https://github.com/KejPi/AbracaDABra/releases>.
2. Extract it into \`lib\\AbracaDABra\\\` (or anywhere on disk and click **Locate...** in the DAB+ panel or **Hardware Settings -> Browse...**).
3. Click **Open AbracaDABra** when tuned to a Band III multiplex.

---

## Troubleshooting

- **No AIS plots despite bursts**:
  - Check the bottom status bar in the **Marine AIS Chart**:
    - \`Drop: 0\` confirms zero-gap async USB streaming.
    - \`IN SPAN\` confirms the dongle is centered at \`162.000 MHz\` covering both \`161.975\` and \`162.025 MHz\`.
    - Real AIS packets are ~**26.7 ms** (or longer for multi-slot Msg 5/19/21). If bursts stay short or SNR is low, open **Hardware Settings**, disable Auto Gain, and try Manual Gain around **38–49 dB**.
    - Check the frequency offset readout (e.g. \`-0.4k\`). If it exceeds \`±7 kHz\`, adjust **PPM Correction** in Hardware Settings.
- **No audio output**:
  - Open **Hardware Settings**, verify the selected **Audio Output Device**, and click **Test**. Make sure **Mute** is off and the **Squelch** slider is below the signal level.
- **Map tiles do not load**:
  - Verify internet access on first view of an area (tiles are then cached locally under \`%LOCALAPPDATA%\\RtlSdrStudio\\MapTiles\`). You can switch to **Offline Vector** anytime.

---

## Project Structure

\`\`\`text
RtlSdrStudio/
├── .github/
│   ├── ISSUE_TEMPLATE/          # Bug report & feature request templates
│   └── workflows/build.yml      # GitHub Actions Windows x64 build & publish CI
├── Controls/                    # GeoRadarCanvas (OSM + fallback), Spectrum/Waterfall, DAB+ panel
├── Data/                        # Generated Australian DAB+, Memory Banks & Band presets
├── Models/                      # App configuration, hardware & DSP frame models
├── Properties/PublishProfiles/  # ClickOnce & SingleFile win-x64 publish profiles
├── Services/                    # RtlSdrNative (async USB), SdrEngine, WaveOut, AbracaDABra,
│                                # RdsDecoder, AdsbDecoder, AisDecoder, HfdlDecoder
├── Themes/                      # DarkTheme.xaml resource dictionary
├── Views/                       # Main, Map popups (ADS-B / AIS / HFDL), Memory Bank & Settings
├── lib/                         # Place optional x64 rtlsdr.dll / libusb-1.0.dll here
├── build_and_install.ps1        # Self-contained per-user Windows installer
├── uninstall.ps1                # Removes shortcuts and uninstall registration
├── RtlSdrStudio.csproj          # .NET 8 WPF project (zero NuGet packages)
└── RtlSdrStudio.sln             # Visual Studio 2022 solution
\`\`\`

---

## Attribution

- Map tiles: **© OpenStreetMap contributors**, **© CARTO** (Voyager / Dark Matter), and **© OpenSeaMap** (seamarks overlay).
  Tile downloads respect the OSMF Tile Usage Policy with a custom \`User-Agent\`, capped concurrency, and persistent disk caching.
- Optional third-party tools: [osmocom librtlsdr](https://osmocom.org/projects/rtl-sdr/wiki), [Zadig](https://zadig.akeo.ie), [AbracaDABra](https://github.com/KejPi/AbracaDABra), and [dumphfdl](https://github.com/szpajder/dumphfdl).

---

## License

Released under the [MIT License](LICENSE).
`,
  },
  {
    path: '.gitignore',
    title: '.gitignore (Visual Studio / .NET 8 / WPF)',
    category: 'docs',
    description: 'Ignores build outputs, IDE caches, publish artifacts, and third-party native DLL binaries inside lib/.',
    content: `## Ignore Visual Studio temporary files, build results, and
## files generated by popular Visual Studio add-ons / .NET SDK.

# User-specific files
*.rsuser
*.suo
*.user
*.userosscache
*.sln.docstates
*.userprefs

# Build results
[Dd]ebug/
[Dd]ebugPublic/
[Rr]elease/
[Rr]eleases/
x64/
x86/
[Ww][Ii][Nn]32/
[Aa][Rr][Mm]/
[Aa][Rr][Mm]64/
bld/
[Bb]in/
[Oo]bj/
[Ll]og/
[Ll]ogs/
publish/

# Visual Studio / Rider / VS Code caches
.vs/
.vscode/
.idea/
*.DotSettings.user
*.VC.db
*.VC.VC.opendb
*.aps
*.ncb
*.opendb
*.opensdf
*.sdf
*.cachefile
*.pdb
*.nupkg
*.snupkg

# Crash dumps & temp files
*.dmp
*.tmp
*.bak
Thumbs.db
Desktop.ini
.DS_Store

# ClickOnce / MSIX generated packages & signing keys
*.application
*.manifest
*.pfx
*.appx
*.msix
*.msixbundle
AppPackages/
BundleArtifacts/

# Optional local native binaries & external tools (do not commit third-party DLLs/EXEs)
lib/*.dll
lib/*.exe
lib/*.zip
lib/AbracaDABra/
!lib/README_RTLSDR_DLL.txt
`,
  },
  {
    path: '.gitattributes',
    title: '.gitattributes (Line Endings & Binary Rules)',
    category: 'docs',
    description: 'Ensures consistent Windows CRLF endings for C#/XAML/PS1/VS files, LF for YAML/Markdown, and binary handling for images/DLLs.',
    content: `# Auto detect text files and perform LF normalization
* text=auto

# Windows Visual Studio, C# WPF, and PowerShell files
*.cs     text eol=crlf diff=csharp
*.xaml   text eol=crlf
*.csproj text eol=crlf
*.pubxml text eol=crlf
*.sln    text eol=crlf
*.appxmanifest text eol=crlf
*.ps1    text eol=crlf
*.bat    text eol=crlf
*.cmd    text eol=crlf

# Cross-platform docs and CI config
*.md     text eol=lf
*.yml    text eol=lf
*.yaml   text eol=lf
*.json   text eol=lf
*.txt    text eol=lf
.gitignore     text eol=lf
.gitattributes text eol=lf
LICENSE        text eol=lf

# Binary assets
*.png    binary
*.jpg    binary
*.jpeg   binary
*.ico    binary
*.dll    binary
*.exe    binary
*.zip    binary
*.pdf    binary
`,
  },
  {
    path: 'LICENSE',
    title: 'LICENSE (MIT License)',
    category: 'docs',
    description: 'Standard permissive MIT License for the GitHub repository.',
    content: `MIT License

Copyright (c) 2026 RTL-SDR Studio Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`,
  },
  {
    path: 'CONTRIBUTING.md',
    title: 'CONTRIBUTING.md (Contributor Guidelines)',
    category: 'docs',
    description: 'Guidelines for contributing code, decoder improvements, and presets while keeping zero NuGet dependencies.',
    content: `# Contributing to RTL-SDR Studio

Thanks for helping improve RTL-SDR Studio!

## Ground Rules
- **Zero NuGet dependencies**: Keep the app self-contained on standard .NET 8 / WPF / Windows APIs.
- **Real RF decoding only**: Do not add simulated aircraft, vessels, fake RDS text, or internet radio stream fallbacks to live decoders. Simulator mode must stay clearly labeled.
- **Respect third-party policies**: Any map tile provider additions must set a proper \`User-Agent\`, cap download concurrency, cache locally, and display required attribution.
- **Do not commit third-party binaries**: Leave \`rtlsdr.dll\`, \`libusb-1.0.dll\`, and \`AbracaDABra\` out of Git.

## Local Build & Verification
\`\`\`powershell
dotnet build RtlSdrStudio.sln -c Release
\`\`\`
If modifying decoders (\`RdsDecoder\`, \`AdsbDecoder\`, \`AisDecoder\`, \`HfdlDecoder\`) or USB streaming (\`RtlSdrNative\`, \`SdrEngine\`), please test against real RF captures or live hardware and include the decoder status bar metrics in your pull request description.

## Pull Requests
1. Fork the repository and create a focused branch (\`git checkout -b fix/short-description\`).
2. Keep changes minimal and consistent with existing C# / XAML style.
3. Verify the Release x64 build succeeds with zero errors.
4. Open a pull request describing what changed, why, and how you tested it.
`,
  },
  {
    path: '.github/workflows/build.yml',
    title: '.github/workflows/build.yml (GitHub Actions Windows CI)',
    category: 'docs',
    description: 'Automatically builds RtlSdrStudio.sln in Release mode on windows-latest and uploads a self-contained win-x64 artifact.',
    content: `name: Build Windows x64

on:
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: windows-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup .NET 8 SDK
        uses: actions/setup-dotnet@v4
        with:
          dotnet-version: '8.0.x'

      - name: Restore dependencies
        run: dotnet restore RtlSdrStudio.sln

      - name: Build solution (Release x64)
        run: dotnet build RtlSdrStudio.sln --configuration Release -p:Platform=x64 --no-restore

      - name: Publish self-contained single-file win-x64
        run: >
          dotnet publish RtlSdrStudio.csproj
          --configuration Release
          --runtime win-x64
          --self-contained true
          -p:PublishSingleFile=true
          -p:IncludeNativeLibrariesForSelfExtract=true
          -p:EnableCompressionInSingleFile=true
          -p:PublishReadyToRun=true
          --output artifacts/win-x64

      - name: Upload Windows x64 build artifact
        uses: actions/upload-artifact@v4
        with:
          name: RtlSdrStudio-win-x64
          path: artifacts/win-x64/RtlSdrStudio.exe
          if-no-files-found: error
          retention-days: 30
`,
  },
  {
    path: '.github/ISSUE_TEMPLATE/bug_report.md',
    title: '.github/ISSUE_TEMPLATE/bug_report.md (Bug Report Template)',
    category: 'docs',
    description: 'Structured GitHub issue template capturing Windows version, RTL-SDR hardware, gain/sample rate, and decoder footer stats.',
    content: `---
name: Bug report
about: Report a crash, audio issue, map issue, or RF decoder problem
title: "[Bug] "
labels: bug
assignees: ''
---

## What happened?
A clear description of the issue.

## Steps to reproduce
1. ...
2. ...
3. ...

## Expected behavior
What you expected to see.

## Environment & Hardware
- **Windows version**: (e.g. Windows 11 23H2)
- **RTL-SDR dongle**: (e.g. RTL-SDR Blog V4 / Nooelec NESDR / Simulator)
- **\`rtlsdr.dll\` source**: (e.g. osmocom Release.zip x64)
- **Sample rate / Gain / PPM**: (e.g. 2.048 MSPS, Manual 42 dB, 0 ppm)
- **Tuned frequency & mode**: (e.g. 162.000 MHz, AIS)

## Decoder footer / screenshots
Paste the exact status line if applicable (e.g. \`Ch A: 0 (26b, 15dB, 10ms, -0.4k) · Ch B: ... · Drop: 0 · IN SPAN\`) or attach screenshots.
`,
  },
  {
    path: '.github/ISSUE_TEMPLATE/feature_request.md',
    title: '.github/ISSUE_TEMPLATE/feature_request.md (Feature Request Template)',
    category: 'docs',
    description: 'Concise GitHub issue template for suggesting features, decoders, or memory banks.',
    content: `---
name: Feature request
about: Suggest a new decoder, UI improvement, or memory bank
title: "[Feature] "
labels: enhancement
assignees: ''
---

## Summary
Describe the feature you would like added.

## Why it is useful
Explain the real-world SDR workflow or reception scenario this improves.

## Additional context
Links to protocol specs, frequency lists, screenshots, or reference implementations (if any).
`,
  },
];
