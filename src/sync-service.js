import { startSyncHttpServer } from './sync-server.js';
import { SYNC_DEFAULT_PORT } from './sync-constants.js';

/**
 * Owns the Host-side listener. DSH calls reconcile() after volatile config
 * updates and dispose() with the plugin lifetime.
 */
export function createHostSyncService({
  readMode,
  readPort,
  startServer = startSyncHttpServer,
  retryDelayMs = 3000,
  log = (...args) => console.warn(...args),
  now = () => Date.now(),
} = {}) {
  let active = null;
  let disposed = false;
  let retryTimer = null;
  let lastError = null;
  let lastLoggedError = '';
  let status = 'stopped';
  let queue = Promise.resolve();

  function readDesired() {
    let mode = 'off';
    let port = SYNC_DEFAULT_PORT;
    try {
      mode = readMode?.();
      const candidate = readPort?.();
      if (mode === 'server' && Number.isInteger(candidate) && candidate >= 1024 && candidate <= 65535) {
        port = candidate;
      }
    } catch (_) {
      // An unavailable config is treated as disabled.
    }
    if (mode !== 'auto' && mode !== 'server') return { enabled: false, mode, port: SYNC_DEFAULT_PORT };
    return { enabled: true, mode, port: mode === 'auto' ? SYNC_DEFAULT_PORT : port };
  }

  function clearRetry() {
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = null;
  }

  function scheduleRetry() {
    if (disposed || retryTimer) return;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      void reconcile();
    }, retryDelayMs);
    retryTimer.unref?.();
  }

  async function stopActive() {
    if (!active) return;
    const running = active;
    active = null;
    await running.close();
  }

  async function applyDesired() {
    if (disposed) return;
    const desired = readDesired();
    if (!desired.enabled) {
      clearRetry();
      await stopActive();
      status = 'stopped';
      lastError = null;
      lastLoggedError = '';
      return;
    }
    if (active?.port === desired.port) {
      status = 'listening';
      return;
    }

    await stopActive();
    clearRetry();
    status = 'starting';
    try {
      const running = await startServer({ port: desired.port });
      if (disposed) {
        await running.close();
        return;
      }
      active = running;
      status = 'listening';
      lastError = null;
      lastLoggedError = '';
      log(`[dsh-ascii-shark-ocean] local sync service listening on 127.0.0.1:${running.port}`);
    } catch (error) {
      lastError = error;
      if (desired.mode === 'auto' && error?.code === 'EADDRINUSE') {
        // Another compatible DSH instance or the theme daemon already owns the
        // default port. The client will join whoever answers there; retry
        // quietly so this Host can take over if that service disappears.
        status = 'waiting';
        lastError = null;
        scheduleRetry();
        return;
      }
      status = error?.code === 'EADDRINUSE' ? 'port-in-use' : 'error';
      const text = String(error?.message || error);
      if (text !== lastLoggedError) {
        lastLoggedError = text;
        log(`[dsh-ascii-shark-ocean] sync service could not listen on 127.0.0.1:${desired.port}: ${text}`);
      }
      scheduleRetry();
    }
  }

  function reconcile() {
    queue = queue.then(applyDesired).catch((error) => {
      lastError = error;
      status = 'error';
      log('[dsh-ascii-shark-ocean] sync service update failed:', error?.message || error);
    });
    return queue;
  }

  return {
    reconcile,
    async dispose() {
      disposed = true;
      clearRetry();
      await queue.catch(() => {});
      await stopActive();
      status = 'stopped';
    },
    get state() {
      return {
        status,
        port: active?.port ?? null,
        error: lastError ? String(lastError.message || lastError) : null,
        updatedAt: now(),
      };
    },
  };
}
