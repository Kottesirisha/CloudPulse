import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CRITICALITY_LEVELS, SERVICE_TYPES } from '../utils/constants.js';

const EMPTY_FORM = {
  name: '',
  type: 'Backend',
  criticality: 'Medium',
  description: '',
};

export default function ServiceForm({
  open,
  initialData,
  submitting = false,
  error = '',
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (open) {
      setLocalError('');
      if (initialData) {
        setForm({
          name: initialData.name || '',
          type: initialData.type || 'Backend',
          criticality: initialData.criticality || 'Medium',
          description: initialData.description || '',
        });
      } else {
        setForm(EMPTY_FORM);
      }
    }
  }, [open, initialData]);

  if (!open) return null;

  const isEditing = Boolean(initialData?._id);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (localError) setLocalError('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = form.name.trim();
    if (trimmed.length < 2) {
      setLocalError('Service name must be at least 2 characters long.');
      return;
    }
    onSubmit({
      name: trimmed,
      type: form.type,
      criticality: form.criticality,
      description: form.description.trim(),
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-form-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 id="service-form-title" className="text-base font-semibold text-slate-900">
              {isEditing ? 'Edit Cloud Service' : 'Add Cloud Service'}
            </h2>
            <p className="text-xs text-slate-500">
              Define a service node in your cloud dependency architecture.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close form"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {(localError || error) && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {localError || error}
            </div>
          )}

          <div>
            <label htmlFor="service-name" className="mb-1 block text-xs font-medium text-slate-700">
              Service Name <span className="text-red-500">*</span>
            </label>
            <input
              id="service-name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g., Order Service"
              required
              maxLength={80}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="service-type" className="mb-1 block text-xs font-medium text-slate-700">
                Service Type <span className="text-red-500">*</span>
              </label>
              <select
                id="service-type"
                name="type"
                value={form.type}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
              >
                {SERVICE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="service-criticality"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Criticality <span className="text-red-500">*</span>
              </label>
              <select
                id="service-criticality"
                name="criticality"
                value={form.criticality}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
              >
                {CRITICALITY_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="service-description"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Description
            </label>
            <textarea
              id="service-description"
              name="description"
              rows={3}
              value={form.description}
              onChange={handleChange}
              maxLength={500}
              placeholder="Briefly describe this service's responsibility in the architecture."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Service'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
