import { Router } from 'express';
import { getDashboard } from '../controllers/dashboardController.js';
import {
  createDependency,
  deleteDependency,
  getDependencies,
} from '../controllers/dependencyController.js';
import { getGraph, loadDemo } from '../controllers/graphController.js';
import { getHealth } from '../controllers/healthController.js';
import {
  createService,
  deleteService,
  getServiceById,
  getServices,
  updateService,
} from '../controllers/serviceController.js';
import {
  createSimulation,
  deleteSimulation,
  getSimulationById,
  getSimulations,
} from '../controllers/simulationController.js';
import { asyncHandler, validateObjectIdParam } from '../middleware/validateObjectId.js';
import { demoRateLimiter, simulationRateLimiter } from '../middleware/rateLimiters.js';

const router = Router();

// Health
router.get('/health', getHealth);

// Dashboard
router.get('/dashboard', asyncHandler(getDashboard));

// Services
router.get('/services', asyncHandler(getServices));
router.get('/services/:id', validateObjectIdParam('id'), asyncHandler(getServiceById));
router.post('/services', asyncHandler(createService));
router.put('/services/:id', validateObjectIdParam('id'), asyncHandler(updateService));
router.delete('/services/:id', validateObjectIdParam('id'), asyncHandler(deleteService));

// Dependencies
router.get('/dependencies', asyncHandler(getDependencies));
router.post('/dependencies', asyncHandler(createDependency));
router.delete('/dependencies/:id', validateObjectIdParam('id'), asyncHandler(deleteDependency));

// Infrastructure Graph & Demo
router.get('/graph', asyncHandler(getGraph));
router.post('/demo', demoRateLimiter, asyncHandler(loadDemo));

// Simulations
router.post('/simulations', simulationRateLimiter, asyncHandler(createSimulation));
router.get('/simulations', asyncHandler(getSimulations));
router.get('/simulations/:id', validateObjectIdParam('id'), asyncHandler(getSimulationById));
router.delete('/simulations/:id', validateObjectIdParam('id'), asyncHandler(deleteSimulation));

export default router;
