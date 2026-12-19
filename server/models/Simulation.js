import mongoose from 'mongoose';

const serviceSnapshotSchema = new mongoose.Schema(
  {
    serviceId: { type: String, required: true },
    name: { type: String, required: true },
    type: { type: String, required: true },
    criticality: { type: String, required: true },
    description: { type: String, default: '' },
    position: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
    },
  },
  { _id: false }
);

const dependencySnapshotSchema = new mongoose.Schema(
  {
    dependencyId: { type: String, required: true },
    sourceServiceId: { type: String, required: true },
    targetServiceId: { type: String, required: true },
  },
  { _id: false }
);

const propagationPathSchema = new mongoose.Schema(
  {
    serviceId: { type: String, required: true },
    serviceName: { type: String, required: true },
    pathIds: { type: [String], default: [] },
    pathNames: { type: [String], default: [] },
    depth: { type: Number, default: 0 },
  },
  { _id: false }
);

const affectedServiceSchema = new mongoose.Schema(
  {
    serviceId: { type: String, required: true },
    name: { type: String, required: true },
    type: { type: String, required: true },
    criticality: { type: String, required: true },
    depth: { type: Number, default: 1 },
  },
  { _id: false }
);

const simulationSchema = new mongoose.Schema(
  {
    failedServiceId: {
      type: String,
      required: true,
    },
    failedServiceName: {
      type: String,
      required: true,
    },
    failedServiceType: {
      type: String,
      default: 'Other',
    },
    failedServiceCriticality: {
      type: String,
      default: 'Medium',
    },
    affectedServices: {
      type: [affectedServiceSchema],
      default: [],
    },
    healthyServices: {
      type: [
        new mongoose.Schema(
          {
            serviceId: { type: String, required: true },
            name: { type: String, required: true },
            type: { type: String, required: true },
            criticality: { type: String, required: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    totalServices: {
      type: Number,
      required: true,
      min: 0,
    },
    failedCount: {
      type: Number,
      default: 1,
      min: 0,
    },
    affectedCount: {
      type: Number,
      required: true,
      min: 0,
    },
    healthyCount: {
      type: Number,
      required: true,
      min: 0,
    },
    impactPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    criticalServicesAffected: {
      type: [affectedServiceSchema],
      default: [],
    },
    propagationPaths: {
      type: [propagationPathSchema],
      default: [],
    },
    highlightedEdgeKeys: {
      type: [String],
      default: [],
    },
    infrastructureSnapshot: {
      services: { type: [serviceSnapshotSchema], default: [] },
      dependencies: { type: [dependencySnapshotSchema], default: [] },
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

const Simulation = mongoose.model('Simulation', simulationSchema);

export default Simulation;
