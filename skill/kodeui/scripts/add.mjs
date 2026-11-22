#!/usr/bin/env node
/*
 * Copy KodeUI components into a React project.
 *
 *   node add.mjs list
 *   node add.mjs <component...> [--root <project>] [--dir <folder>] [--tokens] [--force] [--dry-run] [--client | --no-client]
 *
 * <component> is a folder name (glow-card), an export (GlowCard), an alias (card) or "all".
 * It copies each folder plus the folders it needs, never overwrites a file unless --force,
 * marks the files that use React hooks with 'use client' in a Next.js project, and prints
 * the npm packages to install and the import lines to use. No dependencies; Node 18+.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(here, '..');
const SOURCE = join(SKILL, 'components');
const manifest = JSON.parse(readFileSync(join(here, 'manifest.json'), 'utf8')).components;

// ------------------------------------------------------------------ arguments
const argv = process.argv.slice(2);
const flags = new Set();
const opts = {};
const names = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--root' || a === '--dir') opts[a.slice(2)] = argv[++i];
  else if (a.startsWith('--')) flags.add(a.slice(2));
  else names.push(a);
}

if (!names.length || names[0] === 'list' || flags.has('help')) {
  console.log('KodeUI components (node add.mjs <name...>):\n');
  for (const [id, c] of Object.entries(manifest)) {
    const extra = [c.requires.length ? `needs ${c.requires.join(', ')}` : '', c.npm.length ? `npm ${c.npm.join(', ')}` : ''].filter(Boolean).join('; ');
    console.log(`  ${id.padEnd(20)} ${c.name.padEnd(18)} ${c.summary}${extra ? `  [${extra}]` : ''}`);
  }
  process.exit(names.length || flags.has('help') ? 0 : 1);
}

// ------------------------------------------------------------------ resolve names
const norm = (s) => s.toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '');
const lookup = new Map();
for (const [id, c] of Object.entries(manifest)) {
  [id, c.name, ...c.exports, ...(c.aliases || [])].forEach((n) => lookup.set(norm(n), id));
}
const wanted = new Set();
const unknown = [];
for (const n of names) {
  if (norm(n) === 'all') { Object.keys(manifest).forEach((id) => wanted.add(id)); continue; }
  const id = lookup.get(norm(n));
  id ? wanted.add(id) : unknown.push(n);
}
if (unknown.length) {
  console.error(`Unknown component: ${unknown.join(', ')}. Run "node add.mjs list" to see the names.`);
  process.exit(1);
}
const order = [];
const visit = (id) => { if (order.includes(id)) return; manifest[id].requires.forEach(visit); order.push(id); };
[...wanted].forEach(visit);

// ------------------------------------------------------------------ the project
function findRoot(start) {
  let d = resolve(start);
  for (;;) {
    if (existsSync(join(d, 'package.json'))) return d;
    const up = dirname(d);
    if (up === d) return null;
    d = up;
  }
}
const root = opts.root ? resolve(opts.root) : findRoot(process.cwd());
if (!root || !existsSync(join(root, 'package.json'))) {
  console.error('No package.json found. Run this inside the React project, or pass --root <project folder>.');
  process.exit(1);
}
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}), ...(pkg.peerDependencies || {}) };
const has = (p) => existsSync(join(root, p));
const isNext = 'next' in deps;
const usesTs = 'typescript' in deps || has('tsconfig.json');
const appRouter = has('app') || has('src/app');
const pagesRouter = !appRouter && (['pages/_app.tsx', 'pages/_app.jsx', 'pages/_app.js', 'src/pages/_app.tsx', 'src/pages/_app.jsx', 'src/pages/_app.js'].some(has) || has('pages') || has('src/pages'));
const markClient = flags.has('client') || (isNext && !flags.has('no-client'));

let dir = opts.dir;
if (!dir) {
  if (has('src/components')) dir = 'src/components/kodeui';
  else if (has('components')) dir = 'components/kodeui';
  else if (has('src')) dir = 'src/components/kodeui';
  else dir = 'components/kodeui';
}
const target = resolve(root, dir);
const dry = flags.has('dry-run');
const force = flags.has('force');

// ------------------------------------------------------------------ copy
const HOOKS = /\buse(State|Effect|LayoutEffect|Ref|Callback|Memo|Id|ImperativeHandle|Reducer|Context|SyncExternalStore|Transition|DeferredValue)\b|\buse[A-Z]\w*\(/;
const written = [], skipped = [], marked = [];
function copyDir(from, to) {
  for (const f of readdirSync(from)) {
    if (f === '.DS_Store') continue;
    const a = join(from, f), b = join(to, f);
    if (statSync(a).isDirectory()) { copyDir(a, b); continue; }
    let text = readFileSync(a, 'utf8');
    if (markClient && /\.(tsx|ts|jsx|js)$/.test(f) && !/^index\./.test(f) && /from ['"]react['"]/.test(text) && HOOKS.test(text) && !/^['"]use client['"]/.test(text)) {
      text = `'use client';\n\n${text}`;
      marked.push(relative(root, b));
    }
    if (existsSync(b) && !force) {
      if (readFileSync(b, 'utf8') !== text) skipped.push(relative(root, b));
      continue;
    }
    if (!dry) { mkdirSync(dirname(b), { recursive: true }); writeFileSync(b, text); }
    written.push(relative(root, b));
  }
}
for (const id of order) copyDir(join(SOURCE, id), join(target, id));
if (flags.has('tokens')) {
  const b = join(target, 'tokens.css');
  if (existsSync(b) && !force) skipped.push(relative(root, b));
  else { if (!dry) { mkdirSync(target, { recursive: true }); writeFileSync(b, readFileSync(join(SKILL, 'assets', 'tokens.css'))); } written.push(relative(root, b)); }
}

// ------------------------------------------------------------------ report
const npm = [...new Set(order.flatMap((id) => manifest[id].npm))]
  .filter((spec) => !(spec.replace(/@[^@/]*$/, '') in deps));
const pm = has('pnpm-lock.yaml') ? 'pnpm add' : has('yarn.lock') ? 'yarn add' : has('bun.lockb') || has('bun.lock') ? 'bun add' : 'npm install';
// the import path: through the project's alias (tsconfig / jsconfig "paths") when one covers
// the folder, else relative to the source folder
function readJsonc(p) {
  // drop // and /* */ comments outside strings, then trailing commas
  try {
    const src = readFileSync(p, 'utf8');
    let out = '', i = 0, str = false;
    while (i < src.length) {
      const c = src[i], n = src[i + 1];
      if (str) { out += c; if (c === '\\') { out += n ?? ''; i += 2; continue; } if (c === '"') str = false; i++; continue; }
      if (c === '"') { str = true; out += c; i++; continue; }
      if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && n === '*') { i = src.indexOf('*/', i + 2); i = i < 0 ? src.length : i + 2; continue; }
      out += c; i++;
    }
    return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1'));
  } catch { return null; }
}
const toPosix = (p) => p.split(sep).join('/');
const alias = (() => {
  for (const f of ['tsconfig.json', 'tsconfig.app.json', 'jsconfig.json']) {
    const cfg = has(f) ? readJsonc(join(root, f)) : null;
    const co = cfg && cfg.compilerOptions;
    if (!co || !co.paths) continue;
    for (const [key, vals] of Object.entries(co.paths)) {
      if (!key.endsWith('/*') || !Array.isArray(vals) || !vals.length) continue;
      const base = resolve(root, co.baseUrl || '.', String(vals[0]).replace(/\/?\*$/, ''));
      const rel = relative(base, target);
      if (!rel.startsWith('..') && !rel.startsWith(sep)) return { key: key.slice(0, -2), base, file: f };
    }
  }
  return null;
})();
const srcDir = has('src') ? join(root, 'src') : root;
const importPath = (id) => {
  const folder = join(target, id);
  if (alias) return `${alias.key}/${toPosix(relative(alias.base, folder))}`;
  const rel = toPosix(relative(srcDir, folder));
  return rel.startsWith('.') ? rel : `./${rel}`;
};

