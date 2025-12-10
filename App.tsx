import React, { useState, useMemo, useEffect } from 'react';
import { UploadCloud, Shield, FileWarning, Fingerprint, RefreshCcw } from 'lucide-react';
import { parseCSV, parseJSON, groupLeaks } from './utils/parser';
import { LeakResult, GroupedRepo } from './types';
import { StatCard } from './components/StatCard';
import { LeakTypeChart, TopLeaksBar } from './components/Charts';
import { RepoView } from './components/RepoView';

// Sample data for demo purposes if user doesn't upload immediately
const DEMO_CSV = `repo,type,value,commit,location,file_url
https://github.com/JasonHongGG/TEST,OPENAI_API_KEY,sk-7n83h27x928374h293847293847239847,current_head,file: cache\\TEST\\.env.test,https://github.com/JasonHongGG/TEST/blob/HEAD/.env.test
https://github.com/JasonHongGG/TEST,AWS_ACCESS_KEY,AKIAIOSFODNN7EXAMPLE,current_head,file: cache\\TEST\\.env.test,https://github.com/JasonHongGG/TEST/blob/HEAD/.env.test
https://github.com/JasonHongGG/TEST,GEMINI_API_KEY,AIzaSyD-7n83h27x928374h29384729384723AB,current_head,file: cache\\TEST\\config.json,https://github.com/JasonHongGG/TEST/blob/HEAD/config.json
https://github.com/QuoteVote/quotevote-monorepo,MONGO_URI,mongodb://localdev:password@,current_head,file: cache\\quotevote-monorepo\\docker-compose.yaml,https://github.com/QuoteVote/quotevote-monorepo/blob/HEAD/docker-compose.yaml`;

const App: React.FC = () => {
  const [leaks, setLeaks] = useState<LeakResult[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  // Load demo data on mount
  useEffect(() => {
    const data = parseCSV(DEMO_CSV);
    setLeaks(data);
    setFileName("demo_scan_result.csv");
  }, []);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) processFile(file);
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setFileName(file.name);
      
      let parsedData: LeakResult[] = [];
      if (file.name.endsWith('.json')) {
        parsedData = parseJSON(content);
      } else {
        parsedData = parseCSV(content);
      }
      setLeaks(parsedData);
    };
    reader.readAsText(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  // Derive stats
  const { groupedRepos, stats } = useMemo(() => {
    const grouped = groupLeaks(leaks);
    
    // Calculate stats
    const leakTypeCounts: Record<string, number> = {};
    leaks.forEach(l => {
        leakTypeCounts[l.type] = (leakTypeCounts[l.type] || 0) + 1;
    });
    
    const leakTypes = Object.entries(leakTypeCounts).map(([name, value]) => ({ name, value }));

    return { 
      groupedRepos: grouped,
      stats: {
        totalRepos: grouped.length,
        totalFiles: grouped.reduce((acc, repo) => acc + Object.keys(repo.files).length, 0),
        totalLeaks: leaks.length,
        leakTypes
      }
    };
  }, [leaks]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 pb-20">
      {/* Navbar */}
      <nav className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary-500/20 p-2 rounded-lg border border-primary-500/30">
                <Shield className="w-6 h-6 text-primary-400" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">Sentinel <span className="text-slate-500 font-normal">Scan Viewer</span></h1>
          </div>
          <div className="text-sm text-slate-500 font-mono flex items-center gap-2">
            {fileName && (
                <span className="bg-slate-800 px-3 py-1 rounded-full flex items-center gap-2 border border-slate-700">
                    <Fingerprint className="w-3 h-3" />
                    {fileName}
                </span>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 pt-10">
        
        {/* Upload Area */}
        <div 
          className={`mb-10 rounded-2xl border-2 border-dashed transition-all duration-300 ${
            dragActive 
            ? "border-primary-500 bg-primary-500/10" 
            : "border-slate-700 hover:border-slate-600 bg-slate-900/50"
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <div className="flex flex-col items-center justify-center py-8">
            <div className="bg-slate-800 p-4 rounded-full mb-4">
                <UploadCloud className="w-8 h-8 text-slate-400" />
            </div>
            <p className="text-lg font-medium text-slate-300">Drag & drop JSON/CSV report</p>
            <p className="text-slate-500 mt-1 mb-4 text-sm">or click to browse from your device</p>
            <label className="cursor-pointer bg-primary-600 hover:bg-primary-500 text-white px-6 py-2 rounded-lg font-medium transition-colors shadow-lg shadow-primary-900/20">
              Select File
              <input type="file" className="hidden" accept=".json,.csv" onChange={handleFileUpload} />
            </label>
            <p className="mt-4 text-xs text-slate-600">Supported formats: GitGuardian or TruffleHog style CSV/JSON</p>
          </div>
        </div>

        {leaks.length > 0 ? (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <StatCard 
                label="Total Leaks" 
                value={stats.totalLeaks} 
                icon={FileWarning} 
                colorClass="text-danger-500" 
              />
              <StatCard 
                label="Affected Repos" 
                value={stats.totalRepos} 
                icon={Fingerprint} 
                colorClass="text-primary-500" 
              />
              <StatCard 
                label="Compromised Files" 
                value={stats.totalFiles} 
                icon={Shield} 
                colorClass="text-amber-400" 
              />
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
              <LeakTypeChart data={stats.leakTypes} />
              <TopLeaksBar data={stats.leakTypes} />
            </div>

            {/* Detailed List */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-slate-100">Exposure Detail</h2>
                <div className="text-sm text-slate-500">Sorted by severity count</div>
              </div>
              
              <div className="space-y-4">
                {groupedRepos.map((repo) => (
                  <RepoView key={repo.repoUrl} repo={repo} />
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-20 bg-slate-900/30 rounded-3xl border border-slate-800/50">
            <RefreshCcw className="w-16 h-16 text-slate-700 mx-auto mb-4 animate-spin-slow" />
            <h3 className="text-xl font-medium text-slate-400">Waiting for Data</h3>
            <p className="text-slate-600 mt-2">Upload a scan result to visualize the security posture.</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
