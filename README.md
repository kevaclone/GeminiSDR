# RTL-SDR Studio

A fast, clean Windows desktop SDR receiver written in **C# .NET 8 WPF** with **zero external NuGet dependencies**.

- **60 FPS spectrum & Turbo waterfall** with smooth VFO tuning, peak hold, and S-meter/SNR
- **Continuous zero-gap USB streaming** via `rtlsdr_read_async` (`16 × 64 KB` queued URBs + `4 MB` ring buffer)
- **Live analog audio** (WBFM, NBFM, AM, USB, LSB, CW) via native Windows `winmm.dll` with device picker & test chime
- **Real offline RF data decoders** — **FM-RDS**, **ADS-B (1090 MHz)**, **Marine AIS (Ch A + Ch B)**, and **HFDL** — with interactive **OpenStreetMap** basemaps
- **Band III DAB+ RF Analyzer** with **AbracaDABra** handoff & auto-reclaim
- **10 Australian Memory Banks (103 frequencies)** with full add/edit/delete & CSV export

> No fake aircraft, no fake vessels, and no hidden internet radio streams. When no `rtlsdr.dll` dongle is detected, the app cleanly labels **RF Simulator** mode so you can still explore the UI.

---

## Features

### Spectrum, Waterfall & Audio
- Midnight-slate dark UI with sky-blue spectrum trace, emerald VFO cursor & S-meter, amber Peak Hold/BW/Step controls, and rose Clear/Backspace controls.
- `WriteableBitmap` waterfall rendered directly in unsafe memory at up to 60 FPS (Turbo, Classic SDR, Viridis, Plasma, Fire palettes).
- Live analog demodulation (WBFM, NBFM, AM, USB, LSB, CW) using native `winmm.dll` `waveOut` with selectable output device and built-in speaker test chime.

### Live Hardware Streaming
- Dedicated high-priority background thread calling `rtlsdr_read_async` (`16 × 64 KB` queued USB buffers = 1 MB headroom) into a `4 MB` even-byte-aligned circular ring buffer (~1 second at 2.048 MSPS).
- Eliminates USB packet drops during FFT/UI/GC pauses so long bursts like 26.7 ms Marine AIS packets arrive intact.
- Automatically falls back to `rtlsdr_read_sync` if an older `rtlsdr.dll` lacks async exports.

### Built-in Data Decoders
- **FM-RDS** (IEC 62106 / RBDS 57 kHz BPSK subcarrier) — live compact readout in **WBFM** mode showing 19 kHz pilot lock, PI code, PS station name, PTY, TP/TA, RadioText, and UTC clock time.
- **ADS-B (1090 MHz)** — Mode-S DF17/DF18 decoder with 8 µs preamble detection, Manchester PPM, ICAO CRC-24 (`0xFFF409`), callsign, baro/GNSS altitude, velocity, and global even/odd CPR positions plotted with trails. Auto-tunes 1090 MHz at 2.0 MSPS and restores your previous frequency on close.
- **Marine AIS (161.975 / 162.025 MHz)** — simultaneous dual-channel 9600 bps GMSK decoder with 4th-order Butterworth 8.0 kHz LPF, 1-bit boxcar matched filter, 15-offset DC slicer bank (`-7..+7 kHz`), HDLC bit-destuffing, CRC-16 X.25, and strict ITU-R M.1371 validation (**Msg 1, 2, 3, 4, 5, 18, 19, 21, 24** including Extended Class B and AtoN buoys/markers). Displays longest burst duration (ms), offset (kHz), SNR (dB), HDLC flags, rejects, and USB `Drop:` count. Auto-tunes 162.000 MHz and restores on close.
- **HFDL (HF Aviation)** — ARINC 635-3 channel quick-tune bar, live 1440 Hz carrier SNR monitor, and local UDP JSON listener (default port `5555`) for real `dumphfdl` decoded aircraft positions.

### Interactive OpenStreetMap Basemaps
All three decoder map windows (**ADS-B**, **Marine AIS**, **HFDL**) share a zero-NuGet EPSG:3857 Web Mercator map control:
- **Basemap switcher**: **OpenStreetMap**, **Carto Voyager**, **Carto Dark**, and **Offline Vector**.
- **Marine AIS defaults**: **OpenStreetMap** (shows bays, rivers, creeks, marinas, and boat ramps in full detail) plus a toggleable **Seamarks** overlay (**OpenSeaMap** buoys, beacons, and lighthouses at `z9+`).
- **ADS-B & HFDL defaults**: **Carto Dark** for high-contrast night-radar readability.
- **Deep zoom & range rings**: cursor-centered zooming up to `z17.5`, with automatic `0.5 / 1 / 2 nm` maritime rings when zoomed into rivers and moorings.
- **Local tile caching**: downloaded tiles are atomically cached under `%LOCALAPPDATA%\RtlSdrStudio\MapTiles` so previously viewed areas load instantaneously and continue working offline.

### Offline DAB+ Handoff (AbracaDABra)
- Docked Band III Mode I RF analyzer with live **DQPSK constellation** drawer and Brisbane 9A/9B/9C multiplex presets.
- Clicking **Open AbracaDABra** cleanly stops streaming and releases the RTL-SDR WinUSB handle so **AbracaDABra** can decode real over-the-air DAB+ audio, then automatically reclaims the dongle when AbracaDABra exits (or when you click **Return & Resume**).

