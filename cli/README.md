# KodeUI

Design components Claude can install. **One command gives Claude Code all 12 KodeUI components:**

```bash
npx kodeui@latest
```

Then open Claude Code in your React or Next.js project and ask for what you want:

- "Add the KodeUI glow card to my sidebar, linking to /pricing"
- "Swap my chat box for the KodeUI voice input"
- "Put the KodeUI bloom wall behind my hero, triggered by the New pill"

Claude picks the component, copies its source into your project (you own the code), installs what
it needs, wires it in and matches your colours.

| Command | What it does |
|---|---|
| `npx kodeui@latest` | Installs the KodeUI skill for Claude Code in `~/.claude/skills/kodeui` (all your projects) |
| `npx kodeui@latest --project` | Installs it in `.claude/skills/kodeui` of this project, to commit for your team |
| `npx kodeui@latest add glow-card` | Copies a component into your project yourself, without Claude |
| `npx kodeui@latest list` | Lists the components |
| `npx kodeui@latest uninstall` | Removes the skill |

**Claude.ai or the Claude app chat:** download [kodeui.skill](https://kodeui.com/kodeui.skill) and upload it in
Settings → Capabilities → Skills.

Components: Bloom Wall, Ring Reveal, Glass Reveal, Glow Card, Aurora Input, Theme Switch, Launch Chip, Rolling Text,
Blur-in Text, Voice Input, Voice Note, useLiveTranscript. See them at [kodeui.com](https://kodeui.com).
Needs React 18 or newer.
