import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Database,
  GitBranch,
  History,
  Layers,
  Plus,
  Server,
  ShieldAlert,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ImpactProgressBar from '../components/ImpactProgressBar.jsx';
import Layout from '../components/Layout.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import StatCard from '../components/StatCard.jsx';
import { CriticalityBadge } from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import { dashboardApi, extractErrorMessage, graphApi } from '../services/api.js';
import { formatDateTime, formatPercent, getServiceIcon } from '../utils/constants.js';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [demoLoading, setDemoLoading] = useState(false);
  const [notice, setNotice] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const overview = await dashboardApi.getOverview();
      setData(overview);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleLoadDemo() {
    setDemoLoading(true);
    setNotice(null);
    setError('');
    try {
      const res = await graphApi.loadDemo();
      setNotice({ type: 'success', message: res.message });
      await loadDashboard();
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setDemoLoading(false);
    }
  }

  const stats = data?.stats || {
    totalServices: 0,
    totalDependencies: 0,
    criticalServices: 0,
    totalSimulations: 0,
  };

  const isEmpty = stats.totalServices === 0;
  const maxDistCount = Math.max(
    1,
    ...(data?.serviceDistribution || []).map((item) => item.count)
  );

  return (
    <Layout
      title="Infrastructure Overview"
      subtitle="Visualize Dependencies. Predict Failures. Understand Impact."
      actions={
        <button
          type="button"
          onClick={handleLoadDemo}
          disabled={demoLoading}
          className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
        >
          <Database className="h-4 w-4" />
          {demoLoading ? 'Loading Demo...' : 'Load Demo Infrastructure'}
        </button>
      }
    >
      <Toast notice={notice} onDismiss={() => setNotice(null)} />
      <ErrorMessage message={error} onRetry={loadDashboard} />

      {loading && !data ? (
        <LoadingSpinner label="Loading infrastructure overview..." fullHeight />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Services"
              value={stats.totalServices}
              icon={Server}
              accent="blue"
              helper="Registered infrastructure nodes"
            />
            <StatCard
              label="Total Dependencies"
              value={stats.totalDependencies}
              icon={GitBranch}
              accent="cyan"
              helper="Directed A → B links"
            />
            <StatCard
              label="Critical Services"
              value={stats.criticalServices}
              icon={ShieldAlert}
              accent="red"
              helper="Marked as Critical tier"
            />
            <StatCard
              label="Total Simulations"
              value={stats.totalSimulations}
              icon={History}
              accent="slate"
              helper="Persisted analysis runs"
            />
          </div>

          {isEmpty ? (
            <EmptyState
              icon={Layers}
              title="No cloud infrastructure modeled yet"
              description="Start by loading the 8-service e-commerce demo architecture or manually add services and dependency links to begin running BFS failure impact simulations."
              action={
                <>
                  <button
                    type="button"
                    onClick={handleLoadDemo}
                    disabled={demoLoading}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    <Database className="h-4 w-4" />
                    {demoLoading ? 'Loading...' : 'Load Demo Infrastructure'}
                  </button>
                  <Link
                    to="/services"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-4 w-4" />
                    Add Services Manually
                  </Link>
                </>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Infrastructure Service Distribution
                    </h2>
                    <p className="text-xs text-slate-500">
                      Breakdown of modeled services by component category.
                    </p>
                  </div>
                  <Link
                    to="/services"
                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Manage Services
                  </Link>
                </div>

                <div className="mt-5 space-y-3.5">
                  {(data?.serviceDistribution || []).map((entry) => {
                    const Icon = getServiceIcon(entry.type);
                    const pct = Math.round((entry.count / maxDistCount) * 100);
                    return (
                      <div key={entry.type} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                            <Icon className="h-3.5 w-3.5 text-slate-500" />
                            {entry.type}
                          </span>
                          <span className="font-semibold text-slate-900">{entry.count}</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#2563EB]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h2 className="text-base font-semibold text-slate-900">
                    Latest Simulation Impact
                  </h2>
                  <p className="text-xs text-slate-500">
                    Historical result from the most recent failure analysis.
                  </p>

                  {data?.latestSimulation ? (
                    <div className="mt-4 space-y-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {data.latestSimulation.failedServiceName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatDateTime(data.latestSimulation.createdAt)}
                          </p>
                        </div>
                        <CriticalityBadge
                          criticality={data.latestSimulation.failedServiceCriticality}
                        />
                      </div>

                      <ImpactProgressBar
                        percentage={data.latestSimulation.impactPercentage}
                        label="Simulated Blast Radius"
                      />

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg bg-orange-50 px-3 py-2 text-orange-800">
                          <span className="block text-[10px] font-medium uppercase">Affected</span>
                          <span className="text-sm font-bold">
                            {data.latestSimulation.affectedCount} /{' '}
                            {data.latestSimulation.totalServices}
                          </span>
                        </div>
                        <div className="rounded-lg bg-red-50 px-3 py-2 text-red-800">
                          <span className="block text-[10px] font-medium uppercase">Critical Hit</span>
                          <span className="text-sm font-bold">
                            {data.latestSimulation.criticalServicesAffected?.length || 0}
                          </span>
                        </div>
                      </div>

                      <Link
                        to="/history"
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        View Simulation History
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-center">
                      <p className="text-xs text-slate-600">No simulations recorded yet.</p>
                      <Link
                        to="/simulator"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                      >
                        Run your first simulation
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h2 className="text-base font-semibold text-slate-900">Quick Actions</h2>
                  <div className="mt-3 space-y-2">
                    <Link
                      to="/services"
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Plus className="h-4 w-4 text-[#2563EB]" />
                        Add or Edit Services
                      </span>
                      <ArrowRight className="h-4 w-4 text-slate-400" />
                    </Link>
                    <Link
                      to="/dependency-map"
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <span className="inline-flex items-center gap-2">
                        <GitBranch className="h-4 w-4 text-cyan-600" />
                        Inspect Dependency Map
                      </span>
                      <ArrowRight className="h-4 w-4 text-slate-400" />
                    </Link>
                    <Link
                      to="/simulator"
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Activity className="h-4 w-4 text-red-600" />
                        Simulate Service Failure
                      </span>
                      <ArrowRight className="h-4 w-4 text-slate-400" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Recent Simulation Activity
                </h2>
                <p className="text-xs text-slate-500">
                  Simulated failure analyses saved in MongoDB (does not represent live outages).
                </p>
              </div>
              <Link to="/history" className="text-xs font-semibold text-[#2563EB] hover:underline">
                View All
              </Link>
            </div>
            {(data?.recentSimulations || []).length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">
                No simulations have been executed yet. Open the Failure Simulator to analyze blast
                radius.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Failed Service</th>
                      <th className="px-5 py-3">Affected</th>
                      <th className="px-5 py-3">Impact</th>
                      <th className="px-5 py-3">Critical Hit</th>
                      <th className="px-5 py-3">Executed At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.recentSimulations.map((sim) => (
                      <tr key={sim._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-medium text-slate-900">
                          {sim.failedServiceName}
                        </td>
                        <td className="px-5 py-3 text-slate-600">{sim.affectedCount}</td>
                        <td className="px-5 py-3 font-semibold text-slate-900">
                          {formatPercent(sim.impactPercentage)}
                        </td>
                        <td className="px-5 py-3 text-red-600 font-medium">
                          {sim.criticalServicesAffected?.length || 0}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-500">
                          {formatDateTime(sim.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
