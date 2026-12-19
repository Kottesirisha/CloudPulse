import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEMO_DEPENDENCIES, DEMO_SERVICES } from '../config/constants.js';
import { runFailureSimulation, SimulationError } from '../services/simulationEngine.js';

function makeService(id, name, type = 'Backend', criticality = 'Medium') {
  return { _id: id, name, type, criticality, position: { x: 0, y: 0 } };
}

function makeDep(sourceServiceId, targetServiceId) {
  return {
    _id: `${sourceServiceId}->${targetServiceId}`,
    sourceServiceId,
    targetServiceId,
  };
}

describe('CloudPulse BFS Failure Simulation Engine', () => {
  it('1. Single service failure with no dependents affects only itself', () => {
    const services = [makeService('a', 'Standalone Service', 'Backend', 'Medium')];
    const result = runFailureSimulation(services, [], 'a');

    assert.equal(result.failedServiceId, 'a');
    assert.equal(result.failedCount, 1);
    assert.equal(result.affectedCount, 0);
    assert.equal(result.healthyCount, 0);
    assert.equal(result.totalServices, 1);
    assert.equal(result.impactPercentage, 100);
    assert.deepEqual(result.affectedServices, []);
    assert.deepEqual(result.propagationPaths, []);
  });

  it('2. Direct dependent failure propagates in reverse edge direction', () => {
    const services = [
      makeService('api', 'API Gateway', 'API Gateway', 'Critical'),
      makeService('db', 'Primary DB', 'Database', 'Critical'),
    ];
    // API Gateway depends on Primary DB
    const deps = [makeDep('api', 'db')];

    const dbFail = runFailureSimulation(services, deps, 'db');
    assert.equal(dbFail.affectedCount, 1);
    assert.equal(dbFail.affectedServices[0].serviceId, 'api');
    assert.equal(dbFail.impactPercentage, 100);
    assert.deepEqual(dbFail.propagationPaths[0].pathNames, ['Primary DB', 'API Gateway']);

    // Reverse check: if API fails, Primary DB stays healthy
    const apiFail = runFailureSimulation(services, deps, 'api');
    assert.equal(apiFail.affectedCount, 0);
    assert.equal(apiFail.healthyCount, 1);
    assert.equal(apiFail.healthyServices[0].serviceId, 'db');
    assert.equal(apiFail.impactPercentage, 50);
  });

  it('3. Cascading failure matches the prompt 6-service example (66.67%)', () => {
    const services = [
      makeService('fe', 'Frontend', 'Frontend', 'High'),
      makeService('gw', 'API Gateway', 'API Gateway', 'Critical'),
      makeService('order', 'Order Service', 'Backend', 'Critical'),
      makeService('db', 'Database', 'Database', 'Critical'),
      makeService('auth', 'Authentication Service', 'Authentication', 'Critical'),
      makeService('pay', 'Payment Service', 'Payment', 'High'),
    ];
    const deps = [
      makeDep('fe', 'gw'),
      makeDep('gw', 'order'),
      makeDep('order', 'db'),
      makeDep('gw', 'auth'),
      makeDep('gw', 'pay'),
    ];

    const result = runFailureSimulation(services, deps, 'db');
    const affectedNames = result.affectedServices.map((s) => s.name);
    const healthyNames = result.healthyServices.map((s) => s.name);

    assert.equal(result.failedServiceName, 'Database');
    assert.deepEqual(affectedNames, ['Order Service', 'API Gateway', 'Frontend']);
    assert.deepEqual(healthyNames.sort(), ['Authentication Service', 'Payment Service']);
    assert.equal(result.impactPercentage, 66.67);
    assert.equal(result.propagationPaths.length, 3);
    assert.deepEqual(
      result.propagationPaths.find((p) => p.serviceId === 'fe').pathNames,
      ['Database', 'Order Service', 'API Gateway', 'Frontend']
    );
  });

  it('4. Handles circular dependencies safely without infinite loops', () => {
    const services = [
      makeService('a', 'Service A', 'Backend', 'High'),
      makeService('b', 'Service B', 'Backend', 'High'),
      makeService('c', 'Service C', 'Backend', 'Medium'),
    ];
    // Cycle: A -> B -> C -> A
    const deps = [makeDep('a', 'b'), makeDep('b', 'c'), makeDep('c', 'a')];

    const result = runFailureSimulation(services, deps, 'a');
    assert.equal(result.failedCount, 1);
    assert.equal(result.affectedCount, 2);
    assert.equal(result.healthyCount, 0);
    assert.equal(result.impactPercentage, 100);
    assert.deepEqual(
      result.affectedServices.map((s) => s.serviceId).sort(),
      ['b', 'c']
    );
  });

  it('5. Handles disconnected services accurately', () => {
    const services = [
      makeService('a', 'Service A', 'Backend', 'Medium'),
      makeService('b', 'Service B', 'Database', 'High'),
      makeService('c', 'Isolated Analytics', 'Other', 'Low'),
      makeService('d', 'Isolated Worker', 'Backend', 'Low'),
    ];
    const deps = [makeDep('a', 'b'), makeDep('c', 'd')];

    const result = runFailureSimulation(services, deps, 'b');
    assert.equal(result.affectedCount, 1);
    assert.equal(result.affectedServices[0].serviceId, 'a');
    assert.equal(result.healthyCount, 2);
    assert.deepEqual(
      result.healthyServices.map((s) => s.serviceId).sort(),
      ['c', 'd']
    );
    assert.equal(result.impactPercentage, 50);
  });

  it('6. Prevents duplicate counting in diamond dependency graphs and duplicate edges', () => {
    const services = [
      makeService('fe', 'Frontend', 'Frontend', 'High'),
      makeService('svc1', 'Service 1', 'Backend', 'Medium'),
      makeService('svc2', 'Service 2', 'Backend', 'Medium'),
      makeService('db', 'Shared DB', 'Database', 'Critical'),
    ];
    // Diamond: fe -> svc1 -> db, fe -> svc2 -> db, plus duplicate edges & duplicate service entry
    const deps = [
      makeDep('fe', 'svc1'),
      makeDep('fe', 'svc2'),
      makeDep('svc1', 'db'),
      makeDep('svc2', 'db'),
      makeDep('svc1', 'db'),
      makeDep('fe', 'svc1'),
    ];

    const result = runFailureSimulation([...services, services[0]], deps, 'db');
    assert.equal(result.totalServices, 4);
    assert.equal(result.affectedCount, 3);
    const affectedIds = result.affectedServices.map((s) => s.serviceId);
    assert.equal(new Set(affectedIds).size, 3);
    assert.equal(result.impactPercentage, 100);
    assert.equal(result.infrastructureSnapshot.dependencies.length, 4);
  });

  it('7. Throws clear error for invalid failed service ID or empty infrastructure', () => {
    const services = [makeService('a', 'Service A')];

    assert.throws(
      () => runFailureSimulation([], [], 'a'),
      (err) => err instanceof SimulationError && err.statusCode === 400
    );

    assert.throws(
      () => runFailureSimulation(services, [], ''),
      (err) => err instanceof SimulationError && err.statusCode === 400
    );

    assert.throws(
      () => runFailureSimulation(services, [], 'nonexistent-id'),
      (err) => err instanceof SimulationError && err.statusCode === 404
    );
  });

  it('8. Computes exact rounded impact percentage', () => {
    const services = [
      makeService('s1', 'S1'),
      makeService('s2', 'S2'),
      makeService('s3', 'S3'),
    ];
    const result = runFailureSimulation(services, [], 's1');
    assert.equal(result.impactPercentage, 33.33);
  });

  it('9. Identifies impacted Critical services including failed service when Critical', () => {
    const services = [
      makeService('fe', 'Web UI', 'Frontend', 'High'),
      makeService('gw', 'Gateway', 'API Gateway', 'Critical'),
      makeService('worker', 'Worker', 'Backend', 'Low'),
      makeService('db', 'Core DB', 'Database', 'Critical'),
    ];
    const deps = [makeDep('fe', 'gw'), makeDep('gw', 'db'), makeDep('worker', 'db')];

    const result = runFailureSimulation(services, deps, 'db');
    const criticalNames = result.criticalServicesAffected.map((s) => s.name).sort();
    assert.deepEqual(criticalNames, ['Core DB', 'Gateway']);
    assert.equal(result.criticalServicesAffected.length, 2);

    // When a Low criticality service fails with no Critical dependents
    const feFail = runFailureSimulation(services, deps, 'fe');
    assert.equal(feFail.criticalServicesAffected.length, 0);
  });

  it('10. Matches expected Demo Infrastructure PostgreSQL Database failure result (62.5%)', () => {
    const idByName = new Map();
    const services = DEMO_SERVICES.map((svc, idx) => {
      const id = `demo-${idx + 1}`;
      idByName.set(svc.name, id);
      return {
        _id: id,
        name: svc.name,
        type: svc.type,
        criticality: svc.criticality,
        description: svc.description,
        position: svc.position,
      };
    });

    const dependencies = DEMO_DEPENDENCIES.map((rel, idx) => ({
      _id: `dep-${idx + 1}`,
      sourceServiceId: idByName.get(rel.source),
      targetServiceId: idByName.get(rel.target),
    }));

    const dbId = idByName.get('PostgreSQL Database');
    const result = runFailureSimulation(services, dependencies, dbId);

    assert.equal(result.totalServices, 8);
    assert.equal(result.failedServiceName, 'PostgreSQL Database');
    assert.equal(result.affectedCount, 4);
    assert.equal(result.healthyCount, 3);
    assert.equal(result.impactPercentage, 62.5);

    assert.deepEqual(
      result.affectedServices.map((s) => s.name).sort(),
      ['API Gateway', 'Authentication Service', 'Order Service', 'Web Frontend']
    );
    assert.deepEqual(
      result.healthyServices.map((s) => s.name).sort(),
      ['Notification Service', 'Payment Service', 'Redis Cache']
    );
    assert.deepEqual(
      result.criticalServicesAffected.map((s) => s.name).sort(),
      ['API Gateway', 'Authentication Service', 'Order Service', 'PostgreSQL Database']
    );
  });

  it('11. Handles self-dependency edge gracefully without breaking traversal', () => {
    const services = [
      makeService('a', 'Service A', 'Backend', 'High'),
      makeService('b', 'Service B', 'Backend', 'Low'),
    ];
    const deps = [makeDep('a', 'a'), makeDep('b', 'a')];

    const result = runFailureSimulation(services, deps, 'a');
    assert.equal(result.affectedCount, 1);
    assert.equal(result.affectedServices[0].serviceId, 'b');
    assert.equal(result.impactPercentage, 100);
  });

  it('12. Does not mutate input service or dependency objects', () => {
    const services = [
      makeService('a', 'A', 'Backend', 'High'),
      makeService('b', 'B', 'Database', 'Critical'),
    ];
    const deps = [makeDep('a', 'b')];
    const snapshotBefore = JSON.stringify({ services, deps });

    runFailureSimulation(services, deps, 'b');

    assert.equal(JSON.stringify({ services, deps }), snapshotBefore);
  });
});

