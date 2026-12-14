/*
 * Bloom Wall icons, set B: sun, rain, crystal, moon, pinecone, ripples, mushroom, leaf.
 *
 * Every icon is drawn around (0, 0) inside radius r, halo first. Strokes are
 * grouped into 4 brightness bands (`bucket`) so a whole icon costs a handful of
 * fills and strokes. All colour comes from the tint `t`, so a sleeping tile
 * fades to grey line art by itself. Detail steps down below r 42 and r 18.
 */
import { TAU, bucket, clamp, clamp01, grad, halo, hashA, hashB, rampColor } from '../paint';
import type { IconDraw } from './types';

type Ctx = CanvasRenderingContext2D;

const frac = (v: number) => v - Math.floor(v);
const hair = (r: number) => clamp(r * 0.022, 0.65, 1.5);

/** Night-forest shade and soft white, as cached rgba() strings (neutral, so they suit a grey tile too). */
const SHADE: string[] = [];
const LIGHT: string[] = [];
for (let i = 0; i <= 32; i++) {
  SHADE.push(`rgba(6,12,9,${(i / 32).toFixed(4)})`);
  LIGHT.push(`rgba(255,255,255,${(i / 32).toFixed(4)})`);
}
const shade = (a: number) => SHADE[Math.round(clamp01(a) * 32)]!;
const light = (a: number) => LIGHT[Math.round(clamp01(a) * 32)]!;

/* ------------------------------------------------------------------ sun */

const sun: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.22);
  const lw = hair(r);
  const n = r < 18 ? 6 : r < 42 ? 10 : 14;
  const beat = 0.5 + 0.5 * Math.sin(time * 1.2);
  const disc = r * (0.36 + 0.02 * k + 0.014 * beat);
  ctx.save();
  ctx.rotate(time * 0.12);
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  const total = n * 2;
  for (let b = 0; b < 4; b++) {
    const f = (b + 0.5) / 4;
    ctx.strokeStyle = grad(t, 1 - f, 0.3 + 0.64 * f);
    ctx.beginPath();
    for (let i = 0; i < total; i++) {
      const a = (i / total) * TAU;
      const w = 0.5 + 0.5 * Math.sin(a * 2 - time * 1.7);
      if (bucket(w) !== b) continue;
      const ca = Math.cos(a), sa = Math.sin(a);
      if ((i & 1) === 0) {
        // long ray: a slim lancet
        const r0 = disc + r * 0.1;
        const tip = r * (0.84 + 0.1 * w * (0.75 + 0.3 * k)) * (0.97 + 0.04 * beat);
        if (r < 18) {
          ctx.moveTo(ca * r0, sa * r0); ctx.lineTo(ca * tip, sa * tip);
        } else {
          const hw = r * 0.05;
          ctx.moveTo(ca * r0 - sa * hw, sa * r0 + ca * hw);
          ctx.lineTo(ca * tip, sa * tip);
          ctx.lineTo(ca * r0 + sa * hw, sa * r0 - ca * hw);
        }
      } else {
        // short ray: a plain line
        const r0 = disc + r * 0.13;
        const tip = r * (0.6 + 0.07 * w) * (0.97 + 0.04 * beat);
        ctx.moveTo(ca * r0, sa * r0); ctx.lineTo(ca * tip, sa * tip);
      }
    }
    ctx.stroke();
  }
  // the disc
  ctx.beginPath(); ctx.arc(0, 0, disc, 0, TAU);
  ctx.fillStyle = grad(t, 0, 0.07 + 0.06 * k);
  ctx.fill();
  ctx.strokeStyle = grad(t, 0, 0.8 + 0.18 * k);
  ctx.lineWidth = clamp(r * 0.03, 0.85, 1.9);
  ctx.stroke();
  if (r >= 18) {
    // a dashed inner ring turning the other way
    const segs = r < 42 ? 8 : 12, ir = disc * 0.7, span = TAU / segs;
    ctx.rotate(-time * 0.34);
    ctx.lineWidth = lw;
    ctx.strokeStyle = grad(t, 0.45, 0.42 + 0.3 * k);
    ctx.beginPath();
    for (let i = 0; i < segs; i++) {
      const a0 = i * span;
      ctx.moveTo(Math.cos(a0) * ir, Math.sin(a0) * ir);
      ctx.arc(0, 0, ir, a0, a0 + span * 0.55);
    }
    ctx.stroke();
  }
  ctx.fillStyle = grad(t, 0, 0.9);
  ctx.beginPath(); ctx.arc(0, 0, clamp(r * 0.05, 1, 3), 0, TAU); ctx.fill();
  ctx.restore();
};

/* ----------------------------------------------------------------- rain */

/** A teardrop with its round end at (x, y), tail leaning with the wind. */
function drop(ctx: Ctx, x: number, y: number, d: number, lean: number) {
  const ty = y - d * 2.7, tx = x - lean * d * 2.7;
  ctx.moveTo(tx, ty);
  ctx.quadraticCurveTo(x + d * 0.95, y - d, x + d, y);
  ctx.arc(x, y, d, 0, Math.PI);
  ctx.quadraticCurveTo(x - d * 0.95, y - d, tx, ty);
  ctx.closePath();
}

