import mongoose from 'mongoose';
import { MAX_DEPENDENCIES } from '../config/constants.js';
import Dependency from '../models/Dependency.js';
import Service from '../models/Service.js';

export async function getDependencies(_req, res) {
  const dependencies = await Dependency.find()
    .populate('sourceServiceId', 'name type criticality')
    .populate('targetServiceId', 'name type criticality')
    .sort({ createdAt: -1 })
    .limit(MAX_DEPENDENCIES);

  res.status(200).json({
    success: true,
    count: dependencies.length,
    data: dependencies,
  });
}

export async function createDependency(req, res) {
  const { sourceServiceId, targetServiceId } = req.body || {};

  if (!sourceServiceId || !targetServiceId) {
    return res.status(400).json({
      success: false,
      message: 'Both sourceServiceId and targetServiceId are required.',
    });
  }

  if (
    typeof sourceServiceId !== 'string' ||
    typeof targetServiceId !== 'string' ||
    !mongoose.Types.ObjectId.isValid(sourceServiceId) ||
    !mongoose.Types.ObjectId.isValid(targetServiceId)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid service ID format. Expected valid MongoDB ObjectIds.',
    });
  }

  if (sourceServiceId.toString() === targetServiceId.toString()) {
    return res.status(400).json({
      success: false,
      message: 'A service cannot depend on itself.',
    });
  }

  const [sourceService, targetService] = await Promise.all([
    Service.findById(sourceServiceId),
    Service.findById(targetServiceId),
  ]);

  if (!sourceService) {
    return res.status(404).json({
      success: false,
      message: 'Source service does not exist.',
    });
  }

  if (!targetService) {
    return res.status(404).json({
      success: false,
      message: 'Target service does not exist.',
    });
  }

  const existing = await Dependency.findOne({ sourceServiceId, targetServiceId });
  if (existing) {
    return res.status(409).json({
      success: false,
      message: `"${sourceService.name}" already depends on "${targetService.name}".`,
    });
  }

  const dependency = await Dependency.create({ sourceServiceId, targetServiceId });
  const populated = await Dependency.findById(dependency._id)
    .populate('sourceServiceId', 'name type criticality')
    .populate('targetServiceId', 'name type criticality');

  return res.status(201).json({
    success: true,
    message: `Dependency created: "${sourceService.name}" depends on "${targetService.name}".`,
    data: populated,
  });
}

export async function deleteDependency(req, res) {
  const dependency = await Dependency.findByIdAndDelete(req.params.id);
  if (!dependency) {
    return res.status(404).json({
      success: false,
      message: 'Dependency not found.',
    });
  }

  return res.status(200).json({
    success: true,
    message: 'Dependency removed successfully.',
    data: { deletedDependencyId: dependency._id },
  });
}
