/**
 * Host half of the ASCII shark ocean bundle.
 *
 * The browser half owns the rendering and reads these fields through the
 * client Config form (`configForms.get`). Volatile fields are editable live
 * through DSH Settings without reloading the plugin instance. This half also
 * owns the optional loopback-only sync listener.
 */
import Schema from '@deepseek-ai/schemastery';
import { createHostSyncService } from './src/sync-service.js';
import { resolveSyncPreferences } from './src/sync-settings.js';
import { SYNC_DEFAULT_PORT } from './src/sync-constants.js';

export const name = 'dsh-ascii-shark-ocean';

export const Config = Schema.object({
  sharkCount: Schema.number().min(1).max(8).step(1).default(5)
    .description('Number of sharks (1–8)')
    .volatile(),
  fishCount: Schema.number().min(0).max(200).step(1).default(95)
    .description('Number of companion fish (0–200)')
    .volatile(),
  cellWidth: Schema.number().min(6).max(14).step(1).default(8)
    .description('ASCII cell size in CSS pixels (6–14)')
    .volatile(),
  fps: Schema.union([15, 30, 60]).default(60)
    .description('Target frame rate: 15, 30 or 60 FPS')
    .volatile(),
  opacity: Schema.number().min(30).max(100).step(1).default(94)
    .description('Shark backdrop opacity in percent (30–100)')
    .volatile(),
  paperOpacity: Schema.number().min(40).max(98).step(1).default(84)
    .description('Reading-area paper mask opacity in percent (40–98)')
    .volatile(),
  syncEnabled: Schema.boolean().default(false)
    .description('Whether local cross-window sharing is enabled')
    .volatile(),
  syncRole: Schema.union(['auto', 'client', 'server']).default('auto')
    .description('Sharing role: auto, connect to a service, or serve locally')
    .volatile(),
  syncMode: Schema.union(['off', 'client', 'server']).default('off')
    .description('Legacy v1.2 mode; migrated automatically')
    .volatile(),
  syncUrl: Schema.string().default('http://127.0.0.1:47621/sync')
    .description('Loopback HTTP endpoint used when syncRole is client')
    .volatile(),
  syncListenPort: Schema.number().min(1024).max(65535).step(1).default(47621)
    .description('Loopback port bound when syncRole is server')
    .volatile(),
});

/** Declare a custom settings page so Settings does not auto-generate another one. */
export function apply(ctx, config) {
  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber));
  });

  const readField = (field, fallback) => {
    try {
      const value = config?.[field];
      const current = typeof value?.get === 'function' ? value.get() : value;
      return current ?? fallback;
    } catch (_) {
      return fallback;
    }
  };

  ctx.effect(() => {
    const service = createHostSyncService({
      readMode: () => {
        const state = resolveSyncPreferences({
          enabled: readField('syncEnabled', false),
          role: readField('syncRole', 'auto'),
          legacyMode: readField('syncMode', 'off'),
        });
        return state.enabled && (state.role === 'auto' || state.role === 'server')
          ? state.role : 'off';
      },
      readPort: () => {
        const state = resolveSyncPreferences({
          enabled: readField('syncEnabled', false),
          role: readField('syncRole', 'auto'),
          legacyMode: readField('syncMode', 'off'),
          port: readField('syncListenPort', SYNC_DEFAULT_PORT),
        });
        return state.role === 'server' ? state.port : SYNC_DEFAULT_PORT;
      },
    });
    const off = ctx.on('loader/volatile-update', () => { void service.reconcile(); });
    void service.reconcile();
    return async () => {
      off();
      await service.dispose();
    };
  });
}
