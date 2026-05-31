import { useState, useEffect } from 'react';
import { useServerStore } from '../store/useServerStore';
import { Globe, Shield, Link as LinkIcon, Loader, ShieldOff, Trash2, Info } from 'lucide-react';
import toast from 'react-hot-toast';

export function NetworkTab() {
  const { servers, selectedServerId } = useServerStore();
  const server = servers.find((s) => s.id === selectedServerId);

  const [domain, setDomain] = useState('');
  const [port, setPort] = useState('');
  const [useHttps, setUseHttps] = useState(true);
  const [isLinking, setIsLinking] = useState(false);
  const [domains, setDomains] = useState<{ domain: string, port: string, https: boolean }[]>([]);
  const [isLoadingDomains, setIsLoadingDomains] = useState(false);

  const fetchDomains = async () => {
    if (!server) return;
    setIsLoadingDomains(true);
    try {
      // @ts-ignore
      const result = await window.api.getDomains(server);
      if (result.success) {
        setDomains(result.data);
      }
    } catch (e) {
      console.error('Failed to fetch domains', e);
    } finally {
      setIsLoadingDomains(false);
    }
  };

  useEffect(() => {
    if (server) {
      fetchDomains();
    }
  }, [server]);

  const handleLinkDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!server || !domain || !port) return;

    const domainRegex = /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!domainRegex.test(domain)) {
      toast.error('Please enter a valid domain name (e.g. api.example.com)');
      return;
    }

    const portNum = parseInt(port, 10);
    if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
      toast.error('Please enter a valid port number (1-65535)');
      return;
    }

    setIsLinking(true);
    const loadingToast = toast.loading(`Setting up Caddy reverse proxy for ${domain}...`);

    try {
      // @ts-ignore
      const result = await window.api.setupDomain(server, domain, port, useHttps);
      if (result.success) {
        toast.success(result.message, { id: loadingToast });
        setDomain('');
        setPort('');
        fetchDomains();
      } else {
        toast.error(result.message, { id: loadingToast });
      }
    } catch (err: any) {
      toast.error(err.message, { id: loadingToast });
    } finally {
      setIsLinking(false);
    }
  };

  const handleRemoveDomain = async (domainName: string) => {
    if (!server) return;
    const loadingToast = toast.loading(`Removing domain ${domainName}...`);
    try {
      // @ts-ignore
      const result = await window.api.removeDomain(server, domainName);
      if (result.success) {
        toast.success(result.message, { id: loadingToast });
        fetchDomains();
      } else {
        toast.error(result.message, { id: loadingToast });
      }
    } catch (err: any) {
      toast.error(err.message, { id: loadingToast });
    }
  };

  if (!server) return null;

  return (
    <div className="bg-surface/50 border border-white/5 rounded-xl p-6 backdrop-blur-sm space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <Globe className="text-primary" />
            Network & Domains
          </h2>
          <p className="text-sm text-textMuted mt-1">Assign custom domains and manage HTTPS for your containers.</p>
        </div>
      </div>

      <div className="bg-black/20 border border-white/5 rounded-lg p-6">
        <h3 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
          {useHttps ? <Shield className="w-5 h-5 text-green-400" /> : <ShieldOff className="w-5 h-5 text-red-400" />}
          Link Domain
        </h3>
        
        <form onSubmit={handleLinkDomain} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-textMuted mb-1">Domain Name</label>
              <input
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="e.g. myapp.example.com"
                className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary/50 transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-textMuted mb-1">Target Container Port</label>
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                placeholder="e.g. 3000"
                className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary/50 transition-colors"
                required
                min="1"
                max="65535"
              />
            </div>
          </div>

          <div className="flex gap-4 items-center">
            <label className="flex items-center gap-2 cursor-pointer bg-black/20 px-4 py-2 rounded-lg border border-white/5 hover:border-white/20 transition-colors">
              <input 
                type="radio" 
                checked={useHttps} 
                onChange={() => setUseHttps(true)} 
                className="accent-primary"
              />
              <span className="text-sm text-white font-medium flex items-center gap-1">
                HTTPS <span className="text-xs text-green-400">(Auto SSL)</span>
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer bg-black/20 px-4 py-2 rounded-lg border border-white/5 hover:border-white/20 transition-colors">
              <input 
                type="radio" 
                checked={!useHttps} 
                onChange={() => setUseHttps(false)} 
                className="accent-primary"
              />
              <span className="text-sm text-white font-medium flex items-center gap-1">
                HTTP Only <span className="text-xs text-textMuted">(No SSL)</span>
              </span>
            </label>
          </div>
          
          <button
            type="submit"
            disabled={isLinking || !domain || !port}
            className="w-full flex items-center justify-center gap-2 py-3 bg-primary hover:bg-primary/90 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-4"
          >
            {isLinking ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                Configuring Route...
              </>
            ) : (
              <>
                <LinkIcon className="w-5 h-5" />
                {useHttps ? 'Link Domain with Auto HTTPS' : 'Link Domain (HTTP)'}
              </>
            )}
          </button>
        </form>
      </div>

      <div className="bg-black/20 border border-white/5 rounded-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-white">Active Connections</h3>
          <button onClick={fetchDomains} className="text-xs bg-white/5 hover:bg-white/10 px-3 py-1 rounded text-textMuted transition-colors">
            {isLoadingDomains ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {domains.length === 0 ? (
          <p className="text-sm text-textMuted text-center py-4">No active domains linked.</p>
        ) : (
          <div className="space-y-2">
            {domains.map((d, idx) => (
              <div key={idx} className="flex justify-between items-center bg-black/40 border border-white/10 p-4 rounded-lg">
                <div className="flex items-center gap-3">
                  {d.https ? <Shield className="w-5 h-5 text-green-400" /> : <ShieldOff className="w-5 h-5 text-textMuted" />}
                  <div>
                    <p className="text-white font-medium">{d.domain}</p>
                    <p className="text-xs text-textMuted mt-1">Routes to localhost:{d.port}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`text-xs px-2 py-1 rounded ${d.https ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-textMuted'}`}>
                    {d.https ? 'HTTPS' : 'HTTP'}
                  </span>
                  <button 
                    onClick={() => handleRemoveDomain(d.domain)}
                    className="p-2 text-red-400 hover:bg-red-500/10 rounded transition-colors"
                    title="Disconnect Domain"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg flex gap-3">
        <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
        <div>
          <h4 className="text-blue-400 font-medium text-sm mb-1">Caddy SSL Limitations</h4>
          <p className="text-sm text-textMuted leading-relaxed">
            When using HTTPS, Caddy automatically provisions Let's Encrypt or ZeroSSL certificates. 
            <strong> Rate Limits:</strong> Let's Encrypt limits you to 50 certificates per registered domain per week. 
            If you hit this limit, Caddy will try ZeroSSL as a fallback. 
            For testing, it is recommended to use "HTTP Only" until you are ready for production.
          </p>
        </div>
      </div>
    </div>
  );
}

