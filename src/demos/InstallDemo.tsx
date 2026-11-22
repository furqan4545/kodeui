/*
 * The Install page: one command gives Claude every KodeUI component.
 */
import { useState } from 'react';
import { BlurInText } from '../components/kodeui/blur-in-text';
import { GlowCard } from '../components/kodeui/glow-card';

export const INSTALL_COMMAND = 'npx kodeui@latest';

const ASKS = [
  'Add the KodeUI glow card to my sidebar, linking to /pricing',
  'Swap my chat box for the KodeUI voice input',
  'Put the KodeUI bloom wall behind my hero, triggered by the New pill',
];

const CSS = `
.sc-install { position: absolute; inset: 0; overflow: auto; }
.sc-install-in { max-width: 860px; margin: 0 auto; padding: 56px 28px 64px; }
.sc-install-eyebrow { color: var(--ku-fern); font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; }
.sc-install h2 { margin: 10px 0 10px; font: 400 40px/1.12 var(--ku-font-display); letter-spacing: -.02em; color: var(--ku-text); }
.sc-install-lede { margin: 0 0 30px; color: var(--ku-text-2); font-size: 16px; max-width: 560px; }
.sc-install-cmd { max-width: 560px; }
.sc-install-cmd .ku-glow-card__body { padding: 0; width: 100%; cursor: default; }
.sc-cmd { display: flex; align-items: center; gap: 14px; padding: 16px 16px 16px 20px; }
.sc-cmd code { flex: 1; font: 500 17px/1.2 ui-monospace, 'SF Mono', Menlo, monospace; color: var(--ku-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sc-cmd code i { font-style: normal; color: var(--ku-text-3); margin-right: 10px; user-select: none; }
.sc-copy {
  flex: none; height: 32px; padding: 0 14px; border-radius: 9999px; cursor: pointer; font-weight: 600; font-size: 13px;
  background: var(--ku-fern); color: #06100b; border: 0; transition: transform .15s, background-color .15s;
}
.sc-copy:hover { background: #7ff0a6; }
.sc-copy:active { transform: scale(.97); }
.sc-copy.is-ghost { background: var(--ku-surface-highest); color: var(--ku-text); border: 1px solid var(--ku-outline-strong); }
.sc-install-small { margin: 10px 0 0; color: var(--ku-text-3); font-size: 13px; }
.sc-install-small code, .sc-install-card code { font: 12.5px ui-monospace, 'SF Mono', Menlo, monospace; color: var(--ku-link); }
.sc-install h3 { margin: 44px 0 14px; font: 500 20px/1.2 var(--ku-font-display); color: var(--ku-text); }
.sc-asks { display: grid; gap: 10px; }
.sc-ask {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; text-align: left; cursor: pointer;
  padding: 12px 14px 12px 16px; border-radius: 14px; background: var(--ku-surface); border: 1px solid var(--ku-outline); color: var(--ku-text);
  font: italic 400 16px/1.4 var(--ku-font-display); transition: border-color .15s, background-color .15s;
}
.sc-ask:hover { border-color: var(--ku-outline-strong); background: var(--ku-surface-high); }
.sc-ask span:last-child { flex: none; font: 600 12px var(--ku-font); color: var(--ku-text-3); font-style: normal; }
.sc-steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; counter-reset: step; }
.sc-step { padding: 16px; border-radius: 14px; background: var(--ku-surface); border: 1px solid var(--ku-outline); }
.sc-step b { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; color: var(--ku-text); font-weight: 600; }
.sc-step b::before {
  counter-increment: step; content: counter(step); display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%;
  background: rgba(94, 224, 138, .14); color: var(--ku-fern); font-size: 12px;
}
.sc-step p { margin: 0; color: var(--ku-text-2); font-size: 13.5px; }
.sc-install-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.sc-install-card { display: flex; flex-direction: column; gap: 10px; padding: 16px; border-radius: 14px; background: var(--ku-surface); border: 1px solid var(--ku-outline); }
.sc-install-card strong { color: var(--ku-text); }
.sc-install-card p { margin: 0; color: var(--ku-text-2); font-size: 13.5px; flex: 1; }
.sc-install-card .sc-line { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 8px 8px 12px; border-radius: 10px; background: var(--ku-night); border: 1px solid var(--ku-outline); }
.sc-install-card .sc-line code { white-space: normal; overflow-wrap: break-word; line-height: 1.45; }
.sc-install-card .sc-copy { height: 28px; padding: 0 10px; font-size: 12px; }
.sc-download { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 36px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 13px; background: var(--ku-surface-highest); border: 1px solid var(--ku-outline-strong); color: var(--ku-text); }
.sc-download:hover { border-color: var(--ku-fern); }
.sc-install-foot { margin-top: 34px; color: var(--ku-text-3); font-size: 13px; }
@media (max-width: 760px) {
  .sc-install-in { padding: 36px 16px 48px; }
  .sc-install h2 { font-size: 30px; }
  .sc-steps, .sc-install-cards { grid-template-columns: 1fr; }
  .sc-cmd code { font-size: 15px; }
}
`;

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (text: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(text);
      window.setTimeout(() => setCopied((c) => (c === text ? null : c)), 1500);
    }, () => {});
  };
  return { copied, copy };
}

