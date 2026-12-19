import { Handle, Position } from '@xyflow/react';
import {
  getServiceIcon,
  getSimulationStatusStyle,
  SERVICE_TYPE_META,
} from '../utils/constants.js';
import { CriticalityBadge } from './StatusBadge.jsx';

export default function CustomServiceNode({ data, selected }) {
  const Icon = getServiceIcon(data.type);
  const meta = SERVICE_TYPE_META[data.type] || SERVICE_TYPE_META.Other;
  const simStatus = data.simulationStatus || 'neutral';
  const simStyle = getSimulationStatusStyle(simStatus);

  const ringClass = selected ? 'ring-2 ring-[#2563EB] ring-offset-1' : '';
  const borderClass =
    simStatus === 'neutral' ? 'border-slate-200 hover:border-slate-300' : simStyle.border;
  const bgClass =
    simStatus === 'failed'
      ? 'bg-red-50/90'
      : simStatus === 'affected'
        ? 'bg-orange-50/90'
        : simStatus === 'healthy'
          ? 'bg-emerald-50/75'
          : 'bg-white';

  return (
    <div
      className={`min-w-[205px] rounded-xl border-2 p-3 shadow-sm transition-all ${bgClass} ${borderClass} ${ringClass}`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-[#2563EB]"
        title="Connect from dependent service"
      />

      <div className="flex items-start gap-2.5">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${meta.bg} ${meta.text} ${meta.border}`}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900" title={data.label}>
            {data.label}
          </p>
          <p className="text-[11px] font-medium text-slate-500">{data.type}</p>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <CriticalityBadge criticality={data.criticality} />
        {simStatus !== 'neutral' && (
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${simStyle.bg} ${simStyle.text} ${simStyle.badgeBorder}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${simStyle.dot}`} />
            {simStyle.label}
          </span>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-[#06B6D4]"
        title="Drag to dependency target (A depends on B)"
      />
    </div>
  );
}