const rain: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.22);
  const R = r * (0.9 + 0.03 * k);
  const cols = r < 18 ? 5 : r < 42 ? 7 : 9;
  const pitch = (R * 2) / cols;
  const rowPitch = pitch * 1.3;
  const rows = Math.ceil((R * 2) / rowPitch) + 2;
  const surface = R * 0.56;
  const wind = 0.2;
  const fall = time * 1.05;
  const size = pitch * (r < 18 ? 0.28 : 0.24) * (0.88 + 0.18 * k);
  const top = -R - rowPitch;
  const half = Math.sqrt(R * R - surface * surface);
  const th0 = Math.asin(surface / R);

  // the pool under the water line
  ctx.fillStyle = grad(t, 1, 0.1 + 0.05 * k);
  ctx.beginPath(); ctx.moveTo(half, surface); ctx.arc(0, 0, R, th0, Math.PI - th0); ctx.closePath(); ctx.fill();

  // drops, brightest in the middle of the window like a halftone
  for (let b = 0; b < 4; b++) {
    const f = (b + 0.5) / 4;
    ctx.fillStyle = grad(t, 1 - f, 0.34 + 0.62 * f);
    ctx.beginPath();
    for (let j = -1; j <= cols; j++) {
      const xj = -R + (j + 0.5) * pitch;
      const shift = frac(fall + hashA(j + 3.7));
      for (let i = 0; i < rows; i++) {
        const y = top + (i + shift) * rowPitch;
        if (y > surface - size) continue;
        const x = xj + y * wind;
        const d2 = (x * x + y * y) / (R * R);
        if (d2 > 0.9) continue;
        const sh = 1 - d2;
        if (bucket(sh) !== b) continue;
        const d = Math.max(0.5, size * (0.22 + 0.78 * sh));
        if (r < 18 || d < 1) { ctx.moveTo(x + d, y); ctx.arc(x, y, d, 0, TAU); }
        else drop(ctx, x, y, d, wind);
      }
    }
    ctx.fill();
  }

  // splash rings where each column lands
  const lw = hair(r);
  ctx.lineWidth = lw * 0.9;
  for (let b = 0; b < 4; b++) {
    const f = (b + 0.5) / 4;
    ctx.strokeStyle = grad(t, 1 - f, 0.3 + 0.62 * f);
    ctx.beginPath();
    for (let j = -1; j <= cols; j++) {
      const xs = -R + (j + 0.5) * pitch + surface * wind;
      if (Math.abs(xs) > half * 0.86) continue;
      const p = frac((top + frac(fall + hashA(j + 3.7)) * rowPitch - surface) / rowPitch);
      const fade = (1 - p) * (1 - p);
      if (bucket(fade) !== b) continue;
      const rad = pitch * (0.12 + 0.72 * p);
      ctx.moveTo(xs + rad, surface); ctx.ellipse(xs, surface, rad, rad * 0.3, 0, 0, TAU);
    }
    ctx.stroke();
  }
  if (r >= 42) {
    // two tiny droplets jump up from every fresh splash
    ctx.fillStyle = grad(t, 0, 0.7);
    ctx.beginPath();
    for (let j = -1; j <= cols; j++) {
      const xs = -R + (j + 0.5) * pitch + surface * wind;
      if (Math.abs(xs) > half * 0.86) continue;
      const p = frac((top + frac(fall + hashA(j + 3.7)) * rowPitch - surface) / rowPitch);
      if (p > 0.4) continue;
      const q = p / 0.4, lift = Math.sin(q * Math.PI) * pitch * 0.42, dd = Math.max(0.6, size * 0.32 * (1 - q));
      const spread = pitch * 0.3 * q;
      ctx.moveTo(xs - spread + dd, surface - lift); ctx.arc(xs - spread, surface - lift, dd, 0, TAU);
      ctx.moveTo(xs + spread + dd, surface - lift * 0.8); ctx.arc(xs + spread, surface - lift * 0.8, dd, 0, TAU);
    }
    ctx.fill();
  }

  // window rim
  ctx.strokeStyle = grad(t, 0, 0.42 + 0.24 * k);
  ctx.lineWidth = clamp(r * 0.025, 0.75, 1.8);
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
};

/* -------------------------------------------------------------- crystal */

// ground x, ground z, lean direction, lean, half-width, body length, tip length (in r)
// a tall one in the middle, three leaning out a third of a turn apart, so it is wide from every side
const PRISMS: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [0.0, 0.0, 0.4, 0.05, 0.2, 0.86, 0.36],
  [0.12, 0.0, 0.0, 0.66, 0.15, 0.62, 0.26],
  [-0.071, 0.097, 2.2, 0.72, 0.13, 0.52, 0.22],
  [-0.069, -0.098, 4.1, 0.58, 0.12, 0.46, 0.2],
];
const CRYS = new Float64Array(PRISMS.length * 13 * 3);

/** One crystal edge (corner indices a, b) if its depth falls in this band. */
function crystalEdge(ctx: Ctx, a: number, b: number, band: number) {
  const z = (CRYS[a * 3 + 2]! + CRYS[b * 3 + 2]!) * 0.5;
  if (bucket(0.5 + z * 1.3) !== band) return;
  ctx.moveTo(CRYS[a * 3]!, CRYS[a * 3 + 1]!);
  ctx.lineTo(CRYS[b * 3]!, CRYS[b * 3 + 1]!);
}

