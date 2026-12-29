import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { buildClientSource, readBuildInputs } from '../scripts/build.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const template = await readFile(resolve(root, 'src/client.template.js'), 'utf8');

function loadInternals() {
  let definition;
  const sandbox = {
    window: { __ModuleLoader__: { load(value) { definition = value; } } },
    URL,
  };
  const instrumented = template.replace(
    "return { inject: ['slots', 'theme', 'configForms', 'locale'], apply };",
    "return { __test: { normalizeConfig, normalizeAppearanceConfig, normalizeSyncPreferences, buildStyles, normalizeSyncUrl, normalizeSyncPort, validateSyncSettings, syncStatusView }, inject: ['slots', 'theme', 'configForms', 'locale'], apply };",
  );
  assert.notEqual(instrumented, template, 'test instrumentation point moved');
  vm.runInNewContext(instrumented, sandbox, { filename: 'client.template.js' });
  const factoryResult = definition.factory((name) => {
    assert.equal(name, 'react');
    return {
      createElement() { return null; },
      useCallback(fn) { return fn; },
      useEffect() {},
      useRef(value) { return { current: value }; },
      useState(value) { return [value, () => {}]; },
      useSyncExternalStore() {},
    };
  });
  return factoryResult.__test;
}

test('public identity is independent and the committed bundle is fresh', async () => {
  assert.equal(manifest.name, 'dsh-ascii-shark-ocean');
  assert.equal(manifest.engines.dsh, '^0.3.0-rc.3 || ^0.4.0-rc.1');
  assert.equal(manifest.peerDependencies['@deepseek-ai/schemastery'], '^3.20.1');
  assert.notEqual(manifest.private, true);
  assert.match(manifest.repository.url, /DNXB-GO\/dsh-ascii-shark-ocean/);
  const client = await readFile(resolve(root, 'client.js'), 'utf8');
  assert.equal(client, buildClientSource(...Object.values(await readBuildInputs())));
  assert.match(client, /id: 'dsh-ascii-shark-ocean'/);
  assert.doesNotMatch(client, /'dsh-ascii-sharks'|__DSH_ASCII_SHARKS_INSTANCE__|__DSH_ASCII_SHARKS_PLUGIN__|__AGY_RESYNC_SHARKS__/);
});

test('normalizeConfig defaults, clamps and validates every setting', () => {
  const { normalizeConfig } = loadInternals();
  assert.deepEqual(JSON.parse(JSON.stringify(normalizeConfig({}))), {
    sharkCount: 5, fishCount: 95, cellWidth: 8, fps: 60,
    opacity: 94, paperOpacity: 84, syncEnabled: false,
    syncRole: 'auto', syncUrl: 'http://127.0.0.1:47621/sync', syncListenPort: 47621,
  });
  const clamped = normalizeConfig({
    sharkCount: 99, fishCount: -5, cellWidth: '12', fps: '15',
    opacity: 101, paperOpacity: 1, syncEnabled: 'yes',
  });
  assert.equal(clamped.sharkCount, 8);
  assert.equal(clamped.fishCount, 0);
  assert.equal(clamped.cellWidth, 12);
  assert.equal(clamped.fps, 15);
  assert.equal(clamped.opacity, 100);
  assert.equal(clamped.paperOpacity, 40);
  assert.equal(clamped.syncEnabled, false);
  assert.equal(clamped.syncRole, 'auto');
  assert.equal(normalizeConfig({ fps: 31, sharkCount: 3.6 }).fps, 60);
  assert.equal(normalizeConfig({ sharkCount: 3.6 }).sharkCount, 4);
});

test('sync switch and role migrate from v1.1 and v1.2 without losing a custom role', () => {
  const { normalizeSyncPreferences } = loadInternals();
  const defaults = normalizeSyncPreferences({});
  assert.equal(defaults.syncEnabled, false);
  assert.equal(defaults.syncRole, 'auto');
  assert.equal(normalizeSyncPreferences({ syncEnabled: true }).syncRole, 'auto');
  const legacyServer = normalizeSyncPreferences({ syncMode: 'server', syncListenPort: 5000 });
  assert.equal(legacyServer.syncEnabled, true);
  assert.equal(legacyServer.syncRole, 'server');
  assert.equal(legacyServer.syncListenPort, 5000);
  assert.equal(normalizeSyncPreferences({ syncMode: 'bogus' }).syncEnabled, false);
  const offButRemembered = normalizeSyncPreferences({
    syncEnabled: false, syncRole: 'client', syncMode: 'off', syncUrl: 'http://127.0.0.1:5001/sync',
  });
  assert.equal(offButRemembered.syncEnabled, false);
  assert.equal(offButRemembered.syncRole, 'client');
  assert.equal(offButRemembered.syncUrl, 'http://127.0.0.1:5001/sync');
  const legacyClient = normalizeSyncPreferences({ syncEnabled: false, syncMode: 'client', syncRole: 'auto' });
  assert.equal(legacyClient.syncEnabled, true);
  assert.equal(legacyClient.syncRole, 'client');
});

