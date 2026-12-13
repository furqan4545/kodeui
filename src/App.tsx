import { Suspense, lazy, useCallback, useEffect, useMemo, useState, type ComponentType } from 'react';
import { Logo } from './brand/Logo';
import { DEV_ENTRIES, ENTRIES, GROUPS, type DemoModule, type Entry } from './showcase/registry';
import { SpeedContext } from './showcase/speed';
import { INSTALL_COMMAND } from './demos/InstallDemo';
import { GlowCopy } from './showcase/GlowCopy';

// sidebar id -> the name the add command takes
const CLI_NAMES: Record<string, string> = {
  showcase: 'bloom-wall glass-reveal launch-chip blur-in-text voice-input',
  'live-transcript': 'use-live-transcript',
};

const ALL = [...ENTRIES, ...DEV_ENTRIES];

function routeId(): string {
  const raw = location.hash.replace(/^#\/?/, '').split('?')[0];
  return ALL.some((e) => e.id === raw) ? raw : 'showcase';
}

// one lazy component and one module promise per entry, made once
const cache = new Map<string, { Demo: ComponentType; mod: Promise<DemoModule> }>();
function demoFor(entry: Entry) {
  let hit = cache.get(entry.id);
  if (!hit) {
    const mod = entry.load();
    hit = { mod, Demo: lazy(() => mod.then((m) => ({ default: m.default }))) };
    cache.set(entry.id, hit);
  }
  return hit;
}

/** Slow every CSS animation and transition on the page, including ones that start later. */
function usePlaybackRate(rate: number) {
  useEffect(() => {
    const apply = () => document.getAnimations().forEach((a) => { if (a.playbackRate !== rate) a.playbackRate = rate; });
    apply();
    if (rate === 1) return;
    const on = () => apply();
    document.addEventListener('animationstart', on, true);
    document.addEventListener('transitionrun', on, true);
    const timer = window.setInterval(apply, 250);
    return () => {
      document.removeEventListener('animationstart', on, true);
      document.removeEventListener('transitionrun', on, true);
      window.clearInterval(timer);
      document.getAnimations().forEach((a) => { a.playbackRate = 1; });
    };
  }, [rate]);
}

function CodeView({ entry }: { entry: Entry }) {
  const [mod, setMod] = useState<DemoModule | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const copyText = (t: string) => {
    navigator.clipboard?.writeText(t).then(() => { setCopiedText(t); setTimeout(() => setCopiedText(null), 1400); }, () => {});
  };
  useEffect(() => { let live = true; demoFor(entry).mod.then((m) => live && setMod(m)); return () => { live = false; }; }, [entry]);
  if (!mod) return <div className="sc-code-empty">Loading…</div>;
  const copy = () => {
    navigator.clipboard?.writeText(mod.usage).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1400); }, () => {});
  };
  const ask = entry.id === 'showcase'
    ? 'Build me a hero like the KodeUI showcase: bloom wall, launch chip, blur-in headline, voice input and glass'
    : `Add the KodeUI ${entry.name} to my app`;
  const add = `npx kodeui@latest add ${CLI_NAMES[entry.id] ?? entry.id}`;
  return (
    <div className="sc-code">
      <div className="sc-code-head"><span>Install</span></div>
      <div className="sc-code-install">
        <div className="sc-code-row">
          <span className="sc-code-label">Ask Claude</span>
          <code>“{ask}”</code>
          <button type="button" className="sc-btn" onClick={() => copyText(ask)}>{copiedText === ask ? 'Copied' : 'Copy'}</button>
        </div>
        <div className="sc-code-row">
          <span className="sc-code-label">Or yourself</span>
          <code>{add}</code>
          <button type="button" className="sc-btn" onClick={() => copyText(add)}>{copiedText === add ? 'Copied' : 'Copy'}</button>
        </div>
        <p className="sc-note">Claude needs the KodeUI skill once: <code>{INSTALL_COMMAND}</code>. <a href="#/install">How to install</a></p>
      </div>
      <div className="sc-code-head">
        <span>Usage</span>
        <button type="button" className="sc-btn" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
      </div>
      <pre><code>{mod.usage.trim()}</code></pre>
      <div className="sc-code-head"><span>Files to copy into your app</span></div>
      <ul className="sc-files">{mod.files.map((f) => <li key={f}><code>{f}</code></li>)}</ul>
      <p className="sc-note">Needs React 18 or newer. The voice components also need <code>npm install voice-glow</code> (the add command tells you).</p>
    </div>
  );
}

