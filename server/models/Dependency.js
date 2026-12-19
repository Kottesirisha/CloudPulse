import mongoose from 'mongoose';

const dependencySchema = new mongoose.Schema(
  {
    sourceServiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'sourceServiceId is required.'],
    },
    targetServiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'targetServiceId is required.'],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent duplicate directed edges (A depends on B).
dependencySchema.index({ sourceServiceId: 1, targetServiceId: 1 }, { unique: true });

dependencySchema.pre('validate', function preventSelfDependency(next) {
  if (
    this.sourceServiceId &&
    this.targetServiceId &&
    this.sourceServiceId.toString() === this.targetServiceId.toString()
  ) {
    this.invalidate('targetServiceId', 'A service cannot depend on itself.');
  }
  next();
});

const Dependency = mongoose.model('Dependency', dependencySchema);

export default Dependency;