const crystal: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.24);
  const lw = hair(r);
  const spin = time * 0.3;
  const cs = Math.cos(spin), ss = Math.sin(spin);
  const cp = Math.cos(0.38), sp = Math.sin(0.38);
  const ground = -0.6;
  const count = r < 18 ? 3 : PRISMS.length;
  const s = r * (1.3 + 0.03 * k);

  // every corner of every prism: 6 at the foot, 6 at the shoulder, then the tip
  for (let p = 0; p < count; p++) {
    const P = PRISMS[p]!;
    const bx = P[0], bz = P[1], cd = Math.cos(P[2]), sd = Math.sin(P[2]);
    const cl = Math.cos(P[3]), sl = Math.sin(P[3]), w = P[4], body = P[5], tip = P[6];
    for (let v = 0; v < 13; v++) {
      let lx = 0, ly = body + tip, lz = 0;
      if (v < 12) {
        const a = (v % 6) * (TAU / 6) + p * 0.4;
        lx = Math.cos(a) * w; lz = Math.sin(a) * w; ly = v < 6 ? 0 : body;
      }
      const x1 = lx * cl + ly * sl, y1 = -lx * sl + ly * cl;
      const x2 = x1 * cd - lz * sd + bx, z2 = x1 * sd + lz * cd + bz, y2 = y1 + ground;
      const x3 = x2 * cs - z2 * ss, z3 = x2 * ss + z2 * cs;
      const o = (p * 13 + v) * 3;
      CRYS[o] = x3 * s;
      CRYS[o + 1] = -(y2 * cp - z3 * sp) * s;
      CRYS[o + 2] = y2 * sp + z3 * cp;
    }
  }

  ctx.save();
  ctx.lineJoin = 'round';
  // the bed it grows from
  ctx.strokeStyle = grad(t, 1, 0.22 + 0.1 * k);
  ctx.lineWidth = lw;
  ctx.beginPath(); ctx.ellipse(0, -ground * cp * s, 0.44 * s, 0.44 * sp * s, 0, 0, TAU); ctx.stroke();

  // edges, back ones dim, front ones bright
  for (let b = 0; b < 4; b++) {
    const f = (b + 0.5) / 4;
    ctx.strokeStyle = grad(t, 1 - f, 0.2 + 0.74 * f * (0.86 + 0.16 * k));
    ctx.beginPath();
    for (let p = 0; p < count; p++) {
      const o = p * 13;
      for (let j = 0; j < 6; j++) {
        const j2 = (j + 1) % 6;
        crystalEdge(ctx, o + j, o + 6 + j, b);
        crystalEdge(ctx, o + 6 + j, o + 6 + j2, b);
        crystalEdge(ctx, o + 6 + j, o + 12, b);
        if (r >= 18) crystalEdge(ctx, o + j, o + j2, b);
      }
    }
    ctx.stroke();
  }

  // growth lines across the faces that look at us
  if (r >= 42) {
    ctx.strokeStyle = grad(t, 0.5, 0.2 + 0.16 * k);
    ctx.beginPath();
    for (let p = 0; p < count; p++) {
      const o = p * 13;
      let zc = 0;
      for (let v = 0; v < 12; v++) zc += CRYS[(o + v) * 3 + 2]!;
      zc /= 12;
      for (let j = 0; j < 6; j++) {
        const a = o + j, b2 = o + (j + 1) % 6, c = o + 6 + j, d = o + 6 + (j + 1) % 6;
        const zf = (CRYS[a * 3 + 2]! + CRYS[b2 * 3 + 2]! + CRYS[c * 3 + 2]! + CRYS[d * 3 + 2]!) * 0.25;
        if (zf - zc < PRISMS[p]![4] * 0.6) continue;
        for (let m = 0; m < 2; m++) {
          const u = 0.5 + m * 0.22 + 0.04 * p;
          const x0 = CRYS[a * 3]! + (CRYS[c * 3]! - CRYS[a * 3]!) * u, y0 = CRYS[a * 3 + 1]! + (CRYS[c * 3 + 1]! - CRYS[a * 3 + 1]!) * u;
          const x1 = CRYS[b2 * 3]! + (CRYS[d * 3]! - CRYS[b2 * 3]!) * u, y1 = CRYS[b2 * 3 + 1]! + (CRYS[d * 3 + 1]! - CRYS[b2 * 3 + 1]!) * u;
          ctx.moveTo(x0 + (x1 - x0) * 0.18, y0 + (y1 - y0) * 0.18);
          ctx.lineTo(x0 + (x1 - x0) * 0.82, y0 + (y1 - y0) * 0.82);
        }
      }
    }
    ctx.stroke();
  }

  // a glint on the tallest tip
  const gx = CRYS[12 * 3]!, gy = CRYS[12 * 3 + 1]!;
  const g = r * (0.06 + 0.07 * k);
  ctx.strokeStyle = grad(t, 0, 0.9);
  ctx.beginPath();
  ctx.moveTo(gx - g, gy); ctx.lineTo(gx + g, gy);
  ctx.moveTo(gx, gy - g); ctx.lineTo(gx, gy + g);
  ctx.stroke();
  ctx.fillStyle = grad(t, 0, 0.95);
  ctx.beginPath(); ctx.arc(gx, gy, clamp(r * 0.03, 0.8, 2.2), 0, TAU); ctx.fill();
  ctx.restore();
};

