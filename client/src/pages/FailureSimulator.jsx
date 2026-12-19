import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
} from '@xyflow/react';
import { Activity, Play, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import CustomServiceNode from '../components/CustomServiceNode.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import GraphLegend from '../components/GraphLegend.jsx';
import Layout from '../components/Layout.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import SimulationResult from '../components/SimulationResult.jsx';
import Toast from '../components/Toast.jsx';
import { extractErrorMessage, graphApi, simulationsApi } from '../services/api.js';

const NODE_TYPES = { serviceNode: CustomServiceNode };

export default function FailureSimulator() {
  const [services, setServices] = useState([]);
  const [dependencies, setDependencies] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [simulation, setSimulation] = useState(null);

  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  const loadGraph = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await graphApi.get();
      setServices(data.services);
      setDependencies(data.dependencies);
      if (data.services.length > 0 && !selectedServiceId) {
        const defaultPg = data.services.find((s) =>
          s.name.toLowerCase().includes('postgresql')
        );
        setSelectedServiceId(String((defaultPg || data.services[0])._id));
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [selectedServiceId]);

  useEffect(() => {
    loadGraph();
  }, [loadGraph]);

  async function handleRunSimulation() {
    if (!selectedServiceId) {
      setNotice({ type: 'error', message: 'Please select a service to simulate failure.' });
      return;
    }

    setRunning(true);
    setNotice(null);
    setError('');
    try {
      const res = await simulationsApi.run(selectedServiceId);
      setSimulation(res.data);
      setNotice({
        type: 'success',
        message: `Simulation saved: ${res.data.failedServiceName} failure impacts ${res.data.impactPercentage}% of services.`,
      });
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setRunning(false);
    }
  }

  function handleResetSimulation() {
    setSimulation(null);
    setNotice(null);
  }

  const affectedSet = useMemo(
    () => new Set((simulation?.affectedServices || []).map((s) => String(s.serviceId))),
    [simulation]
  );

  const highlightedEdgeSet = useMemo(
    () => new Set(simulation?.highlightedEdgeKeys || []),
    [simulation]
  );

  const nodes = useMemo(() => {
    return services.map((svc, idx) => {
      const id = String(svc._id);
      let simulationStatus = 'neutral';
      if (simulation) {
        if (id === String(simulation.failedServiceId)) {
          simulationStatus = 'failed';
        } else if (affectedSet.has(id)) {
          simulationStatus = 'affected';
        } else {
          simulationStatus = 'healthy';
        }
      }
      return {
        id,
        type: 'serviceNode',
        position: {
          x: typeof svc.position?.x === 'number' ? svc.position.x : 140 + (idx % 4) * 240,
          y: typeof svc.position?.y === 'number' ? svc.position.y : 80 + Math.floor(idx / 4) * 160,
        },
        data: {
          label: svc.name,
          type: svc.type,
          criticality: svc.criticality,
          simulationStatus,
        },
      };
    });
  }, [services, simulation, affectedSet]);

  const edges = useMemo(() => {
    return dependencies.map((dep) => {
      const source = String(dep.sourceServiceId);
      const target = String(dep.targetServiceId);
      const edgeKey = `${source}->${target}`;
      const isPropagated = highlightedEdgeSet.has(edgeKey);

      return {
        id: String(dep._id),
        source,
        target,
        type: 'smoothstep',
        animated: isPropagated,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 18,
          height: 18,
          color: isPropagated ? '#dc2626' : '#94a3b8',
        },
        style: {
          stroke: isPropagated ? '#dc2626' : '#94a3b8',
          strokeWidth: isPropagated ? 3 : 2,
        },
      };
    });
  }, [dependencies, highlightedEdgeSet]);

  return (
    <Layout
      title="Failure Simulator"
      subtitle="Run reverse BFS cascading failure analysis on any service. Results are saved to MongoDB."
    >
      <Toast notice={notice} onDismiss={() => setNotice(null)} />
      <ErrorMessage message={error} onRetry={loadGraph} />

      {loading ? (
        <LoadingSpinner label="Loading simulator workspace..." fullHeight />
      ) : services.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No services available to simulate"
          description="Load the demo infrastructure from the Overview page or create services before running failure simulations."
          action={
            <Link
              to="/"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Go to Overview
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[260px]">
                <label
                  htmlFor="sim-service"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Select Service to Simulate Failure
                </label>
                <select
                  id="sim-service"
                  value={selectedServiceId}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
                >
                  {services.map((svc) => (
                    <option key={svc._id} value={svc._id}>
                      {svc.name} ({svc.type} · {svc.criticality})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleRunSimulation}
                disabled={running || !selectedServiceId}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-red-700 disabled:opacity-60"
              >
                <Play className="h-4 w-4" />
                {running ? 'Simulating...' : 'Run Simulation'}
              </button>

              <button
                type="button"
                onClick={handleResetSimulation}
                disabled={!simulation}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Simulation
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Reset clears the visual highlight only. Saved history records remain intact.
            </p>
          </div>

          <GraphLegend mode={simulation ? 'simulation' : 'dependency'} />

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="h-[580px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs xl:col-span-7">
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={NODE_TYPES}
                nodesDraggable={false}
                nodesConnectable={false}
                onNodeClick={(_e, node) => setSelectedServiceId(node.id)}
                fitView
                fitViewOptions={{ padding: 0.2 }}
              >
                <Background gap={20} size={1} color="#e2e8f0" />
                <Controls />
                <MiniMap
                  position="top-right"
                  style={{ width: 152, height: 102 }}
                  zoomable
                  pannable
                  nodeColor={(node) => {
                    switch (node.data?.simulationStatus) {
                      case 'failed':
                        return '#dc2626';
                      case 'affected':
                        return '#f97316';
                      case 'healthy':
                        return '#059669';
                      default:
                        return '#64748b';
                    }
                  }}
                />
              </ReactFlow>
            </div>

            <div className="xl:col-span-5">
              {simulation ? (
                <SimulationResult result={simulation} />
              ) : (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                    <Activity className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Ready to simulate cascading failure
                  </h3>
                  <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
                    Choose a service above (or click a node in the graph) and press{' '}
                    <strong className="text-slate-700">Run Simulation</strong> to execute the
                    backend reverse BFS traversal.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
