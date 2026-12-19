import mongoose from 'mongoose';
import {
  CRITICALITY_LEVELS,
  MAX_DEPENDENCIES,
  MAX_GRAPH_COORDINATE,
  MAX_SERVICES,
  SERVICE_TYPES,
} from '../config/constants.js';
import Dependency from '../models/Dependency.js';
import Service from '../models/Service.js';

function sanitizePosition(position, fallback = { x: 240, y: 180 }) {
  if (!position || typeof position !== 'object') {
    return fallback;
  }
  const x = position.x === undefined ? fallback.x : position.x;
  const y = position.y === undefined ? fallback.y : position.y;
  if (
    typeof x !== 'number' ||
    typeof y !== 'number' ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    Math.abs(x) > MAX_GRAPH_COORDINATE ||
    Math.abs(y) > MAX_GRAPH_COORDINATE
  ) {
    return null;
  }
  return {
    x,
    y,
  };
}

export async function getServices(req, res) {
  const { search, type, criticality } = req.query;
  const filter = {};

  if (search && typeof search === 'string' && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.name = { $regex: escaped, $options: 'i' };
  }

  if (type && SERVICE_TYPES.includes(type)) {
    filter.type = type;
  }

  if (criticality && CRITICALITY_LEVELS.includes(criticality)) {
    filter.criticality = criticality;
  }

  const services = await Service.find(filter).sort({ createdAt: -1 }).limit(MAX_SERVICES);
  res.status(200).json({
    success: true,
    count: services.length,
    data: services,
  });
}

export async function getServiceById(req, res) {
  const service = await Service.findById(req.params.id);
  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Service not found.',
    });
  }

  const [outgoingDeps, incomingDeps] = await Promise.all([
    Dependency.find({ sourceServiceId: service._id })
      .populate('targetServiceId', 'name type criticality')
      .limit(MAX_DEPENDENCIES),
    Dependency.find({ targetServiceId: service._id })
      .populate('sourceServiceId', 'name type criticality')
      .limit(MAX_DEPENDENCIES),
  ]);

  return res.status(200).json({
    success: true,
    data: {
      ...service.toJSON(),
      dependsOn: outgoingDeps.map((d) => ({ dependencyId: d._id, service: d.targetServiceId })),
      dependedBy: incomingDeps.map((d) => ({ dependencyId: d._id, service: d.sourceServiceId })),
    },
  });
}

export async function createService(req, res) {
  const { name, description, type, criticality, position } = req.body || {};

  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Service name is required.',
    });
  }

  const trimmedName = name.trim();
  const existing = await Service.findOne({ nameLower: trimmedName.toLowerCase() });
  if (existing) {
    return res.status(409).json({
      success: false,
      message: `A service named "${trimmedName}" already exists.`,
    });
  }

  const count = await Service.countDocuments();
  const defaultPosition = {
    x: 160 + (count % 4) * 230,
    y: 100 + Math.floor(count / 4) * 150,
  };

  const sanitizedPosition = sanitizePosition(position, defaultPosition);
  if (!sanitizedPosition) {
    return res.status(400).json({
      success: false,
      message: `Position coordinates must be finite numbers between -${MAX_GRAPH_COORDINATE} and ${MAX_GRAPH_COORDINATE}.`,
    });
  }

  const service = await Service.create({
    name: trimmedName,
    description: typeof description === 'string' ? description.trim() : '',
    type: type || 'Other',
    criticality: criticality || 'Medium',
    position: sanitizedPosition,
  });

  return res.status(201).json({
    success: true,
    message: 'Service created successfully.',
    data: service,
  });
}

export async function updateService(req, res) {
  const service = await Service.findById(req.params.id);
  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Service not found.',
    });
  }

  const { name, description, type, criticality, position } = req.body || {};

  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Service name cannot be empty.',
      });
    }
    const trimmedName = name.trim();
    const duplicate = await Service.findOne({
      nameLower: trimmedName.toLowerCase(),
      _id: { $ne: service._id },
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `Another service named "${trimmedName}" already exists.`,
      });
    }
    service.name = trimmedName;
    service.nameLower = trimmedName.toLowerCase();
  }

  if (description !== undefined) {
    service.description = typeof description === 'string' ? description.trim() : '';
  }

  if (type !== undefined) {
    service.type = type;
  }

  if (criticality !== undefined) {
    service.criticality = criticality;
  }

  if (position !== undefined) {
    const sanitizedPosition = sanitizePosition(position, service.position);
    if (!sanitizedPosition) {
      return res.status(400).json({
        success: false,
        message: `Position coordinates must be finite numbers between -${MAX_GRAPH_COORDINATE} and ${MAX_GRAPH_COORDINATE}.`,
      });
    }
    service.position = sanitizedPosition;
  }

  await service.save();

  return res.status(200).json({
    success: true,
    message: 'Service updated successfully.',
    data: service,
  });
}

export async function deleteService(req, res) {
  const session = await mongoose.startSession();
  let serviceName;
  let deletedServiceId;
  let deletedDependenciesCount = 0;

  try {
    await session.withTransaction(async () => {
      const service = await Service.findById(req.params.id).session(session);
      if (!service) {
        return;
      }

      const deletedDeps = await Dependency.deleteMany(
        {
          $or: [{ sourceServiceId: service._id }, { targetServiceId: service._id }],
        },
        { session }
      );

      await Service.deleteOne({ _id: service._id }, { session });
      serviceName = service.name;
      deletedServiceId = service._id;
      deletedDependenciesCount = deletedDeps.deletedCount;
    });
  } finally {
    await session.endSession();
  }

  if (!deletedServiceId) {
    return res.status(404).json({
      success: false,
      message: 'Service not found.',
    });
  }

  return res.status(200).json({
    success: true,
    message: `Service "${serviceName}" deleted along with ${deletedDependenciesCount} related dependency link(s).`,
    data: {
      deletedServiceId,
      deletedDependenciesCount,
    },
  });
}
