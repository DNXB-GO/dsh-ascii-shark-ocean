import http from 'node:http';
import {
  SYNC_SERVER_ID,
  SYNC_PROTOCOL_VERSION,
  SYNC_MAX_BODY_BYTES,
} from './sync-constants.js';
import { SyncCoordinator, SyncProtocolError } from './sync-coordinator.js';

const SYNC_PATH = '/sync';
const HEALTH_PATH = '/sync/health';
const LOOPBACK_HOST = '127.0.0.1';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

function sendJson(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    ...corsHeaders(),
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    req.on('data', (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > SYNC_MAX_BODY_BYTES) {
        tooLarge = true;
        chunks.length = 0;
      } else {
        chunks.push(chunk);
      }
    });
    req.on('end', () => {
      if (tooLarge) {
        reject(new SyncProtocolError('request body is too large', 413));
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new SyncProtocolError('invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

export function createSyncHttpServer({ coordinator = new SyncCoordinator() } = {}) {
  const server = http.createServer((req, res) => {
    handleRequest(req, res, coordinator, server).catch(() => {
      if (!res.headersSent) sendJson(res, 500, { error: 'internal sync error' });
      else res.destroy();
    });
  });
  server.requestTimeout = 5000;
  server.headersTimeout = 5000;
  return server;
}

async function handleRequest(req, res, coordinator, server) {
  const url = new URL(req.url || '/', `http://${LOOPBACK_HOST}`);
  if (url.pathname !== SYNC_PATH && url.pathname !== HEALTH_PATH) {
    sendJson(res, 404, { error: 'not found' });
    return;
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204, corsHeaders());
    res.end();
    return;
  }
  if (url.pathname === HEALTH_PATH) {
    if (req.method !== 'GET') {
      sendJson(res, 405, { error: 'method not allowed' });
      return;
    }
    sendJson(res, 200, {
      ok: true,
      server: SYNC_SERVER_ID,
      protocol: SYNC_PROTOCOL_VERSION,
      port: server.address()?.port ?? null,
      clients: coordinator.clientCount,
    });
    return;
  }
  if (req.method === 'POST') {
    try {
      const payload = await readJson(req);
      const sync = coordinator.register(payload);
      sendJson(res, 200, sync);
    } catch (error) {
      if (error instanceof SyncProtocolError) sendJson(res, error.status, { error: error.message });
      else throw error;
    }
    return;
  }
  if (req.method === 'DELETE') {
    sendJson(res, 200, coordinator.remove(url.searchParams.get('id')));
    return;
  }
  sendJson(res, 405, { error: 'method not allowed' });
}

export async function startSyncHttpServer({
  port = 47621,
  host = LOOPBACK_HOST,
  coordinator = new SyncCoordinator(),
} = {}) {
  if (host !== LOOPBACK_HOST) throw new Error('the local sync service must bind 127.0.0.1');
  const server = createSyncHttpServer({ coordinator });
  await new Promise((resolve, reject) => {
    const onError = (error) => {
      server.off('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      server.off('error', onError);
      resolve();
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, host);
  });
  server.on('error', (error) => {
    console.warn('[dsh-ascii-shark-ocean] local sync service error:', error.message);
  });
  const address = server.address();
  return {
    server,
    port: address.port,
    host,
    coordinator,
    async close() {
      await new Promise((resolve) => {
        if (!server.listening) {
          resolve();
          return;
        }
        server.close(() => resolve());
        server.closeAllConnections?.();
      });
    },
  };
}
