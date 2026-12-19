import mongoose from 'mongoose';
import Dependency from '../models/Dependency.js';
import Service from '../models/Service.js';
import Simulation from '../models/Simulation.js';
import { runFailureSimulation } from '../services/simulationEngine.js';

export async function createSimulation(req, res) {
  const { failedServiceId } = req.body || {};

  if (!failedServiceId || !mongoose.Types.ObjectId.isValid(failedServiceId)) {
    return res.status(400).json({
      success: false,
      message: 'A valid failedServiceId (MongoDB ObjectId) is required.',
    });
  }

  const [services, dependencies] = await Promise.all([
    Service.find().lean(),
    Dependency.find().lean(),
  ]);

  const result = runFailureSimulation(services, dependencies, failedServiceId);
  const simulation = await Simulation.create(result);

  return res.status(201).json({
    success: true,
    message: `Failure simulation completed for "${simulation.failedServiceName}".`,
    data: simulation,
  });
}

export async function getSimulations(req, res) {
  const { search, sort } = req.query;
  const filter = {};

  if (search && typeof search === 'string' && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.failedServiceName = { $regex: escaped, $options: 'i' };
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'oldest') sortOption = { createdAt: 1 };
  if (sort === 'impact-desc') sortOption = { impactPercentage: -1, createdAt: -1 };
  if (sort === 'impact-asc') sortOption = { impactPercentage: 1, createdAt: -1 };

  const simulations = await Simulation.find(filter)
    .select('-infrastructureSnapshot')
    .sort(sortOption);

  return res.status(200).json({
    success: true,
    count: simulations.length,
    data: simulations,
  });
}

export async function getSimulationById(req, res) {
  const simulation = await Simulation.findById(req.params.id);
  if (!simulation) {
    return res.status(404).json({
      success: false,
      message: 'Simulation record not found.',
    });
  }

  return res.status(200).json({
    success: true,
    data: simulation,
  });
}

export async function deleteSimulation(req, res) {
  const simulation = await Simulation.findByIdAndDelete(req.params.id);
  if (!simulation) {
    return res.status(404).json({
      success: false,
      message: 'Simulation record not found.',
    });
  }

  return res.status(200).json({
    success: true,
    message: 'Simulation record deleted.',
    data: { deletedSimulationId: simulation._id },
  });
}
