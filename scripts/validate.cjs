const { readFileSync, readdirSync, statSync } = require('node:fs');
const { dirname, isAbsolute, relative, resolve, sep } = require('node:path');
const { parseProjectFile } = require('@wavegrid/settings');

const root = resolve(__dirname, '..');
const readJson = file => JSON.parse(readFileSync(file, 'utf8'));

function* projectFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = resolve(dir, entry.name);
    if (entry.isDirectory() && !['.git', 'node_modules'].includes(entry.name)) {
      yield* projectFiles(path);
    } else if (entry.isFile() && entry.name.endsWith('.wavegrid')) {
      yield path;
    }
  }
}

function entryFile(dir, entry) {
  if (typeof entry !== 'string' || !entry || isAbsolute(entry)) {
    throw new Error('Expected a relative plugin entry path');
  }
  const file = resolve(dir, entry);
  const path = relative(dir, file);
  if (path === '..' || path.startsWith(`..${sep}`) || isAbsolute(path)) {
    throw new Error(`Plugin entry is outside its directory: ${entry}`);
  }
  if (!statSync(file, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`Missing plugin file: ${relative(root, file)}`);
  }
  return file;
}

function validatePlugin(dir) {
  const manifest = readPluginEntry(dir, 'plugin.json');
  if (manifest.pattern !== undefined) entryFile(dir, manifest.pattern);
  if (manifest.tabs !== undefined && !Array.isArray(manifest.tabs)) {
    throw new Error(`Plugin tabs must be an array: ${relative(root, dir)}`);
  }
  for (const entry of manifest.tabs ?? []) {
    const tab = readPluginEntry(dir, entry);
    if (tab.pattern !== undefined) entryFile(dir, tab.pattern);
    if (tab.view !== undefined) entryFile(dir, tab.view);
  }
}

function readPluginEntry(dir, entry) {
  const file = entryFile(dir, entry);
  const data = readJson(file);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(`Expected a JSON object: ${relative(root, file)}`);
  }
  return data;
}

const files = [...projectFiles(root)];
if (files.length === 0) throw new Error('No .wavegrid files found');
const plugins = new Set();
for (const file of files) {
  try {
    const project = parseProjectFile(readJson(file));
    for (const ref of project.plugins ?? []) {
      const dir = resolve(dirname(file), ref.path);
      if (!plugins.has(dir)) validatePlugin(dir);
      plugins.add(dir);
    }
  } catch (error) {
    throw new Error(`${relative(root, file)}: ${error.message}`, { cause: error });
  }
}
console.log(`Validated ${files.length} .wavegrid files and ${plugins.size} referenced plugins.`);