/* ----------------------------------------------------------------- moon */

// longitude, latitude, size (in R). Seas are built from overlapping blobs so their edges are uneven.
// The first five are the big ones kept on tiny tiles.
const MARIA: readonly (readonly [number, number, number])[] = [
  [-0.6, 0.12, 0.25], [-0.28, 0.5, 0.2], [0.34, 0.14, 0.17], [0.18, 0.44, 0.13], [-0.18, -0.36, 0.13],
  [-0.48, -0.14, 0.18], [-0.74, 0.38, 0.14], [0.2, 0.0, 0.1], [0.58, -0.12, 0.11], [0.38, -0.27, 0.08],
  [0.78, 0.3, 0.085], [-0.1, 0.62, 0.1], [-0.4, 0.3, 0.12],
];
// the first one is the bright young crater at the bottom with rays
const CRATERS: readonly (readonly [number, number, number])[] = [
  [-0.2, -0.74, 0.06], [-0.36, 0.17, 0.055], [0.5, -0.5, 0.07], [0.1, -0.6, 0.05],
  [-0.8, -0.42, 0.06], [0.68, 0.6, 0.05], [0.02, 0.82, 0.045], [-0.62, 0.14, 0.035],
];

/** Adds one foreshortened patch of the moon's surface to the path. Returns false when it is round the back. */
function moonPatch(ctx: Ctx, R: number, lon: number, lat: number, size: number, lon0: number, lat0: number, grow: number, ring: boolean) {
  const la = lat + lat0, lo = lon + lon0;
  const cla = Math.cos(la);
  const z = cla * Math.cos(lo);
  if (z < 0.04) return false;
  const x = cla * Math.sin(lo) * R, y = -Math.sin(la) * R;
  const rot = Math.atan2(y, x);
  const ry = size * R * grow, rx = ry * Math.max(0.16, z);
  if (ring) {
    // the lit inner rim faces down-right, away from the light
    const mid = Math.PI * 0.25 - rot;
    ctx.moveTo(x + Math.cos(rot) * rx * Math.cos(mid - 1) - Math.sin(rot) * ry * Math.sin(mid - 1),
      y + Math.sin(rot) * rx * Math.cos(mid - 1) + Math.cos(rot) * ry * Math.sin(mid - 1));
    ctx.ellipse(x, y, rx, ry, rot, mid - 1, mid + 1);
  } else {
    ctx.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx);
    ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  }
  return true;
}

const moon: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.32);
  const R = r * (0.78 + 0.04 * k);
  const lon0 = 0.2 * Math.sin(time * 0.29), lat0 = 0.11 * Math.sin(time * 0.21 + 1.3);
  const lw = hair(r);

  // the thin ring of light round a bright moon
  if (r >= 18) {
    ctx.strokeStyle = rampColor(t, 5, 0.12 + 0.12 * k);
    ctx.lineWidth = lw;
    ctx.beginPath(); ctx.arc(0, 0, R * 1.2, 0, TAU); ctx.stroke();
  }

  // the body, brightest toward the upper left
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU);
  if (r < 18) ctx.fillStyle = grad(t, 0.15, 0.95);
  else {
    const lx = -R * 0.22 + lon0 * R * 0.4, ly = -R * 0.24 - lat0 * R * 0.4;
    const g = ctx.createRadialGradient(lx, ly, R * 0.05, 0, 0, R);
    g.addColorStop(0, rampColor(t, 5, 1));
    g.addColorStop(0.5, grad(t, 0.2, 0.97));
    g.addColorStop(0.88, grad(t, 0.55, 0.94));
    g.addColorStop(1, grad(t, 0.9, 0.86));
    ctx.fillStyle = g;
  }
  ctx.fill();

  ctx.save();
  ctx.clip();
  // soft dark seas: a wide faint pass, then a tighter one
  const seas = r < 18 ? 5 : MARIA.length;
  for (let pass = 0; pass < 2; pass++) {
    ctx.fillStyle = shade(pass === 0 ? 0.07 : 0.12);
    ctx.beginPath();
    for (let i = 0; i < seas; i++) {
      const m = MARIA[i]!;
      moonPatch(ctx, R, m[0], m[1], m[2], lon0, lat0, pass === 0 ? 1.22 : 0.86, false);
    }
    ctx.fill();
  }
  if (r >= 18) {
    const n = r < 42 ? 5 : CRATERS.length;
    if (r >= 42) {
      // rays thrown out by the young crater
      const c = CRATERS[0]!, la = c[1] + lat0, lo = c[0] + lon0, cla = Math.cos(la);
      if (cla * Math.cos(lo) > 0.04) {
        const cx = cla * Math.sin(lo) * R, cy = -Math.sin(la) * R;
        ctx.strokeStyle = light(0.13 + 0.06 * k);
        ctx.lineWidth = lw * 0.8;
        ctx.beginPath();
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI * 0.5 + (i - 4) * 0.36 + 0.08 * Math.sin(i * 2.7), len = R * (0.35 + 0.4 * hashA(i + 4.2));
          ctx.moveTo(cx + Math.cos(a) * R * 0.07, cy + Math.sin(a) * R * 0.07);
          ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
        }
        ctx.stroke();
      }
    }
    ctx.fillStyle = shade(0.2);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const c = CRATERS[i]!;
      moonPatch(ctx, R, c[0], c[1], c[2], lon0, lat0, 1, false);
    }
    ctx.fill();
    if (r >= 42) {
      ctx.strokeStyle = light(0.34 + 0.16 * k);
      ctx.lineWidth = lw * 0.9;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const c = CRATERS[i]!;
        moonPatch(ctx, R, c[0], c[1], c[2], lon0, lat0, 1, true);
      }
      ctx.stroke();
    }
    // the edge darkens a little, like a real limb
    const limb = ctx.createRadialGradient(0, 0, R * 0.55, 0, 0, R);
    limb.addColorStop(0, shade(0));
    limb.addColorStop(1, shade(0.28));
    ctx.fillStyle = limb;
    ctx.fillRect(-R, -R, R * 2, R * 2);
  }
  ctx.restore();

  ctx.strokeStyle = grad(t, 0, 0.36 + 0.26 * k);
  ctx.lineWidth = lw;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
};