const out = [];
out.push(`${dry ? '[dry run] ' : ''}KodeUI → ${relative(process.cwd(), target) || '.'}`);
out.push(`Project: ${pkg.name || root}${isNext ? `, Next.js (${appRouter ? 'app router' : pagesRouter ? 'pages router' : 'router unknown'})` : ''}${usesTs ? ', TypeScript' : ', JavaScript'}`);
out.push(`Components: ${order.map((id) => (wanted.has(id) ? id : `${id} (needed by another)`)).join(', ')}`);
out.push(`Files written: ${written.length}${skipped.length ? `, kept ${skipped.length} existing files that differ (use --force to replace): ${skipped.join(', ')}` : ''}`);
if (marked.length) out.push(`Marked 'use client': ${marked.length} files`);
out.push(npm.length ? `Install: ${pm} ${npm.join(' ')}` : 'No npm packages needed.');
out.push(alias
  ? `Imports (through the "${alias.key}/*" alias in ${alias.file}):`
  : `Imports (no import alias found, so relative to ${srcDir === root ? 'the project root' : 'src/'}; add ../ for files deeper down):`);
for (const id of order.filter((x) => wanted.has(x))) out.push(`  import { ${manifest[id].exports.join(', ')} } from '${importPath(id)}';`);

const warn = [];
const reactMajor = parseInt(String(deps.react || '').replace(/[^\d.]/g, ''), 10);
if (!deps.react) warn.push('react is not in package.json: KodeUI needs React 18 or newer.');
else if (reactMajor && reactMajor < 18) warn.push(`React ${deps.react} found: KodeUI needs React 18 or newer.`);
if (isNext && pagesRouter) warn.push('Next.js pages router: global CSS may only be imported from pages/_app. Move each component\'s "import \'./x.css\'" line into pages/_app (see references/frameworks.md).');
if (isNext && !usesTs) warn.push('Next.js needs TypeScript installed to build .tsx files: add typescript, @types/react and @types/node as dev dependencies (see references/frameworks.md).');
if (order.includes('voice-input') || order.includes('use-live-transcript')) warn.push('Voice: the microphone works only on https or localhost. The live transcript uses the browser speech service (Chrome sends audio to Google, Edge to Microsoft); transcribe={false} keeps audio on the device.');
if (warn.length) { out.push('Notes:'); warn.forEach((w) => out.push(`  - ${w}`)); }
console.log(out.join('\n'));
