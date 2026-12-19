import { getCriticalityStyle, getSimulationStatusStyle } from '../utils/constants.js';

export function CriticalityBadge({ criticality }) {
  const style = getCriticalityStyle(criticality);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.bg} ${style.text} ${style.border}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {criticality}
    </span>
  );
}

export function SimulationStatusBadge({ status, label }) {
  const style = getSimulationStatusStyle(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.bg} ${style.text} ${style.badgeBorder}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {label || style.label}
    </span>
  );
}

export default CriticalityBadge;
