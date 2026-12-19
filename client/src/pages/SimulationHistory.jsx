import { useCallback, useEffect, useState } from 'react';
import { Eye, History, Search, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Layout from '../components/Layout.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import SimulationResult from '../components/SimulationResult.jsx';
import Toast from '../components/Toast.jsx';
import { extractErrorMessage, simulationsApi } from '../services/api.js';
import { formatDateTime, formatPercent } from '../utils/constants.js';

export default function SimulationHistory() {
  const [simulations, setSimulations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await simulationsApi.list({
        search: search.trim() || undefined,
        sort,
      });
      setSimulations(list);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, sort]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadHistory();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadHistory]);

  async function handleViewDetails(simId) {
    setDetailLoading(true);
    setError('');
    try {
      const fullRecord = await simulationsApi.getById(simId);
      setDetail(fullRecord);
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget?._id) return;
    setDeleting(true);
    setNotice(null);
    try {
      const res = await simulationsApi.remove(deleteTarget._id);
      setNotice({ type: 'success', message: res.message });
      if (detail?._id === deleteTarget._id) {
        setDetail(null);
      }
      setDeleteTarget(null);
      await loadHistory();
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Layout
      title="Simulation History"
      subtitle="Review and compare persisted failure simulation snapshots stored in MongoDB."
    >
      <Toast notice={notice} onDismiss={() => setNotice(null)} />
      <ErrorMessage message={error} onRetry={loadHistory} />

      <div className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by failed service name..."
            aria-label="Search simulation history"
            className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort simulation history"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="impact-desc">Highest Impact First</option>
          <option value="impact-asc">Lowest Impact First</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading simulation history..." fullHeight />
      ) : simulations.length === 0 ? (
        <EmptyState
          icon={History}
          title={search.trim() ? 'No matching simulation records' : 'No simulations recorded yet'}
          description={
            search.trim()
              ? 'Clear the search field to view all stored simulations.'
              : 'Run a failure simulation to persist historical snapshots, blast radius metrics, and propagation paths.'
          }
          action={
            search.trim() ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear Search
              </button>
            ) : (
              <Link
                to="/simulator"
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Open Failure Simulator
              </Link>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Date &amp; Time</th>
                  <th className="px-5 py-3.5">Failed Service</th>
                  <th className="px-5 py-3.5">Affected</th>
                  <th className="px-5 py-3.5">Impact</th>
                  <th className="px-5 py-3.5">Critical Hit</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {simulations.map((sim) => (
                  <tr key={sim._id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                      {formatDateTime(sim.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900">
                      {sim.failedServiceName}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-700">
                      {sim.affectedCount} / {sim.totalServices}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span className="font-semibold text-slate-900">
                        {formatPercent(sim.impactPercentage)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-medium text-red-600">
                      {sim.criticalServicesAffected?.length || 0}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleViewDetails(sim._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#2563EB]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(sim)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Delete simulation for ${sim.failedServiceName}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(detailLoading || detail) && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex h-full w-full max-w-xl flex-col bg-[#F8FAFC] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Saved Simulation Snapshot
                </h2>
                {detail && (
                  <p className="text-xs text-slate-500">
                    Executed {formatDateTime(detail.createdAt)} ·{' '}
                    {detail.infrastructureSnapshot?.services?.length || 0} services,{' '}
                    {detail.infrastructureSnapshot?.dependencies?.length || 0} links at time of run
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close details panel"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {detailLoading ? (
                <LoadingSpinner label="Loading snapshot..." />
              ) : (
                <SimulationResult result={detail} />
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Simulation Record"
        message={
          deleteTarget
            ? `Remove the historical simulation record for "${deleteTarget.failedServiceName}" executed on ${formatDateTime(deleteTarget.createdAt)}?`
            : ''
        }
        confirmLabel="Delete Record"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Layout>
  );
}
