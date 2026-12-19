import { Pencil, Trash2 } from 'lucide-react';
import { getServiceIcon, SERVICE_TYPE_META } from '../utils/constants.js';
import { CriticalityBadge } from './StatusBadge.jsx';

export default function ServiceTable({ services, onEdit, onDelete }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3.5">Service</th>
              <th className="px-5 py-3.5">Type</th>
              <th className="px-5 py-3.5">Criticality</th>
              <th className="hidden px-5 py-3.5 md:table-cell">Description</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {services.map((service) => {
              const Icon = getServiceIcon(service.type);
              const meta = SERVICE_TYPE_META[service.type] || SERVICE_TYPE_META.Other;
              return (
                <tr key={service._id} className="transition-colors hover:bg-slate-50/80">
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${meta.bg} ${meta.text} ${meta.border}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{service.name}</p>
                        <p className="text-xs text-slate-500 md:hidden">
                          {service.description || 'No description'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-700">{service.type}</td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <CriticalityBadge criticality={service.criticality} />
                  </td>
                  <td className="hidden max-w-xs truncate px-5 py-3.5 text-slate-500 md:table-cell">
                    {service.description || '—'}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(service)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#2563EB]"
                        title={`Edit ${service.name}`}
                        aria-label={`Edit ${service.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(service)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        title={`Delete ${service.name}`}
                        aria-label={`Delete ${service.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
