import mongoose from 'mongoose';
import {
  CRITICALITY_LEVELS,
  MAX_GRAPH_COORDINATE,
  SERVICE_TYPES,
} from '../config/constants.js';

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required.'],
      trim: true,
      minlength: [2, 'Service name must be at least 2 characters long.'],
      maxlength: [80, 'Service name must not exceed 80 characters.'],
    },
    nameLower: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Description must not exceed 500 characters.'],
    },
    type: {
      type: String,
      required: [true, 'Service type is required.'],
      enum: {
        values: SERVICE_TYPES,
        message: 'Invalid service type "{VALUE}".',
      },
      default: 'Other',
    },
    criticality: {
      type: String,
      required: [true, 'Criticality level is required.'],
      enum: {
        values: CRITICALITY_LEVELS,
        message: 'Invalid criticality level "{VALUE}".',
      },
      default: 'Medium',
    },
    position: {
      x: {
        type: Number,
        default: 200,
        min: -MAX_GRAPH_COORDINATE,
        max: MAX_GRAPH_COORDINATE,
      },
      y: {
        type: Number,
        default: 150,
        min: -MAX_GRAPH_COORDINATE,
        max: MAX_GRAPH_COORDINATE,
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

serviceSchema.pre('validate', function syncNameLower() {
  if (this.name && typeof this.name === 'string') {
    this.name = this.name.trim();
    this.nameLower = this.name.toLowerCase();
  }
});

serviceSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.nameLower;
    return ret;
  },
});

const Service = mongoose.model('Service', serviceSchema);

export default Service;