/* ------------------------------------------------------------- pinecone */

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** Half-width of the cone at height h (0 = bottom tip, 1 = top): an egg, widest a little above the middle. */
const coneWidth = (h: number) => Math.pow(Math.sin(Math.PI * (1 - Math.pow(1 - clamp01(h), 0.72))), 0.72);

const pinecone: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.24);
  const N = r < 18 ? 30 : r < 42 ? 56 : 88;
  const H = r * 1.66, W = r * 0.56 * (1 + 0.02 * k);
  const spin = time * 0.4;
  const cell = Math.sqrt((TAU * W * 0.62 * H) / N) * 0.8;
  const lw = hair(r);
  ctx.save();
  ctx.rotate(0.2 + 0.05 * Math.sin(time * 0.5));
  ctx.translate(0, r * 0.05);

  // silhouette
  if (r >= 18) {
    ctx.strokeStyle = grad(t, 1, 0.24 + 0.1 * k);
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const h = i / 24, y = (0.5 - h) * H, x = coneWidth(h) * W * 1.1;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    for (let i = 24; i >= 0; i--) {
      const h = i / 24;
      ctx.lineTo(-coneWidth(h) * W * 1.1, (0.5 - h) * H);
    }
    ctx.stroke();
  }

  // scales on crossing golden-angle spirals, lit from the upper left
  const umbo = r >= 42;
  for (let b = 0; b < 4; b++) {
    const f = (b + 0.5) / 4;
    ctx.fillStyle = grad(t, 1 - f, 0.4 + 0.56 * f);
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const th = i * GOLDEN + spin;
      const z = Math.cos(th);
      if (z < 0.02) continue;
      const h = (i + 0.5) / N;
      const sn = Math.sin(th);
      if (bucket(0.16 + 0.72 * z - 0.3 * sn + 0.2 * (h - 0.5)) !== b) continue;
      const rho = coneWidth(h);
      const x = sn * rho * W, y = (0.5 - h) * H;
      const sz = cell * (0.35 + 0.65 * rho) * (0.94 + 0.1 * k);
      const hw = Math.max(0.5, sz * (0.3 + 0.78 * z));
      const hh = sz * 0.7;
      // a wide diamond, point hanging down
      ctx.moveTo(x, y - hh * 0.72);
      ctx.lineTo(x + hw, y - hh * 0.05);
      ctx.lineTo(x, y + hh);
      ctx.lineTo(x - hw, y - hh * 0.05);
      ctx.closePath();
    }
    ctx.fill();
  }
  if (umbo) {
    // the little boss at the centre of each scale
    ctx.fillStyle = shade(0.4);
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const th = i * GOLDEN + spin;
      const z = Math.cos(th);
      if (z < 0.3) continue;
      const h = (i + 0.5) / N, rho = coneWidth(h);
      const x = Math.sin(th) * rho * W, y = (0.5 - h) * H;
      const sz = cell * (0.35 + 0.65 * rho);
      const d = Math.max(0.6, sz * 0.13 * z);
      ctx.moveTo(x + d, y + sz * 0.16); ctx.arc(x, y + sz * 0.16, d, 0, TAU);
    }
    ctx.fill();
  }

  // stem
  ctx.strokeStyle = grad(t, 0, 0.75);
  ctx.lineWidth = clamp(r * 0.03, 0.8, 2);
  ctx.beginPath();
  ctx.moveTo(0, -H * 0.5 + r * 0.04);
  ctx.quadraticCurveTo(r * 0.02, -H * 0.5 - r * 0.1, r * 0.12, -H * 0.5 - r * 0.16);
  ctx.stroke();
  ctx.restore();
};

/* -------------------------------------------------------------- ripples */

// where the drops fall (in R) and how their rings run
const SOURCES: readonly (readonly [number, number, number, number])[] = [
  [-0.34, -0.24, 0.0, 0.3],
  [0.32, 0.26, 0.43, 0.26],
];

