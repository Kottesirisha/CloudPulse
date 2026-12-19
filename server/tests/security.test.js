import assert from 'node:assert/strict';
import express from 'express';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../app.js';
import Service from '../models/Service.js';
import { demoRateLimiter } from '../middleware/rateLimiters.js';

let server;
let baseUrl;

async function listen(app) {
  const instance = app.listen(0);
  await new Promise((resolve) => instance.once('listening', resolve));
  return {
    server: instance,
    url: `http://127.0.0.1:${instance.address().port}`,
  };
}

describe('Backend input and abuse protections', () => {
  before(async () => {
    const listening = await listen(createApp());
    server = listening.server;
    baseUrl = listening.url;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('rejects graph coordinates outside the allowed schema range', async () => {
    const service = new Service({
      name: 'Coordinate Test',
      position: { x: 10001, y: 0 },
    });

    await assert.rejects(service.validate(), (error) => {
      assert.equal(error.errors['position.x'].kind, 'max');
      return true;
    });
  });

  it('returns 400 for malformed JSON and 413 for oversized request bodies', async () => {
    const malformed = await fetch(`${baseUrl}/api/services`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"name":',
    });
    assert.equal(malformed.status, 400);
    assert.equal((await malformed.json()).message, 'Malformed JSON in request body.');

    const oversized = await fetch(`${baseUrl}/api/services`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Oversized', description: 'x'.repeat(1024 * 1024) }),
    });
    assert.equal(oversized.status, 413);
    assert.equal((await oversized.json()).message, 'Request body exceeds the allowed size.');
  });

  it('rate limits simulation requests before controller validation', async () => {
    const responses = [];
    for (let i = 0; i < 11; i += 1) {
      responses.push(
        await fetch(`${baseUrl}/api/simulations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ failedServiceId: 'invalid' }),
        })
      );
    }

    assert.deepEqual(
      responses.map((response) => response.status),
      [...Array(10).fill(400), 429]
    );
    const limitedBody = await responses[10].json();
    assert.equal(limitedBody.success, false);
  });

  it('rate limits demo-loading requests without requiring database access', async () => {
    const app = express();
    app.post('/demo', demoRateLimiter, (_req, res) => res.status(201).json({ success: true }));
    const listening = await listen(app);

    try {
      const responses = [];
      for (let i = 0; i < 6; i += 1) {
        responses.push(
          await fetch(`${listening.url}/demo`, {
            method: 'POST',
          })
        );
      }

      assert.deepEqual(
        responses.map((response) => response.status),
        [...Array(5).fill(201), 429]
      );
    } finally {
      await new Promise((resolve) => listening.server.close(resolve));
    }
  });

  it('applies the general API rate limit', async () => {
    let rateLimited = false;
    for (let i = 0; i < 310; i += 1) {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.status === 429) {
        rateLimited = true;
        const body = await response.json();
        assert.equal(body.success, false);
        break;
      }
    }

    assert.equal(rateLimited, true);
  });
});
