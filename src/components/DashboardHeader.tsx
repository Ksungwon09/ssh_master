import React from 'react';
import { useServerStore } from '../store/useServerStore';
import { motion } from 'framer-motion';
import { Server, Cpu, HardDrive, Database } from 'lucide-react';

interface GaugeProps {
  value: number;
  label: string;
  icon: React.ReactNode;
  colorClass: string;
  exactStr?: string;
}

const CircularGauge: React.FC<GaugeProps> = ({ value, label, icon, colorClass, exactStr }) => {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (value / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative flex items-center justify-center w-24 h-24">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 80 80">
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="transparent"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="6"
          />
          <motion.circle
            cx="40"
            cy="40"
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
            className={colorClass}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1, ease: "easeOut" }}
            style={{ strokeDasharray: circumference }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-white/50 mb-1">{icon}</div>
          <span className="text-lg font-bold text-white leading-none">{value}%</span>
        </div>
      </div>
      <span className="text-xs text-textMuted font-medium uppercase tracking-wider">{label}</span>
      {exactStr && <span className="text-[10px] text-white/40 font-mono tracking-widest">{exactStr}</span>}
    </div>
  );
};

export const DashboardHeader: React.FC = () => {
  const { servers, selectedServerId, metrics } = useServerStore();
  const server = servers.find((s) => s.id === selectedServerId);
  const serverMetrics = selectedServerId ? metrics[selectedServerId] : null;

  if (!server) {
    return (
      <header className="mb-6 shrink-0">
        <h1 className="text-3xl font-bold text-white tracking-tight">1-Click Desktop PaaS</h1>
      </header>
    );
  }

  const cpu = serverMetrics?.cpuUsage || 0;
  const ram = serverMetrics?.ramUsage || 0;
  const disk = serverMetrics?.diskUsage || 0;
  const ramStr = serverMetrics?.ramStr;
  const diskStr = serverMetrics?.diskStr;
  const isOnline = serverMetrics?.status === 'online';

  return (
    <header className="mb-6 shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface/50 border border-white/5 p-6 rounded-2xl backdrop-blur-md relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
      
      <div className="relative z-10 flex items-center gap-4">
        <div className="p-3 bg-white/5 rounded-xl border border-white/10">
          <Server className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-3">
            {server.name}
            <span className={`px-2 py-0.5 rounded text-xs font-medium border ${isOnline ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </h1>
          <p className="text-sm text-textMuted mt-1 font-mono">{server.ip}</p>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-around gap-8 bg-black/20 p-4 rounded-xl border border-white/5">
        <CircularGauge value={cpu} label="CPU" icon={<Cpu className="w-4 h-4" />} colorClass="text-blue-500" />
        <CircularGauge value={ram} label="RAM" icon={<Database className="w-4 h-4" />} colorClass="text-purple-500" exactStr={ramStr} />
        <CircularGauge value={disk} label="Disk" icon={<HardDrive className="w-4 h-4" />} colorClass="text-orange-500" exactStr={diskStr} />
      </div>
    </header>
  );
};
