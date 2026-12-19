import { formatPercent } from '../utils/constants.js';

export default function ImpactProgressBar({ percentage = 0, label = 'Overall Impact' }) {
  const safeValue = Math.max(0, Math.min(100, Number(percentage) || 0));
  const barColor =
    safeValue >= 70
      ? 'bg-red-600'
      : safeValue >= 40
        ? 'bg-orange-500'
        : safeValue >= 15
          ? 'bg-amber-500'
          : 'bg-emerald-600';

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
        <span className="text-slate-600">{label}</span>
        <span className="font-semibold text-slate-900">{formatPercent(safeValue)}</span>
      </div>
      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-valuenow={safeValue}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${safeValue}%` }}
        />
      </div>
    </div>
  );
}
