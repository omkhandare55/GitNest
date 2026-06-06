import React, { useEffect, useState } from 'react';
import { DiffEditor } from '@monaco-editor/react';
import { FileCode, Loader2, Split, Rows, AlertCircle, Check } from 'lucide-react';
import { fetchCompareBranches } from '../../api/pullRequestApi.js';

export default function ChangedFiles({ repoName, targetBranch, sourceBranch }) {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSplit, setIsSplit] = useState(true);
  const [theme, setTheme] = useState('vs-dark');

  useEffect(() => {
    // Detect dark mode from document
    const isDark = document.documentElement.classList.contains('dark');
    setTheme(isDark ? 'vs-dark' : 'light');

    // Watch for theme changes
    const observer = new MutationObserver(() => {
      const isDark = document.documentElement.classList.contains('dark');
      setTheme(isDark ? 'vs-dark' : 'light');
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    const loadComparison = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchCompareBranches(repoName, targetBranch, sourceBranch);
        const fileList = data?.files || [];
        setFiles(fileList);
        if (fileList.length > 0) {
          setSelectedFile(fileList[0]);
        }
      } catch (err) {
        setError(err.message || 'Failed to fetch file diffs.');
      } finally {
        setLoading(false);
      }
    };

    if (repoName && targetBranch && sourceBranch) {
      loadComparison();
    }

    return () => observer.disconnect();
  }, [repoName, targetBranch, sourceBranch]);

  const getLanguage = (filePath) => {
    const ext = filePath.split('.').pop().toLowerCase();
    const mapping = {
      js: 'javascript',
      jsx: 'javascript',
      ts: 'typescript',
      tsx: 'typescript',
      html: 'html',
      css: 'css',
      json: 'json',
      md: 'markdown',
      py: 'python',
      go: 'go',
      rs: 'rust',
      java: 'java',
      cpp: 'cpp',
      c: 'c',
      sh: 'shell',
      yaml: 'yaml',
      yml: 'yaml',
    };
    return mapping[ext] || 'plaintext';
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
        <p className="text-sm text-zinc-500">Loading changed files...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-500/10 text-red-400 border border-red-500/20 rounded-2xl flex items-center gap-3">
        <AlertCircle className="w-5 h-5 flex-shrink-0" />
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 border border-zinc-200 dark:border-white/10 rounded-2xl bg-zinc-50 dark:bg-white/[0.01]">
        <Check className="w-10 h-10 text-emerald-400 mb-2" />
        <p className="font-semibold text-zinc-800 dark:text-zinc-200">No changes detected</p>
        <p className="text-xs text-zinc-500 mt-1">Source and target branches are identical.</p>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-4 gap-6 min-h-[600px] border border-zinc-200 dark:border-white/10 rounded-2xl overflow-hidden bg-white dark:bg-[#090b11]">
      {/* File List Panel */}
      <div className="lg:col-span-1 border-r border-zinc-200 dark:border-white/10 flex flex-col bg-zinc-50/50 dark:bg-white/[0.01]">
        <div className="p-4 border-b border-zinc-200 dark:border-white/10">
          <h3 className="font-semibold text-xs text-zinc-400 uppercase tracking-wider">Changed Files ({files.length})</h3>
        </div>
        <div className="flex-1 overflow-y-auto p-2 max-h-[500px]">
          <div className="flex flex-col gap-1">
            {files.map((file) => {
              const isSelected = selectedFile?.filePath === file.filePath;
              let statusColor = 'text-blue-500 bg-blue-500/10';
              let statusLabel = 'M';
              if (file.status === 'A') {
                statusColor = 'text-emerald-500 bg-emerald-500/10';
                statusLabel = 'A';
              } else if (file.status === 'D') {
                statusColor = 'text-red-500 bg-red-500/10';
                statusLabel = 'D';
              }

              return (
                <button
                  key={file.filePath}
                  onClick={() => setSelectedFile(file)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs transition-all ${
                    isSelected
                      ? 'bg-emerald-500/10 text-emerald-400 font-medium border border-emerald-500/20'
                      : 'hover:bg-zinc-100 dark:hover:bg-white/5 text-zinc-600 dark:text-zinc-300 border border-transparent'
                  }`}
                >
                  <span className="truncate flex items-center gap-2">
                    <FileCode className="w-4 h-4 flex-shrink-0 opacity-70" />
                    <span className="truncate">{file.fileName}</span>
                  </span>
                  <span className={`w-5 h-5 flex items-center justify-center rounded text-[10px] font-bold ${statusColor}`}>
                    {statusLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Editor Panel */}
      <div className="lg:col-span-3 flex flex-col min-h-[500px]">
        {/* Editor Controls */}
        <div className="p-4 border-b border-zinc-200 dark:border-white/10 flex flex-wrap justify-between items-center bg-zinc-50/30 dark:bg-white/[0.01] gap-4">
          <span className="font-mono text-xs text-zinc-500 truncate max-w-sm">
            {selectedFile?.filePath}
          </span>
          <div className="flex items-center gap-1.5 border border-zinc-200 dark:border-white/10 rounded-xl p-1 bg-white dark:bg-zinc-950">
            <button
              onClick={() => setIsSplit(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                isSplit
                  ? 'bg-zinc-100 dark:bg-white/10 text-emerald-400 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-white'
              }`}
            >
              <Split className="w-3.5 h-3.5" />
              Split
            </button>
            <button
              onClick={() => setIsSplit(false)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                !isSplit
                  ? 'bg-zinc-100 dark:bg-white/10 text-emerald-400 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-white'
              }`}
            >
              <Rows className="w-3.5 h-3.5" />
              Unified
            </button>
          </div>
        </div>

        {/* Monaco Diff Editor */}
        <div className="flex-1 relative min-h-[450px]">
          {selectedFile && (
            <DiffEditor
              height="100%"
              language={getLanguage(selectedFile.filePath)}
              original={selectedFile.originalContent}
              modified={selectedFile.modifiedContent}
              theme={theme}
              options={{
                renderSideBySide: isSplit,
                readOnly: true,
                minimap: { enabled: false },
                fontSize: 12,
                scrollBeyondLastLine: false,
                automaticLayout: true,
                lineNumbersMinChars: 3,
                wordWrap: 'on',
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
