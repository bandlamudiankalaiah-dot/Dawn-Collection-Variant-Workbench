import { useState } from 'react';
import { Check, Copy, Download, FileCode2, FileJson } from 'lucide-react';
import { DAWN_THEME_FILES, DawnThemeFile } from '../data/dawnThemeFiles';

export default function ThemeFilesExplorer() {
  const [selectedFileId, setSelectedFileId] = useState<string>(DAWN_THEME_FILES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeFile: DawnThemeFile =
    DAWN_THEME_FILES.find((f) => f.id === selectedFileId) ?? DAWN_THEME_FILES[0];

  const handleCopy = async (file: DawnThemeFile) => {
    try {
      await navigator.clipboard.writeText(file.code);
      setCopiedId(file.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleDownload = (file: DawnThemeFile) => {
    const filename = file.path.split('/').pop() ?? 'template.liquid';
    const blob = new Blob([file.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const lines = activeFile.code.split('\n');

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E4E0] pb-6">
        <h2 className="font-serif text-2xl font-medium text-[#141413] sm:text-3xl">
          Dawn Theme Files to Create
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#57534E]">
          Shopify Dawn uses Online Store 2.0 JSON templates (<span className="font-mono text-[#141413]">templates/collection.with-variants.json</span>) linked to a dedicated grid section and variant card snippet. If you strictly require a <span className="font-mono text-[#141413]">.liquid</span> template file, use the alternative <span className="font-mono text-[#141413]">templates/collection.with-variants.liquid</span> included below.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Folder Structure Sidebar */}
        <aside className="space-y-2 lg:col-span-4">
          <p className="px-1 text-xs font-medium tracking-wide text-[#6E6D68] uppercase">
            Dawn Theme Directory
          </p>
          <div className="space-y-2">
            {DAWN_THEME_FILES.map((file) => {
              const isSelected = file.id === activeFile.id;
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => setSelectedFileId(file.id)}
                  className={`flex w-full flex-col rounded-lg border p-3.5 text-left transition-colors ${
                    isSelected
                      ? 'border-[#141413] bg-white shadow-xs'
                      : 'border-[#E5E4E0] bg-[#F6F5F2] hover:border-[#C7C5BF] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-mono text-xs font-medium text-[#141413] truncate">
                      {file.language === 'json' ? (
                        <FileJson className="h-3.5 w-3.5 shrink-0 text-[#57534E]" />
                      ) : (
                        <FileCode2 className="h-3.5 w-3.5 shrink-0 text-[#57534E]" />
                      )}
                      <span className="truncate">{file.path}</span>
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#6E6D68]">
                    <span>{file.action}</span>
                    <span aria-hidden="true">·</span>
                    <span>{file.code.split('\n').length} lines</span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Code Viewer */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-[#E5E4E0] bg-white lg:col-span-8">
          <div className="flex flex-col gap-3 border-b border-[#E5E4E0] bg-[#FAFAF9] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h3 className="font-mono text-sm font-medium text-[#141413] truncate">
                {activeFile.path}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                {activeFile.summary}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy(activeFile)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6D5D0] bg-white px-3 py-1.5 text-xs font-medium text-[#141413] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F3F2EF]"
              >
                {copiedId === activeFile.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#2F6F4E]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Code
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleDownload(activeFile)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#292524]"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            </div>
          </div>

          <div className="max-h-[620px] overflow-auto bg-[#161615] p-4 font-mono text-xs leading-6 text-[#E7E5E4]">
            <table className="w-full border-collapse">
              <tbody>
                {lines.map((line, index) => (
                  <tr key={index} className="hover:bg-white/[0.04]">
                    <td className="w-10 pr-4 text-right text-[#78716C] select-none tabular-nums">
                      {index + 1}
                    </td>
                    <td className="whitespace-pre">{line || ' '}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
