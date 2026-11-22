/*
 * Dev page (#/dev-icons): the 16 Bloom Wall icons on a 4 x 4 sheet.
 *   ?r=46        icon radius in px (the wall draws them from about 14 to 110)
 *   ?sat=1       0 = asleep (grey), 1 = awake (full colour)
 *   ?k=0.6       shimmer 0..1 (default: animated like the wall)
 *   ?t=2.5       freeze time at 2.5 s (default: running)
 *   ?pal=3       one palette for all (default: palette = index % 6)
 */
import { useEffect, useRef } from 'react';
import { ICONS, ICON_KINDS } from '../components/kodeui/bloom-wall/icons';
import { NATURE_PALETTES, SLEEP_GREY } from '../components/kodeui/bloom-wall/palettes';
import { createTinter } from '../components/kodeui/bloom-wall/paint';
import { useDemoParams, useSpeed } from '../showcase/speed';

export default function IconSheetDemo() {
  const ref = useRef<HTMLCanvasElement>(null);
  const params = useDemoParams();
  const speed = useSpeed();
  const r = Number(params.get('r') ?? 46);
  const sat = Number(params.get('sat') ?? 1);
  const kFixed = params.get('k');
  const tFixed = params.get('t');
  const pal = params.get('pal');

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const tint = createTinter(NATURE_PALETTES, SLEEP_GREY);
    let raf = 0;
    let clock = 0;
    let last = performance.now();
    const draw = (now: number) => {
      clock += ((now - last) / 1000) * speed;
      last = now;
      const time = tFixed !== null ? Number(tFixed) : clock;
      const box = canvas.parentElement!.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(box.width * dpr)) { canvas.width = Math.round(box.width * dpr); canvas.height = Math.round(box.height * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#060c09';
      ctx.fillRect(0, 0, box.width, box.height);
      const cw = box.width / 4, ch = box.height / 4;
      ICON_KINDS.forEach((kind, i) => {
        const cx = (i % 4) * cw + cw / 2, cy = Math.floor(i / 4) * ch + ch / 2 - 8;
        const phase = i * 1.37;
        const k = kFixed !== null ? Number(kFixed) : 0.5 + 0.5 * Math.sin(time * 3.55 + phase);
        const t = tint(pal !== null ? Number(pal) % NATURE_PALETTES.length : i % NATURE_PALETTES.length, sat);
        ctx.save();
        ctx.translate(cx, cy);
        try { ICONS[kind](ctx, r, time + phase, k, t); } catch (e) { console.error(kind, e); }
        ctx.restore();
        ctx.fillStyle = 'rgba(232,241,235,.55)';
        ctx.font = '12px ui-sans-serif, system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(kind, cx, Math.floor(i / 4) * ch + ch - 10);
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [r, sat, kFixed, tFixed, pal, speed]);

  return <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />;
}

export const usage = `// Dev page only.`;
export const files: string[] = [];
