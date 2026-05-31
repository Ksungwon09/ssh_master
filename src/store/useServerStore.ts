import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ServerConfig {
  id: string;
  name: string;
  ip: string;
  port: number;
  username: string;
  authMethod: 'password' | 'key';
  password?: string;
  privateKey?: string;
}

export interface ServerMetrics {
  status: 'online' | 'offline' | 'checking';
  cpuUsage: number;
  ramUsage?: number;
  diskUsage?: number;
  ramStr?: string;
  diskStr?: string;
}

interface ServerStore {
  servers: ServerConfig[];
  selectedServerId: string | null;
  isDeploying: boolean;
  metrics: Record<string, ServerMetrics>;
  addServer: (server: ServerConfig) => void;
  updateServer: (server: ServerConfig) => void;
  deleteServer: (id: string) => void;
  selectServer: (id: string | null) => void;
  setDeploying: (status: boolean) => void;
  updateMetrics: (id: string, metrics: ServerMetrics) => void;
}

export const useServerStore = create<ServerStore>()(
  persist(
    (set) => ({
      servers: [],
      selectedServerId: null,
      isDeploying: false,
      metrics: {},
      addServer: (server) => set((state) => ({ servers: [...state.servers, server] })),
      updateServer: (server) => set((state) => ({
        servers: state.servers.map((s) => s.id === server.id ? server : s)
      })),
      deleteServer: (id) => set((state) => {
        const newMetrics = { ...state.metrics };
        delete newMetrics[id];
        return { 
          servers: state.servers.filter((s) => s.id !== id),
          selectedServerId: state.selectedServerId === id ? null : state.selectedServerId,
          metrics: newMetrics
        };
      }),
      selectServer: (id) => set({ selectedServerId: id }),
      setDeploying: (status) => set({ isDeploying: status }),
      updateMetrics: (id, metrics) => set((state) => ({
        metrics: { ...state.metrics, [id]: metrics }
      })),
    }),
    {
      name: 'server-storage',
      partialize: (state) => ({ servers: state.servers, selectedServerId: state.selectedServerId }), // Do not persist metrics
    }
  )
);
