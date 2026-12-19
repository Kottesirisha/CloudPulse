import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
} from '@xyflow/react';
import { GitBranch, Info, Link2, RefreshCw, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import CustomServiceNode from '../components/CustomServiceNode.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import GraphLegend from '../components/GraphLegend.jsx';
import Layout from '../components/Layout.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { CriticalityBadge } from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import {
  dependenciesApi,
  extractErrorMessage,
  graphApi,
  servicesApi,
} from '../services/api.js';

const NODE_TYPES = { serviceNode: CustomServiceNode };

function buildNodes(services) {
  return services.map((svc, idx) => ({
    id: String(svc._id),
    type: 'serviceNode',
    position: {
      x: typeof svc.position?.x === 'number' ? svc.position.x : 140 + (idx % 4) * 240,
      y: typeof svc.position?.y === 'number' ? svc.position.y : 80 + Math.floor(idx / 4) * 160,
    },
    data: {
      label: svc.name,
      type: svc.type,
      criticality: svc.criticality,
      description: svc.description,
      simulationStatus: 'neutral',
    },
  }));
}

function buildEdges(dependencies) {
  return dependencies.map((dep) => ({
    id: String(dep._id),
    source: String(dep.sourceServiceId),
    target: String(dep.targetServiceId),
    type: 'smoothstep',
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: 18,
      height: 18,
      color: '#64748b',
    },
    style: {
      stroke: '#64748b',
      strokeWidth: 2,
    },
  }));
}

