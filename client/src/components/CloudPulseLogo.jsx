import { Activity, Cloud } from 'lucide-react';

export default function CloudPulseLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-sm">
        <Cloud className="h-5 w-5 stroke-[2]" />
        <Activity className="absolute h-3 w-3 stroke-[2.8] text-[#06B6D4] translate-y-[1px]" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-tight">
          <span className="text-[15px] font-bold tracking-tight text-white">CloudPulse</span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
            Impact Simulator
          </span>
        </div>
      )}
    </div>
  );
}
