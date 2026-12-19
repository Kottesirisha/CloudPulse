import mongoose from 'mongoose';
import { DEMO_DEPENDENCIES, DEMO_SERVICES } from '../config/constants.js';
import Dependency from '../models/Dependency.js';
import Service from '../models/Service.js';

/**
 * Loads demo infrastructure idempotently without deleting or overwriting existing records.
 */
export async function loadDemoInfrastructure() {
  const session = await mongoose.startSession();

  try {
    return await session.withTransaction(async () => {
      const existingServices = await Service.find().session(session).lean();
      const serviceByLowerName = new Map(
        existingServices.map((svc) => [svc.name.trim().toLowerCase(), svc])
      );

      let createdServicesCount = 0;

      for (const item of DEMO_SERVICES) {
        const key = item.name.trim().toLowerCase();
        if (serviceByLowerName.has(key)) {
          continue;
        }

        const created = new Service({
          name: item.name,
          description: item.description,
          type: item.type,
          criticality: item.criticality,
          position: item.position,
        });
        await created.save({ session });
        serviceByLowerName.set(key, created.toObject());
        createdServicesCount += 1;
      }

      const existingDeps = await Dependency.find().session(session).lean();
      const existingDepKeys = new Set(
        existingDeps.map(
          (dep) => `${dep.sourceServiceId.toString()}->${dep.targetServiceId.toString()}`
        )
      );

      let createdDependenciesCount = 0;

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

        const created = new Dependency({
          sourceServiceId: source._id,
          targetServiceId: target._id,
        });
        await created.save({ session });
        existingDepKeys.add(key);
        createdDependenciesCount += 1;
      }

      const alreadyLoaded = createdServicesCount === 0 && createdDependenciesCount === 0;
      const [totalServices, totalDependencies] = await Promise.all([
        Service.countDocuments().session(session),
        Dependency.countDocuments().session(session),
      ]);

      return {
        alreadyLoaded,
        createdServicesCount,
        createdDependenciesCount,
        totalServices,
        totalDependencies,
        message: alreadyLoaded
          ? 'Demo infrastructure is already loaded. No duplicate records were created.'
          : `Loaded ${createdServicesCount} demo service(s) and ${createdDependenciesCount} demo dependency link(s).`,
      };
    });
  } finally {
    await session.endSession();
  }
}
