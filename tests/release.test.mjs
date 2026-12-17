import assert from 'node:assert/strict';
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
  };
  const instrumented = template.replace(
    "return { inject: ['slots', 'theme', 'configForms', 'locale'], apply };",
    "return { __test: { normalizeConfig, buildStyles }, inject: ['slots', 'theme', 'configForms', 'locale'], apply };",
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
  assert.equal(manifest.engines.dsh, '0.3.0-rc.3');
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
  assert.equal(normalizeConfig({ fps: 31, sharkCount: 3.6 }).fps, 60);
  assert.equal(normalizeConfig({ sharkCount: 3.6 }).sharkCount, 4);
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
  for (const file of ['README.md', 'README.en.md']) {
    const text = await readFile(resolve(root, file), 'utf8');
    assert.match(text, /!\[icon\]\(icon\.png\)/);
  }
});