function Line({ text, copy, copied }: { text: string; copy: (t: string) => void; copied: string | null }) {
  return (
    <div className="sc-line">
      {/* break only between words, never inside --project */}
      <code>{text.split(' ').map((w, i) => <span key={i}>{i > 0 && ' '}<span style={{ whiteSpace: 'nowrap' }}>{w}</span></span>)}</code>
      <button type="button" className="sc-copy is-ghost" onClick={() => copy(text)}>{copied === text ? 'Copied' : 'Copy'}</button>
    </div>
  );
}

export default function InstallDemo() {
  const { copied, copy } = useCopy();
  return (
    <div className="sc-install">
      <style>{CSS}</style>
      <div className="sc-install-in">
        <div className="sc-install-eyebrow">Install</div>
        <BlurInText as="h2" text="Give your Claude all 11 components" />
        <p className="sc-install-lede">One command installs the KodeUI skill. Then you just ask Claude for what you want, and it adds the component to your app.</p>

        <GlowCard as="div" className="sc-install-cmd" radius={18}>
          <div className="sc-cmd">
            <code><i>$</i>{INSTALL_COMMAND}</code>
            <button type="button" className="sc-copy" onClick={() => copy(INSTALL_COMMAND)}>{copied === INSTALL_COMMAND ? 'Copied' : 'Copy'}</button>
          </div>
        </GlowCard>
        <p className="sc-install-small">Run it in your terminal. It puts the skill in <code>~/.claude/skills/kodeui</code>, so Claude Code has it in every project.</p>

        <h3>Then ask Claude</h3>
        <div className="sc-asks">
          {ASKS.map((a) => (
            <button key={a} type="button" className="sc-ask" onClick={() => copy(a)}>
              <span>“{a}”</span><span>{copied === a ? 'Copied' : 'Copy'}</span>
            </button>
          ))}
        </div>

        <h3>How it works</h3>
        <div className="sc-steps">
          <div className="sc-step"><b>Run the command</b><p>It installs the KodeUI skill: all 11 components, an install script and a guide for each one.</p></div>
          <div className="sc-step"><b>Open Claude Code</b><p>In your React or Next.js project. Already open? Start a new session so it sees the skill.</p></div>
          <div className="sc-step"><b>Ask for a component</b><p>Claude copies the source into your project, installs what it needs, wires it in and matches your colours.</p></div>
        </div>

        <h3>Other ways</h3>
        <div className="sc-install-cards">
          <div className="sc-install-card">
            <strong>Just this project</strong>
            <p>Installs into <code>.claude/skills</code>. Commit it and everyone on your team gets it.</p>
            <Line text="npx kodeui@latest --project" copy={copy} copied={copied} />
          </div>
          <div className="sc-install-card">
            <strong>Claude.ai or the Claude app</strong>
            <p>Download the skill, then upload it in Settings → Capabilities → Skills.</p>
            <a className="sc-download" href="/kodeui.skill" download="kodeui.skill">Download kodeui.skill</a>
          </div>
          <div className="sc-install-card">
            <strong>Without Claude</strong>
            <p>Copy a component's source into your project yourself. <code>list</code> shows every name.</p>
            <Line text="npx kodeui@latest add glow-card" copy={copy} copied={copied} />
          </div>
        </div>

        <p className="sc-install-foot">Needs React 18 or newer, and Node 18 or newer for the command. You own the copied code: change anything.</p>
      </div>
    </div>
  );
}

export const usage = `npx kodeui@latest`;
export const files: string[] = [];
