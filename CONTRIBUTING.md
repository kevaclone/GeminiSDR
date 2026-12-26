# Contributing to RTL-SDR Studio

Thanks for helping improve RTL-SDR Studio!

## Ground Rules
- **Zero NuGet dependencies**: Keep the app self-contained on standard .NET 8 / WPF / Windows APIs.
- **Real RF decoding only**: Do not add simulated aircraft, vessels, fake RDS text, or internet radio stream fallbacks to live decoders. Simulator mode must stay clearly labeled.
- **Respect third-party policies**: Any map tile provider additions must set a proper `User-Agent`, cap download concurrency, cache locally, and display required attribution.
- **Do not commit third-party binaries**: Leave `rtlsdr.dll`, `libusb-1.0.dll`, and `AbracaDABra` out of Git.

## Local Build & Verification
```powershell
dotnet build RtlSdrStudio.sln -c Release
```
If modifying decoders (`RdsDecoder`, `AdsbDecoder`, `AisDecoder`, `HfdlDecoder`) or USB streaming (`RtlSdrNative`, `SdrEngine`), please test against real RF captures or live hardware and include the decoder status bar metrics in your pull request description.

## Pull Requests
1. Fork the repository and create a focused branch (`git checkout -b fix/short-description`).
2. Keep changes minimal and consistent with existing C# / XAML style.
3. Verify the Release x64 build succeeds with zero errors.
4. Open a pull request describing what changed, why, and how you tested it.