test('sync URL and role validation only accepts loopback endpoints', () => {
  const { normalizeSyncUrl, validateSyncSettings, normalizeSyncPort } = loadInternals();
  assert.equal(normalizeSyncUrl('http://127.0.0.1:47621/sync'), 'http://127.0.0.1:47621/sync');
  assert.equal(normalizeSyncUrl(' http://localhost:5000/sync/ '), 'http://localhost:5000/sync');
  assert.equal(normalizeSyncUrl('http://[::1]:5000/sync'), 'http://[::1]:5000/sync');
  assert.equal(normalizeSyncUrl('http://127.0.0.2:5000/sync'), 'http://127.0.0.2:5000/sync');
  for (const invalid of [
    '', 'not a url', 'https://127.0.0.1:47621/sync', 'http://example.com/sync',
    'http://127.0.0.1.evil.example/sync', 'http://user:pass@127.0.0.1:47621/sync',
    'http://127.0.0.1:47621/other', 'http://127.0.0.1:47621/sync?token=x',
    'http://127.0.0.1:47621/sync#part',
  ]) assert.equal(normalizeSyncUrl(invalid), null, invalid);
  assert.equal(validateSyncSettings({ syncEnabled: true, syncRole: 'client', syncUrl: 'http://remote/sync' }), 'invalidUrl');
  assert.equal(validateSyncSettings({ syncEnabled: true, syncRole: 'server', syncListenPort: 80 }), 'invalidPort');
  assert.equal(validateSyncSettings({ syncEnabled: true, syncRole: 'server', syncListenPort: 47622 }), null);
  assert.equal(validateSyncSettings({ syncEnabled: false, syncRole: 'auto' }), null);
  assert.equal(normalizeSyncPort(''), 47621);
  assert.equal(normalizeSyncPort('40000'), 40000);
  assert.equal(normalizeSyncPort(10), 1024);
  assert.equal(normalizeSyncPort(99999), 65535);
});

test('sync status view derives a concise live status from the runtime store', () => {
  const { syncStatusView } = loadInternals();
  const off = { syncEnabled: false, syncRole: 'auto', syncListenPort: 47621 };
  const on = { ...off, syncEnabled: true };
  assert.equal(syncStatusView({ state: 'connected', count: 2 }, off).kind, 'off');
  assert.equal(syncStatusView({ state: 'idle' }, on).labelKey, 'syncStateConnecting');
  const connected = syncStatusView({ state: 'connected', count: 2 }, on);
  assert.equal(connected.kind, 'connected');
  assert.equal(connected.labelKey, 'syncStateConnected');
  assert.equal(connected.count, 2);
  assert.equal(syncStatusView({ state: 'connected', count: 1 }, on).count, null);
  const serverDown = syncStatusView(
    { state: 'disconnected', reason: 'port-conflict' },
    { ...on, syncRole: 'server', syncListenPort: 47777 },
  );
  assert.equal(serverDown.kind, 'error');
  assert.equal(serverDown.detailKey, 'syncErrorPort');
  assert.equal(serverDown.detailPort, 47777);
  const autoDown = syncStatusView(
    { state: 'disconnected', reason: 'unavailable' },
    on,
  );
  assert.equal(autoDown.detailKey, 'syncErrorUnavailable');
});

