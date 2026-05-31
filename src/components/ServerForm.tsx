import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useServerStore, type ServerConfig } from '../store/useServerStore';
import { Save, Play, Loader2, Upload, AlertCircle } from 'lucide-react';

export const ServerForm: React.FC = () => {
  const { addServer, updateServer, servers, selectedServerId, selectServer } = useServerStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    ip: '',
    port: '22',
    username: 'root',
    authMethod: 'password' as 'password' | 'key',
    password: '',
    privateKey: ''
  });
  
  const [isTesting, setIsTesting] = useState(false);
  
  useEffect(() => {
    if (selectedServerId && selectedServerId !== 'new') {
      const server = servers.find(s => s.id === selectedServerId);
      if (server) {
        setFormData({
          name: server.name,
          ip: server.ip,
          port: server.port.toString(),
          username: server.username,
          authMethod: server.authMethod || 'password',
          password: server.password || '',
          privateKey: server.privateKey || ''
        });
      }
    } else {
      setFormData({ name: '', ip: '', port: '22', username: 'root', authMethod: 'password', password: '', privateKey: '' });
    }
  }, [selectedServerId, servers]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setFormData(prev => ({ ...prev, privateKey: content }));
      toast.success('SSH Key loaded from file');
    };
    reader.onerror = () => {
      toast.error('Failed to read file');
    };
    reader.readAsText(file);
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleTestConnection = async () => {
    if (!formData.ip || !formData.username) {
      toast.error('IP and Username are required');
      return;
    }
    if (formData.authMethod === 'password' && !formData.password) {
      toast.error('Password is required');
      return;
    }
    if (formData.authMethod === 'key' && !formData.privateKey) {
      toast.error('Private Key is required');
      return;
    }
    
    setIsTesting(true);
    const toastId = toast.loading('Testing SSH connection (Timeout: 10s)...');
    
    try {
      // @ts-ignore: IPC exposed via preload
      const result = await window.api.testSshConnection({
        ip: formData.ip,
        port: parseInt(formData.port),
        username: formData.username,
        password: formData.authMethod === 'password' ? formData.password : undefined,
        privateKey: formData.authMethod === 'key' ? formData.privateKey : undefined
      });
      
      if (result.success) {
        toast.success(`Success: ${result.message}`, { id: toastId });
      } else {
        toast.error(`Failed: ${result.message}`, { id: toastId });
      }
    } catch (err: any) {
      toast.error(`Error: ${err.message}`, { id: toastId });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = () => {
    if (!formData.name || !formData.ip) {
      toast.error('Name and IP are required');
      return;
    }
    
    const isEditing = selectedServerId && selectedServerId !== 'new';

    const serverData: ServerConfig = {
      id: isEditing ? selectedServerId! : crypto.randomUUID(),
      name: formData.name,
      ip: formData.ip,
      port: parseInt(formData.port),
      username: formData.username,
      authMethod: formData.authMethod,
      password: formData.password,
      privateKey: formData.privateKey
    };
    
    if (isEditing) {
      updateServer(serverData);
      toast.success(`'${serverData.name}' 서버 정보가 저장되었습니다.`);
    } else {
      addServer(serverData);
      toast.success(`'${serverData.name}' 서버가 추가되었습니다.`);
      selectServer(serverData.id);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="glass-panel p-8 w-full max-w-2xl mx-auto mt-2 flex flex-col gap-6"
    >
      <h2 className="text-2xl font-bold text-white mb-2">
        {selectedServerId === 'new' ? 'Add New Server' : 'Server Details'}
      </h2>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-textMuted">Display Name</label>
          <input 
            type="text" name="name" value={formData.name} onChange={handleChange} 
            className="input-field" placeholder="e.g. Prod Server 1" 
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-textMuted">IP Address</label>
          <input 
            type="text" name="ip" value={formData.ip} onChange={handleChange} 
            className="input-field" placeholder="192.168.1.100" 
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-textMuted">Username</label>
          <input 
            type="text" name="username" value={formData.username} onChange={handleChange} 
            className="input-field" placeholder="root" 
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-textMuted">Port</label>
          <input 
            type="number" name="port" value={formData.port} onChange={handleChange} 
            className="input-field" placeholder="22" 
          />
        </div>
      </div>
      
      {/* Auth Method Selection */}
      <div className="flex flex-col gap-2 mt-2">
        <label className="text-sm font-medium text-textMuted">Authentication Method</label>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input 
              type="radio" name="authMethod" value="password" 
              checked={formData.authMethod === 'password'} onChange={handleChange} 
              className="accent-primary"
            />
            <span className="text-sm text-white">Password</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input 
              type="radio" name="authMethod" value="key" 
              checked={formData.authMethod === 'key'} onChange={handleChange} 
              className="accent-primary"
            />
            <span className="text-sm text-white">SSH Key</span>
          </label>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {formData.authMethod === 'password' ? (
          <motion.div 
            key="password"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-col gap-1 overflow-hidden"
          >
            <label className="text-sm font-medium text-textMuted">Password</label>
            <input 
              type="password" name="password" value={formData.password} onChange={handleChange} 
              className="input-field" placeholder="Server Password" 
            />
          </motion.div>
        ) : (
          <motion.div 
            key="key"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-col gap-2 overflow-hidden"
          >
            <div className="flex justify-between items-center">
              <label className="text-sm font-medium text-textMuted">Private Key (RSA, ED25519)</label>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="text-xs flex items-center gap-1 bg-slate-700 hover:bg-slate-600 text-white py-1 px-2 rounded transition-colors"
              >
                <Upload size={14} /> Upload File
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                className="hidden" 
                accept=".pem,.key,.txt,*" 
              />
            </div>
            <textarea 
              name="privateKey" value={formData.privateKey} onChange={handleChange} 
              className="input-field min-h-[150px] font-mono text-sm" 
              placeholder="-----BEGIN OPENSSH PRIVATE KEY-----..."
            />
          </motion.div>
        )}
      </AnimatePresence>

      {selectedServerId !== 'new' && (
        <div className="border-t border-white/10 pt-4 mt-2">
          <h3 className="text-red-400 font-semibold mb-2 flex items-center gap-2">
            <AlertCircle size={18} />
            Danger Zone
          </h3>
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="text-white font-medium text-sm">Reset Node Instance</h4>
              <p className="text-textMuted text-xs mt-1">This will stop and remove all Docker containers and delete all deployments on this server.</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                // @ts-ignore
                const confirmed = await window.api.showConfirm('DANGER: This action cannot be undone!\nAre you sure you want to delete ALL containers and deployments on this server?');
                if (confirmed) {
                  const toastId = toast.loading('Resetting instance...');
                  try {
                    const server = servers.find(s => s.id === selectedServerId);
                    if (!server) return;
                    // @ts-ignore
                    const res = await window.api.resetInstance(server);
                    if (res.success) {
                      toast.success(res.message, { id: toastId });
                    } else {
                      toast.error(res.message, { id: toastId });
                    }
                  } catch (e: any) {
                    toast.error(e.message, { id: toastId });
                  }
                }
              }}
              className="bg-red-500/20 hover:bg-red-500/40 text-red-400 border border-red-500/30 px-4 py-2 rounded-lg text-sm font-semibold transition-colors shrink-0"
            >
              Factory Reset
            </button>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-3 mt-4">
        <button 
          onClick={handleTestConnection} 
          disabled={isTesting}
          className="btn-secondary flex items-center gap-2"
        >
          {isTesting ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />}
          Test Connection
        </button>
        <button 
          onClick={handleSave} 
          className="btn-primary flex items-center gap-2"
        >
          <Save size={18} />
          Save Server
        </button>
      </div>
    </motion.div>
  );
};
