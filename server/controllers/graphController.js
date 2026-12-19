import Dependency from '../models/Dependency.js';
import Service from '../models/Service.js';
import { MAX_DEPENDENCIES, MAX_SERVICES } from '../config/constants.js';
import { loadDemoInfrastructure } from '../services/demoService.js';

export async function getGraph(_req, res) {
  const [services, dependencies] = await Promise.all([
    Service.find().sort({ createdAt: 1 }).limit(MAX_SERVICES).lean(),
    Dependency.find().sort({ createdAt: 1 }).limit(MAX_DEPENDENCIES).lean(),
  ]);

  const serviceIds = new Set(services.map((s) => s._id.toString()));
  const validDependencies = dependencies.filter(
    (d) =>
      serviceIds.has(d.sourceServiceId.toString()) &&
      serviceIds.has(d.targetServiceId.toString())
  );

  res.status(200).json({
    success: true,
    data: {
      services: services.map((s) => ({
        _id: s._id,
        name: s.name,
        description: s.description,
        type: s.type,
        criticality: s.criticality,
        position: s.position,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      })),
      dependencies: validDependencies.map((d) => ({
        _id: d._id,
        sourceServiceId: d.sourceServiceId,
        targetServiceId: d.targetServiceId,
        createdAt: d.createdAt,
      })),
    },
  });
}

export async function loadDemo(_req, res) {
  const result = await loadDemoInfrastructure();
  res.status(result.alreadyLoaded ? 200 : 201).json({
    success: true,
    message: result.message,
    data: result,
  });
}
