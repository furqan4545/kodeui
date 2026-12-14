#!/usr/bin/env node
/*
 * kodeui: give Claude the KodeUI design components.
 *
 *   npx kodeui@latest                   install the KodeUI skill for Claude Code (all your projects)
 *   npx kodeui@latest --project         install it in this project only (.claude/skills, commit it for your team)
 *   npx kodeui@latest add <names...>    copy components into this project yourself, without Claude
 *   npx kodeui@latest list              list the components
 *   npx kodeui@latest uninstall         remove the skill (add --project for this project's copy)
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(here, '..', 'skill', 'kodeui');
const VERSION = JSON.parse(readFileSync(resolve(here, '..', 'package.json'), 'utf8')).version;
const tty = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code) => (s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : String(s));
const green = c('32'), dim = c('2'), bold = c('1'), cyan = c('36');

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const cmd = args.find((a) => !a.startsWith('-')) ?? 'install';

function skillsDir() {
  const i = args.indexOf('--dir');
  if (i >= 0 && args[i + 1]) return resolve(args[i + 1]);
  return flag('--project') ? resolve(process.cwd(), '.claude', 'skills') : join(homedir(), '.claude', 'skills');
}
const pretty = (p) => p.replace(homedir(), '~');

function install() {
  if (!existsSync(join(SKILL, 'SKILL.md'))) { console.error('kodeui: the skill files are missing from this package.'); process.exit(1); }
  const dir = skillsDir();
  const target = join(dir, 'kodeui');
  const had = existsSync(join(target, 'SKILL.md'));
  // replace an older copy completely (only ever the kodeui folder inside a skills folder)
  if (basename(target) === 'kodeui' && basename(dir) === 'skills' && existsSync(target)) rmSync(target, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  cpSync(SKILL, target, { recursive: true });
  writeFileSync(join(target, '.kodeui-version'), VERSION + '\n');
  const components = readdirSync(join(target, 'components')).filter((f) => !f.startsWith('.')).length;

  console.log(`\n${green('✓')} ${bold(`KodeUI skill ${had ? 'updated' : 'installed'}`)} ${dim(`v${VERSION}`)}`);
  console.log(`  ${pretty(target)} ${dim(`(${components} components)`)}\n`);
  console.log(`${bold('Now ask Claude.')} Open Claude Code in your React project and say what you want, e.g.`);
  console.log(cyan('  "Add the KodeUI glow card to my sidebar, linking to /pricing"'));
  console.log(cyan('  "Swap my chat box for the KodeUI voice input"'));
  console.log(cyan('  "Put the KodeUI bloom wall behind my hero, triggered by the New pill"'));
  console.log(dim('  Claude Code already open? Start a new session so it sees the skill.\n'));
  if (flag('--project')) console.log(dim('  Installed for this project only: commit .claude/skills/kodeui so your team gets it too.\n'));
  console.log(dim('Claude.ai or the Claude app chat: download https://kodeui.com/kodeui.skill and upload it in'));
  console.log(dim('Settings → Capabilities → Skills.'));
  console.log(dim('Without Claude: npx kodeui@latest add glow-card\n'));
}

function uninstall() {
  const target = join(skillsDir(), 'kodeui');
  if (!existsSync(target)) { console.log(`Nothing to remove at ${pretty(target)}.`); return; }
  rmSync(target, { recursive: true, force: true });
  console.log(`${green('✓')} Removed ${pretty(target)}.`);
}

function runAdd(rest) {
  const r = spawnSync(process.execPath, [join(SKILL, 'scripts', 'add.mjs'), ...rest], { stdio: 'inherit', cwd: process.cwd() });
  process.exit(r.status ?? 1);
}

function help() {
  console.log(`${bold('kodeui')} ${dim(`v${VERSION}`)}: design components Claude can install (kodeui.com)

  npx kodeui@latest                  Install the KodeUI skill for Claude Code (all projects)
  npx kodeui@latest --project        Install it in this project only (.claude/skills/kodeui)
  npx kodeui@latest add <names...>   Copy components into this project yourself
  npx kodeui@latest list             List the 12 components
  npx kodeui@latest uninstall        Remove the skill (--project for this project's copy)
`);
}

if (flag('-v') || flag('--version')) console.log(VERSION);
else if (flag('-h') || flag('--help') || cmd === 'help') help();
else if (cmd === 'install' || cmd === 'init') install();
else if (cmd === 'uninstall' || cmd === 'remove') uninstall();
else if (cmd === 'add') runAdd(args.slice(args.indexOf('add') + 1));
else if (cmd === 'list') runAdd(['list']);
else { console.error(`Unknown command "${cmd}".\n`); help(); process.exit(1); }