describe('CloudPulse BFS scale and graph-shape regressions', () => {
  it('handles a 1,000-service fan-out without duplicate impact counts', () => {
    const services = Array.from({ length: 1000 }, (_, index) =>
      makeService(`service-${index}`, `Service ${index}`)
    );
    const dependencies = services
      .slice(1)
      .map((service) => makeDep(service._id, services[0]._id));

    const result = runFailureSimulation(services, dependencies, services[0]._id);

    assert.equal(result.totalServices, 1000);
    assert.equal(result.affectedCount, 999);
    assert.equal(result.healthyCount, 0);
    assert.equal(result.impactPercentage, 100);
    assert.equal(new Set(result.affectedServices.map((service) => service.serviceId)).size, 999);
  });

  it('handles a long dependency chain and returns each representative path', () => {
    const chainLength = 500;
    const services = Array.from({ length: chainLength }, (_, index) =>
      makeService(`chain-${index}`, `Chain ${index}`)
    );
    const dependencies = services.slice(1).map((service, index) =>
      makeDep(service._id, services[index]._id)
    );

    const result = runFailureSimulation(services, dependencies, services[0]._id);

    assert.equal(result.affectedCount, chainLength - 1);
    assert.equal(result.healthyCount, 0);
    assert.equal(result.propagationPaths.length, chainLength - 1);
    assert.equal(result.propagationPaths.at(-1).depth, chainLength - 1);
    assert.equal(result.propagationPaths.at(-1).pathIds.length, chainLength);
    assert.equal(result.propagationPaths.at(-1).pathIds[0], services[0]._id);
    assert.equal(result.propagationPaths.at(-1).pathIds.at(-1), services.at(-1)._id);
  });

  it('terminates across multiple interconnected cycles and counts each service once', () => {
    const services = Array.from({ length: 9 }, (_, index) =>
      makeService(`cycle-${index}`, `Cycle ${index}`)
    );
    const dependencies = [
      makeDep('cycle-1', 'cycle-0'),
      makeDep('cycle-2', 'cycle-1'),
      makeDep('cycle-0', 'cycle-2'),
      makeDep('cycle-3', 'cycle-2'),
      makeDep('cycle-4', 'cycle-3'),
      makeDep('cycle-2', 'cycle-4'),
      makeDep('cycle-5', 'cycle-4'),
      makeDep('cycle-6', 'cycle-5'),
      makeDep('cycle-4', 'cycle-6'),
      makeDep('cycle-7', 'cycle-6'),
      makeDep('cycle-8', 'cycle-7'),
      makeDep('cycle-6', 'cycle-8'),
    ];

    const result = runFailureSimulation(services, dependencies, 'cycle-0');
    const affectedIds = result.affectedServices.map((service) => service.serviceId);

    assert.equal(result.affectedCount, 8);
    assert.equal(result.healthyCount, 0);
    assert.equal(new Set(affectedIds).size, 8);
    assert.equal(result.impactPercentage, 100);
    assert.equal(result.propagationPaths.length, 8);
  });

  it('selects a shortest representative path when multiple routes reach one service', () => {
    const services = ['root', 'long-a', 'long-b', 'near', 'target'].map((id) =>
      makeService(id, id)
    );
    const dependencies = [
      makeDep('long-a', 'root'),
      makeDep('long-b', 'long-a'),
      makeDep('target', 'long-b'),
      makeDep('near', 'root'),
      makeDep('target', 'near'),
    ];

    const result = runFailureSimulation(services, dependencies, 'root');
    const targetPath = result.propagationPaths.find((path) => path.serviceId === 'target');

    assert.equal(targetPath.depth, 2);
    assert.deepEqual(targetPath.pathIds, ['root', 'near', 'target']);
    assert.equal(result.affectedCount, 4);
    assert.equal(new Set(result.affectedServices.map((service) => service.serviceId)).size, 4);
  });

  it('keeps a large disconnected component healthy while traversing the failed component', () => {
    const services = Array.from({ length: 1000 }, (_, index) =>
      makeService(`partition-${index}`, `Partition ${index}`)
    );
    const dependencies = [];
    for (let index = 1; index < 25; index += 1) {
      dependencies.push(makeDep(services[index]._id, services[index - 1]._id));
    }
    for (let index = 26; index < services.length; index += 1) {
      dependencies.push(makeDep(services[index]._id, services[index - 1]._id));
    }
    dependencies.push(makeDep(services[25]._id, services.at(-1)._id));

    const result = runFailureSimulation(services, dependencies, services[0]._id);

    assert.equal(result.totalServices, 1000);
    assert.equal(result.affectedCount, 24);
    assert.equal(result.healthyCount, 975);
    assert.equal(result.impactPercentage, 2.5);
    assert.ok(result.healthyServices.every((service) => Number(service.serviceId.split('-')[1]) >= 25));
  });
});
