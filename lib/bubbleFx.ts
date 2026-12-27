// Soft-body outlines and the liquid splatter used by the hero bubbles.

const POINTS = 40;
const ANGLES = Array.from({ length: POINTS }, (_, i) => (i / POINTS) * Math.PI * 2);
const COS = ANGLES.map(Math.cos);
const SIN = ANGLES.map(Math.sin);

/** A flat face: the outline may not pass distance `h` from the centre towards (nx, ny). */
export type Contact = { nx: number; ny: number; h: number };
export type Outline = { s: number[]; v: number[] };

export const newOutline = (): Outline => ({ s: Array(POINTS).fill(1), v: Array(POINTS).fill(0) });

/**
 * Flattens the outline against its contacts, bulges the free side to keep the
 * area roughly constant, and springs towards that shape so it wobbles on release.
 * Returns [x, y] offsets from the centre.
 */
export function shapeBubble(o: Outline, r: number, contacts: Contact[]): [number, number][] {
  const limit = COS.map((cos, i) =>
    Math.max(
      0.85,
      contacts.reduce((m, c) => {
        const d = cos * c.nx + SIN[i] * c.ny;
        return d > 0.01 ? Math.min(m, c.h / r / d) : m;
      }, 2),
    ),
  );
  const lost = limit.reduce((sum, l) => sum + Math.max(1 - l, 0), 0) / POINTS;

  return o.s.map((s, i) => {
    const target = Math.min(limit[i], 1 + lost * 0.2, 1.015);
    o.v[i] = (o.v[i] + (target - s) * 0.32) * 0.55; // lower damping = firmer bubble
    o.s[i] = Math.max(0.85, Math.min(s + o.v[i], limit[i], 1.018));
    return [COS[i] * o.s[i] * r, SIN[i] * o.s[i] * r];
  });
}

/** Jelly wobble: squashes along `angle` and bulges across it. */
export function pokeBubble(o: Outline, angle: number, strength: number) {
  ANGLES.forEach((a, i) => (o.v[i] -= strength * Math.cos(2 * (a - angle))));
}

type Drop = { x: number; y: number; tx: number; ty: number; size: number; color: string; drip: number };

const COLORS = ["#FF6B35", "#FF4E86", "#C6E23D", "#FFC94D"];

/** Each burst bubble throws liquid towards slightly random spots near the corners. */
export function makeSplatter(bursts: { x: number; y: number }[], w: number, h: number): Drop[] {
  const spread = Math.min(w, h) * 0.2;
  return bursts.flatMap((b, n) =>
    Array.from({ length: 16 }, (_, i) => {
      const corner = (n + i) % 4;
      const inX = Math.random() ** 2 * spread;
      const inY = Math.random() ** 2 * spread;
      return {
        x: b.x,
        y: b.y,
        tx: corner % 2 ? w - inX : inX,
        ty: corner > 1 ? h - inY : inY,
        size: 3 + Math.random() ** 3 * Math.min(w, h) * 0.035,
        color: COLORS[(n + i) % COLORS.length],
        drip: Math.random() < 0.3 ? 20 + Math.random() * 60 : 0,
      };
    }),
  );
}

/** `age` is milliseconds since the pop. */
export function drawSplatter(ctx: CanvasRenderingContext2D, drops: Drop[], age: number) {
  const t = Math.min(age / 700, 1);
  const e = 1 - (1 - t) ** 3;
  const landed = Math.min(Math.max((age - 700) / 1200, 0), 1);

  drops.forEach((d) => {
    const x = d.x + (d.tx - d.x) * e;
    const y = d.y + (d.ty - d.y) * e - Math.sin(Math.PI * t) * 120;
    ctx.fillStyle = ctx.strokeStyle = d.color;
    ctx.beginPath();
    ctx.arc(x, y, d.size * (t < 1 ? 1 : 1.35), 0, Math.PI * 2);
    ctx.fill();

    if (t < 1) return;
    // satellite flecks around each landed blob
    for (let k = 0; k < 5; k++) {
      const a = k * 1.26 + d.size;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * d.size * 2.1, y + Math.sin(a) * d.size * 2.1, d.size * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    if (d.drip) {
      ctx.lineCap = "round";
      ctx.lineWidth = d.size * 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + d.drip * landed);
      ctx.stroke();
    }
  });
}
