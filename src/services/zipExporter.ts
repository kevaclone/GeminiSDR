import JSZip from 'jszip';
import { CSHARP_PROJECT_FILES } from '../data/csharpProjectFiles';

export async function downloadVisualStudioProjectZip(onProgress?: (percent: number) => void): Promise<void> {
  const zip = new JSZip();

  // Add all C# .NET 8 WPF sources, XAML views, auto-generated memory banks & DAB+ data,
  // publish profiles (ClickOnce + SingleFile), MSIX manifest, and PowerShell installer at root
  for (const file of CSHARP_PROJECT_FILES) {
    zip.file(file.path, file.content);
  }

  // Include placeholder lib folder note for optional live RTL2832U DLLs
  zip.file('lib/README_RTLSDR_DLL.txt', `Optional Live Hardware Support (RTL2832U)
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
`);

  const blob = await zip.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 9 } },
    (metadata) => {
      if (onProgress) {
        onProgress(Math.round(metadata.percent));
      }
    }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'RtlSdrStudio_CSharp_WPF.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
