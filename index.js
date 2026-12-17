/**
 * Host half of the ASCII shark ocean bundle.
 *
 * The browser half owns the rendering and reads these fields through the
 * client Config form (`configForms.get`). Volatile fields are editable live
 * through DSH Settings without reloading the plugin instance.
 */
import Schema from '@deepseek-ai/schemastery';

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
    .description('Join the local cross-window shared ocean on 127.0.0.1:47621')
    .volatile(),
});

/** Declare a custom settings page so Settings does not auto-generate another one. */
export function apply(ctx) {
  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber));
  });
}
