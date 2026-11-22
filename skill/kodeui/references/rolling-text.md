# Rolling Text

Text in a small masked window that rolls up to the next line and back; the element's width follows
the line that is showing. Two items take one 8 s cycle; more items step through in turn.

**Folder:** `rolling-text` · **Needs:** nothing · **Exports:** `RollingText`

Props: `items` (string[], required; the first shows at rest), `delay` (s, default 0), `duration`
(s per two-item cycle, default 8), `loop` (default false: plays once), `className`, `style`.

```tsx
import { RollingText } from '@/components/kodeui/rolling-text';

<span className="pill">
  <RollingText items={['Now in beta', 'Free for students']} loop />
</span>
```

It inherits font and colour. Screen readers get all items once, not the animation.