const ripples: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.22);
  const R = r * (0.92 + 0.03 * k);
  const lw = hair(r);
  const rings = r < 18 ? 3 : r < 42 ? 4 : 5;
  const reach = R * 1.5;
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.clip();
  ctx.fillStyle = grad(t, 1, 0.08 + 0.04 * k);
  ctx.fillRect(-R, -R, R * 2, R * 2);

  // rings: fresh ones thick and bright, old ones thin and faint
  for (let b = 0; b < 4; b++) {
    const f = (b + 0.5) / 4;
    ctx.strokeStyle = grad(t, 1 - f, 0.24 + 0.7 * f);
    ctx.lineWidth = lw * (0.7 + 0.9 * f);
    ctx.beginPath();
    for (let si = 0; si < 2; si++) {
      const S = SOURCES[si]!, sx = S[0] * R, sy = S[1] * R;
      const out = R + Math.sqrt(sx * sx + sy * sy);
      const clock = time * S[3] + S[2];
      for (let j = 0; j < rings; j++) {
        const p = frac(clock + j / rings);
        const fade = Math.pow(1 - p, 1.3) * clamp01(p / 0.05);
        const rad = p * reach;
        if (fade < 0.03 || rad * 0.86 - lw * 1.5 > out) continue; // gone, or wholly outside the window
        if (bucket(fade) === b && rad > 0.5 && rad < out) { ctx.moveTo(sx + rad, sy); ctx.arc(sx, sy, rad, 0, TAU); }
        if (r >= 42 && fade > 0.3 && rad > lw * 4 && bucket(fade * 0.5) === b) {
          const inner = rad * 0.86 - lw * 1.5;
          ctx.moveTo(sx + inner, sy); ctx.arc(sx, sy, inner, 0, TAU);
        }
      }
    }
    ctx.stroke();
  }

  // where two rings cross, the water lifts: a bright bead
  if (r >= 18) {
    const A = SOURCES[0]!, B = SOURCES[1]!;
    const ax = A[0] * R, ay = A[1] * R, bx = B[0] * R, by = B[1] * R;
    const dx = bx - ax, dy = by - ay, d = Math.sqrt(dx * dx + dy * dy), ux = dx / d, uy = dy / d;
    const ca = time * A[3] + A[2], cb = time * B[3] + B[2];
    for (let band = 2; band < 4; band++) {
      ctx.fillStyle = band === 3 ? grad(t, 0, 0.95) : grad(t, 0.3, 0.6);
      ctx.beginPath();
      for (let i = 0; i < rings; i++) {
        const pa = frac(ca + i / rings), r0 = pa * reach, fa = Math.pow(1 - pa, 1.3);
        for (let j = 0; j < rings; j++) {
          const pb = frac(cb + j / rings), r1 = pb * reach, fb = Math.pow(1 - pb, 1.3);
          const v = Math.min(fa, fb);
          if (bucket(v) !== band) continue;
          const a = (r0 * r0 - r1 * r1 + d * d) / (2 * d);
          const h2 = r0 * r0 - a * a;
          if (h2 <= 0) continue;
          const h = Math.sqrt(h2), mx = ax + ux * a, my = ay + uy * a;
          const dot = Math.max(0.7, lw * (0.8 + 1.4 * v));
          for (let sgn = -1; sgn <= 1; sgn += 2) {
            const px = mx - uy * h * sgn, py = my + ux * h * sgn;
            if (px * px + py * py > R * R) continue;
            ctx.moveTo(px + dot, py); ctx.arc(px, py, dot, 0, TAU);
          }
        }
      }
      ctx.fill();
    }
  }

  // the drops themselves: one falls, hits, and the dot flares
  ctx.fillStyle = grad(t, 0, 0.92);
  ctx.beginPath();
  for (let si = 0; si < 2; si++) {
    const S = SOURCES[si]!, sx = S[0] * R, sy = S[1] * R;
    const q = frac((time * S[3] + S[2]) * rings);
    const flare = q < 0.25 ? 1 - q / 0.25 : 0;
    const dot = clamp(r * 0.035, 0.8, 2.6) * (1 + 1.2 * flare);
    ctx.moveTo(sx + dot, sy); ctx.arc(sx, sy, dot, 0, TAU);
    if (q > 0.7 && r >= 18) {
      const fallY = sy - ((1 - q) / 0.3) * R * 0.4, dd = clamp(r * 0.025, 0.7, 2);
      ctx.moveTo(sx + dd, fallY); ctx.arc(sx, fallY, dd, 0, TAU);
    }
  }
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = grad(t, 0, 0.42 + 0.24 * k);
  ctx.lineWidth = clamp(r * 0.025, 0.75, 1.8);
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
};

/* ------------------------------------------------------------- mushroom */

// spots on the cap: across (-1..1 of the cap), up (0..1 of its height), size (in r)
const SPOTS: readonly (readonly [number, number, number])[] = [
  [-0.42, 0.58, 0.12], [0.08, 0.8, 0.14], [0.5, 0.5, 0.1], [-0.08, 0.36, 0.08],
  [0.3, 0.22, 0.07], [-0.7, 0.24, 0.07], [0.74, 0.16, 0.055],
];