export default function DependencyMap() {
  const [services, setServices] = useState([]);
  const [dependencies, setDependencies] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState(null);
  const [sourceSelect, setSourceSelect] = useState('');
  const [targetSelect, setTargetSelect] = useState('');
  const [savingEdge, setSavingEdge] = useState(false);

  const loadGraph = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await graphApi.get();
      setServices(data.services);
      setDependencies(data.dependencies);
      setNodes(buildNodes(data.services));
      setEdges(buildEdges(data.dependencies));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGraph();
  }, [loadGraph]);

  const serviceById = useMemo(
    () => new Map(services.map((s) => [String(s._id), s])),
    [services]
  );

  const selectedService = selectedNodeId ? serviceById.get(selectedNodeId) : null;
  const selectedDependency = useMemo(
    () => dependencies.find((d) => String(d._id) === selectedEdgeId) || null,
    [dependencies, selectedEdgeId]
  );

  const onNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );

  const onEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const handleNodeDragStop = useCallback(async (_event, node) => {
    try {
      await servicesApi.update(node.id, {
        position: { x: Math.round(node.position.x), y: Math.round(node.position.y) },
      });
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    }
  }, []);

  const createDependencyEdge = useCallback(
    async (sourceId, targetId) => {
      if (!sourceId || !targetId) {
        setNotice({ type: 'error', message: 'Select both a source and target service.' });
        return;
      }
      if (sourceId === targetId) {
        setNotice({ type: 'error', message: 'A service cannot depend on itself.' });
        return;
      }

      setSavingEdge(true);
      setNotice(null);
      try {
        const res = await dependenciesApi.create({
          sourceServiceId: sourceId,
          targetServiceId: targetId,
        });
        const created = res.data;
        const depRecord = {
          _id: created._id,
          sourceServiceId: created.sourceServiceId._id || created.sourceServiceId,
          targetServiceId: created.targetServiceId._id || created.targetServiceId,
        };
        setDependencies((prev) => [...prev, depRecord]);
        setEdges((prev) => [...prev, ...buildEdges([depRecord])]);
        setNotice({ type: 'success', message: res.message });
        setSourceSelect('');
        setTargetSelect('');
      } catch (err) {
        setNotice({ type: 'error', message: extractErrorMessage(err) });
      } finally {
        setSavingEdge(false);
      }
    },
    []
  );

  const handleConnect = useCallback(
    (connection) => {
      createDependencyEdge(connection.source, connection.target);
    },
    [createDependencyEdge]
  );

  async function handleDeleteSelectedEdge() {
    if (!selectedEdgeId) return;
    setNotice(null);
    try {
      const res = await dependenciesApi.remove(selectedEdgeId);
      setDependencies((prev) => prev.filter((d) => String(d._id) !== selectedEdgeId));
      setEdges((prev) => prev.filter((e) => e.id !== selectedEdgeId));
      setSelectedEdgeId(null);
      setNotice({ type: 'success', message: res.message });
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    }
  }

  return (
    <Layout
      title="Dependency Map"
      subtitle="Drag nodes to arrange layout and connect handles to define A → B (A depends on B)."
      actions={
        <button
          type="button"
          onClick={loadGraph}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh Map
        </button>
      }
    >
      <Toast notice={notice} onDismiss={() => setNotice(null)} />
      <ErrorMessage message={error} onRetry={loadGraph} />

      {loading ? (
        <LoadingSpinner label="Loading dependency graph..." fullHeight />
      ) : services.length === 0 ? (
        <EmptyState
          icon={GitBranch}
          title="No services available to visualize"
          description="Add services in the Service Manager or load the demo infrastructure from the Overview page to build your interactive dependency graph."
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
          <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label
                  htmlFor="dep-source"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Source Service (A)
                </label>
                <select
                  id="dep-source"
                  value={sourceSelect}
                  onChange={(e) => setSourceSelect(e.target.value)}
                  className="min-w-[180px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB]"
                >
                  <option value="">Select service...</option>
                  {services.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <span className="pb-2.5 text-xs font-semibold text-slate-500">depends on →</span>
              <div>
                <label
                  htmlFor="dep-target"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Target Service (B)
                </label>
                <select
                  id="dep-target"
                  value={targetSelect}
                  onChange={(e) => setTargetSelect(e.target.value)}
                  className="min-w-[180px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB]"
                >
                  <option value="">Select service...</option>
                  {services.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => createDependencyEdge(sourceSelect, targetSelect)}
                disabled={savingEdge || !sourceSelect || !targetSelect}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Link2 className="h-4 w-4" />
                Add Link
              </button>
            </div>

            {selectedDependency && (
              <button
                type="button"
                onClick={handleDeleteSelectedEdge}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-4 w-4" />
                Delete Selected Dependency
              </button>
            )}
          </div>

          <GraphLegend mode="dependency" />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
            <div className="h-[560px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs xl:col-span-3">
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={NODE_TYPES}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={handleConnect}
                onNodeDragStop={handleNodeDragStop}
                onNodeClick={(_e, node) => {
                  setSelectedNodeId(node.id);
                  setSelectedEdgeId(null);
                }}
                onEdgeClick={(_e, edge) => {
                  setSelectedEdgeId(edge.id);
                  setSelectedNodeId(null);
                }}
                onPaneClick={() => {
                  setSelectedNodeId(null);
                  setSelectedEdgeId(null);
                }}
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
                    switch (node.data?.criticality) {
                      case 'Critical':
                        return '#dc2626';
                      case 'High':
                        return '#f97316';
                      case 'Medium':
                        return '#f59e0b';
                      default:
                        return '#059669';
                    }
                  }}
                />
              </ReactFlow>
            </div>

            <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Info className="h-4 w-4 text-[#2563EB]" />
                <h2 className="text-sm font-semibold text-slate-900">Inspector Panel</h2>
              </div>

              {selectedService ? (
                <div className="mt-4 space-y-3 text-sm">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Service Name</p>
                    <p className="font-semibold text-slate-900">{selectedService.name}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-slate-500">Type</p>
                      <p className="text-slate-800">{selectedService.type}</p>
                    </div>
                    <CriticalityBadge criticality={selectedService.criticality} />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Description</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      {selectedService.description || 'No description provided.'}
                    </p>
                  </div>
                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold text-slate-700">Depends On</p>
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                      {dependencies
                        .filter((d) => String(d.sourceServiceId) === String(selectedService._id))
                        .map((d) => (
                          <li key={d._id}>
                            → {serviceById.get(String(d.targetServiceId))?.name || 'Unknown'}
                          </li>
                        ))}
                      {dependencies.filter(
                        (d) => String(d.sourceServiceId) === String(selectedService._id)
                      ).length === 0 && <li className="text-slate-400">None</li>}
                    </ul>
                  </div>
                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold text-slate-700">Depended On By</p>
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                      {dependencies
                        .filter((d) => String(d.targetServiceId) === String(selectedService._id))
                        .map((d) => (
                          <li key={d._id}>
                            ← {serviceById.get(String(d.sourceServiceId))?.name || 'Unknown'}
                          </li>
                        ))}
                      {dependencies.filter(
                        (d) => String(d.targetServiceId) === String(selectedService._id)
                      ).length === 0 && <li className="text-slate-400">None</li>}
                    </ul>
                  </div>
                </div>
              ) : selectedDependency ? (
                <div className="mt-4 space-y-3 text-sm">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Selected Dependency Edge
                  </p>
                  <p className="rounded-lg bg-slate-50 p-3 text-xs font-medium text-slate-800">
                    <span className="font-semibold">
                      {serviceById.get(String(selectedDependency.sourceServiceId))?.name ||
                        'Unknown'}
                    </span>{' '}
                    depends on{' '}
                    <span className="font-semibold">
                      {serviceById.get(String(selectedDependency.targetServiceId))?.name ||
                        'Unknown'}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={handleDeleteSelectedEdge}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Dependency
                  </button>
                </div>
              ) : (
                <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-500">
                  <p>Click any service node or dependency arrow to inspect details.</p>
                  <p>
                    To connect services visually, drag from the bottom cyan handle of service{' '}
                    <strong className="text-slate-700">A</strong> to the top blue handle of service{' '}
                    <strong className="text-slate-700">B</strong>.
                  </p>
                  <p>Node positions are saved automatically when dragged.</p>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}
    </Layout>
  );
}
