import React, { useState, useEffect } from 'react';
import { useServerStore } from '../store/useServerStore';
import { Folder, File, FileText, Save, RefreshCw, ChevronRight, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';

interface ProjectFile {
  path: string;
  isDirectory: boolean;
  size: number;
}

interface TreeNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children: Record<string, TreeNode>;
  isOpen?: boolean;
}

export const FileExplorerTab: React.FC = () => {
  const { servers, selectedServerId } = useServerStore();
  const server = servers.find((s) => s.id === selectedServerId);

  const [projects, setProjects] = useState<string[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>('');
  
  const [fileTree, setFileTree] = useState<TreeNode | null>(null);
  const [loadingFiles, setLoadingFiles] = useState(false);
  
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [loadingContent, setLoadingContent] = useState(false);
  const [saving, setSaving] = useState(false);

  // Fetch projects list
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

  // Fetch files for selected project
  const fetchFiles = async () => {
    if (!server || !selectedProject) return;
    setLoadingFiles(true);
    try {
      // @ts-ignore
      const result = await window.api.listProjectFiles(server, selectedProject);
      if (result.success) {
        const tree = buildTree(result.data);
        setFileTree(tree);
        setSelectedFilePath(null);
        setFileContent('');
      } else {
        toast.error('Failed to list files: ' + result.message);
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoadingFiles(false);
    }
  };

  useEffect(() => {
    if (selectedProject) fetchFiles();
  }, [selectedProject]);

  const buildTree = (files: ProjectFile[]): TreeNode => {
    const root: TreeNode = { name: 'root', path: '', isDirectory: true, children: {}, isOpen: true };
    files.forEach(file => {
      const parts = file.path.split('/');
      let current = root;
      parts.forEach((part, index) => {
        if (!current.children[part]) {
          const isDir = index < parts.length - 1 || file.isDirectory;
          current.children[part] = {
            name: part,
            path: parts.slice(0, index + 1).join('/'),
            isDirectory: isDir,
            children: {},
            isOpen: false
          };
        }
        current = current.children[part];
      });
    });
    return root;
  };

  const handleToggleDir = (node: TreeNode) => {
    node.isOpen = !node.isOpen;
    setFileTree({ ...fileTree! }); // trigger re-render
  };

  const handleSelectFile = async (node: TreeNode) => {
    if (node.isDirectory) {
      handleToggleDir(node);
      return;
    }
    if (!server || !selectedProject) return;

    setSelectedFilePath(node.path);
    setLoadingContent(true);
    setFileContent('');
    try {
      // @ts-ignore
      const result = await window.api.manageFile(server, selectedProject, node.path, 'read');
      if (result.success) {
        setFileContent(result.data);
      } else {
        toast.error('Failed to read file: ' + result.message);
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoadingContent(false);
    }
  };

  const handleSave = async () => {
    if (!server || !selectedProject || !selectedFilePath) return;
    setSaving(true);
    const loadingToast = toast.loading('Saving and restarting container...');
    try {
      // @ts-ignore
      const result = await window.api.manageFile(server, selectedProject, selectedFilePath, 'write', fileContent);
      if (result.success) {
        toast.success(result.message, { id: loadingToast });
      } else {
        toast.error('Save failed: ' + result.message, { id: loadingToast });
      }
    } catch (err: any) {
      toast.error(err.message, { id: loadingToast });
    } finally {
      setSaving(false);
    }
  };

  const renderTree = (node: TreeNode, depth: number = 0) => {
    const sortedKeys = Object.keys(node.children).sort((a, b) => {
      const aNode = node.children[a];
      const bNode = node.children[b];
      if (aNode.isDirectory && !bNode.isDirectory) return -1;
      if (!aNode.isDirectory && bNode.isDirectory) return 1;
      return a.localeCompare(b);
    });

    return (
      <div key={node.path} style={{ paddingLeft: depth > 0 ? '12px' : '0' }}>
        {sortedKeys.map(key => {
          const child = node.children[key];
          return (
            <div key={child.path}>
              <div 
                className={`flex items-center gap-2 py-1 px-2 rounded cursor-pointer hover:bg-white/5 transition-colors ${selectedFilePath === child.path ? 'bg-primary/20 text-primary' : 'text-gray-300'}`}
                onClick={() => handleSelectFile(child)}
              >
                {child.isDirectory ? (
                  <>
                    {child.isOpen ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronRight className="w-4 h-4 text-gray-500" />}
                    <Folder className="w-4 h-4 text-blue-400" />
                  </>
                ) : (
                  <>
                    <span className="w-4" />
                    <File className="w-4 h-4 text-gray-400" />
                  </>
                )}
                <span className="text-sm truncate">{child.name}</span>
              </div>
              {child.isDirectory && child.isOpen && renderTree(child, depth + 1)}
            </div>
          );
        })}
      </div>
    );
  };

  if (projects.length === 0) {
    return (
      <div className="bg-surface/50 border border-white/5 rounded-xl p-6 backdrop-blur-sm relative text-center py-12">
        <Folder className="w-12 h-12 text-white/20 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-white mb-2">No Projects Found</h3>
        <p className="text-textMuted">Deploy a project first to use the File Explorer.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-160px)] bg-surface/50 border border-white/5 rounded-xl backdrop-blur-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10 bg-black/20 shrink-0">
        <div className="flex items-center gap-4">
          <select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            className="bg-black/50 border border-white/10 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-primary text-sm"
          >
            {projects.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <button onClick={fetchFiles} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 transition-colors" title="Refresh Files">
            <RefreshCw className={`w-4 h-4 ${loadingFiles ? 'animate-spin' : ''}`} />
          </button>
        </div>
        
        {selectedFilePath && (
          <div className="flex items-center gap-3">
            <span className="text-sm text-textMuted font-mono truncate max-w-[200px] sm:max-w-[300px]">
              {selectedFilePath}
            </span>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary hover:bg-primaryHover text-white transition-colors disabled:opacity-50 text-sm font-medium"
            >
              <Save className="w-4 h-4" />
              <span className="hidden sm:inline">{saving ? 'Saving...' : 'Save & Restart'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Workspace */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - File Tree */}
        <div className="w-64 border-r border-white/10 bg-black/10 overflow-y-auto p-2 custom-scrollbar shrink-0">
          {loadingFiles ? (
            <div className="text-sm text-textMuted text-center py-4">Loading tree...</div>
          ) : fileTree ? (
            renderTree(fileTree)
          ) : null}
        </div>

        {/* Right Pane - Editor */}
        <div className="flex-1 bg-black/40 overflow-hidden flex flex-col relative">
          {!selectedFilePath ? (
            <div className="flex flex-col items-center justify-center h-full text-white/20">
              <FileText className="w-16 h-16 mb-4" />
              <p>Select a file to edit</p>
            </div>
          ) : loadingContent ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
              <span className="text-primary animate-pulse">Loading file content...</span>
            </div>
          ) : (
            <textarea
              value={fileContent}
              onChange={(e) => setFileContent(e.target.value)}
              className="flex-1 w-full h-full bg-transparent text-gray-200 font-mono text-sm p-4 resize-none focus:outline-none custom-scrollbar"
              spellCheck={false}
            />
          )}
        </div>
      </div>
    </div>
  );
};
