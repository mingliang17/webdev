// Soft-body outlines and the liquid splatter used by the hero bubbles.

const POINTS = 40;
const ANGLES = Array.from({ length: POINTS }, (_, i) => (i / POINTS) * Math.PI * 2);
const COS = ANGLES.map(Math.cos);
const SIN = ANGLES.map(Math.sin);

/** A flat face: the outline may not pass distance `h` from the centre towards (nx, ny). */
export type Contact = { nx: number; ny: number; h: number };
/**
 * The outline is a circle plus a few ringing "liquid drop" modes, so a touch
 * anywhere reshapes the whole bubble. Each mode is [cos, sin, cosSpeed, sinSpeed].
 */
export type Outline = { modes: number[][] };

const ORDERS = [2, 3, 4]; // oval, triangular, square-ish
const GAIN = [0.7, 0.35, 0.15]; // how strongly a contact excites each
const STIFF = [0.035, 0.065, 0.1]; // higher orders wobble faster
const DAMPING = 0.9; // nearer 1 = rings for longer

export const newOutline = (): Outline => ({ modes: ORDERS.map(() => [0, 0, 0, 0]) });

/** Returns [x, y] offsets from the centre. The enclosed area is always that of the resting circle. */
export function shapeBubble(o: Outline, r: number, contacts: Contact[]): [number, number][] {
  o.modes.forEach((mode, k) => {
    let a = 0;
    let b = 0;
    for (const c of contacts) {
      const depth = Math.max(1 - c.h / r, 0);
      const angle = ORDERS[k] * Math.atan2(c.ny, c.nx);
      a -= depth * GAIN[k] * Math.cos(angle);
      b -= depth * GAIN[k] * Math.sin(angle);
    }
    mode[2] = (mode[2] + (a - mode[0]) * STIFF[k]) * DAMPING;
    mode[3] = (mode[3] + (b - mode[1]) * STIFF[k]) * DAMPING;
    mode[0] = Math.max(-0.035, Math.min(mode[0] + mode[2], 0.035));
    mode[1] = Math.max(-0.035, Math.min(mode[1] + mode[3], 0.035));
  });

  const raw = ANGLES.map((t) =>
    o.modes.reduce((s, m, k) => s + m[0] * Math.cos(ORDERS[k] * t) + m[1] * Math.sin(ORDERS[k] * t), 1),
  );
  const limit = COS.map((cos, i) =>
    contacts.reduce((min, c) => {
      const d = cos * c.nx + SIN[i] * c.ny;
      return d > 0.01 ? Math.min(min, Math.max(c.h / r / d, 0.82)) : min;
    }, 1.11),
  );
  // flatten against contacts, then regrow the free side until the area is restored
  let scale = 1;
  let s = raw;
  for (let n = 0; n < 4; n++) {
    s = raw.map((v, i) => Math.min(v * scale, limit[i]));
    scale /= Math.sqrt(s.reduce((sum, v) => sum + v * v, 0) / POINTS);
  }
  return s.map((v, i) => [COS[i] * v * r, SIN[i] * v * r]);
}

/** Jelly wobble: squashes along `angle` and bulges across it. */
export function pokeBubble(o: Outline, angle: number, strength: number) {
  o.modes[0][2] -= strength * Math.cos(2 * angle);
  o.modes[0][3] -= strength * Math.sin(2 * angle);
}

type Drop = { x: number; y: number; tx: number; ty: number; size: number; color: string; drip: number };

const COLORS = ["#CFF8FF", "#FFD6EE", "#DCFFD6", "#FFF4C9"];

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
