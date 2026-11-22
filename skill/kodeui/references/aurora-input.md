# Aurora Input

A prompt box (textarea plus an action row) with two layers of an aurora light on its border. The
light holds for 2.2 s, then slides a quarter turn in 0.8 s, so it sits somewhere new every 3 s.
Enter submits, Shift+Enter adds a line.

**Folder:** `aurora-input` · **Needs:** nothing · **Exports:** `AuroraInput`, `AuroraInputAction`

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `value` / `defaultValue` / `onChange(value)` | | | Controlled or not; `onChange` gets the string |
| `onSubmit(value)` | | | Enter submits (without it Enter is a new line) |
| `placeholder` | string | | |
| `leftActions`, `rightActions` | ReactNode | | Buttons in the action row |
| `top` | ReactNode | | Above the text (a voice note) |
| `overlay` | ReactNode | | Behind the text, clipped to the box (a glow) |
| `stepEvery` | seconds | 3 | Time between light moves (hold and move keep their 2.2 : 0.8 split) |
| `colors` | string[] | sea glass, fern, aurora, bloom | The border lights |
| `rows` | number | 2 | Rows before it scrolls |
| `textareaRef`, `textareaProps` | | | Reach the textarea (id, name, autoFocus…) |
| `disabled`, `aria-label`, `className`, `style` | | | |

`AuroraInputAction` is a button for the action row: a pill by default, `round` for a 36 px icon
button. Pass `aria-label` for icon-only buttons.

## Example

```tsx
import { AuroraInput, AuroraInputAction } from '@/components/kodeui/aurora-input';

const [text, setText] = useState('');
<AuroraInput
  value={text}
  onChange={setText}
  onSubmit={(t) => { ask(t); setText(''); }}
  placeholder="Ask anything"
  leftActions={<AuroraInputAction round aria-label="Attach">+</AuroraInputAction>}
  rightActions={<AuroraInputAction onClick={() => ask(text)}>Send</AuroraInputAction>}
/>
```

For a mic, use Voice Input instead: it is this box plus recording.
