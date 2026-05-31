import { useState, useEffect } from 'react';
import { useServerStore } from '../store/useServerStore';
import { GitCommit, History, RotateCcw, Folder } from 'lucide-react';
import toast from 'react-hot-toast';

interface Commit {
  hash: string;
  author: string;
  date: string;
  message: string;
}

export function HistoryTab() {
  const { servers, selectedServerId } = useServerStore();
  const server = servers.find((s) => s.id === selectedServerId);

  const [deployments, setDeployments] = useState<string[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [history, setHistory] = useState<Commit[]>([]);
  const [loading, setLoading] = useState(false);
  const [rollingBack, setRollingBack] = useState(false);

  const fetchDeployments = async () => {
    if (!server) return;
    try {
      // @ts-ignore
      const result = await window.api.getDeployments(server);
      if (result.success) {
        setDeployments(result.data || []);
      }
    } catch (err: any) {
      toast.error('Failed to load deployments: ' + err.message);
    }
  };

  const fetchHistory = async () => {
    if (!server || !selectedProject) return;
    setLoading(true);
    try {
      // @ts-ignore
      const result = await window.api.getDeploymentHistory(server, selectedProject);
      if (result.success) {
        setHistory(result.data || []);
      } else {
        setHistory([]);
        if (result.message !== 'No git repository found for this project.') {
          toast.error('Failed to load history: ' + result.message);
        }
      }
    } catch (err: any) {
      toast.error('Error fetching history: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeployments();
  }, [server]);

  useEffect(() => {
    if (deployments.length > 0) {
      if (!selectedProject || !deployments.includes(selectedProject)) {
        setSelectedProject(deployments[0]);
      }
    } else {
      if (selectedProject !== '') {
        setSelectedProject('');
        setHistory([]);
      }
    }
  }, [deployments]);

  useEffect(() => {
    if (selectedProject) {
      fetchHistory();
    }
  }, [selectedProject]);

  const handleRollback = async (commitHash: string) => {
    if (!server || !selectedProject) return;
    // @ts-ignore
    const confirmed = await window.api.showConfirm(`Are you sure you want to rollback to commit ${commitHash}?\nThis will revert all changes and restart the container.`);
    if (!confirmed) return;

    setRollingBack(true);
    const loadingToast = toast.loading(`Rolling back to ${commitHash}...`);
    try {
      // @ts-ignore
      const result = await window.api.rollbackDeployment(server, selectedProject, commitHash);
      if (result.success) {
        toast.success(result.message, { id: loadingToast });
        fetchHistory(); // Refresh history
      } else {
        toast.error('Rollback failed: ' + result.message, { id: loadingToast });
      }
    } catch (err: any) {
      toast.error('Error rolling back: ' + err.message, { id: loadingToast });
    } finally {
      setRollingBack(false);
    }
  };

  if (!server) return null;

  return (
    <div className="bg-surface/50 border border-white/5 rounded-xl p-6 backdrop-blur-sm relative">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <History className="text-primary w-6 h-6" />
            Deployment History & Rollback
          </h2>
          <p className="text-sm text-textMuted mt-1">View previous deployments and revert to them instantly.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
              <Folder className="w-4 h-4 text-textMuted" />
            </div>
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="w-full sm:w-48 pl-9 pr-4 py-2 bg-black/40 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-primary/50 appearance-none"
            >
              <option value="" disabled>Select project...</option>
              {deployments.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-black/20 border border-white/5 rounded-lg p-1 min-h-[300px] relative">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-textMuted">Loading history...</span>
          </div>
        ) : history.length === 0 ? (
          <div className="text-center py-12 text-textMuted">
            {selectedProject ? 'No git history found for this project. Ensure it was deployed via Git.' : 'Please select a project.'}
          </div>
        ) : (
          <div className="flex flex-col">
            {history.map((commit, idx) => (
              <div 
                key={commit.hash} 
                className={`flex items-center justify-between p-4 ${idx !== history.length - 1 ? 'border-b border-white/5' : ''} hover:bg-white/5 transition-colors`}
              >
                <div className="flex items-start gap-4">
                  <div className="mt-1 bg-white/10 p-2 rounded-lg">
                    <GitCommit className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-medium">{commit.message}</span>
                      {idx === 0 && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-primary/20 text-primary border border-primary/30">
                          CURRENT
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-textMuted">
                      <span className="font-mono bg-black/40 px-1.5 py-0.5 rounded">{commit.hash}</span>
                      <span>By {commit.author}</span>
                      <span>•</span>
                      <span>{commit.date}</span>
                    </div>
                  </div>
                </div>
                
                <button
                  onClick={() => handleRollback(commit.hash)}
                  disabled={rollingBack || idx === 0}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                    idx === 0 
                      ? 'bg-transparent text-textMuted cursor-not-allowed opacity-50' 
                      : 'bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 border border-orange-500/20'
                  }`}
                  title={idx === 0 ? 'This is the current version' : 'Revert to this version'}
                >
                  <RotateCcw className="w-4 h-4" />
                  Rollback
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
