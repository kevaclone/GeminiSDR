import React, { useState } from 'react';
import { CSHARP_PROJECT_FILES } from '../data/csharpProjectFiles';
import { CSharpProjectFile } from '../types';
import { downloadVisualStudioProjectZip } from '../services/zipExporter';
import {
  FileCode,
  FolderGit2,
  Download,
  Copy,
  Check,
  Code2,
  Layers,
  Terminal,
  FileText,
  Database,
  Layout,
} from 'lucide-react';

const CATEGORY_GROUPS: {
  label: string;
  accent: string;
  categories: CSharpProjectFile['category'][];
}[] = [
  { label: 'Solution & Project', accent: 'text-purple-400', categories: ['solution'] },
  { label: 'Native Windows Installer', accent: 'text-emerald-400', categories: ['installer'] },
  { label: 'Memory Banks & DAB+ Data', accent: 'text-amber-400', categories: ['data'] },
  { label: 'C# Source & DSP Engine', accent: 'text-sky-400', categories: ['source'] },
  { label: 'XAML Views & Dark Theme', accent: 'text-cyan-400', categories: ['xaml'] },
  { label: 'Documentation', accent: 'text-slate-300', categories: ['docs'] },
];

export const VisualStudioProjectViewer: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<CSharpProjectFile>(CSHARP_PROJECT_FILES[0]);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [isExportingZip, setIsExportingZip] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(selectedFile.content);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleDownloadZip = async () => {
    setIsExportingZip(true);
    setExportProgress(10);
    try {
      await downloadVisualStudioProjectZip((percent) => setExportProgress(percent));
    } catch (err) {
      console.error('ZIP export failed:', err);
    } finally {
      setIsExportingZip(false);
      setExportProgress(0);
    }
  };

  const getFileCategoryIcon = (category: CSharpProjectFile['category']) => {
    switch (category) {
      case 'solution':
        return <Layers className="w-4 h-4 text-purple-400 shrink-0" />;
      case 'installer':
        return <Terminal className="w-4 h-4 text-emerald-400 shrink-0" />;
      case 'data':
        return <Database className="w-4 h-4 text-amber-400 shrink-0" />;
      case 'xaml':
        return <Layout className="w-4 h-4 text-cyan-400 shrink-0" />;
      case 'source':
        return <FileCode className="w-4 h-4 text-sky-400 shrink-0" />;
      case 'docs':
      default:
        return <FileText className="w-4 h-4 text-slate-400 shrink-0" />;
    }
  };

  return (
    <div id="vs-project-viewer" className="flex flex-col h-full w-full bg-[#080b11] text-slate-200 overflow-hidden">
      {/* Top Banner */}
      <div className="bg-[#0f1422] border-b border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-purple-600/20 border border-purple-500/30 rounded-lg text-purple-400">
            <FolderGit2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">
              Visual Studio 2022 C# .NET 8 WPF Solution
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              C# .NET 8 &bull; WPF Hardware-Accelerated Display &bull; Native Windows ClickOnce / MSIX Installer &bull; Zero NuGet Packages
            </p>
          </div>
        </div>

        <button
          id="download-vs-solution-btn"
          onClick={handleDownloadZip}
          disabled={isExportingZip}
          className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-800 text-white rounded-md font-semibold text-xs shadow-lg shadow-purple-900/30 transition-all cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>
            {isExportingZip
              ? `Packaging Project ZIP (${exportProgress}%)...`
              : 'Download C# WPF Solution (.ZIP)'}
          </span>
        </button>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Solution Explorer */}
        <div className="w-80 bg-[#0a0e17] border-r border-slate-800 flex flex-col shrink-0">
          <div className="px-3 py-2 border-b border-slate-800/80 text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>Solution Explorer</span>
            <span className="text-[11px] text-slate-500 font-mono tabular-nums">
              {CSHARP_PROJECT_FILES.length} Files
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
            {CATEGORY_GROUPS.map((group) => {
              const items = CSHARP_PROJECT_FILES.filter((f) => group.categories.includes(f.category));
              if (items.length === 0) return null;
              return (
                <div key={group.label} className="mb-2">
                  <div className={`text-[11px] font-semibold ${group.accent} px-2 pt-2 pb-1`}>
                    {group.label}
                  </div>
                  {items.map((file) => (
                    <button
                      key={file.path}
                      onClick={() => setSelectedFile(file)}
                      className={`w-full text-left px-2.5 py-1.5 rounded text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                        selectedFile.path === file.path
                          ? 'bg-sky-950/60 text-sky-300 border border-sky-800/60 font-medium'
                          : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      {getFileCategoryIcon(file.category)}
                      <span className="truncate font-mono">{file.path}</span>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>

          <div className="p-3 bg-slate-900/80 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
            <div className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5 text-purple-400" />
              Target Platform
            </div>
            <div>&bull; Visual Studio 2022 / .NET 8 SDK</div>
            <div>&bull; Windows 10/11 x64 (WPF)</div>
            <div>&bull; ClickOnce / MSIX / Single-File</div>
          </div>
        </div>

        {/* Code Viewer */}
        <div className="flex-1 flex flex-col bg-[#05070c] overflow-hidden">
          <div className="h-10 bg-[#0c1018] border-b border-slate-800 px-4 flex items-center justify-between text-xs text-slate-300 gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-sky-400 font-medium shrink-0">{selectedFile.path}</span>
              <span className="text-slate-600 shrink-0">&mdash;</span>
              <span className="text-slate-400 text-[11px] truncate">{selectedFile.description}</span>
            </div>

            <button
              id="copy-file-code-btn"
              onClick={handleCopyCode}
              className="flex items-center gap-1.5 px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs transition-colors cursor-pointer shrink-0"
            >
              {isCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>

          <div className="flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed select-text bg-[#07090f]">
            <pre className="text-slate-300 whitespace-pre">
              <code>{selectedFile.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