test('generated host styles are namespaced and include the pinned host-shell selectors', () => {
  const { buildStyles } = loadInternals();
  const config = {
    sharkCount: 5, fishCount: 95, cellWidth: 8, fps: 60,
    opacity: 50, paperOpacity: 75, syncEnabled: false,
  };
  const light = buildStyles(true, config);
  const dark = buildStyles(false, config);
  assert.match(light, /rgba\(255, 255, 255, 0\.75\)/);
  assert.match(dark, /rgba\(22, 22, 26, 0\.75\)/);
  assert.match(light, /opacity: 0\.50 !important/);
  assert.match(light, /#dsh-ascii-shark-ocean-plugin-canvas/);
  assert.match(light, /-webkit-app-region: initial !important/);
  assert.equal(
    (light.match(/#dsh-ascii-shark-ocean-plugin-canvas \{[\s\S]*?\}/) || [''])[0]
      .includes('-webkit-app-region: initial !important'),
    true,
  );
  assert.match(light, /data-shell-overlay/);
  assert.match(light, /data-shell-bottom/);
  assert.match(light, /data-conversation-content/);
  assert.match(light, /Div:has|div:has/);
  assert.match(light, /_scrollBody/);
  assert.match(light, /JZLxKW_card/);
});

test('sync session is single-flight, bounded and cancellable', () => {
  assert.match(template, /const SYNC_TIMEOUT_MS = /);
  assert.match(template, /new AbortController\(\)/);
  assert.match(template, /controller\.abort\(\)/);
  assert.match(template, /removeEventListener\('visibilitychange'/);
  assert.match(template, /setTimeout\(poll, delay\)/);
  assert.doesNotMatch(template, /setInterval\(poll/);
  assert.match(template, /SYNC_BACKOFF_MAX_MS/);
  assert.match(template, /requireOwnServer/);
  assert.match(template, /SERVICE_ID|SYNC_SERVER_ID/);
  assert.match(template, /syncHealthUrlForPort/);
  assert.match(template, /normalizeSyncUrl/);
});

test('plugin index names this package version against an immutable Git commit', async () => {
  const index = JSON.parse(await readFile(resolve(root, 'index.json'), 'utf8'));
  assert.equal(index.format, 1);
  assert.ok(index.title && index.title.en && index.title.zh);
  const plugin = index.plugins.find((item) => item.name === manifest.name);
  assert.ok(plugin, 'index does not list the package');
  assert.equal(plugin.repository.url, 'https://github.com/DNXB-GO/dsh-ascii-shark-ocean');
  const version = plugin.versions.find((item) => item.version === manifest.version);
  assert.ok(version, 'index does not list this version');
  assert.equal(version.source.type, 'git');
  assert.equal(version.source.url, 'https://github.com/DNXB-GO/dsh-ascii-shark-ocean');
  assert.match(version.source.commit, /^[0-9a-f]{40}$/);
  assert.equal(version.engines.dsh, manifest.engines.dsh);
  assert.match(plugin.icon, /^data:image\/png;base64,/);
});

test('donation image is copied into the package and shown in both READMEs', async () => {
  const image = await readFile(resolve(root, 'docs/donate-wechat.jpg'));
  assert.equal(image.length, 24387);
  assert.equal(image[0], 0xff);
  assert.equal(image[1], 0xd8);
  for (const file of ['README.md', 'README.en.md']) {
    const text = await readFile(resolve(root, file), 'utf8');
    assert.match(text, /!\[[^\]]+\]\(docs\/donate-wechat\.jpg\)/);
  }
  assert.ok(manifest.files.includes('docs'));
});

test('plugin logo is the same PNG used by the SiYuan ASCII Sharks plugin', async () => {
  const icon = await readFile(resolve(root, 'icon.png'));
  assert.equal(icon.length, 22075);
  assert.deepEqual([...icon.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(icon.readUInt32BE(16), 160);
  assert.equal(icon.readUInt32BE(20), 160);
});

test('READMEs lead with the shared animated engine preview and describe SiYuan interop', async () => {
  const preview = await readFile(resolve(root, 'docs/preview-multiscreen.webp'));
  assert.equal(preview.length, 515336);
  assert.equal(createHash('sha256').update(preview).digest('hex'),
    '96226d2b870df7aef37bfeaf2e346ade2f669adf4c8aab8f624e3a6c6a276ea2');
  assert.equal(preview.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(preview.subarray(8, 12).toString('ascii'), 'WEBP');
  for (const file of ['README.md', 'README.en.md']) {
    const text = await readFile(resolve(root, file), 'utf8');
    assert.match(text, /!\[[^\]]+\]\(docs\/preview-multiscreen\.webp\)/);
    assert.ok(text.indexOf('docs/preview-multiscreen.webp') < text.indexOf('## Requirements')
      || text.indexOf('docs/preview-multiscreen.webp') < text.indexOf('## 环境与兼容性'));
    assert.ok(text.includes('https://github.com/DNXB-GO/siyuan-ascii-sharks'));
    assert.match(text, /appName: dsh/);
    assert.match(text, /appName: siyuan/);
    assert.doesNotMatch(text, /hardcodes `47621`|写死为 `47621`/);
  }
});
