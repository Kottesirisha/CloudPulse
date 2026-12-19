import { DEMO_DEPENDENCIES, DEMO_SERVICES } from '../config/constants.js';
import Dependency from '../models/Dependency.js';
import Service from '../models/Service.js';

/**
 * Loads demo infrastructure idempotently without deleting or overwriting existing records.
 */
export async function loadDemoInfrastructure() {
  const existingServices = await Service.find().lean();
  const serviceByLowerName = new Map(
    existingServices.map((svc) => [svc.name.trim().toLowerCase(), svc])
  );

  const createdServices = [];

  for (const item of DEMO_SERVICES) {
    const key = item.name.trim().toLowerCase();
    if (serviceByLowerName.has(key)) {
      continue;
    }

    const created = await Service.create({
      name: item.name,
      description: item.description,
      type: item.type,
      criticality: item.criticality,
      position: item.position,
    });
    serviceByLowerName.set(key, created.toObject());
    createdServices.push(created);
  }

  const existingDeps = await Dependency.find().lean();
  const existingDepKeys = new Set(
    existingDeps.map((dep) => `${dep.sourceServiceId.toString()}->${dep.targetServiceId.toString()}`)
  );

  const createdDependencies = [];

  for (const rel of DEMO_DEPENDENCIES) {
    const source = serviceByLowerName.get(rel.source.trim().toLowerCase());
    const target = serviceByLowerName.get(rel.target.trim().toLowerCase());

    if (!source || !target) {
      continue;
    }

    const key = `${source._id.toString()}->${target._id.toString()}`;
    if (existingDepKeys.has(key)) {
      continue;
    }

    const created = await Dependency.create({
      sourceServiceId: source._id,
      targetServiceId: target._id,
    });
    existingDepKeys.add(key);
    createdDependencies.push(created);
  }

  const alreadyLoaded = createdServices.length === 0 && createdDependencies.length === 0;

  return {
    alreadyLoaded,
    createdServicesCount: createdServices.length,
    createdDependenciesCount: createdDependencies.length,
    totalServices: await Service.countDocuments(),
    totalDependencies: await Dependency.countDocuments(),
    message: alreadyLoaded
      ? 'Demo infrastructure is already loaded. No duplicate records were created.'
      : `Loaded ${createdServices.length} demo service(s) and ${createdDependencies.length} demo dependency link(s).`,
  };
}
