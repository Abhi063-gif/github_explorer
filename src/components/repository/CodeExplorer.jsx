import React, { useState, useEffect, useMemo } from 'react';
import {
  FileCode2,
  FolderTree,
  Package,
  Search,
  Copy,
  Check,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { githubAPI } from '../../services/gitHubAPI';
import { parseDependencyManifest, summarizeFileTree } from '../../utils/repoIntelligence';
import { LoadingSpinner } from '../common/LoadingSpinner';

const MANIFEST_CANDIDATES = ['package.json', 'requirements.txt', 'Cargo.toml'];

export const CodeExplorer = ({ owner, repo, defaultBranch = 'main' }) => {
  const [treeData, setTreeData] = useState(null);
  const [manifest, setManifest] = useState(null);
  const [loadingTree, setLoadingTree] = useState(true);
  const [treeError, setTreeError] = useState('');
  const [fileQuery, setFileQuery] = useState('');

  const [selectedPath, setSelectedPath] = useState('');
  const [fileContent, setFileContent] = useState('');
  const [loadingFile, setLoadingFile] = useState(false);
  const [copiedFile, setCopiedFile] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const loadTreeAndManifest = async () => {
      setLoadingTree(true);
      setTreeError('');
      try {
        const data = await githubAPI.getRepoTree(owner, repo, defaultBranch, {
          signal: controller.signal,
        });
        if (cancelled) return;
        setTreeData(data);

        const blobs = data.tree.filter((item) => item.type === 'blob');
        const foundManifest = MANIFEST_CANDIDATES.find((candidate) =>
          blobs.some((b) => b.path === candidate)
        );

        const defaultPreview =
          foundManifest ||
          blobs.find((b) => b.path.toLowerCase() === 'readme.md')?.path ||
          blobs[0]?.path ||
          '';

        if (foundManifest) {
          const raw = await githubAPI.getRepoFileContent(owner, repo, foundManifest, {
            signal: controller.signal,
          });
          if (!cancelled) {
            setManifest(parseDependencyManifest(foundManifest, raw));
            setSelectedPath(foundManifest);
            setFileContent(raw);
          }
        } else if (defaultPreview) {
          setSelectedPath(defaultPreview);
          const raw = await githubAPI.getRepoFileContent(owner, repo, defaultPreview, {
            signal: controller.signal,
          });
          if (!cancelled) setFileContent(raw);
        }
      } catch (err) {
        if (!cancelled && err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          setTreeError(err.message || 'Could not load repository file tree.');
        }
      } finally {
        if (!cancelled) setLoadingTree(false);
      }
    };

    loadTreeAndManifest();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [owner, repo, defaultBranch]);

  const treeSummary = useMemo(
    () => (treeData ? summarizeFileTree(treeData.tree) : null),
    [treeData]
  );

  const filteredFiles = useMemo(() => {
    if (!treeData) return [];
    const q = fileQuery.trim().toLowerCase();
    const blobs = treeData.tree.filter((item) => item.type === 'blob');
    const matching = q ? blobs.filter((b) => b.path.toLowerCase().includes(q)) : blobs;
    return matching.slice(0, 120);
  }, [treeData, fileQuery]);

  const handleSelectFile = async (path) => {
    setSelectedPath(path);
    setLoadingFile(true);
    try {
      const content = await githubAPI.getRepoFileContent(owner, repo, path);
      setFileContent(content);
    } catch (err) {
      setFileContent(`// Failed to load ${path}: ${err.message}`);
    } finally {
      setLoadingFile(false);
    }
  };

  const handleCopyCode = async () => {
    if (!fileContent) return;
    try {
      await navigator.clipboard.writeText(fileContent);
      setCopiedFile(true);
      setTimeout(() => setCopiedFile(false), 2000);
    } catch {
      // Ignore
    }
  };

  if (loadingTree) {
    return <LoadingSpinner message="Scanning repository architecture and dependencies..." />;
  }

  if (treeError) {
    return (
      <div className="p-6 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 flex items-center gap-3 text-sm text-rose-700 dark:text-rose-300">
        <AlertCircle className="w-5 h-5 shrink-0" />
        <span>{treeError}</span>
      </div>
    );
  }

  const lines = fileContent ? fileContent.split('\n').slice(0, 400) : [];

  return (
    <div className="space-y-6">
      {/* Dependency X-Ray & Tree Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {treeSummary && (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderTree className="w-4 h-4 text-indigo-500" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Architecture Footprint
                </h3>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {treeSummary.totalFiles.toLocaleString()} files •{' '}
                {treeSummary.totalFolders.toLocaleString()} folders
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 text-center">
              {[
                ['Source', treeSummary.categories.source, 'text-indigo-600 dark:text-indigo-400'],
                ['Tests', treeSummary.categories.tests, 'text-emerald-600 dark:text-emerald-400'],
                ['Docs', treeSummary.categories.docs, 'text-amber-600 dark:text-amber-400'],
                ['Config', treeSummary.categories.config, 'text-cyan-600 dark:text-cyan-400'],
                ['Styles', treeSummary.categories.styles, 'text-pink-600 dark:text-pink-400'],
              ].map(([label, count, colorClass]) => (
                <div
                  key={label}
                  className="rounded-xl bg-white dark:bg-slate-900 p-2.5 border border-slate-200/70 dark:border-slate-700/60"
                >
                  <p className={`text-base font-bold ${colorClass}`}>{count}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{label}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {manifest ? (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Dependency X-Ray ({manifest.ecosystem})
                </h3>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {manifest.dependencies.length} runtime • {manifest.devDependencies.length} dev
              </span>
            </div>

            {manifest.detectedStack.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {manifest.detectedStack.map((tech) => (
                  <span
                    key={tech}
                    className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pt-1">
              {manifest.dependencies.slice(0, 24).map((dep) => (
                <a
                  key={dep.name}
                  href={dep.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400"
                >
                  <span>{dep.name}</span>
                  <span className="text-slate-400 font-mono">{dep.version}</span>
                </a>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 p-5 flex items-center text-sm text-slate-500 dark:text-slate-400">
            No root package.json, requirements.txt, or Cargo.toml detected in this repository.
          </div>
        )}
      </div>

      {/* Interactive File Browser + Code Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-950">
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col max-h-[500px]">
          <div className="p-3 border-b border-slate-200 dark:border-slate-800">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3" />
              <input
                type="text"
                value={fileQuery}
                onChange={(e) => setFileQuery(e.target.value)}
                placeholder="Filter files (e.g. App.jsx, src/)..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="overflow-y-auto flex-1 p-2 space-y-0.5">
            {filteredFiles.map((file) => {
              const active = file.path === selectedPath;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => handleSelectFile(file.path)}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-left font-mono truncate transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span className="truncate">{file.path}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 flex flex-col max-h-[500px]">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-slate-700 dark:text-slate-300 truncate">
              {selectedPath || 'Select a file to inspect'}
            </span>
            {selectedPath && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100"
                >
                  {copiedFile ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-500" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy
                    </>
                  )}
                </button>
                <a
                  href={`https://github.com/${owner}/${repo}/blob/${defaultBranch}/${selectedPath}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  GitHub
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-auto p-4 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed">
            {loadingFile ? (
              <div className="text-slate-400">Loading file contents...</div>
            ) : lines.length > 0 ? (
              <table className="w-full border-collapse">
                <tbody>
                  {lines.map((line, i) => (
                    <tr key={i} className="hover:bg-slate-900/70">
                      <td className="select-none pr-4 text-right text-slate-600 w-10 align-top">
                        {i + 1}
                      </td>
                      <td className="whitespace-pre text-slate-200">{line}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="text-slate-500">Empty or binary file.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