### Memory Banks
- 10 built-in Australian banks (**103 frequencies**): Brisbane DAB+ (9A/9B/9C), Brisbane & SE QLD Air, Australian UHF CB, Outback HF & RFDS, Aust Marine & AIS, Amateur HF/VHF/UHF, HF Utilities, QLD Rail & Public Transport, Satellites/Space/ADS-B, and Commercial Broadcast & Shortwave.
- Custom memories and edits save to `%AppData%\RtlSdrStudio\user_memories.json` with CSV export.

---

## Requirements

- **Windows 10 / 11 (x64)**
- **.NET 8 SDK** (or **Visual Studio 2022** with the **.NET desktop development** workload)
- *(Optional)* **RTL2832U USB dongle** (e.g., RTL-SDR Blog V3/V4, Nooelec NESDR) with **x64** `rtlsdr.dll` and `libusb-1.0.dll`
- *(Optional)* **AbracaDABra** for live over-the-air DAB+ audio
- *(Optional)* **dumphfdl** for piping decoded HFDL JSON frames over local UDP

---

## Quick Start

### Option 1: Visual Studio 2022
1. Open `RtlSdrStudio.sln`.
2. Ensure configuration is **Debug** or **Release** (`x64` or `Any CPU`).
3. Press **F5** (or **Ctrl+F5**) to build and run.

### Option 2: .NET 8 CLI
```powershell
dotnet build RtlSdrStudio.sln -c Release
dotnet run --project RtlSdrStudio.csproj -c Release
```

### Option 3: ClickOnce Windows Installer
1. Right-click **RtlSdrStudio** in Visual Studio Solution Explorer -> **Publish...**
2. Select **ClickOnceProfile** -> click **Publish**.
3. Run `setup.exe` inside `bin\Release\net8.0-windows\publish\ClickOnce\`.

### Option 4: 1-Click PowerShell Build & Per-User Install
```powershell
powershell -ExecutionPolicy Bypass -File .\build_and_install.ps1
```
Builds a self-contained single-file `win-x64` executable, installs to `%LOCALAPPDATA%\RtlSdrStudio`, adds Start Menu & Desktop shortcuts, and registers an uninstall entry in Windows Installed Apps (no admin rights required). To remove shortcuts and registry entry later, run `uninstall.ps1`.

---

## RTL-SDR Hardware Driver Setup (Zadig)

1. Plug in your RTL2832U dongle.
2. Download and run **Zadig** (<https://zadig.akeo.ie>).
3. Enable **Options -> List All Devices**.
4. Select **Bulk-In, Interface (Interface 0)** and click **Replace Driver** with **WinUSB**.
5. Copy **64-bit (x64)** `rtlsdr.dll` and `libusb-1.0.dll` into the `lib\` folder (or right beside `RtlSdrStudio.exe`).
   > Note: Do not commit third-party `.dll` binaries to Git; `lib/*.dll` is ignored by `.gitignore`.
6. Open **Hardware -> Detect Dongle** inside RTL-SDR Studio to switch from RF Simulator to Live Hardware.

### Optional: AbracaDABra (Over-the-Air DAB+ Audio)
1. Download the latest Windows release from <https://github.com/KejPi/AbracaDABra/releases>.
2. Extract it into `lib\AbracaDABra\` (or anywhere on disk and click **Locate...** in the DAB+ panel or **Hardware Settings -> Browse...**).
3. Click **Open AbracaDABra** when tuned to a Band III multiplex.

---

## Troubleshooting

- **No AIS plots despite bursts**:
  - Check the bottom status bar in the **Marine AIS Chart**:
    - `Drop: 0` confirms zero-gap async USB streaming.
    - `IN SPAN` confirms the dongle is centered at `162.000 MHz` covering both `161.975` and `162.025 MHz`.
    - Real AIS packets are ~**26.7 ms** (or longer for multi-slot Msg 5/19/21). If bursts stay short or SNR is low, open **Hardware Settings**, disable Auto Gain, and try Manual Gain around **38–49 dB**.
    - Check the frequency offset readout (e.g. `-0.4k`). If it exceeds `±7 kHz`, adjust **PPM Correction** in Hardware Settings.
- **No audio output**:
  - Open **Hardware Settings**, verify the selected **Audio Output Device**, and click **Test**. Make sure **Mute** is off and the **Squelch** slider is below the signal level.
- **Map tiles do not load**:
  - Verify internet access on first view of an area (tiles are then cached locally under `%LOCALAPPDATA%\RtlSdrStudio\MapTiles`). You can switch to **Offline Vector** anytime.

---

## Project Structure

```text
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
```

---

## Attribution

- Map tiles: **© OpenStreetMap contributors**, **© CARTO** (Voyager / Dark Matter), and **© OpenSeaMap** (seamarks overlay).
  Tile downloads respect the OSMF Tile Usage Policy with a custom `User-Agent`, capped concurrency, and persistent disk caching.
- Optional third-party tools: [osmocom librtlsdr](https://osmocom.org/projects/rtl-sdr/wiki), [Zadig](https://zadig.akeo.ie), [AbracaDABra](https://github.com/KejPi/AbracaDABra), and [dumphfdl](https://github.com/szpajder/dumphfdl).

---

## License

Released under the [MIT License](LICENSE).
