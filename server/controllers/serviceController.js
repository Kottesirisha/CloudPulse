import { CRITICALITY_LEVELS, SERVICE_TYPES } from '../config/constants.js';
import Dependency from '../models/Dependency.js';
import Service from '../models/Service.js';

function sanitizePosition(position, fallback = { x: 240, y: 180 }) {
  if (!position || typeof position !== 'object') {
    return fallback;
  }
  const x = Number(position.x);
  const y = Number(position.y);
  return {
    x: Number.isFinite(x) ? x : fallback.x,
    y: Number.isFinite(y) ? y : fallback.y,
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

  const services = await Service.find(filter).sort({ createdAt: -1 });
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
    Dependency.find({ sourceServiceId: service._id }).populate('targetServiceId', 'name type criticality'),
    Dependency.find({ targetServiceId: service._id }).populate('sourceServiceId', 'name type criticality'),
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

  const service = await Service.create({
    name: trimmedName,
    description: typeof description === 'string' ? description.trim() : '',
    type: type || 'Other',
    criticality: criticality || 'Medium',
    position: sanitizePosition(position, defaultPosition),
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
    service.position = sanitizePosition(position, service.position);
  }

  await service.save();

  return res.status(200).json({
    success: true,
    message: 'Service updated successfully.',
    data: service,
  });
}

export async function deleteService(req, res) {
  const service = await Service.findById(req.params.id);
  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Service not found.',
    });
  }

  const deletedDeps = await Dependency.deleteMany({
    $or: [{ sourceServiceId: service._id }, { targetServiceId: service._id }],
  });

  await service.deleteOne();

  return res.status(200).json({
    success: true,
    message: `Service "${service.name}" deleted along with ${deletedDeps.deletedCount} related dependency link(s).`,
    data: {
      deletedServiceId: service._id,
      deletedDependenciesCount: deletedDeps.deletedCount,
    },
  });
}
