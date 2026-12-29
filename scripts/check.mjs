import { access, readFile, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildClientSource, readBuildInputs } from './build.mjs';
import {
  SYNC_DEFAULT_PORT,
  SYNC_DEFAULT_URL,
  SYNC_HEALTH_PATH,
  SYNC_SERVER_ID,
} from '../src/sync-constants.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const expectedName = 'dsh-ascii-shark-ocean';
// Both 0.3.x and 0.4.x are supported. rc.3, rc.4 and 0.4.0-rc.1 are verified;
// the union also accepts later prereleases/patches in those lines, not 0.5.
const supportedDsh = '^0.3.0-rc.3 || ^0.4.0-rc.1';
const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));

const fail = (message) => { throw new Error(message); };

const required = [
  'index.js', 'client.js', 'cordis.patch.yml', 'icon.png', 'README.md',
  'README.en.md', 'CHANGELOG.md', 'LICENSE', 'LICENSE.ascii-sharks', 'NOTICE.md',
  'locale/en.json', 'locale/zh.json', 'index.json',
  'docs/donate-wechat.jpg', 'docs/preview-multiscreen.webp',
];
for (const file of required) await access(resolve(root, file));

if (manifest.name !== expectedName) fail(`unexpected package name: ${manifest.name}`);
if (manifest.private === true) fail('package.json must not be private before publishing');
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(manifest.version)) fail('invalid package version');
if (manifest.engines?.dsh !== supportedDsh) fail(`unexpected engines.dsh: ${manifest.engines?.dsh}`);
if (!manifest.repository?.url?.includes('github.com/DNXB-GO/dsh-ascii-shark-ocean')) {
  fail('repository metadata does not name the DNXB-GO project');
}
if (!manifest.files?.includes('client.js') || !manifest.files?.includes('icon.png')
  || !manifest.files?.includes('LICENSE.ascii-sharks') || !manifest.files?.includes('index.json')) {
  fail('package files allowlist is missing a publishable resource');
}

const { engineSource, template } = await readBuildInputs();
const client = await readFile(resolve(root, 'client.js'), 'utf8');
if (buildClientSource(engineSource, template) !== client) {
  fail('client.js is out of date; run npm run build');
}

for (const needle of [
  "window.__ModuleLoader__.load({",
  `id: '${expectedName}'`,
  'const __sharksEngine = ',
  "ctx.slots.inject('shell.overlay'",
  "ctx.slots.inject('settings.section'",
  'useDocumentPortal',
  'new api.OceanEngine',
  'engine.destroy()',
  'configForm.mutate(ops, snapshot.revision)',
  'startSyncSession(engine, {',
  'SYNC_TIMEOUT_MS',
  'syncUrlForPort',
  'normalizeSyncUrl',
  'syncHealthUrlForPort',
  'SYNC_SERVER_ID',
  'SyncSettingsCard',
  'publishSyncRuntime',
  'syncStatusView',
  'SHARK_POOL',
]) {
  if (!client.includes(needle)) fail(`client.js is missing ${needle}`);
}
if (client.includes('/*__ASCII_SHARKS_ENGINE__*/')) fail('unreplaced template marker');
if (client.includes("'dsh-ascii-sharks'")) fail('old package identity leaked into client.js');
for (const legacy of ['__DSH_ASCII_SHARKS_INSTANCE__', '__DSH_ASCII_SHARKS_PLUGIN__', '__AGY_RESYNC_SHARKS__']) {
  if (client.includes(legacy)) fail(`legacy global takeover remains: ${legacy}`);
}
if (!template.includes('data-shell-overlay') || !template.includes('[data-shell-bottom]')) {
  fail('stable DSH shell markers are not used by the style layer');
}
for (const literal of [
  `const SYNC_DEFAULT_URL = '${SYNC_DEFAULT_URL}'`,
  `const SYNC_DEFAULT_PORT = ${SYNC_DEFAULT_PORT}`,
  `const SYNC_SERVER_ID = '${SYNC_SERVER_ID}'`,
  `const SYNC_HEALTH_PATH = '${SYNC_HEALTH_PATH}'`,
]) {
  if (!template.includes(literal)) fail(`client sync constant drifted from Host: ${literal}`);
}

if (!manifest.dsh?.client?.inject?.includes('@deepseek-ai/dsh-client-ui-settings')) {
  fail('client activation does not wait for ui-settings');
}
const host = await readFile(resolve(root, 'index.js'), 'utf8');
if (!host.includes(`export const name = '${expectedName}'`)) fail('Host plugin name is stale');
const fields = [
  'sharkCount', 'fishCount', 'cellWidth', 'fps', 'opacity', 'paperOpacity',
  'syncEnabled', 'syncRole', 'syncMode', 'syncUrl', 'syncListenPort',
];
for (const field of fields) {
  if (!host.includes(`${field}: Schema.`)) fail(`Config.${field} is missing`);
}
if ((host.match(/\.volatile\(\)/g) || []).length !== fields.length) {
  fail('every Config field must be volatile for the settings form');
}
for (const module of [
  'sync-coordinator.js', 'sync-server.js', 'sync-service.js',
  'sync-constants.js', 'sync-settings.js',
]) {
  await access(resolve(root, 'src', module));
}
if (!host.includes('createHostSyncService')) fail('Host does not mount the local sync service');

for (const locale of ['en', 'zh']) {
  const content = JSON.parse(await readFile(resolve(root, `locale/${locale}.json`), 'utf8'));
  if (!content.meta?.title || !content.meta?.description) {
    fail(`locale/${locale}.json is missing display metadata`);
  }
}

const icon = await readFile(resolve(root, 'icon.png'));
if (icon[0] !== 0x89 || icon[1] !== 0x50 || icon[2] !== 0x4e || icon[3] !== 0x47
  || icon.readUInt32BE(16) !== 160 || icon.readUInt32BE(20) !== 160
  || (await stat(resolve(root, 'icon.png'))).size > 256 * 1024) {
  fail('icon.png is not the expected valid-sized PNG resource');
}

for (const readme of ['README.md', 'README.en.md']) {
  const text = await readFile(resolve(root, readme), 'utf8');
  if (!text.includes('docs/donate-wechat.jpg') || !text.includes('![')) {
    fail(`${readme} does not show the donation image as Markdown`);
  }
  if (!text.includes('docs/preview-multiscreen.webp')
    || !text.includes('https://github.com/DNXB-GO/siyuan-ascii-sharks')) {
    fail(`${readme} is missing the engine preview or SiYuan project link`);
  }
  if (/hardcodes `47621`|写死为 `47621`/.test(text)) {
    fail(`${readme} still claims SiYuan has a hardcoded sync address`);
  }
}

console.log(`${expectedName} package checks passed (version ${manifest.version}, DSH ${supportedDsh})`);