const mushroom: IconDraw = (ctx, r, time, k, t) => {
  const C = t.colors;
  halo(ctx, r, t, k, 0.3);
  const lw = hair(r);
  const a = r * 0.86, capH = r * (0.6 + 0.015 * k), y0 = -r * 0.06, under = a * 0.2;
  const foot = r * 0.8, sTop = r * 0.15, sFoot = r * 0.2;
  const rich = r >= 18;
  ctx.save();
  // a slow sway from the foot
  ctx.translate(0, foot);
  ctx.rotate(0.06 * Math.sin(time * 0.55));
  ctx.translate(0, -foot);

  // light pooled on the ground
  ctx.fillStyle = grad(t, 1, 0.14 + 0.08 * k);
  ctx.beginPath(); ctx.ellipse(0, foot, r * 0.46, r * 0.07, 0, 0, TAU); ctx.fill();

  // the glowing underside and its gills
  ctx.beginPath();
  ctx.moveTo(-a * 0.97, y0);
  ctx.ellipse(0, y0, a * 0.97, under, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fillStyle = grad(t, 1, 0.55 + 0.3 * k);
  ctx.fill();
  if (rich) {
    const gills = r < 42 ? 9 : 15;
    ctx.strokeStyle = shade(0.42);
    ctx.lineWidth = lw * 0.8;
    ctx.beginPath();
    for (let i = 0; i < gills; i++) {
      const th = Math.PI * (0.06 + 0.88 * (i + 0.5) / gills);
      ctx.moveTo(0, y0 + under * 0.15);
      ctx.lineTo(Math.cos(th) * a * 0.93, y0 + Math.sin(th) * under * 0.93);
    }
    ctx.stroke();
  }

  // stem
  const yTop = y0 + under * 0.4, mid = (yTop + foot) * 0.5;
  ctx.beginPath();
  ctx.moveTo(-sTop, yTop);
  ctx.quadraticCurveTo(-sTop * 1.25, mid, -sFoot, foot);
  ctx.quadraticCurveTo(0, foot + r * 0.05, sFoot, foot);
  ctx.quadraticCurveTo(sTop * 1.25, mid, sTop, yTop);
  ctx.closePath();
  if (rich) {
    const g = ctx.createLinearGradient(-sFoot, 0, sFoot, 0);
    g.addColorStop(0, rampColor(t, 5, 0.95));
    g.addColorStop(0.55, grad(t, 1, 0.85));
    g.addColorStop(1, grad(t, 1, 0.42));
    ctx.fillStyle = g;
  } else ctx.fillStyle = grad(t, 1, 0.85);
  ctx.fill();

  // the cap
  ctx.beginPath();
  ctx.ellipse(0, y0, a, capH, 0, Math.PI, 0);
  ctx.ellipse(0, y0, a, under * 0.35, 0, 0, Math.PI);
  ctx.closePath();
  if (rich) {
    const gx = -a * 0.3, gy = y0 - capH * 0.62;
    const g = ctx.createRadialGradient(gx, gy, r * 0.04, gx, gy, a * 1.25);
    g.addColorStop(0, rampColor(t, 5, 1));
    g.addColorStop(0.42, C.primary);
    g.addColorStop(0.8, C.secondary);
    g.addColorStop(1, C.accent);
    ctx.fillStyle = g;
  } else ctx.fillStyle = C.primary;
  ctx.fill();
  ctx.strokeStyle = rampColor(t, 5, 0.5 + 0.3 * k);
  ctx.lineWidth = lw;
  ctx.stroke();

  // spots, squeezed toward the sides of the dome
  const nSpots = r < 18 ? 3 : r < 42 ? 5 : SPOTS.length;
  ctx.fillStyle = light(0.5 + 0.15 * k);
  ctx.beginPath();
  for (let i = 0; i < nSpots; i++) {
    const S = SPOTS[i]!;
    const x = S[0] * a * Math.sqrt(1 - S[1] * S[1] * 0.6), y = y0 - S[1] * capH;
    const ry = S[2] * r * (1 - S[1] * 0.35), rx = S[2] * r * Math.sqrt(1 - S[0] * S[0] * 0.7);
    ctx.moveTo(x + rx, y); ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  }
  ctx.fill();

  // spores drifting up
  const spores = r < 18 ? 3 : r < 42 ? 7 : 12;
  for (let b = 0; b < 4; b++) {
    const f = (b + 0.5) / 4;
    ctx.fillStyle = grad(t, f * 0.6, 0.3 + 0.66 * f);
    ctx.beginPath();
    for (let i = 0; i < spores; i++) {
      const p = frac(time * 0.2 + hashA(i + 0.7));
      const v = Math.sin(p * Math.PI);
      if (bucket(v) !== b) continue;
      const x = (hashB(i + 2.3) * 2 - 1) * a * 1.02 + Math.sin(time * 0.8 + i * 2.1) * r * 0.08 * p;
      const y = y0 + under * 0.6 - p * r * 1.05;
      const d = Math.max(0.55, r * 0.018 * (1 + hashA(i + 9.1)) * (1 - 0.4 * p));
      ctx.moveTo(x + d, y); ctx.arc(x, y, d, 0, TAU);
    }
    ctx.fill();
  }
  ctx.restore();
};

/* ----------------------------------------------------------------- leaf */

/** Leaf half-width at u (0 = base, 1 = tip), widest a little below the middle. */
const leafWidth = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.pow(Math.sin(Math.PI * Math.pow(u, 0.82)), 0.85));

