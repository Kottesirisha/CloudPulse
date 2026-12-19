import 'dotenv/config';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../app.js';
import Dependency from '../models/Dependency.js';
import Service from '../models/Service.js';
import Simulation from '../models/Simulation.js';

const MONGODB_URI = process.env.MONGODB_URI;
const TEST_DATABASE_NAME = 'cloudpulse_test';

if (!MONGODB_URI) {
  throw new Error('MONGODB_URI must be configured to run API integration tests.');
}

let server;
let baseUrl;

function assertTestDatabaseSelected() {
  if (mongoose.connection.db?.databaseName !== TEST_DATABASE_NAME) {
    throw new Error('Refusing to modify or drop a database other than cloudpulse_test.');
  }
}

async function api(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const body = await res.json();
  return { status: res.status, body };
}

describe('CloudPulse REST API Integration Tests', () => {
  before(async () => {
    await mongoose.connect(MONGODB_URI, {
      dbName: TEST_DATABASE_NAME,
      serverSelectionTimeoutMS: 5000,
    });
    assertTestDatabaseSelected();
    await Promise.all([
      Service.deleteMany({}),
      Dependency.deleteMany({}),
      Simulation.deleteMany({}),
    ]);

    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState === 1) {
      try {
        assertTestDatabaseSelected();
        await mongoose.connection.dropDatabase();
      } finally {
        await mongoose.disconnect();
      }
    }
  });

  it('GET /api/health returns connected status', async () => {
    const { status, body } = await api('/health');
    assert.equal(status, 200);
    assert.equal(body.status, 'ok');
    assert.equal(body.database, 'connected');
  });

  it('Service CRUD works and rejects duplicates and invalid IDs', async () => {
    const invalid = await api('/services/not-an-object-id');
    assert.equal(invalid.status, 400);

    const invalidSimulationId = await api('/simulations', {
      method: 'POST',
      body: JSON.stringify({ failedServiceId: 123 }),
    });
    assert.equal(invalidSimulationId.status, 400);

    const invalidDependencyIds = await api('/dependencies', {
      method: 'POST',
      body: JSON.stringify({ sourceServiceId: 123, targetServiceId: '0123456789abcdef01234567' }),
    });
    assert.equal(invalidDependencyIds.status, 400);

    const created = await api('/services', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Auth API',
        type: 'Authentication',
        criticality: 'Critical',
        description: 'Handles OAuth tokens',
      }),
    });
    assert.equal(created.status, 201);
    const serviceId = created.body.data._id;

    const invalidPosition = await api('/services', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Invalid Position Service',
        position: { x: 10001, y: 0 },
      }),
    });
    assert.equal(invalidPosition.status, 400);

    const invalidType = await api('/services', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Invalid Type Service',
        type: 'Unexpected',
      }),
    });
    assert.equal(invalidType.status, 400);

    // Duplicate name (case-insensitive)
    const dup = await api('/services', {
      method: 'POST',
      body: JSON.stringify({
        name: 'auth api',
        type: 'Authentication',
        criticality: 'High',
      }),
    });
    assert.equal(dup.status, 409);

    // Update
    const updated = await api(`/services/${serviceId}`, {
      method: 'PUT',
      body: JSON.stringify({ criticality: 'High', description: 'Updated description' }),
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.criticality, 'High');

    const invalidUpdatedPosition = await api(`/services/${serviceId}`, {
      method: 'PUT',
      body: JSON.stringify({ position: { x: 0, y: -10001 } }),
    });
    assert.equal(invalidUpdatedPosition.status, 400);

    // List & filter
    const list = await api('/services?search=Auth&type=Authentication');
    assert.equal(list.status, 200);
    assert.equal(list.body.count, 1);

    // Create second service for dependency tests
    const dbRes = await api('/services', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Users DB',
        type: 'Database',
        criticality: 'Critical',
      }),
    });
    const dbId = dbRes.body.data._id;

    // Self-dependency rejected
    const selfDep = await api('/dependencies', {
      method: 'POST',
      body: JSON.stringify({ sourceServiceId: serviceId, targetServiceId: serviceId }),
    });
    assert.equal(selfDep.status, 400);

    // Valid dependency
    const dep = await api('/dependencies', {
      method: 'POST',
      body: JSON.stringify({ sourceServiceId: serviceId, targetServiceId: dbId }),
    });
    assert.equal(dep.status, 201);
    const depId = dep.body.data._id;

    // Duplicate dependency rejected
    const dupDep = await api('/dependencies', {
      method: 'POST',
      body: JSON.stringify({ sourceServiceId: serviceId, targetServiceId: dbId }),
    });
    assert.equal(dupDep.status, 409);

    // Nonexistent service rejected
    const fakeId = new mongoose.Types.ObjectId().toString();
    const missingDep = await api('/dependencies', {
      method: 'POST',
      body: JSON.stringify({ sourceServiceId: serviceId, targetServiceId: fakeId }),
    });
    assert.equal(missingDep.status, 404);

    // Deleting service cleans up related dependency records
    const del = await api(`/services/${serviceId}`, { method: 'DELETE' });
    assert.equal(del.status, 200);
    assert.equal(del.body.data.deletedDependenciesCount, 1);

    const remainingDeps = await api('/dependencies');
    assert.equal(remainingDeps.body.count, 0);

    // Cleanup remaining service
    await api(`/services/${dbId}`, { method: 'DELETE' });
    assert.ok(depId);
  });

  it('Demo loading is idempotent, simulation persists, and dashboard reflects real counts', async () => {
    const firstDemo = await api('/demo', { method: 'POST' });
    assert.equal(firstDemo.status, 201);
    assert.equal(firstDemo.body.data.createdServicesCount, 8);
    assert.equal(firstDemo.body.data.createdDependenciesCount, 8);

    // Second call must not duplicate
    const secondDemo = await api('/demo', { method: 'POST' });
    assert.equal(secondDemo.status, 200);
    assert.equal(secondDemo.body.data.alreadyLoaded, true);
    assert.equal(secondDemo.body.data.totalServices, 8);
    assert.equal(secondDemo.body.data.totalDependencies, 8);

    // Run failure simulation on PostgreSQL Database
    const graph = await api('/graph');
    const pg = graph.body.data.services.find((s) => s.name === 'PostgreSQL Database');
    assert.ok(pg);

    const sim = await api('/simulations', {
      method: 'POST',
      body: JSON.stringify({ failedServiceId: pg._id }),
    });
    assert.equal(sim.status, 201);
    assert.equal(sim.body.data.impactPercentage, 62.5);
    assert.equal(sim.body.data.affectedCount, 4);
    assert.equal(sim.body.data.healthyCount, 3);

    const simId = sim.body.data._id;

    // Fetch history & snapshot details
    const history = await api('/simulations');
    assert.equal(history.status, 200);
    assert.equal(history.body.count, 1);

    const detail = await api(`/simulations/${simId}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.data.infrastructureSnapshot.services.length, 8);
    assert.equal(detail.body.data.infrastructureSnapshot.dependencies.length, 8);

    // Dashboard stats match real DB records
    const dash = await api('/dashboard');
    assert.equal(dash.status, 200);
    assert.equal(dash.body.data.stats.totalServices, 8);
    assert.equal(dash.body.data.stats.totalDependencies, 8);
    assert.equal(dash.body.data.stats.totalSimulations, 1);
    assert.equal(dash.body.data.latestSimulation.impactPercentage, 62.5);

    // Delete simulation
    const delSim = await api(`/simulations/${simId}`, { method: 'DELETE' });
    assert.equal(delSim.status, 200);
  });
});
