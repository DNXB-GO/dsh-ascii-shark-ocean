import assert from 'node:assert/strict';
import test from 'node:test';
import { SyncCoordinator, SyncProtocolError } from '../src/sync-coordinator.js';
import { SYNC_SERVER_ID } from '../src/sync-constants.js';
import { startSyncHttpServer } from '../src/sync-server.js';
import { createHostSyncService } from '../src/sync-service.js';
import { resolveSyncPreferences } from '../src/sync-settings.js';

const client = (id, sx, iw, ih = 900) => ({ id, appName: 'dsh', sx, sy: 0, iw, ih });

test('coordinator lays clients out left to right and shares one seed and epoch', () => {
  let now = 1000;
  const coordinator = new SyncCoordinator({ now: () => now, seed: 42 });
  const first = coordinator.register(client('left', 0, 800, 900), now + 1);
  const second = coordinator.register(client('right', 800, 1000, 1080), now + 2);

  assert.equal(first.seed, 42);
  assert.equal(second.seed, 42);
  assert.equal(second.worldWidth, 1800);
  assert.equal(second.worldHeight, 1080);
  assert.equal(second.fixedViewX, 800);
  assert.equal(second.fixedViewY, 0);
  assert.equal(second.server, SYNC_SERVER_ID);

  const firstAgain = coordinator.register(client('left', 0, 800, 900), now + 3);
  assert.equal(firstAgain.fixedViewX, 0);
  assert.equal(firstAgain.fixedViewY, 90);
  assert.equal(firstAgain.epoch, second.epoch);
  assert.equal(firstAgain.stitchSig, second.stitchSig);
});

test('coordinator sorts by actual screenX and centres shorter windows', () => {
  const coordinator = new SyncCoordinator({ now: () => 5000, seed: 7 });
  coordinator.register(client('middle', 1200, 600, 800));
  coordinator.register(client('left', 100, 500, 1000));
  const right = coordinator.register(client('right', 2400, 400, 900));
  const left = coordinator.register(client('left', 100, 500, 1000));
  assert.equal(left.worldWidth, 1500);
  assert.equal(left.worldHeight, 1000);
  assert.equal(left.fixedViewX, 0);
  assert.equal(left.fixedViewY, 0);
  assert.equal(right.fixedViewX, 1100);
  assert.equal(coordinator.register(client('right', 2400, 400, 900)).fixedViewY, 50);
  assert.equal(coordinator.register(client('middle', 1200, 600, 800)).fixedViewX, 500);
});

test('coordinator prunes inactive clients and recomputes the remaining layout', () => {
  let now = 10000;
  const coordinator = new SyncCoordinator({ now: () => now, seed: 2 });
  coordinator.register(client('left', 0, 800, 900), now);
  coordinator.register(client('right', 800, 1000, 1080), now);
  now += 12001;
  const remaining = coordinator.register(client('right', 800, 1000, 1080), now);
  assert.equal(coordinator.clientCount, 1);
  assert.equal(remaining.worldWidth, 1000);
  assert.equal(remaining.fixedViewX, 0);
  assert.equal(remaining.worldHeight, 1080);
});

test('coordinator rejects malformed and unbounded client data', () => {
  const coordinator = new SyncCoordinator({ now: () => 1000, seed: 1 });
  assert.throws(() => coordinator.register(null), SyncProtocolError);
  assert.throws(() => coordinator.register({ id: '  ' }), SyncProtocolError);
  assert.throws(() => coordinator.register({ id: 'x', iw: 50 }), SyncProtocolError);
  assert.throws(() => coordinator.register({ id: 'x', iw: 999999 }), SyncProtocolError);
  assert.throws(() => coordinator.register({ id: 'x', sx: Infinity }), SyncProtocolError);
  for (let i = 0; i < 8; i++) coordinator.register({ id: `window-${i}`, iw: 800, ih: 600 });
  assert.throws(() => coordinator.register({ id: 'too-many', iw: 800, ih: 600 }), /too many/);
  assert.equal(coordinator.remove('window-0').removed, true);
  assert.equal(coordinator.clientCount, 7);
});

