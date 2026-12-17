import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const enginePath = resolve(root, 'src/ascii-sharks-engine.js');
const templatePath = resolve(root, 'src/client.template.js');
const outPath = resolve(root, 'client.js');
const marker = '/*__ASCII_SHARKS_ENGINE__*/';

export function buildClientSource(engineSource, template) {
  const start = engineSource.indexOf('(function () {');
  if (start < 0) throw new Error('Engine IIFE was not found');

  let engine = `${engineSource.slice(0, start)}const __sharksEngine = ${engineSource.slice(start)}`;
  const exportPattern = /window\.__AGY_ASCII_SHARKS_ENGINE__\s*=\s*\{\s*OceanEngine,\s*AsciiRenderer,\s*World,\s*HERO_SHARKS\s*\};/;
  if (!exportPattern.test(engine)) throw new Error('Engine export line was not found');
  engine = engine.replace(exportPattern, 'return { OceanEngine, AsciiRenderer, World, HERO_SHARKS };');

  if (!template.includes(marker)) throw new Error('Client template marker was not found');
  const output = template.replace(marker, () => engine);
  if (output.includes(marker)) throw new Error('Client template marker was left in output');
  return output;
}

export async function readBuildInputs() {
  return {
    engineSource: await readFile(enginePath, 'utf8'),
    template: await readFile(templatePath, 'utf8'),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { engineSource, template } = await readBuildInputs();
  const output = buildClientSource(engineSource, template);
  await writeFile(outPath, output, 'utf8');
  console.log(`Built ${outPath} (${Buffer.byteLength(output)} bytes)`);
}
