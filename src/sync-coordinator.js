import {
  SYNC_SERVER_ID,
  SYNC_PROTOCOL_VERSION,
  SYNC_CLIENT_TTL_MS,
  SYNC_EPOCH_STALE_MS,
  SYNC_MAX_CLIENTS,
  SYNC_MAX_DIMENSION_PX,
  SYNC_MAX_COORDINATE_PX,
} from './sync-constants.js';

/**
 * Local-only shared-ocean coordinator, compatible with the POST/DELETE /sync
 * protocol used by the original Antigravity theme daemon and the SiYuan
 * ASCII Sharks plugin. This module has no I/O and no DSH dependencies.
 */

export class SyncProtocolError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'SyncProtocolError';
    this.status = status;
  }
}

function integerInRange(value, fallback, min, max, name) {
  if (value === undefined) return fallback;
  if (!Number.isFinite(value)) throw new SyncProtocolError(`${name} must be a finite number`);
  const number = Math.round(value);
  if (number < min || number > max) {
    throw new SyncProtocolError(`${name} is outside ${min}..${max}`);
  }
  return number;
}

export class SyncCoordinator {
  constructor({ now = () => Date.now(), seed } = {}) {
    this.now = now;
    this.clients = new Map();
    this.lastStitchSig = '';
    const started = now();
    const initialSeed = seed ?? (((started ^ 0x5f3759df) >>> 0) || 1337);
    this.world = {
      seed: initialSeed,
      epoch: started,
      originX: 0,
      originY: 0,
      worldWidth: 1920,
      worldHeight: 1080,
    };
  }

  get clientCount() {
    return this.clients.size;
  }

  prune(now = this.now()) {
    let removed = false;
    for (const [id, client] of this.clients) {
      if (now - client.lastSeen > SYNC_CLIENT_TTL_MS) {
        this.clients.delete(id);
        removed = true;
      }
    }
    return removed;
  }

  register(payload, now = this.now()) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new SyncProtocolError('request body must be an object');
    }
    if (typeof payload.id !== 'string') throw new SyncProtocolError('id is required');
    const id = payload.id.trim();
    if (!id) throw new SyncProtocolError('id is required');
    if (id.length > 128) throw new SyncProtocolError('id is too long');

    this.prune(now);
    const previous = this.clients.get(id);
    if (!previous && this.clients.size >= SYNC_MAX_CLIENTS) {
      throw new SyncProtocolError('too many sync clients', 429);
    }

    const client = {
      id,
      appName: String(payload.appName ?? 'plugin').slice(0, 32),
      sx: integerInRange(payload.sx ?? 0, 0, -SYNC_MAX_COORDINATE_PX, SYNC_MAX_COORDINATE_PX, 'sx'),
      sy: integerInRange(payload.sy ?? 0, 0, -SYNC_MAX_COORDINATE_PX, SYNC_MAX_COORDINATE_PX, 'sy'),
      iw: integerInRange(payload.iw ?? 1280, 1280, 101, SYNC_MAX_DIMENSION_PX, 'iw'),
      ih: integerInRange(payload.ih ?? 800, 800, 101, SYNC_MAX_DIMENSION_PX, 'ih'),
      lastSeen: now,
      lastSync: previous?.lastSync ?? null,
      appliedStitchSig: previous?.appliedStitchSig ?? '',
    };
    this.clients.set(id, client);
    this.recompute(now, false);
    const latest = this.clients.get(id);
    return {
      ...(latest?.lastSync ?? this.world),
      server: SYNC_SERVER_ID,
      protocol: SYNC_PROTOCOL_VERSION,
      clients: this.clients.size,
    };
  }

  remove(id, now = this.now()) {
    const removed = typeof id === 'string' && this.clients.delete(id);
    if (removed) this.recompute(now, false);
    return { ok: true, removed };
  }

  recompute(now = this.now(), forceResetEpoch = false) {
    this.prune(now);
    const entries = [...this.clients.values()];
    if (entries.length === 0) return;

    entries.sort((a, b) => a.sx - b.sx || a.id.localeCompare(b.id));
    let cursorX = 0;
    const worldHeight = Math.max(600, ...entries.map((entry) => entry.ih));
    const plan = entries.map((entry) => {
      const fixedViewX = cursorX;
      const fixedViewY = Math.max(0, Math.round((worldHeight - entry.ih) / 2));
      cursorX += entry.iw;
      return { entry, fixedViewX, fixedViewY };
    });
    const worldWidth = Math.max(800, cursorX);
    const stitchSig = `${worldWidth}x${worldHeight}|`
      + plan.map((item) => `${item.entry.id}@${item.fixedViewX},${item.fixedViewY}`).join(';');
    const anyUnsynced = plan.some((item) => item.entry.appliedStitchSig !== stitchSig);
    if (stitchSig === this.lastStitchSig && !anyUnsynced && !forceResetEpoch) return;
    this.lastStitchSig = stitchSig;

    const epochStale = now - this.world.epoch > SYNC_EPOCH_STALE_MS;
    const shouldResetEpoch = forceResetEpoch
      || (anyUnsynced && epochStale)
      || this.world.worldWidth !== worldWidth
      || this.world.worldHeight !== worldHeight;
    if (shouldResetEpoch) {
      this.world = {
        seed: this.world.seed,
        epoch: now,
        originX: 0,
        originY: 0,
        worldWidth,
        worldHeight,
      };
    }

    for (const { entry, fixedViewX, fixedViewY } of plan) {
      entry.lastSync = {
        ...this.world,
        fixedViewX,
        fixedViewY,
        stitchSig,
      };
      entry.appliedStitchSig = stitchSig;
    }
  }
}