test('local HTTP server offers the compatible /sync protocol and health endpoint', async () => {
  const running = await startSyncHttpServer({ port: 0 });
  const base = `http://127.0.0.1:${running.port}`;
  try {
    const health = await fetch(`${base}/sync/health`);
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('access-control-allow-origin'), '*');
    const healthBody = await health.json();
    assert.equal(healthBody.server, SYNC_SERVER_ID);
    assert.equal(healthBody.protocol, 1);

    const preflight = await fetch(`${base}/sync`, { method: 'OPTIONS' });
    assert.equal(preflight.status, 204);
    assert.match(preflight.headers.get('access-control-allow-methods'), /POST/);

    const post = (body) => fetch(`${base}/sync`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const leftRes = await post(client('left', 0, 800));
    assert.equal(leftRes.status, 200);
    const rightRes = await post(client('right', 800, 1000, 1080));
    assert.equal(rightRes.status, 200);
    const right = await rightRes.json();
    assert.equal(right.fixedViewX, 800);
  assert.equal(right.server, SYNC_SERVER_ID);
  assert.equal(right.clients, 2);
    assert.equal(typeof right.epoch, 'number');

    const poll = await post(client('left', 0, 800));
    const left = await poll.json();
    assert.equal(left.fixedViewX, 0);
    assert.equal(left.stitchSig, right.stitchSig);

    const removed = await fetch(`${base}/sync?id=right`, { method: 'DELETE' });
    assert.deepEqual(await removed.json(), { ok: true, removed: true });
    const afterDelete = await post(client('left', 0, 800));
    assert.equal((await afterDelete.json()).worldWidth, 800);
  } finally {
    await running.close();
  }
});

test('local HTTP server rejects invalid requests without modifying coordinator state', async () => {
  const running = await startSyncHttpServer({ port: 0 });
  const base = `http://127.0.0.1:${running.port}`;
  try {
    const request = (path, init) => fetch(`${base}${path}`, init);
    assert.equal((await request('/not-sync')).status, 404);
    assert.equal((await request('/sync', { method: 'GET' })).status, 405);
    assert.equal((await request('/sync', { method: 'PUT' })).status, 405);
    const badJson = await request('/sync', { method: 'POST', body: '{' });
    assert.equal(badJson.status, 400);
    const missingId = await request('/sync', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
    });
    assert.equal(missingId.status, 400);
    const tooLarge = await request('/sync', { method: 'POST', body: 'x'.repeat(5000) });
    assert.equal(tooLarge.status, 413);
    const invalidSize = await request('/sync', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'bad', iw: 999999 }),
    });
    assert.equal(invalidSize.status, 400);
    assert.equal(running.coordinator.clientCount, 0);
  } finally {
    await running.close();
  }
});

test('listener refuses non-loopback binding, reports occupied ports, and releases its port', async () => {
  await assert.rejects(() => startSyncHttpServer({ port: 0, host: '0.0.0.0' }), /bind 127\.0\.0\.1/);
  const first = await startSyncHttpServer({ port: 0 });
  try {
    await assert.rejects(
      () => startSyncHttpServer({ port: first.port }),
      (error) => error?.code === 'EADDRINUSE',
    );
  } finally {
    await first.close();
  }
  const second = await startSyncHttpServer({ port: first.port });
  await second.close();
});

