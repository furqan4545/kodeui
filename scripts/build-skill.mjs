// Builds everything that ships KodeUI to Claude, from the components the showcase runs:
//   skill/kodeui/components + assets/tokens.css   the skill's source folder
//   cli/skill/kodeui                              the copy inside the npm package (npx kodeui)
//   public/kodeui.skill                           the zip for Claude.ai / the Claude app (kodeui.com/kodeui.skill)
// Run: npm run skill
import { cpSync, rmSync, mkdirSync, readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skill = join(root, 'skill', 'kodeui');
const from = join(root, 'src', 'components', 'kodeui');
const to = join(skill, 'components');
const junk = (p) => /\.DS_Store$|\s\d+(\.\w+)?$/.test(p);

// Claude refuses a skill whose description is longer than this
const description = /^description: (.*)$/m.exec(readFileSync(join(skill, 'SKILL.md'), 'utf8'))?.[1] ?? '';
if (!description || description.length > 1024) {
  console.error(`skill/kodeui/SKILL.md: the description is ${description.length} characters, the limit is 1024`);
  process.exit(1);
}

// 1. components + tokens into the skill
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
let files = 0;
const count = (d) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? count(join(d, f)) : files++));
for (const name of readdirSync(from)) {
  const src = join(from, name);
  if (!statSync(src).isDirectory()) continue;
  cpSync(src, join(to, name), { recursive: true, filter: (p) => !junk(p) });
}
count(to);
cpSync(join(root, 'src', 'brand', 'tokens.css'), join(skill, 'assets', 'tokens.css'));

// 2. the skill (without its tests) into the npm package
const shipped = (p) => !junk(p) && !p.includes(`${join(skill, 'evals')}`);
const cliSkill = join(root, 'cli', 'skill', 'kodeui');
rmSync(cliSkill, { recursive: true, force: true });
mkdirSync(dirname(cliSkill), { recursive: true });
cpSync(skill, cliSkill, { recursive: true, filter: shipped });

// 3. the zip for Claude.ai: a folder named kodeui at the root
const zip = join(root, 'public', 'kodeui.skill');
if (existsSync(zip)) rmSync(zip);
execFileSync('zip', ['-qrX', zip, 'kodeui', '-x', 'kodeui/evals/*', '*.DS_Store'], { cwd: join(root, 'skill') });

console.log(`skill/kodeui: ${readdirSync(to).length} component folders, ${files} files`);
console.log('cli/skill/kodeui: copied for npx kodeui');
console.log(`public/kodeui.skill: ${Math.round(statSync(zip).size / 1024)} KB`);