export default function App() {
  const [id, setId] = useState(routeId);
  const [replay, setReplay] = useState(0);
  const [slow, setSlow] = useState(false);
  const [tab, setTab] = useState<'preview' | 'code'>('preview');
  const entry = useMemo(() => ALL.find((e) => e.id === id) ?? ENTRIES.find((e) => e.id === 'showcase')!, [id]);
  const rate = slow ? 0.25 : 1;
  usePlaybackRate(rate);

  useEffect(() => {
    const on = () => { setId(routeId()); setTab('preview'); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const doReplay = useCallback(() => setReplay((n) => n + 1), []);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))) return;
      const key = e.key.toLowerCase();
      if (key !== 'r' && key !== 's') return;
      // A link or button you clicked keeps focus, and the browser shows its focus ring as soon
      // as any key is pressed. These two keys are shortcuts, not navigation, so drop that focus.
      if (el && /^(A|BUTTON)$/.test(el.tagName)) el.blur();
      if (key === 'r') doReplay();
      else setSlow((s) => !s);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [doReplay]);

  useEffect(() => { document.title = `${entry.name} · KodeUI`; }, [entry]);

  // On a phone the links are one sideways row: bring the current page's link to the middle of it.
  useEffect(() => {
    if (!window.matchMedia('(max-width: 760px)').matches) return;
    const nav = document.querySelector<HTMLElement>('.sc-nav');
    const link = nav?.querySelector<HTMLElement>('.sc-link.is-on');
    if (!nav || !link) return;
    const n = nav.getBoundingClientRect(), l = link.getBoundingClientRect();
    nav.scrollTo({ left: nav.scrollLeft + (l.left - n.left) - (n.width - l.width) / 2, behavior: 'smooth' });
  }, [entry]);

  const { Demo } = demoFor(entry);

  return (
    <SpeedContext.Provider value={rate}>
      <div className="sc-app">
        <aside className="sc-side">
          <a className="sc-brand" href="#/showcase">
            <Logo size={28} title="" glow />
            <span>
              <strong>kodeui</strong>
              <small>Design components Claude can install</small>
            </span>
          </a>
          <nav className="sc-nav" aria-label="Components">
            {GROUPS.map((g) => (
              <div className="sc-group" key={g}>
                <div className="sc-group-title">{g}</div>
                {ENTRIES.filter((e) => e.group === g).map((e) => (
                  <a key={e.id} href={`#/${e.id}`} className={'sc-link' + (e.id === entry.id ? ' is-on' : '')}
                    aria-current={e.id === entry.id ? 'page' : undefined}>
                    {e.name}
                  </a>
                ))}
                {g === 'Start' && <a href="/blog" className="sc-link">Blog</a>}
              </div>
            ))}
          </nav>
          <div className="sc-side-foot">
            <GlowCopy text={INSTALL_COMMAND} size="sm" />
            <span>kodeui.com · 11 components, free</span>
          </div>
        </aside>

        <main className="sc-main">
          <header className="sc-head">
            <div className="sc-title">
              <h1>{entry.name}</h1>
              <p>{entry.blurb}</p>
            </div>
            {entry.kind !== 'doc' && <div className="sc-tools">
              <div className="sc-seg" role="tablist" aria-label="View">
                <button type="button" role="tab" aria-selected={tab === 'preview'} className={tab === 'preview' ? 'is-on' : ''} onClick={() => setTab('preview')}>Preview</button>
                <button type="button" role="tab" aria-selected={tab === 'code'} className={tab === 'code' ? 'is-on' : ''} onClick={() => setTab('code')}>Code</button>
              </div>
              <button type="button" className="sc-btn" onClick={doReplay} title="Replay (R)">Replay</button>
              <button type="button" className={'sc-btn' + (slow ? ' is-on' : '')} onClick={() => setSlow((s) => !s)} title="Slow motion (S)" aria-pressed={slow}>0.25×</button>
            </div>}
          </header>
          <section className={'sc-stage' + (entry.kind === 'doc' ? ' is-doc' : '') + (tab === 'code' ? ' is-code' : '')}>
            {tab === 'preview' ? (
              <Suspense fallback={<div className="sc-loading" />}>
                <Demo key={`${entry.id}-${replay}`} />
              </Suspense>
            ) : (
              <CodeView entry={entry} />
            )}
          </section>
        </main>
      </div>
    </SpeedContext.Provider>
  );
}