test('host sync service starts, changes port, stops and retries a busy port', async () => {
  let mode = 'off';
  let port = 48000;
  let starts = 0;
  let failuresLeft = 0;
  const closed = [];
  const service = createHostSyncService({
    readMode: () => mode,
    readPort: () => port,
    retryDelayMs: 15,
    log: () => {},
    async startServer({ port: bindPort }) {
      starts += 1;
      if (failuresLeft > 0) {
        failuresLeft -= 1;
        const error = new Error('address already in use');
        error.code = 'EADDRINUSE';
        throw error;
      }
      return { port: bindPort, close: async () => { closed.push(bindPort); } };
    },
  });

  await service.reconcile();
  assert.equal(service.state.status, 'stopped');
  assert.equal(starts, 0);

  mode = 'server';
  await service.reconcile();
  assert.equal(service.state.status, 'listening');
  assert.equal(service.state.port, 48000);
  assert.equal(starts, 1);
  await service.reconcile();
  assert.equal(starts, 1);

  port = 48001;
  await service.reconcile();
  assert.equal(service.state.port, 48001);
  assert.equal(starts, 2);
  assert.deepEqual(closed, [48000]);

  mode = 'off';
  await service.reconcile();
  assert.equal(service.state.status, 'stopped');
  assert.deepEqual(closed, [48000, 48001]);
  await service.dispose();
  assert.equal(service.state.status, 'stopped');

  mode = 'server';
  failuresLeft = 1;
  const retrying = createHostSyncService({
    readMode: () => mode,
    readPort: () => 48100,
    retryDelayMs: 10,
    log: () => {},
    async startServer({ port: bindPort }) {
      if (failuresLeft > 0) {
        failuresLeft -= 1;
        const error = new Error('address already in use');
        error.code = 'EADDRINUSE';
        throw error;
      }
      return { port: bindPort, close: async () => {} };
    },
  });
  await retrying.reconcile();
  assert.equal(retrying.state.status, 'port-in-use');
  await new Promise((resolve) => setTimeout(resolve, 40));
  assert.equal(retrying.state.status, 'listening');
  await retrying.dispose();
});

test('auto mode uses the default port, treats EADDRINUSE as expected, and retries quietly', async () => {
  let attempts = 0;
  let fail = true;
  const logs = [];
  const service = createHostSyncService({
    readMode: () => 'auto',
    readPort: () => 48099,
    retryDelayMs: 12,
    log: (message) => logs.push(message),
    async startServer({ port }) {
      attempts += 1;
      assert.equal(port, 47621);
      if (fail) {
        const error = new Error('address already in use');
        error.code = 'EADDRINUSE';
        throw error;
      }
      return { port, close: async () => {} };
    },
  });
  await service.reconcile();
  assert.equal(service.state.status, 'waiting');
  assert.equal(service.state.error, null);
  assert.equal(logs.some((line) => /could not listen/.test(line)), false);
  fail = false;
  await new Promise((resolve) => setTimeout(resolve, 40));
  assert.ok(attempts >= 2);
  assert.equal(service.state.status, 'listening');
  assert.equal(service.state.port, 47621);
  await service.dispose();
});

test('Host sync preferences honor the new role switch before the legacy v1.2 mode', () => {
  assert.deepEqual(resolveSyncPreferences({
    enabled: false, role: 'auto', legacyMode: 'off',
  }), {
    enabled: false, role: 'auto', url: 'http://127.0.0.1:47621/sync', port: 47621,
  });
  const legacyServer = resolveSyncPreferences({
    enabled: false, role: 'auto', legacyMode: 'server', port: 5000,
  });
  assert.equal(legacyServer.enabled, true);
  assert.equal(legacyServer.role, 'server');
  assert.equal(legacyServer.port, 5000);
  const remembered = resolveSyncPreferences({
    enabled: false, role: 'client', legacyMode: 'off', url: 'http://127.0.0.1:5001/sync',
  });
  assert.equal(remembered.enabled, false);
  assert.equal(remembered.role, 'client');
  const enabledClient = resolveSyncPreferences({
    enabled: true, role: 'client', legacyMode: 'off',
  });
  assert.equal(enabledClient.enabled, true);
  assert.equal(enabledClient.role, 'client');
  assert.equal(resolveSyncPreferences({ enabled: true, role: 'bogus' }).role, 'auto');
});
