import React, { useState, useEffect } from 'react';
import { useServerStore } from '../store/useServerStore';
import { Network, RefreshCw, Box, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { parse } from 'yaml';
import { motion } from 'framer-motion';

interface ServiceNode {
  id: string;
  image?: string;
  build?: string;
  ports?: string[];
  depends_on?: string[];
  networks?: string[];
}

export const TopologyTab: React.FC = () => {
  const { servers, selectedServerId } = useServerStore();
  const server = servers.find((s) => s.id === selectedServerId);

  const [projects, setProjects] = useState<string[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>('');
  
  const [services, setServices] = useState<Record<string, ServiceNode>>({});
  const [loading, setLoading] = useState(false);

  const fetchProjects = async () => {
    if (!server) return;
    try {
      // @ts-ignore
      const result = await window.api.getDeployments(server);
      if (result.success) {
        setProjects(result.data);
        if (result.data.length > 0 && !selectedProject) {
          setSelectedProject(result.data[0]);
        }
      }
    } catch (err: any) {
      toast.error('Failed to load projects');
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [server]);

  const fetchTopology = async () => {
    if (!server || !selectedProject) return;
    setLoading(true);
    setServices({});
    try {
      // Read docker-compose.yml
      // @ts-ignore
      const result = await window.api.manageFile(server, selectedProject, 'docker-compose.yml', 'read');
      if (result.success && result.data) {
        try {
          const parsed = parse(result.data);
          if (parsed && parsed.services) {
            const parsedServices: Record<string, ServiceNode> = {};
            Object.entries(parsed.services).forEach(([key, value]: [string, any]) => {
              parsedServices[key] = {
                id: key,
                image: value.image,
                build: value.build ? 'Built locally' : undefined,
                ports: value.ports,
                depends_on: value.depends_on ? (Array.isArray(value.depends_on) ? value.depends_on : Object.keys(value.depends_on)) : [],
                networks: value.networks ? (Array.isArray(value.networks) ? value.networks : Object.keys(value.networks)) : []
              };
            });
            setServices(parsedServices);
          } else {
            toast.error('No services found in docker-compose.yml');
          }
        } catch (e: any) {
          toast.error('Failed to parse YAML: ' + e.message);
        }
      } else {
        toast.error('docker-compose.yml not found or empty.');
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedProject) fetchTopology();
  }, [selectedProject]);

  if (projects.length === 0) {
    return (
      <div className="bg-surface/50 border border-white/5 rounded-xl p-6 backdrop-blur-sm relative text-center py-12">
        <Network className="w-12 h-12 text-white/20 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-white mb-2">No Projects Found</h3>
        <p className="text-textMuted">Deploy a project first to visualize its topology.</p>
      </div>
    );
  }

  const serviceEntries = Object.values(services);

  return (
    <div className="flex flex-col h-[calc(100vh-160px)] bg-surface/50 border border-white/5 rounded-xl backdrop-blur-sm overflow-hidden p-6 relative">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 z-10 relative">
        <div>
          <h2 className="text-xl font-semibold text-white">System Topology</h2>
          <p className="text-sm text-textMuted mt-1">Architecture diagram from docker-compose.yml</p>
        </div>
        <div className="flex items-center gap-4">
          <select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            className="bg-black/50 border border-white/10 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-primary text-sm"
          >
            {projects.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <button onClick={fetchTopology} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 transition-colors" title="Refresh Topology">
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 bg-black/20 rounded-xl border border-white/5 p-8 overflow-auto relative custom-scrollbar flex items-center justify-center">
        {loading ? (
          <span className="text-primary animate-pulse">Analyzing architecture...</span>
        ) : serviceEntries.length === 0 ? (
          <span className="text-white/20">No architecture to display.</span>
        ) : (
          <div className="flex flex-wrap gap-12 justify-center items-center">
            {serviceEntries.map((svc, index) => (
              <motion.div
                key={svc.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="relative bg-surface border border-white/10 rounded-2xl p-5 shadow-2xl min-w-[200px]"
              >
                <div className="absolute -top-4 -left-4 w-10 h-10 bg-primary/20 rounded-full blur-xl"></div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-blue-500/20 text-blue-400 rounded-lg">
                    <Box className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-white tracking-tight">{svc.id}</h3>
                </div>
                
                <div className="space-y-2 text-sm">
                  {svc.image && (
                    <div className="flex flex-col">
                      <span className="text-xs text-textMuted uppercase tracking-wider">Image</span>
                      <span className="text-white font-mono truncate">{svc.image}</span>
                    </div>
                  )}
                  {svc.build && (
                    <div className="flex flex-col">
                      <span className="text-xs text-textMuted uppercase tracking-wider">Build</span>
                      <span className="text-green-400 font-mono truncate">{svc.build}</span>
                    </div>
                  )}
                  {svc.ports && svc.ports.length > 0 && (
                    <div className="flex flex-col">
                      <span className="text-xs text-textMuted uppercase tracking-wider">Ports</span>
                      {svc.ports.map(p => (
                        <span key={p} className="text-orange-400 font-mono">{p}</span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Dependencies visualization (simplified text/badge approach since absolute SVG positioning is complex in dynamic flexbox) */}
                {svc.depends_on && svc.depends_on.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-white/10">
                    <span className="text-xs text-textMuted uppercase tracking-wider mb-2 block">Depends On</span>
                    <div className="flex flex-wrap gap-2">
                      {svc.depends_on.map(dep => (
                        <div key={dep} className="flex items-center gap-1 bg-white/5 border border-white/10 px-2 py-1 rounded text-xs text-gray-300">
                          <ArrowRight className="w-3 h-3 text-primary" />
                          {dep}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
