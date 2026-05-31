import React, { useEffect } from 'react';
import { useServerStore } from '../store/useServerStore';
import { Server, Plus, Trash2, Settings } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { servers, selectedServerId, selectServer, deleteServer, metrics, updateMetrics } = useServerStore();

  useEffect(() => {
    // Poll metrics every 10 seconds
    const pollMetrics = async () => {
      if (servers.length === 0) return;
      await Promise.allSettled(
        servers.map(async (server) => {
          try {
            // @ts-ignore
            const result = await window.api.getServerMetrics(server);
            if (result.success) {
              updateMetrics(server.id, { 
                status: 'online', 
                cpuUsage: result.data.cpu,
                ramUsage: result.data.ram,
                diskUsage: result.data.disk,
                ramStr: result.data.ramStr,
                diskStr: result.data.diskStr
              });
            } else {
              updateMetrics(server.id, { status: 'offline', cpuUsage: 0, ramUsage: 0, diskUsage: 0 });
            }
          } catch (e) {
            updateMetrics(server.id, { status: 'offline', cpuUsage: 0, ramUsage: 0, diskUsage: 0 });
          }
        })
      );
    };

    pollMetrics();
    const interval = setInterval(pollMetrics, 10000);
    return () => clearInterval(interval);
  }, [servers, updateMetrics]);

  return (
    <div className="w-64 h-full glass-panel flex flex-col p-4 shrink-0">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-primary flex items-center gap-2">
          <Server size={24} />
          Nodes
        </h2>
        <button 
          onClick={() => selectServer('new')}
          className="p-1 hover:bg-slate-700 rounded-md transition-colors text-slate-300 hover:text-white"
          title="Add New Server"
        >
          <Plus size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
        {servers.length === 0 ? (
          <p className="text-sm text-textMuted text-center mt-4">No servers added.</p>
        ) : (
          servers.map((server) => {
            const m = metrics[server.id];
            const isOnline = m?.status === 'online';
            const cpu = m?.cpuUsage || 0;
            
            return (
              <div 
                key={server.id}
                onClick={() => selectServer(server.id)}
                className={`relative p-3 rounded-lg cursor-pointer transition-all flex flex-col overflow-hidden group ${
                  selectedServerId === server.id 
                    ? 'bg-primary/20 border-primary/50 border' 
                    : 'bg-slate-800/50 hover:bg-slate-700/50 border border-transparent'
                }`}
              >
                <div className="flex items-center justify-between z-10">
                  <div className="flex flex-col overflow-hidden">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full shrink-0 ${isOnline ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-red-500/50'}`} />
                      <span className="font-medium truncate">{server.name}</span>
                    </div>
                    <span className="text-xs text-textMuted truncate mt-0.5 ml-4">{server.username}@{server.ip}</span>
                  </div>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteServer(server.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-300 hover:bg-red-400/10 rounded transition-all shrink-0"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                
                {/* Mini CPU Bar */}
                {isOnline && (
                  <div className="absolute bottom-0 left-0 h-1 bg-white/5 w-full">
                    <div 
                      className="h-full bg-primary/60 transition-all duration-1000 ease-out" 
                      style={{ width: `${cpu}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-white/10 shrink-0 space-y-2">
        <button 
          onClick={() => selectServer('global-settings')}
          className={`w-full flex items-center justify-center gap-2 p-3 rounded-lg transition-colors ${
            selectedServerId === 'global-settings' 
              ? 'bg-primary/20 text-primary border border-primary/50' 
              : 'text-textMuted hover:text-white hover:bg-white/5 border border-transparent'
          }`}
        >
          <Settings size={18} />
          <span className="font-medium text-sm">Global Settings</span>
        </button>
      </div>
    </div>
  );
};
