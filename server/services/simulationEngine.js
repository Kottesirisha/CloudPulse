/**
 * CloudPulse Core Failure Simulation Engine (Pure JavaScript Module)
 *
 * Dependency Convention:
 *   An edge (sourceServiceId -> targetServiceId) means "source DEPENDS ON target".
 *   Therefore, when `target` fails, the failure propagates in the REVERSE direction
 *   to `source` (and transitively to everything that depends on `source`).
 *
 * Core Traversal Complexity:
 *   - Time:  O(V + E), where V is the number of services and E is the number of dependencies.
 *     Building the reverse adjacency list visits every service and dependency once.
 *     BFS using an index-pointer queue visits each reachable vertex and edge at most once.
 *   - Space: O(V + E) for the reverse adjacency list, visited set, queue, and parent map.
 *
 * Additional Reporting Overhead (outside core traversal):
 *   - Reconstructing representative propagation paths for each affected service takes
 *     up to O(V^2) worst-case time and space on a long chain (each path has length <= V).
 *   - Storing the infrastructure snapshot takes O(V + E) space.
 */

export class SimulationError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'SimulationError';
    this.statusCode = statusCode;
  }
}

/**
 * Normalize a service document or plain object to a consistent string-ID shape.
 */
function normalizeService(service) {
  const id = String(service.id ?? service._id ?? '');
  return {
    serviceId: id,
    name: service.name,
    type: service.type || 'Other',
    criticality: service.criticality || 'Medium',
    description: service.description || '',
    position: {
      x: typeof service.position?.x === 'number' ? service.position.x : 0,
      y: typeof service.position?.y === 'number' ? service.position.y : 0,
    },
  };
}

/**
 * Build a reverse dependency adjacency list:
 *   If A depends on B (edge A -> B), record reverseAdj[B].push(A).
 * Duplicate edges are ignored so traversal and counts stay clean.
 */
export function buildReverseAdjacencyList(services, dependencies) {
  const reverseAdj = new Map();
  const seenEdges = new Set();

  for (const service of services) {
    reverseAdj.set(service.serviceId, []);
  }

  for (const dep of dependencies) {
    const sourceId = String(dep.sourceServiceId ?? '');
    const targetId = String(dep.targetServiceId ?? '');

    if (!reverseAdj.has(sourceId) || !reverseAdj.has(targetId)) {
      continue;
    }
    if (sourceId === targetId) {
      continue;
    }

    const edgeKey = `${sourceId}->${targetId}`;
    if (seenEdges.has(edgeKey)) {
      continue;
    }
    seenEdges.add(edgeKey);

    reverseAdj.get(targetId).push(sourceId);
  }

  return reverseAdj;
}

/**
 * Reconstruct a representative propagation path from the failed service
 * to an affected service using the BFS parent map.
 * Returns IDs ordered from failedService -> ... -> affectedService.
 */
function reconstructPath(nodeId, parentMap) {
  const pathIds = [];
  const guard = new Set();
  let current = nodeId;

  while (current !== undefined && current !== null && !guard.has(current)) {
    guard.add(current);
    pathIds.push(current);
    current = parentMap.get(current);
  }

  pathIds.reverse();
  return pathIds;
}

/**
 * Round percentage to 2 decimal places for consistent presentation and testing.
 */
