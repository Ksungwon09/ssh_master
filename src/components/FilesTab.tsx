import { useState, useEffect } from 'react';
import { useServerStore } from '../store/useServerStore';
import { Save, Folder, FileText, Trash2, Plus } from 'lucide-react';
import toast from 'react-hot-toast';

export function FilesTab() {
  const { servers, selectedServerId } = useServerStore();
  const server = servers.find((s) => s.id === selectedServerId);

  const [deployments, setDeployments] = useState<string[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [envVars, setEnvVars] = useState<{key: string, value: string}[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleAddEnv = () => setEnvVars([...envVars, { key: '', value: '' }]);
  const handleRemoveEnv = (index: number) => setEnvVars(envVars.filter((_, i) => i !== index));
  const handleEnvChange = (index: number, field: 'key' | 'value', value: string) => {
    const newEnvVars = [...envVars];
    newEnvVars[index][field] = value;
    setEnvVars(newEnvVars);
  };

  // We only support .env file editing for now based on the plan
  const targetFile = '.env';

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

  const fetchFileContent = async () => {
    if (!server || !selectedProject) return;
    setLoading(true);
    try {
      // @ts-ignore
      const result = await window.api.manageFile(server, selectedProject, targetFile, 'read');
      if (result.success) {
        const content = result.data || '';
        const lines = content.split('\n').filter((l: string) => l.trim() && !l.trim().startsWith('#'));
        const parsed = lines.map((l: string) => {
          const idx = l.indexOf('=');
          if (idx === -1) return { key: l.trim(), value: '' };
          return { key: l.slice(0, idx).trim(), value: l.slice(idx + 1).trim() };
        });
        setEnvVars(parsed);
      } else {
        toast.error('Failed to read file: ' + result.message);
      }
    } catch (err: any) {
      toast.error('Error reading file: ' + err.message);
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
        setEnvVars([]);
      }
    }
  }, [deployments]);

  useEffect(() => {
    if (selectedProject) {
      fetchFileContent();
    }
  }, [selectedProject]);

  const handleSave = async () => {
    if (!server || !selectedProject) return;
    setSaving(true);
    const loadingToast = toast.loading(`Saving ${targetFile}...`);
    try {
      const fileContent = envVars.filter(e => e.key.trim() !== '').map(e => `${e.key}=${e.value}`).join('\n') + '\n';
      // @ts-ignore
      const result = await window.api.manageFile(server, selectedProject, targetFile, 'write', fileContent);
      if (result.success) {
        toast.success(result.message, { id: loadingToast });
      } else {
        toast.error(result.message, { id: loadingToast });
      }
    } catch (err: any) {
      toast.error(err.message, { id: loadingToast });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!server || !selectedProject) return;
    // @ts-ignore
    const confirmed = await window.api.showConfirm(`Are you sure you want to completely delete the deployment "${selectedProject}"?\nThis will stop its containers and remove all its files from the server.`);
    if (!confirmed) {
      return;
    }
    setLoading(true);
    const loadingToast = toast.loading(`Deleting ${selectedProject}...`);
    try {
      // @ts-ignore
      const result = await window.api.deleteDeployment(server, selectedProject);
      if (result.success) {
        toast.success(result.message, { id: loadingToast });
        setSelectedProject('');
        setEnvVars([]);
        fetchDeployments();
      } else {
        toast.error('Failed: ' + result.message, { id: loadingToast });
      }
    } catch (err: any) {
      toast.error('Error: ' + err.message, { id: loadingToast });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface/50 border border-white/5 rounded-xl p-6 backdrop-blur-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Environment Config (.env)</h2>
          <p className="text-sm text-textMuted mt-1">Manage environment variables for your deployments</p>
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
          <button
            onClick={handleSave}
            disabled={saving || !selectedProject}
            className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4" />
            Save
          </button>
          <button
            onClick={handleDelete}
            disabled={loading || !selectedProject}
            className="flex items-center gap-2 px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Delete this project completely"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="relative rounded-lg overflow-hidden border border-white/10 bg-black/40 h-[400px]">
        <div className="flex items-center justify-between px-4 py-2 bg-black/60 border-b border-white/5">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            <span className="text-sm text-textMuted font-mono">{selectedProject ? `~/deployments/${selectedProject}/.env` : 'No project selected'}</span>
          </div>
          {selectedProject && (
            <button 
              onClick={handleAddEnv}
              className="text-xs flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white px-2 py-1 rounded transition-colors"
            >
              <Plus size={14} /> Add Variable
            </button>
          )}
        </div>
        
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-sm z-10">
            <span className="text-textMuted">Loading file...</span>
          </div>
        ) : null}

        <div className="w-full h-[calc(100%-45px)] p-4 bg-transparent overflow-y-auto custom-scrollbar">
          {!selectedProject ? (
            <div className="text-center py-10 text-slate-500">Select a project to edit its .env file</div>
          ) : envVars.length === 0 ? (
            <div className="text-center py-10 text-slate-500">No environment variables found. Click "Add Variable" to start.</div>
          ) : (
            <div className="flex flex-col gap-2">
              {envVars.map((env, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input 
                    type="text" 
                    value={env.key} 
                    onChange={(e) => handleEnvChange(index, 'key', e.target.value)} 
                    className="flex-1 bg-black/40 border border-white/10 rounded px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-primary/50" 
                    placeholder="KEY" 
                  />
                  <span className="text-textMuted">=</span>
                  <input 
                    type="text" 
                    value={env.value} 
                    onChange={(e) => handleEnvChange(index, 'value', e.target.value)} 
                    className="flex-1 bg-black/40 border border-white/10 rounded px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-primary/50" 
                    placeholder="VALUE" 
                  />
                  <button 
                    onClick={() => handleRemoveEnv(index)}
                    className="p-2 text-red-400 hover:bg-red-400/10 rounded transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <p className="text-xs text-textMuted mt-4 flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-primary/70"></span>
        Saving the .env file will automatically apply the changes and restart the container (docker-compose up -d).
      </p>
    </div>
  );
}
