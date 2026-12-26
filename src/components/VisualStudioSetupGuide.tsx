import React from 'react';
import {
  Usb,
  FolderArchive,
  Terminal,
  PlayCircle,
  HelpCircle,
  ShieldAlert,
  PackageCheck,
} from 'lucide-react';
import { downloadVisualStudioProjectZip } from '../services/zipExporter';

export const VisualStudioSetupGuide: React.FC = () => {
  return (
    <div id="vs-setup-guide" className="h-full w-full bg-[#090d16] text-slate-200 overflow-y-auto p-6 select-text">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header Title */}
        <div className="border-b border-slate-800 pb-5">
          <div className="text-xs font-mono text-cyan-400 mb-1">
            Microsoft Visual Studio 2022 &bull; C# .NET 8 WPF &bull; Native Windows Installer
          </div>
          <h1 className="text-2xl font-bold text-slate-100">
            Building &amp; Installing RTL-SDR Studio on Windows
          </h1>
          <p className="text-sm text-slate-400 mt-2 leading-relaxed">
            The project has been rewritten from scratch in C# .NET 8 WPF with zero external NuGet dependencies.
            It ships with native Windows installer profiles (ClickOnce, MSIX, Single-File, and 1-click PowerShell installer),
            the rewritten DAB+ decoder, and all 10 memory banks (103 frequencies).
          </p>
        </div>

        {/* Step 1 */}
        <div className="bg-[#0f1523] border border-slate-800 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-3">
            <span className="w-7 h-7 rounded-full bg-purple-600/30 text-purple-300 font-mono font-bold flex items-center justify-center text-sm border border-purple-500/30">
              1
            </span>
            <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <FolderArchive className="w-5 h-5 text-purple-400" />
              Download &amp; Extract the C# Solution
            </h2>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed mb-4">
            Download the archive containing{' '}
            <code className="text-purple-300 bg-slate-900 px-1 py-0.5 rounded">RtlSdrStudio.sln</code>,{' '}
            <code className="text-purple-300 bg-slate-900 px-1 py-0.5 rounded">RtlSdrStudio.csproj</code>,
            all XAML views, the rewritten DAB+ decoder, and all 10 memory banks.
          </p>
          <button
            onClick={() => downloadVisualStudioProjectZip()}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded font-medium text-xs shadow-md transition-colors cursor-pointer"
          >
            Download RtlSdrStudio_CSharp_WPF.zip
          </button>
        </div>

        {/* Step 2: Native Windows Installer Options */}
        <div className="bg-[#0f1523] border border-slate-800 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-3">
            <span className="w-7 h-7 rounded-full bg-emerald-600/30 text-emerald-300 font-mono font-bold flex items-center justify-center text-sm border border-emerald-500/30">
              2
            </span>
            <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-emerald-400" />
              Install Using Windows Native Installer
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 bg-slate-950/80 rounded border border-slate-800 space-y-2">
              <div className="font-semibold text-emerald-400">
                Option A: Visual Studio Built-in ClickOnce Installer
              </div>
              <p className="text-slate-300 leading-relaxed">
                1. Open <code className="text-amber-300">RtlSdrStudio.sln</code> in Visual Studio 2022.<br />
                2. Right-click <strong>RtlSdrStudio</strong> &rarr; <strong>Publish...</strong><br />
                3. Select <strong>ClickOnceProfile</strong> and click <strong>Publish</strong>.<br />
                4. Double-click the generated <code className="text-emerald-300">setup.exe</code> to install with Start Menu shortcut, Desktop icon, and Windows Uninstall entry.
              </p>
            </div>

            <div className="p-3.5 bg-slate-950/80 rounded border border-slate-800 space-y-2">
              <div className="font-semibold text-sky-400 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5" />
                Option B: 1-Click PowerShell Installer
              </div>
              <p className="text-slate-300 leading-relaxed">
                Run inside the extracted project folder:
              </p>
              <div className="bg-slate-900 p-2 rounded font-mono text-[11px] text-cyan-300">
                powershell -ExecutionPolicy Bypass -File .\build_and_install.ps1
              </div>
              <p className="text-[11px] text-slate-400">
                Builds a self-contained single-file <code className="text-slate-300">.exe</code>, installs to <code className="text-slate-300">%LocalAppData%\RtlSdrStudio</code>, registers in Windows Installed Apps, and launches immediately.
              </p>
            </div>
          </div>
        </div>

        {/* Step 3: Run in VS */}
        <div className="bg-[#0f1523] border border-slate-800 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-3">
            <span className="w-7 h-7 rounded-full bg-amber-600/30 text-amber-300 font-mono font-bold flex items-center justify-center text-sm border border-amber-500/30">
              3
            </span>
            <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <PlayCircle className="w-5 h-5 text-amber-400" />
              Run or Debug in Visual Studio 2022
            </h2>
          </div>
          <div className="space-y-1.5 text-xs text-slate-300">
            <p>1. Make sure the <strong>.NET desktop development</strong> workload is enabled in Visual Studio Installer.</p>
            <p>2. Open <code className="text-amber-300">RtlSdrStudio.sln</code> and wait 2 seconds for it to load (no NuGet downloads needed).</p>
            <p>3. Press <strong className="text-emerald-400">F5</strong> to run immediately.</p>
          </div>
        </div>

        {/* Step 4: Zadig */}
        <div className="bg-[#0f1523] border border-slate-800 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-3">
            <span className="w-7 h-7 rounded-full bg-sky-600/30 text-sky-300 font-mono font-bold flex items-center justify-center text-sm border border-sky-500/30">
              4
            </span>
            <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <Usb className="w-5 h-5 text-sky-400" />
              Optional: Live RTL2832U USB Dongle (Zadig WinUSB)
            </h2>
          </div>
          <div className="bg-slate-950 p-4 rounded-md border border-slate-800 space-y-1.5 text-xs font-mono text-slate-300">
            <div>1. Plug your RTL2832U dongle into USB.</div>
            <div>2. Run Zadig (https://zadig.akeo.ie) &rarr; Options &rarr; List All Devices.</div>
            <div>3. Select <span className="text-emerald-400">Bulk-In, Interface (Interface 0)</span> &rarr; replace driver with <span className="text-sky-400">WinUSB</span>.</div>
            <div>4. Copy x64 <span className="text-amber-300">rtlsdr.dll</span> and <span className="text-amber-300">libusb-1.0.dll</span> into the <span className="text-amber-300">lib\</span> folder.</div>
            <div>5. Click <strong>Hardware &rarr; Detect Dongle</strong> inside RTL-SDR Studio.</div>
          </div>
        </div>

        {/* Notes */}
        <div className="bg-[#0f1523] border border-slate-800 rounded-lg p-5 space-y-3 text-xs">
          <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-sky-400" />
            Key Improvements Over the Old C++ Build
          </h2>
          <div className="p-3 bg-slate-900/80 rounded border border-slate-800 space-y-1 text-slate-300">
            <div className="font-semibold text-emerald-400 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" />
              Zero Digital Beeps or Tones on DAB+
            </div>
            <p className="text-slate-400 leading-relaxed">
              The rewritten DAB+ decoder performs Mode I 2048-pt FFT spectrum flatness, null-symbol dip, and DQPSK constellation analysis while playing real live Brisbane broadcast streams via Windows MediaPlayer. The panel stays docked cleanly below the waterfall with Audio Tools and Compact controls always visible.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
