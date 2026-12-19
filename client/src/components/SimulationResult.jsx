import { AlertTriangle, ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { formatPercent } from '../utils/constants.js';
import ImpactProgressBar from './ImpactProgressBar.jsx';
import { CriticalityBadge, SimulationStatusBadge } from './StatusBadge.jsx';

export default function SimulationResult({ result }) {
  if (!result) return null;

  const criticalAffected = result.criticalServicesAffected || [];
  const affectedServices = result.affectedServices || [];
  const healthyServices = result.healthyServices || [];
  const paths = result.propagationPaths || [];

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Simulated Failure Target
            </p>
            <h3 className="mt-0.5 text-lg font-bold text-slate-900">{result.failedServiceName}</h3>
          </div>
          <SimulationStatusBadge status="failed" label="Failed" />
        </div>

        <div className="mt-4">
          <ImpactProgressBar percentage={result.impactPercentage} label="Total Infrastructure Impact" />
          <p className="mt-1.5 text-[11px] text-slate-500">
            Formula: (Failed + Affected) / Total × 100 = ({result.failedCount ?? 1} +{' '}
            {result.affectedCount}) / {result.totalServices} × 100 ={' '}
            {formatPercent(result.impactPercentage)}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-medium text-slate-500">Total Services</p>
            <p className="mt-0.5 text-xl font-bold text-slate-900">{result.totalServices}</p>
          </div>
          <div className="rounded-lg border border-red-200 bg-red-50 p-3">
            <p className="text-[11px] font-medium text-red-700">Failed</p>
            <p className="mt-0.5 text-xl font-bold text-red-700">{result.failedCount ?? 1}</p>
          </div>
          <div className="rounded-lg border border-orange-200 bg-orange-50 p-3">
            <p className="text-[11px] font-medium text-orange-700">Affected</p>
            <p className="mt-0.5 text-xl font-bold text-orange-700">{result.affectedCount}</p>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
            <p className="text-[11px] font-medium text-emerald-700">Healthy</p>
            <p className="mt-0.5 text-xl font-bold text-emerald-700">{result.healthyCount}</p>
          </div>
          <div className="rounded-lg border border-red-200 bg-white p-3 sm:col-span-2">
            <p className="text-[11px] font-medium text-slate-500">Critical Services Impacted</p>
            <p className="mt-0.5 text-xl font-bold text-red-600">{criticalAffected.length}</p>
          </div>
        </div>
      </div>

      {criticalAffected.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50/60 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-red-800">
            <ShieldAlert className="h-4 w-4 text-red-600" />
            <span>Critical Services Impacted ({criticalAffected.length})</span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {criticalAffected.map((svc) => (
              <span
                key={svc.serviceId}
                className="rounded-full border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-800"
              >
                {svc.name}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-orange-500" />
          <h4 className="text-sm font-semibold text-slate-900">
            Affected Services ({affectedServices.length})
          </h4>
        </div>
        {affectedServices.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            No downstream services depend on {result.failedServiceName}.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {affectedServices.map((svc) => (
              <li
                key={svc.serviceId}
                className="flex items-center justify-between gap-2 rounded-lg border border-orange-100 bg-orange-50/50 px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">{svc.name}</p>
                  <p className="text-slate-500">
                    {svc.type} · Hop depth {svc.depth}
                  </p>
                </div>
                <CriticalityBadge criticality={svc.criticality} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <h4 className="text-sm font-semibold text-slate-900">
            Healthy Services ({healthyServices.length})
          </h4>
        </div>
        {healthyServices.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">All services are impacted by this failure.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {healthyServices.map((svc) => (
              <li
                key={svc.serviceId}
                className="flex items-center justify-between gap-2 rounded-lg border border-emerald-100 bg-emerald-50/50 px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">{svc.name}</p>
                  <p className="text-slate-500">{svc.type}</p>
                </div>
                <CriticalityBadge criticality={svc.criticality} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h4 className="text-sm font-semibold text-slate-900">
          Representative Failure Propagation Paths ({paths.length})
        </h4>
        <p className="mt-0.5 text-xs text-slate-500">
          Shortest reverse-dependency chain from the failed service discovered by BFS.
        </p>
        {paths.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">No cascading paths triggered.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {paths.map((item) => (
              <div
                key={item.serviceId}
                className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              >
                {(item.pathNames || []).map((name, idx) => (
                  <span key={`${item.serviceId}-${idx}`} className="inline-flex items-center gap-1.5">
                    {idx > 0 && <ArrowRight className="h-3.5 w-3.5 text-slate-400" />}
                    <span
                      className={`font-medium ${
                        idx === 0
                          ? 'text-red-700'
                          : idx === item.pathNames.length - 1
                            ? 'text-orange-700'
                            : 'text-slate-700'
                      }`}
                    >
                      {name}
                    </span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
