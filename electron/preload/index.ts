import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  testSshConnection: (config: any) => ipcRenderer.invoke('test-ssh-connection', config),
  deployProject: (serverConfig: any, deployConfig: any) => ipcRenderer.invoke('deploy-project', serverConfig, deployConfig),
  onDeployLog: (callback: (event: any, logData: any) => void) => ipcRenderer.on('deploy-log', callback),
  offDeployLog: (callback: (event: any, logData: any) => void) => ipcRenderer.removeListener('deploy-log', callback),
  getContainers: (serverConfig: any) => ipcRenderer.invoke('get-containers', serverConfig),
  manageContainer: (serverConfig: any, containerId: string, action: string) => ipcRenderer.invoke('manage-container', serverConfig, containerId, action),
  getDeployments: (server: any) => ipcRenderer.invoke('get-deployments', server),
  manageFile: (server: any, projectName: string, fileName: string, action: 'read' | 'write', content?: string) => 
    ipcRenderer.invoke('manage-file', server, projectName, fileName, action, content),
  deleteDeployment: (server: any, projectName: string) => ipcRenderer.invoke('delete-deployment', server, projectName),
  listProjectFiles: (server: any, projectName: string) => ipcRenderer.invoke('list-project-files', server, projectName),
  getDeploymentHistory: (server: any, projectName: string) => ipcRenderer.invoke('get-deployment-history', server, projectName),
  rollbackDeployment: (server: any, projectName: string, commitHash: string) => ipcRenderer.invoke('rollback-deployment', server, projectName, commitHash),
  pruneDocker: (server: any) => ipcRenderer.invoke('prune-docker', server),
  resetInstance: (server: any) => ipcRenderer.invoke('reset-instance', server),
  showConfirm: (message: string) => ipcRenderer.invoke('show-confirm', message),
  getContainerLogs: (server: any, containerId: string) => ipcRenderer.invoke('get-container-logs', server, containerId),
  getServerMetrics: (server: any) => ipcRenderer.invoke('get-server-metrics', server),
  setupDomain: (server: any, domain: string, port: string, useHttps: boolean) => ipcRenderer.invoke('setup-domain', server, domain, port, useHttps),
  getDomains: (server: any) => ipcRenderer.invoke('get-domains', server),
  removeDomain: (server: any, domain: string) => ipcRenderer.invoke('remove-domain', server, domain)
});