export function roundToTwoDecimals(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Execute a BFS cascading failure simulation starting from `failedServiceId`.
 *
 * @param {Array<Object>} rawServices - Array of service objects with _id/id, name, type, criticality, description, position
 * @param {Array<Object>} rawDependencies - Array of dependency objects with sourceServiceId, targetServiceId
 * @param {string} rawFailedServiceId - ID of the service whose failure is being simulated
 * @returns {Object} Full simulation result including snapshot and propagation paths
 */
export function runFailureSimulation(rawServices, rawDependencies, rawFailedServiceId) {
  if (!Array.isArray(rawServices) || rawServices.length === 0) {
    throw new SimulationError(
      'Cannot run simulation: infrastructure has no services. Add services or load demo infrastructure first.',
      400
    );
  }

  const failedServiceId = String(rawFailedServiceId ?? '').trim();
  if (!failedServiceId) {
    throw new SimulationError('A valid failedServiceId is required to run a simulation.', 400);
  }

  // Deduplicate services by ID to prevent double counting even with messy inputs.
  const serviceMap = new Map();
  for (const raw of rawServices) {
    const normalized = normalizeService(raw);
    if (normalized.serviceId && !serviceMap.has(normalized.serviceId)) {
      serviceMap.set(normalized.serviceId, normalized);
    }
  }

  const services = Array.from(serviceMap.values());
  const failedService = serviceMap.get(failedServiceId);

  if (!failedService) {
    throw new SimulationError(`Service with ID "${failedServiceId}" was not found.`, 404);
  }

  const dependencies = Array.isArray(rawDependencies)
    ? rawDependencies
        .map((dep) => ({
          dependencyId: String(dep.id ?? dep._id ?? `${dep.sourceServiceId}->${dep.targetServiceId}`),
          sourceServiceId: String(dep.sourceServiceId?._id ?? dep.sourceServiceId ?? ''),
          targetServiceId: String(dep.targetServiceId?._id ?? dep.targetServiceId ?? ''),
        }))
        .filter(
          (dep) =>
            serviceMap.has(dep.sourceServiceId) &&
            serviceMap.has(dep.targetServiceId) &&
            dep.sourceServiceId !== dep.targetServiceId
        )
    : [];

  // Deduplicate dependencies for the snapshot.
  const uniqueDepsMap = new Map();
  for (const dep of dependencies) {
    const key = `${dep.sourceServiceId}->${dep.targetServiceId}`;
    if (!uniqueDepsMap.has(key)) {
      uniqueDepsMap.set(key, dep);
    }
  }
  const cleanDependencies = Array.from(uniqueDepsMap.values());

  // Core BFS traversal: O(V + E) time and O(V + E) space.
  const reverseAdj = buildReverseAdjacencyList(services, cleanDependencies);
  const visited = new Set([failedServiceId]);
  const parentMap = new Map(); // dependentId -> dependencyId that propagated failure
  const depthMap = new Map([[failedServiceId, 0]]);
  const queue = [failedServiceId];
  let queueIndex = 0; // Index pointer gives O(1) dequeue instead of O(V) Array.shift().

  const affectedOrder = [];

  while (queueIndex < queue.length) {
    const currentId = queue[queueIndex];
    queueIndex += 1;
    const currentDepth = depthMap.get(currentId);

    const dependents = reverseAdj.get(currentId) || [];
    for (const dependentId of dependents) {
      if (visited.has(dependentId)) {
        continue; // Safe against circular dependencies and prevents duplicate counting.
      }
      visited.add(dependentId);
      parentMap.set(dependentId, currentId);
      depthMap.set(dependentId, currentDepth + 1);
      queue.push(dependentId);
      affectedOrder.push(dependentId);
    }
  }

  const affectedServices = affectedOrder.map((id) => {
    const svc = serviceMap.get(id);
    return {
      serviceId: svc.serviceId,
      name: svc.name,
      type: svc.type,
      criticality: svc.criticality,
      depth: depthMap.get(id),
    };
  });

  const healthyServices = services
    .filter((svc) => !visited.has(svc.serviceId))
    .map((svc) => ({
      serviceId: svc.serviceId,
      name: svc.name,
      type: svc.type,
      criticality: svc.criticality,
    }));

  const criticalServicesAffected = [
    ...(failedService.criticality === 'Critical'
      ? [
          {
            serviceId: failedService.serviceId,
            name: failedService.name,
            type: failedService.type,
            criticality: failedService.criticality,
            depth: 0,
          },
        ]
      : []),
    ...affectedServices.filter((svc) => svc.criticality === 'Critical'),
  ];

  const totalServices = services.length;
  const failedCount = 1;
  const affectedCount = affectedServices.length;
  const healthyCount = healthyServices.length;
  const impactPercentage = roundToTwoDecimals(((failedCount + affectedCount) / totalServices) * 100);

  // Representative propagation paths for each affected service.
  const propagationPaths = affectedServices.map((svc) => {
    const pathIds = reconstructPath(svc.serviceId, parentMap);
    const pathNames = pathIds.map((id) => serviceMap.get(id)?.name || id);
    return {
      serviceId: svc.serviceId,
      serviceName: svc.name,
      pathIds,
      pathNames,
      depth: svc.depth,
    };
  });

  // Dependency edges traversed by the BFS tree (stored as "sourceId->targetId" matching graph edge direction).
  const highlightedEdgeKeys = [];
  for (const [dependentId, failedDependencyId] of parentMap.entries()) {
    highlightedEdgeKeys.push(`${dependentId}->${failedDependencyId}`);
  }

  return {
    failedServiceId: failedService.serviceId,
    failedServiceName: failedService.name,
    failedServiceType: failedService.type,
    failedServiceCriticality: failedService.criticality,
    affectedServices,
    healthyServices,
    totalServices,
    failedCount,
    affectedCount,
    healthyCount,
    impactPercentage,
    criticalServicesAffected,
    propagationPaths,
    highlightedEdgeKeys,
    infrastructureSnapshot: {
      services,
      dependencies: cleanDependencies,
    },
  };
}
