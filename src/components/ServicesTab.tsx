import { useState, useEffect } from 'react';
import { useServerStore } from '../store/useServerStore';
import { Play, Square, Trash2, RefreshCw, FileText, X, Eraser } from 'lucide-react';
import toast from 'react-hot-toast';

interface Container {
  ID: string;
  Image: string;
  Command: string;
  CreatedAt: string;
  RunningFor: string;
  Ports: string;
  Status: string;
  Size: string;
  Names: string;
  Labels: string;
  Mounts: string;
  Networks: string;
}

export function ServicesTab() {
  const { servers, selectedServerId } = useServerStore();
  const server = servers.find((s) => s.id === selectedServerId);

  const [containers, setContainers] = useState<Container[]>([]);
  const [loading, setLoading] = useState(true);
  const [pruning, setPruning] = useState(false);
  
  // Logs Modal State
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [currentLogs, setCurrentLogs] = useState('');
  const [currentLogContainer, setCurrentLogContainer] = useState('');

  const fetchContainers = async () => {
    if (!server) return;
    setLoading(true);
    try {
      // @ts-ignore
      const result = await window.api.getContainers(server);
      if (result.success) {
        setContainers(result.data || []);
      } else {
        toast.error('Failed to fetch containers: ' + result.message);
      }
    } catch (err: any) {
      toast.error('Error fetching containers: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContainers();
    // Auto-refresh every 10 seconds
    const interval = setInterval(fetchContainers, 10000);
    return () => clearInterval(interval);
  }, [server]);

  const handleAction = async (id: string, action: 'start' | 'stop' | 'rm') => {
    if (!server) return;
    if (action === 'rm') {
      // @ts-ignore
      const confirmed = await window.api.showConfirm('Are you sure you want to remove this container?');
      if (!confirmed) return;
    }
    
    const loadingToast = toast.loading(`Executing ${action}...`);
    try {
      // @ts-ignore
      const result = await window.api.manageContainer(server, id, action);
      if (result.success) {
        toast.success(result.message, { id: loadingToast });
        fetchContainers();
      } else {
        toast.error(result.message, { id: loadingToast });
      }
    } catch (err: any) {
      toast.error(err.message, { id: loadingToast });
    }
  };

  const handleViewLogs = async (id: string, name: string) => {
    if (!server) return;
    setLogModalOpen(true);
    setCurrentLogContainer(name);
    setCurrentLogs('');
    setLogsLoading(true);
    try {
      // @ts-ignore
      const result = await window.api.getContainerLogs(server, id);
      if (result.success) {
        setCurrentLogs(result.data);
      } else {
        setCurrentLogs(`[Error] Failed to fetch logs: ${result.message}`);
      }
    } catch (err: any) {
      setCurrentLogs(`[Error] ${err.message}`);
    } finally {
      setLogsLoading(false);
    }
  };

  const handlePrune = async () => {
    if (!server) return;
    // @ts-ignore
    const confirmed = await window.api.showConfirm('This will delete all unused Docker images on the server to free up space. Proceed?');
    if (!confirmed) return;

    setPruning(true);
    const loadingToast = toast.loading('Cleaning up unused Docker images...');
    try {
      // @ts-ignore
      const result = await window.api.pruneDocker(server);
      if (result.success) {
        toast.success('Cleanup successful!', { id: loadingToast });
      } else {
        toast.error('Cleanup failed: ' + result.message, { id: loadingToast });
      }
    } catch (err: any) {
      toast.error('Error during cleanup: ' + err.message, { id: loadingToast });
    } finally {
      setPruning(false);
    }
  };

  return (
    <div className="bg-surface/50 border border-white/5 rounded-xl p-6 backdrop-blur-sm relative">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Running Services</h2>
          <p className="text-sm text-textMuted mt-1">Manage your Docker containers on {server?.name}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handlePrune}
            disabled={pruning}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/20 transition-colors disabled:opacity-50 text-sm font-medium"
            title="Clean up unused Docker images"
          >
            <Eraser className={`w-4 h-4 ${pruning ? 'animate-pulse' : ''}`} />
            <span className="hidden sm:inline">Prune Images</span>
          </button>
          <button
            onClick={fetchContainers}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors border border-white/5"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading && containers.length === 0 ? (
        <div className="text-center py-8 text-textMuted">Loading containers...</div>
      ) : containers.length === 0 ? (
        <div className="text-center py-8 text-textMuted">No containers found on this node.</div>
      ) : (
        <div className="flex flex-col gap-3">
          {containers.map((c) => {
            const isRunning = c.Status.startsWith('Up');
            return (
              <div key={c.ID} className="flex items-center justify-between p-4 bg-black/20 border border-white/5 rounded-lg hover:border-white/10 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={`w-3 h-3 rounded-full ${isRunning ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' : 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]'}`} />
                  <div>
                    <h3 className="text-white font-medium text-lg">{c.Names}</h3>
                    <p className="text-xs text-textMuted mt-1 font-mono">{c.Image} • {c.Status}</p>
                    {c.Ports && <p className="text-xs text-primary/70 mt-1 font-mono">{c.Ports}</p>}
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleViewLogs(c.ID, c.Names)}
                    className="p-2 rounded bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors"
                    title="View Logs"
                  >
                    <FileText className="w-4 h-4" />
                  </button>
                  {!isRunning ? (
                    <button
                      onClick={() => handleAction(c.ID, 'start')}
                      className="p-2 rounded bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors"
                      title="Start"
                    >
                      <Play className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() => handleAction(c.ID, 'stop')}
                      className="p-2 rounded bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20 transition-colors"
                      title="Stop"
                    >
                      <Square className="w-4 h-4 fill-current" />
                    </button>
                  )}
                  <button
                    onClick={() => handleAction(c.ID, 'rm')}
                    className="p-2 rounded bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                    title="Remove"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Logs Modal */}
      {logModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-surface border border-white/10 rounded-xl w-full max-w-4xl h-[80vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b border-white/10 bg-black/40">
              <div>
                <h3 className="text-white font-medium">Container Logs</h3>
                <p className="text-xs text-textMuted font-mono mt-1">{currentLogContainer}</p>
              </div>
              <button 
                onClick={() => setLogModalOpen(false)}
                className="p-2 hover:bg-white/10 rounded-lg text-white/50 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 bg-black/80 p-4 overflow-hidden relative">
              {logsLoading ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-primary animate-pulse">Loading logs...</span>
                </div>
              ) : (
                <textarea 
                  readOnly 
                  value={currentLogs || 'No logs available.'}
                  className="w-full h-full bg-transparent text-gray-300 font-mono text-sm resize-none focus:outline-none custom-scrollbar"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
