import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const en = JSON.parse(await readFile(resolve(root, 'locale/en.json'), 'utf8'));
const zh = JSON.parse(await readFile(resolve(root, 'locale/zh.json'), 'utf8'));
const icon = await readFile(resolve(root, 'icon.svg'));
const repository = 'https://github.com/DNXB-GO/dsh-ascii-shark-ocean';
const commit = (process.argv[2] || execFileSync('git', ['rev-parse', 'HEAD'], {
  cwd: root, encoding: 'utf8',
})).trim();
if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error('commit must be a full lowercase Git SHA');

let previous = null;
try {
  previous = JSON.parse(await readFile(resolve(root, 'index.json'), 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const previousPlugin = previous?.plugins?.find((plugin) => plugin.name === manifest.name);
const previousVersions = Array.isArray(previousPlugin?.versions) ? previousPlugin.versions : [];
const sameVersion = previousVersions.find((version) => version.version === manifest.version);
const requestedTimestamp = Number(process.argv[3] || sameVersion?.publishTimestamp || Math.floor(Date.now() / 1000));
if (!Number.isInteger(requestedTimestamp) || requestedTimestamp <= 0) {
  throw new Error('publishTimestamp must be a positive Unix timestamp');
}

const currentVersion = {
  version: manifest.version,
  publishTimestamp: requestedTimestamp,
  source: { type: 'git', url: repository, commit },
  engines: { dsh: manifest.engines.dsh },
};
const plugin = {
  name: manifest.name,
  title: { en: en.meta.title, zh: zh.meta.title },
  description: { en: en.meta.description, zh: zh.meta.description },
  icon: `data:image/svg+xml;base64,${icon.toString('base64')}`,
  author: 'DNXB-GO',
  homepage: manifest.homepage,
  repository: { url: repository },
  versions: [
    currentVersion,
    ...previousVersions.filter((version) => version.version !== manifest.version),
  ],
};
const index = {
  format: 1,
  title: { en: 'DNXB-GO DSH plugins', zh: 'DNXB-GO DSH 插件' },
  description: {
    en: 'Plugins for DeepSeek Harness published by DNXB-GO.',
    zh: 'DNXB-GO 发布的 DeepSeek Harness 插件。',
  },
  plugins: [
    plugin,
    ...(Array.isArray(previous?.plugins)
      ? previous.plugins.filter((entry) => entry.name !== manifest.name) : []),
  ],
};

await writeFile(resolve(root, 'index.json'), `${JSON.stringify(index, null, 2)}\n`, 'utf8');
console.log(`Updated index.json for ${manifest.name}@${manifest.version} at ${commit}`);
