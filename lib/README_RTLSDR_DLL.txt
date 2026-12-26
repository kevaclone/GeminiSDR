Optional Live Hardware Support (RTL2832U)
=========================================
Place the x64 Windows binaries in this folder before building/publishing:
  - rtlsdr.dll
  - libusb-1.0.dll

Without these files, RTL-SDR Studio automatically runs in RF Simulator mode.
For real live over-the-air DAB+ audio, use the built-in AbracaDABra handoff.

Driver Setup:
  1. Download Zadig from https://zadig.akeo.ie
  2. Options -> List All Devices
  3. Select "Bulk-In, Interface (Interface 0)"
  4. Replace Driver with WinUSB