/** Brightness of the light pulse at distance d along the veins. */
const veinLight = (d: number, front: number) => {
  const x = (d - front) / 0.11;
  return Math.exp(-x * x);
};

const leaf: IconDraw = (ctx, r, time, k, t) => {
  halo(ctx, r, t, k, 0.22);
  const lw = hair(r);
  const L = r * 1.52, x0 = -r * 0.7, W = r * 0.5;
  const bend = 0.06 * Math.sin(time * 0.9);
  const twist = 0.12 * Math.sin(time * 0.8);
  const sideUp = 0.93 + twist, sideDown = 0.93 - twist;
  const front = frac(time * 0.3) * 1.6 - 0.25;
  const S = r < 18 ? 12 : 20;
  const X = (u: number) => x0 + u * L;
  const Y = (u: number) => bend * L * Math.sin(Math.PI * u);

  ctx.save();
  ctx.rotate(-0.72 + 0.05 * Math.sin(time * 1.3) + 0.025 * Math.sin(time * 2.9));

  // blade
  ctx.beginPath();
  for (let i = 0; i <= S; i++) {
    const u = i / S;
    const x = X(u), y = Y(u) - leafWidth(u) * W * sideUp;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  for (let i = S; i >= 0; i--) {
    const u = i / S;
    ctx.lineTo(X(u), Y(u) + leafWidth(u) * W * sideDown);
  }
  ctx.closePath();
  ctx.fillStyle = grad(t, 1, 0.1 + 0.05 * k);
  ctx.fill();
  ctx.strokeStyle = grad(t, 0, 0.5 + 0.24 * k);
  ctx.lineWidth = lw;
  ctx.stroke();

  // midrib and side veins, each cut in short pieces so the light can run along them
  const pairs = r < 18 ? 4 : r < 42 ? 6 : 9;
  const M = r < 18 ? 8 : r < 42 ? 12 : 18;
  const steps = r < 18 ? 2 : r < 42 ? 3 : 5;
  for (let pass = 0; pass < 2; pass++) {
    for (let b = 0; b < 4; b++) {
      const f = (b + 0.5) / 4;
      ctx.strokeStyle = grad(t, 1 - f, 0.3 + 0.66 * f);
      ctx.lineWidth = pass === 0 ? lw * (1.15 + 0.5 * f) : lw * (0.75 + 0.4 * f);
      ctx.beginPath();
      if (pass === 0) {
        for (let i = 0; i < M; i++) {
          const u0 = -0.18 + (1.15 * i) / M, u1 = -0.18 + (1.15 * (i + 1)) / M;
          if (bucket(0.16 + 0.84 * veinLight((u0 + u1) * 0.5, front)) !== b) continue;
          ctx.moveTo(X(u0), Y(Math.max(0, u0))); ctx.lineTo(X(u1), Y(Math.max(0, u1)));
        }
      } else {
        for (let i = 0; i < pairs; i++) {
          const ui = 0.08 + (0.78 * (i + 0.3)) / pairs, ue = Math.min(0.97, ui + 0.17);
          const uc = ui + 0.05;
          for (let side = -1; side <= 1; side += 2) {
            const sc = side < 0 ? sideUp : sideDown;
            const px = X(ui), py = Y(ui);
            const cx = X(uc), cy = Y(uc) + side * leafWidth(uc) * W * sc * 0.45;
            const ex = X(ue), ey = Y(ue) + side * leafWidth(ue) * W * sc * 0.88;
            let lx = px, ly = py;
            for (let s = 1; s <= steps; s++) {
              const q = s / steps, iq = 1 - q;
              const qx = iq * iq * px + 2 * iq * q * cx + q * q * ex;
              const qy = iq * iq * py + 2 * iq * q * cy + q * q * ey;
              const d = ui + (q - 0.5 / steps) * 0.3;
              if (bucket(0.1 + 0.9 * veinLight(d, front)) === b) { ctx.moveTo(lx, ly); ctx.lineTo(qx, qy); }
              lx = qx; ly = qy;
            }
          }
        }
      }
      ctx.stroke();
    }
  }
  // the bead of light at the front of the pulse, running up the midrib
  if (r >= 18 && front > 0 && front < 0.96) {
    const bx = X(front), by = Y(front);
    const glow = Math.sin((front / 0.96) * Math.PI);
    ctx.fillStyle = grad(t, 0, 0.22 * glow);
    ctx.beginPath(); ctx.arc(bx, by, lw * 4.2, 0, TAU); ctx.fill();
    ctx.fillStyle = grad(t, 0, 0.95 * glow);
    ctx.beginPath(); ctx.arc(bx, by, lw * 1.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
};

export const iconsB: Record<'sun' | 'rain' | 'crystal' | 'moon' | 'pinecone' | 'ripples' | 'mushroom' | 'leaf', IconDraw> = {
  sun, rain, crystal, moon, pinecone, ripples, mushroom, leaf,
};
