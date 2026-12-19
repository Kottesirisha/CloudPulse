import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Server } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Layout from '../components/Layout.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import ServiceForm from '../components/ServiceForm.jsx';
import ServiceTable from '../components/ServiceTable.jsx';
import Toast from '../components/Toast.jsx';
import { extractErrorMessage, servicesApi } from '../services/api.js';
import { CRITICALITY_LEVELS, SERVICE_TYPES } from '../utils/constants.js';

export default function ServiceManager() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [criticalityFilter, setCriticalityFilter] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (typeFilter) params.type = typeFilter;
      if (criticalityFilter) params.criticality = criticalityFilter;
      const list = await servicesApi.list(params);
      setServices(list);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, criticalityFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchServices();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchServices]);

  function openCreateForm() {
    setEditingService(null);
    setFormError('');
    setFormOpen(true);
  }

  function openEditForm(service) {
    setEditingService(service);
    setFormError('');
    setFormOpen(true);
  }

  async function handleFormSubmit(payload) {
    setFormSubmitting(true);
    setFormError('');
    setNotice(null);
    try {
      if (editingService?._id) {
        const res = await servicesApi.update(editingService._id, payload);
        setNotice({ type: 'success', message: res.message });
      } else {
        const res = await servicesApi.create(payload);
        setNotice({ type: 'success', message: res.message });
      }
      setFormOpen(false);
      setEditingService(null);
      await fetchServices();
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget?._id) return;
    setDeleting(true);
    setNotice(null);
    try {
      const res = await servicesApi.remove(deleteTarget._id);
      setNotice({ type: 'success', message: res.message });
      setDeleteTarget(null);
      await fetchServices();
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const hasFilters = Boolean(search.trim() || typeFilter || criticalityFilter);

  return (
    <Layout
      title="Service Manager"
      subtitle="Create, edit, filter, and manage cloud infrastructure services."
      actions={
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Add Service
        </button>
      }
    >
      <Toast notice={notice} onDismiss={() => setNotice(null)} />
      <ErrorMessage message={error} onRetry={fetchServices} />

      <div className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services by name..."
            aria-label="Search services by name"
            className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by service type"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
        >
          <option value="">All Service Types</option>
          {SERVICE_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <select
          value={criticalityFilter}
          onChange={(e) => setCriticalityFilter(e.target.value)}
          aria-label="Filter by criticality"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
        >
          <option value="">All Criticality Levels</option>
          {CRITICALITY_LEVELS.map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading services..." fullHeight />
      ) : services.length === 0 ? (
        <EmptyState
          icon={Server}
          title={hasFilters ? 'No matching services found' : 'No services registered yet'}
          description={
            hasFilters
              ? 'Try clearing your search or adjusting the type and criticality filters.'
              : 'Add your first cloud service or load the demo infrastructure from the Overview page.'
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setTypeFilter('');
                  setCriticalityFilter('');
                }}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateForm}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Add Service
              </button>
            )
          }
        />
      ) : (
        <ServiceTable
          services={services}
          onEdit={openEditForm}
          onDelete={(svc) => setDeleteTarget(svc)}
        />
      )}

      <ServiceForm
        open={formOpen}
        initialData={editingService}
        submitting={formSubmitting}
        error={formError}
        onSubmit={handleFormSubmit}
        onCancel={() => {
          setFormOpen(false);
          setEditingService(null);
          setFormError('');
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Cloud Service"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? All dependency links connected to this service will also be removed. Historical simulation snapshots remain preserved.`
            : ''
        }
        confirmLabel="Delete Service"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Layout>
  );
}
