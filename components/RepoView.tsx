import React, { useState } from 'react';
import { GroupedRepo, GroupedFile } from '../types';
import { ChevronDown, ChevronRight, FileCode, AlertTriangle, ExternalLink, ShieldAlert, Key, Lock, Database, Copy, Check } from 'lucide-react';

interface RepoViewProps {
  repo: GroupedRepo;
}

const LeakIcon = ({ type }: { type: string }) => {
  const t = type.toLowerCase();
  if (t.includes('api') || t.includes('key') || t.includes('token')) return <Key className="w-4 h-4 text-red-400" />;
  if (t.includes('password') || t.includes('secret')) return <Lock className="w-4 h-4 text-amber-400" />;
  if (t.includes('uri') || t.includes('db') || t.includes('mongo')) return <Database className="w-4 h-4 text-blue-400" />;
  return <ShieldAlert className="w-4 h-4 text-slate-400" />;
};

const SecretDisplay = ({ value }: { value: string }) => {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex items-center gap-2 mt-1">
      <code 
        className={`px-2 py-1 rounded text-xs font-mono break-all cursor-pointer transition-colors ${
          revealed ? 'bg-red-950/50 text-red-200 border border-red-900' : 'bg-slate-800 text-slate-500 border border-slate-700 hover:bg-slate-700'
        }`}
        onClick={() => setRevealed(!revealed)}
        title="Click to toggle visibility"
      >
        {revealed ? value : '•'.repeat(Math.min(value.length, 32)) + (value.length > 32 ? '...' : '')}
      </code>
      <button 
        onClick={handleCopy}
        className="p-1 hover:bg-slate-700 rounded text-slate-500 hover:text-slate-300 transition-colors"
        title="Copy secret"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
};

export const RepoView: React.FC<RepoViewProps> = ({ repo }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden transition-all duration-200 hover:border-slate-700">
      <div 
        className="p-4 flex items-center justify-between cursor-pointer bg-slate-900 hover:bg-slate-850"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          {expanded ? <ChevronDown className="text-slate-500" /> : <ChevronRight className="text-slate-500" />}
          <div className="flex flex-col">
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              {repo.repoName}
              <a 
                href={repo.repoUrl} 
                target="_blank" 
                rel="noreferrer" 
                className="text-slate-500 hover:text-primary-400 transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </h3>
            <span className="text-xs text-slate-500">{Object.keys(repo.files).length} files affected</span>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-red-500/10 px-3 py-1 rounded-full border border-red-500/20">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <span className="text-red-400 font-bold text-sm">{repo.totalLeaks} Leaks</span>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-800 bg-slate-950/50">
          {Object.values(repo.files).map((file: GroupedFile, idx) => (
            <div key={idx} className="border-b border-slate-800/50 last:border-0">
              <div className="px-6 py-3 bg-slate-900/50 flex items-center gap-2">
                <FileCode className="w-4 h-4 text-slate-400" />
                <a href={file.fileUrl} target="_blank" rel="noreferrer" className="text-sm font-medium text-primary-400 hover:underline">
                  {file.filePath}
                </a>
                <span className="text-xs text-slate-600 bg-slate-800 px-2 py-0.5 rounded ml-auto">
                    {file.leaks.length} incidents
                </span>
              </div>
              <div className="px-6 py-3 space-y-3">
                {file.leaks.map((leak, lIdx) => (
                  <div key={lIdx} className="flex flex-col sm:flex-row sm:items-start gap-4 p-3 rounded-lg border border-slate-800 bg-slate-950 hover:border-slate-700 transition-colors">
                    <div className="mt-1">
                        <LeakIcon type={leak.type} />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between">
                            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide bg-slate-800 px-1.5 py-0.5 rounded">
                                {leak.type}
                            </span>
                            <span className="text-xs text-slate-600 font-mono">
                                Commit: {leak.commit.substring(0, 8)}
                            </span>
                        </div>
                        <SecretDisplay value={leak.value} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};