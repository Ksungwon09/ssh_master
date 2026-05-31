import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { ServerForm } from './components/ServerForm';
import { DeployForm } from './components/DeployForm';
import { ServicesTab } from './components/ServicesTab';
import { FilesTab } from './components/FilesTab';
import { GlobalSettings } from './components/GlobalSettings';
import { NetworkTab } from './components/NetworkTab';
import { HistoryTab } from './components/HistoryTab';
import { FileExplorerTab } from './components/FileExplorerTab';
import { TopologyTab } from './components/TopologyTab';
import { DashboardHeader } from './components/DashboardHeader';
import { Toaster } from 'react-hot-toast';
import { useServerStore } from './store/useServerStore';

function App() {
  const { servers, selectedServerId, selectServer } = useServerStore();
  const [activeTab, setActiveTab] = useState<'settings' | 'deploy' | 'services' | 'files' | 'explorer' | 'network' | 'topology' | 'history'>('settings');

  useEffect(() => {
    // If no server selected but there are servers, select the first one
    if (!selectedServerId && servers.length > 0) {
      selectServer(servers[0].id);
    } else if (servers.length === 0) {
      selectServer('new');
    }
  }, [servers, selectedServerId, selectServer]);

  // When switching to a 'new' server, force tab to settings
  useEffect(() => {
    if (selectedServerId === 'new') {
      setActiveTab('settings');
    }
  }, [selectedServerId]);

  return (
    <div className="flex w-screen h-screen bg-background overflow-hidden relative p-4 gap-6">
      {/* Background glowing effects for aesthetics */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/20 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-accent/20 blur-[120px] pointer-events-none" />

      {/* Main Layout */}
      <Sidebar />
      <div className="flex-1 overflow-y-auto z-10 relative flex flex-col pt-4 pr-4 custom-scrollbar">
        {selectedServerId !== 'global-settings' && <DashboardHeader />}

        {selectedServerId && selectedServerId !== 'new' && selectedServerId !== 'global-settings' && (
          <div className="flex gap-6 mb-4 border-b border-white/10 shrink-0">
            <button 
              onClick={() => setActiveTab('settings')}
              className={`pb-3 font-medium transition-colors text-sm ${activeTab === 'settings' ? 'text-primary border-b-2 border-primary' : 'text-textMuted hover:text-white'}`}
            >
              Server Settings
            </button>
            <button 
              onClick={() => setActiveTab('deploy')}
              className={`pb-3 font-medium transition-colors text-sm flex items-center gap-2 ${activeTab === 'deploy' ? 'text-primary border-b-2 border-primary' : 'text-textMuted hover:text-white'}`}
            >
              1-Click Deploy
            </button>
            <button 
              onClick={() => setActiveTab('services')}
              className={`pb-3 font-medium transition-colors text-sm flex items-center gap-2 ${activeTab === 'services' ? 'text-primary border-b-2 border-primary' : 'text-textMuted hover:text-white'}`}
            >
              Running Services
            </button>
            <button 
              onClick={() => setActiveTab('files')}
              className={`pb-3 font-medium transition-colors text-sm flex items-center gap-2 ${activeTab === 'files' ? 'text-primary border-b-2 border-primary' : 'text-textMuted hover:text-white'}`}
            >
              Config (.env)
            </button>
            <button 
              onClick={() => setActiveTab('network')}
              className={`pb-3 font-medium transition-colors text-sm flex items-center gap-2 ${activeTab === 'network' ? 'text-primary border-b-2 border-primary' : 'text-textMuted hover:text-white'}`}
            >
              Network & Domains
            </button>
            <button 
              onClick={() => setActiveTab('explorer')}
              className={`pb-3 font-medium transition-colors text-sm flex items-center gap-2 ${activeTab === 'explorer' ? 'text-primary border-b-2 border-primary' : 'text-textMuted hover:text-white'}`}
            >
              File Explorer
            </button>
            <button 
              onClick={() => setActiveTab('topology')}
              className={`pb-3 font-medium transition-colors text-sm flex items-center gap-2 ${activeTab === 'topology' ? 'text-primary border-b-2 border-primary' : 'text-textMuted hover:text-white'}`}
            >
              Topology
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              className={`pb-3 font-medium transition-colors text-sm flex items-center gap-2 ${activeTab === 'history' ? 'text-primary border-b-2 border-primary' : 'text-textMuted hover:text-white'}`}
            >
              History
            </button>
          </div>
        )}

        <div className="pb-8">
          {selectedServerId === 'global-settings' && <GlobalSettings />}
          {selectedServerId === 'new' && <ServerForm />}
          {selectedServerId !== 'new' && selectedServerId !== 'global-settings' && activeTab === 'settings' && <ServerForm />}
          {selectedServerId !== 'new' && selectedServerId !== 'global-settings' && activeTab === 'deploy' && <DeployForm />}
          {selectedServerId !== 'new' && selectedServerId !== 'global-settings' && activeTab === 'services' && <ServicesTab />}
          {selectedServerId !== 'new' && selectedServerId !== 'global-settings' && activeTab === 'files' && <FilesTab />}
          {selectedServerId !== 'new' && selectedServerId !== 'global-settings' && activeTab === 'explorer' && <FileExplorerTab />}
          {selectedServerId !== 'new' && selectedServerId !== 'global-settings' && activeTab === 'topology' && <TopologyTab />}
          {selectedServerId !== 'new' && selectedServerId !== 'global-settings' && activeTab === 'network' && <NetworkTab />}
          {selectedServerId !== 'new' && selectedServerId !== 'global-settings' && activeTab === 'history' && <HistoryTab />}
        </div>
      </div>

      <Toaster position="bottom-right" toastOptions={{
        style: {
          background: '#1E293B',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.1)',
        }
      }} />
    </div>
  );
}

export default App;
