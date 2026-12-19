import {
  Box,
  CreditCard,
  Database,
  Globe,
  HardDrive,
  Network,
  Server,
  Shield,
  Zap,
} from 'lucide-react';

export const SERVICE_TYPES = [
  'Frontend',
  'Backend',
  'API Gateway',
  'Database',
  'Cache',
  'Authentication',
  'Payment',
  'Storage',
  'Other',
];

export const CRITICALITY_LEVELS = ['Low', 'Medium', 'High', 'Critical'];

export const SERVICE_TYPE_META = {
  Frontend: { icon: Globe, bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  Backend: { icon: Server, bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
  'API Gateway': { icon: Network, bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
  Database: { icon: Database, bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' },
  Cache: { icon: Zap, bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  Authentication: { icon: Shield, bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  Payment: { icon: CreditCard, bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
  Storage: { icon: HardDrive, bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-300' },
  Other: { icon: Box, bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200' },
};

export function getServiceIcon(type) {
  return SERVICE_TYPE_META[type]?.icon || Box;
}

export function getCriticalityStyle(criticality) {
  switch (criticality) {
    case 'Critical':
      return { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', dot: 'bg-red-600' };
    case 'High':
      return { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', dot: 'bg-orange-500' };
    case 'Medium':
      return { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' };
    case 'Low':
    default:
      return { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-600' };
  }
}

export function getSimulationStatusStyle(status) {
  switch (status) {
    case 'failed':
      return {
        label: 'Failed',
        bg: 'bg-red-50',
        text: 'text-red-700',
        border: 'border-red-500',
        badgeBorder: 'border-red-200',
        dot: 'bg-red-600',
      };
    case 'affected':
      return {
        label: 'Affected',
        bg: 'bg-orange-50',
        text: 'text-orange-700',
        border: 'border-orange-500',
        badgeBorder: 'border-orange-200',
        dot: 'bg-orange-500',
      };
    case 'healthy':
      return {
        label: 'Healthy',
        bg: 'bg-emerald-50',
        text: 'text-emerald-700',
        border: 'border-emerald-500',
        badgeBorder: 'border-emerald-200',
        dot: 'bg-emerald-600',
      };
    default:
      return {
        label: 'Neutral',
        bg: 'bg-white',
        text: 'text-slate-700',
        border: 'border-slate-200',
        badgeBorder: 'border-slate-200',
        dot: 'bg-slate-400',
      };
  }
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatPercent(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0%';
  return `${Number.isInteger(num) ? num : num.toFixed(2).replace(/\.?0+$/, '')}%`;
}
