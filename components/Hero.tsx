"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { bubbles } from "@/lib/bubbles";
import { newOutline, shapeBubble, pokeBubble, makeSplatter, drawSplatter, type Contact, type Outline } from "@/lib/bubbleFx";

type TextBubble = {
  id: string;
  text: string;
  baseRadius: number;
  tone: "title" | "sun" | "citrus" | "lime";
  isTitle?: boolean;
  isHeading?: boolean;
};

type Item =
  | { kind: "image"; id: string; href: string; title: string; subtitle?: string; image: string; baseRadius: number }
  | { kind: "text"; id: string; text: string; tone: TextBubble["tone"]; isTitle?: boolean; isHeading?: boolean; baseRadius: number };

type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  x0: number;
  y0: number;
  entered: boolean;
  outline: Outline;
};

const BASE_RADII = [260, 260, 260, 150, 150];
const TEXT_BUBBLES: TextBubble[] = [
  {
    id: "text-1",
    text: "Creating wealth builds financial freedom, while maintaining good health brings happiness and energy. Both are essential for living a successful, balanced, and fulfilling life.",
    baseRadius: 175,
    tone: "sun",
  },
  {
    id: "text-2",
    text: "How to Maintain Good Health – Prevention Is Better Than Cure",
    baseRadius: 120,
    tone: "citrus",
    isHeading: true,
  },
  {
    id: "text-3",
    text: "Maintain good health through balanced meals, regular exercise, sufficient sleep, and routine check-ups. Prevention today supports a healthier future.",
    baseRadius: 165,
    tone: "lime",
  },
];

const ITEMS: Item[] = [
  ...bubbles.map((b, i) => ({
    kind: "image" as const,
    id: `bubble-${b.id}`,
    href: b.href,
    title: b.title,
    subtitle: b.subtitle,
    image: b.image,
    baseRadius: BASE_RADII[i % BASE_RADII.length],
  })),
  ...TEXT_BUBBLES.map((t) => ({ kind: "text" as const, ...t })),
];

const SIZE_SCALE = 1.3;
const BOX = 0.9; // bubble radius as a share of its DOM box, leaving room to bulge

// Motion tuning (per 60fps frame)
const BALL_SPEED = 1.5; // constant travel speed once the billiard motion starts (slowed)
const WALL_BOUNCE = 1; // perfect reflection off the container walls
const SOFTNESS = 0.005; // higher = firmer bounces, less squishing
const MAX_SPEED = 6; // ceiling so collisions can't run away
const ENTER_GRAVITY = 0.25; // downward pull during the initial drop-in (slowed)
const ENTER_MAX_SPEED = 3.5; // cap on fall speed during entrance (slowed)
const LANDING_GAP = 3; // space between bubbles once they have dropped
const COVERAGE = 0.3; // before SIZE_SCALE: leaves room to roam and to land without overlapping

// Scroll tuning
const TRAVEL_VH = 260; // scroll distance of the whole transition (longer = slower)
const FALL_START = 0.12; // progress at which the bubbles break loose
const POP_AT = 0.995; // burst as Contact reaches the top of the screen
const CONTACT_DELAY = 900; // ms after the pop before Contact fades in
const CONTACT_FADE = 800;

const clamp = (n: number, min = 0, max = 1) => Math.min(Math.max(n, min), max);

export default function Hero({ children }: { children: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const contactRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ballRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadowRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const section = sectionRef.current!;
    const stage = stageRef.current!;
    const title = titleRef.current!;
    const label = labelRef.current!;
    const layer = layerRef.current!;
    const contact = contactRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let falling = false;
    let landing: { x: number; y: number }[] = [];
    let poppedAt = 0;
    let drops: ReturnType<typeof makeSplatter> = [];
    let last = performance.now();
    let frame = 0;
    const mouse = { x: -9999, y: -9999 };
    const hovered = ITEMS.map(() => false);
    const lights = ITEMS.map(() => ({ x: 0, y: 0 })); // -1..1, eased towards the pointer

    // Track whether the first bubble has reached the bottom (switches on billiard motion)
    let billiardsActive = false;
    // Track whether the reader has scrolled down at all (switches on the exit animation)
    let scrolledDown = false;
    let lastScrollY = typeof window !== "undefined" ? window.scrollY : 0;

    function poke(i: number, strength: number) {
      const b = balls[i];
      if (!reduced) pokeBubble(b.outline, Math.atan2(mouse.y - b.y, mouse.x - b.x), strength);
    }

    const balls: Ball[] = ITEMS.map(() => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      r: 0,
      x0: 0,
      y0: 0,
      entered: reduced,
      outline: newOutline(),
    }));

    function resize() {
      width = stage.clientWidth;
      height = stage.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // size the bubbles so they fit the full page, keeping their proportions
      const radii = ITEMS.map((item) => item.baseRadius);
      const free = width * height;
      const k = Math.min(
        1,
        Math.sqrt((free * COVERAGE) / radii.reduce((s, r) => s + Math.PI * r * r, 0)),
        (Math.min(width, height) * 0.45) / Math.max(...radii),
      );
      const fitCap = (Math.min(width, height) * 0.49) / Math.max(...radii);
      balls.forEach((b, i) => {
        // text bubbles have a minimum size, so their words still fit on phones
        const floor = ITEMS[i].kind === "text" ? 0.48 : 0;
        b.r = radii[i] * Math.min(Math.max(k * SIZE_SCALE, floor), fitCap);
        const el = ballRefs.current[i]!;
        el.style.width = el.style.height = `${(b.r * 2) / BOX}px`;
      });
      if (falling) landing = landingSpots();
    }

    // Where each bubble comes to rest: as low as it can go without touching one
    // already placed, and as close as possible to the column it fell from.
    function landingSpots() {
      const spots: { x: number; y: number }[] = [];
      const placed: number[] = [];
      const lowestFirst = balls.map((_, i) => i).sort((i, j) => balls[j].y0 - balls[i].y0);

      for (const i of lowestFirst) {
        const { r, x0 } = balls[i];
        const min = r;
        const max = Math.max(width - r, r);
        let best = { x: min, y: -Infinity };
        for (let step = 0; step <= 200; step++) {
          const x = min + ((max - min) * step) / 200;
          let y = height - r;
          for (const j of placed) {
            const reach = r + balls[j].r + LANDING_GAP;
            const dx = x - spots[j].x;
            if (Math.abs(dx) < reach) y = Math.min(y, spots[j].y - Math.sqrt(reach * reach - dx * dx));
          }
          if (y > best.y + 1 || (y > best.y - 1 && Math.abs(x - x0) < Math.abs(best.x - x0))) best = { x, y };
        }
        spots[i] = best;
        placed.push(i);
      }
      return spots;
    }

    // Pushes bubbles apart while they are on their way down, so none overlap.
    function separate(strength: number) {
      for (let pass = 0; pass < 20; pass++) {
        for (let i = 0; i < balls.length; i++) {
          for (let j = i + 1; j < balls.length; j++) {
            const a = balls[i];
            const c = balls[j];
            const dx = c.x - a.x;
            const dy = c.y - a.y;
            const dist = Math.hypot(dx, dy) || 1;
            const overlap = a.r + c.r + LANDING_GAP - dist;
            if (overlap <= 0) continue;
            const f = (overlap / 2) * strength;
            a.x -= (dx / dist) * f;
            a.y -= (dy / dist) * f;
            c.x += (dx / dist) * f;
            c.y += (dy / dist) * f;
          }
        }
        for (const b of balls) {
          b.x = clamp(b.x, b.r, width - b.r);
          b.y = Math.min(b.y, height - b.r);
        }
      }
    }

    // Constant-velocity billiard motion: travel, reflect off walls, collide elastically.
    function billiard(dt: number) {
      for (const b of balls) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }

      // wall collisions (perfect reflection, keeping speed constant)
      for (const b of balls) {
        if (b.x - b.r < 0) {
          b.x = b.r;
          b.vx = Math.abs(b.vx) * WALL_BOUNCE;
        } else if (b.x + b.r > width) {
          b.x = width - b.r;
          b.vx = -Math.abs(b.vx) * WALL_BOUNCE;
        }
        if (b.y - b.r < 0) {
          b.y = b.r;
          b.vy = Math.abs(b.vy) * WALL_BOUNCE;
        } else if (b.y + b.r > height) {
          b.y = height - b.r;
          b.vy = -Math.abs(b.vy) * WALL_BOUNCE;
        }
      }

      // bubble-bubble elastic collisions (equal mass impulse along the normal)
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i];
          const c = balls[j];
          const dx = c.x - a.x;
          const dy = c.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          const overlap = a.r + c.r - dist;
          if (overlap <= 0) continue;

          const nx = dx / dist;
          const ny = dy / dist;

          const corr = overlap * 0.5;
          a.x -= nx * corr;
          a.y -= ny * corr;
          c.x += nx * corr;
          c.y += ny * corr;

          const rvx = c.vx - a.vx;
          const rvy = c.vy - a.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn > 0) continue;

          const impulse = vn;
          a.vx += nx * impulse;
          a.vy += ny * impulse;
          c.vx -= nx * impulse;
          c.vy -= ny * impulse;
        }
      }

      // renormalize to the constant target speed so energy stays stable
      for (const b of balls) {
        const speed = Math.hypot(b.vx, b.vy) || 1;
        const scale = BALL_SPEED / speed;
        b.vx = clamp(b.vx * scale, -MAX_SPEED, MAX_SPEED);
        b.vy = clamp(b.vy * scale, -MAX_SPEED, MAX_SPEED);
      }
    }

    function drift(dt: number) {
      for (const b of balls) {
        if (!b.entered) {
          // initial entrance: fall down from above the viewport until inside the page
          b.vy = Math.min(b.vy + ENTER_GRAVITY * dt, ENTER_MAX_SPEED);
          b.vx *= 0.985 ** dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          const push = (overlap: number) => Math.max(overlap, 0) * SOFTNESS * 4 * dt;
          b.vx += push(b.r - b.x) - push(b.x + b.r - width);
          b.x = clamp(b.x, b.r * 0.97, width - b.r * 0.97);
          b.vy -= push(b.y + b.r - height);
          if (b.y > height - b.r * 0.97) b.y = height - b.r * 0.97;

          if (b.y >= b.r * 1.05) {
            b.entered = true;
            // head off in any direction rather than carrying on downwards
            const heading = Math.random() * Math.PI * 2;
            b.vx = Math.cos(heading) * MAX_SPEED * 0.6;
            b.vy = Math.sin(heading) * MAX_SPEED * 0.6;
          }
          continue;
        }

        if (!reduced) {
          // Brownian jostling: strong random impulse each frame drives continuous drift
          b.vx += (Math.random() - 0.5) * 0.55 * Math.sqrt(dt);
          b.vy += (Math.random() - 0.5) * 0.55 * Math.sqrt(dt);
        }
        // a bubble under the pointer holds still so it can be read and clicked;
        // one just outside it is nudged away
        const dx = b.x - mouse.x;
        const dy = b.y - mouse.y;
        const dist = Math.hypot(dx, dy) || 1;
        let drag = 0.975;
        if (dist < b.r) drag = 0.9;
        else if (dist < b.r + 60) {
          b.vx += (dx / dist) * 0.09 * dt;
          b.vy += (dy / dist) * 0.09 * dt;
        }
        b.vx = clamp(b.vx * drag ** dt, -MAX_SPEED, MAX_SPEED);
        b.vy = clamp(b.vy * drag ** dt, -MAX_SPEED, MAX_SPEED);
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // firm walls: barely flatten on contact
        const push = (overlap: number) => Math.max(overlap, 0) * SOFTNESS * 4 * dt;
        b.vx += push(b.r - b.x) - push(b.x + b.r - width);
        b.vy += push(b.r - b.y) - push(b.y + b.r - height);
        b.x = clamp(b.x, b.r * 0.97, width - b.r * 0.97);
        b.y = clamp(b.y, b.r * 0.97, height - b.r * 0.97);
      }

      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i];
          const c = balls[j];
          // avoid pushing bubbles back up while both are still above the top edge
          if ((!a.entered && a.y + a.r <= 0) || (!c.entered && c.y + c.r <= 0)) continue;
          const dx = c.x - a.x;
          const dy = c.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          const overlap = a.r + c.r - dist;
          if (overlap <= 0) continue;
          const nx = dx / dist;
          const ny = dy / dist;
          // gently separate overlapping bubbles so they only flatten slightly
          const sep = overlap * 0.15;
          a.x -= nx * sep;
          a.y -= ny * sep;
          c.x += nx * sep;
          c.y += ny * sep;
          const f = overlap * SOFTNESS * dt;
          a.vx -= nx * f;
          a.vy -= ny * f;
          c.vx += nx * f;
          c.vy += ny * f;
        }
      }
    }

    function contactsFor(b: Ball): Contact[] {
      const list: Contact[] = [
        { nx: -1, ny: 0, h: b.x },
        { nx: 1, ny: 0, h: width - b.x },
        { nx: 0, ny: 1, h: height - b.y },
      ];
      if (!falling && b.entered) list.push({ nx: 0, ny: -1, h: b.y });
      for (const c of balls) {
        if (c === b) continue;
        const dx = c.x - b.x;
        const dy = c.y - b.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d >= b.r + c.r) continue;
        const h = (d * d + b.r * b.r - c.r * c.r) / (2 * d);
        list.push({ nx: dx / d, ny: dy / d, h: Math.max(h, b.r * 0.96) });
      }
      return list;
    }

    function progress() {
      const travel = section.offsetHeight - stage.offsetHeight;
      return clamp(-section.getBoundingClientRect().top / travel);
    }

    function tick(now: number) {
      const dt = clamp((now - last) / 16.67, 0, 2);
      last = now;
      const p = progress();
      const fall = clamp((p - FALL_START) / (POP_AT - FALL_START));

      // Detect first downward scroll: once the user scrolls down at all, the
      // exit animation is allowed to take over.
      const sy = window.scrollY;
      if (sy > lastScrollY + 1) scrolledDown = true;
      lastScrollY = sy;

      // break loose: remember where each bubble was, then let gravity take over
      if (fall > 0 && !falling) {
        balls.forEach((b) => ((b.entered = true), (b.x0 = b.x), (b.y0 = b.y)));
        landing = landingSpots();
      }
      if (fall === 0 && falling) balls.forEach((b) => ((b.x = b.x0), (b.y = b.y0), (b.vx = b.vy = 0)));
      falling = fall > 0;

      // While waiting for the first bubble to reach the bottom, keep the
      // entrance gravity running. Once the first bubble has touched the
      // bottom, all bubbles switch to the gravity-free billiard motion.
      if (!falling) {
        if (!billiardsActive) {
          // run the original entrance logic until a bubble hits the bottom
          drift(dt);
          if (balls.some((b) => b.entered)) {
            billiardsActive = true;
            // give every bubble a deterministic velocity for the billiard phase
            balls.forEach((b, i) => {
              const angle = (i / balls.length) * Math.PI * 2 + Math.PI / 4;
              b.vx = Math.cos(angle) * BALL_SPEED;
              b.vy = Math.sin(angle) * BALL_SPEED;
              b.entered = true;
            });
          }
        } else {
          // gravity-free continuous billiard motion
          billiard(dt);
        }
      } else if (!reduced) {
        // exit animation: gravity drop to non-overlapping landing spots.
        // Guard landing[i] in case a frame runs before landingSpots() populated it.
        if (landing.length !== balls.length) landing = landingSpots();
        balls.forEach((b, i) => {
          const spot = landing[i];
          if (!spot) return; // skip this frame rather than throw
          const delay = i * 0.06;
          const t = clamp((fall - delay) / (1 - delay));
          b.x = b.x0 + (spot.x - b.x0) * t;
          b.y = b.y0 + (spot.y - b.y0) * t * t;
        });
        separate(clamp(fall * 5));
      }

      if (fall === 1 && !poppedAt) {
        poppedAt = now;
        drops = reduced ? [] : makeSplatter(balls, width, height);
      } else if (fall < 1) poppedAt = 0;

      balls.forEach((b, i) => {
        const el = ballRefs.current[i]!;
        const half = b.r / BOX;
        const pts = shapeBubble(b.outline, b.r, contactsFor(b));
        const path = "M" + pts.map(([x, y]) => `${(50 + (x / half) * 50).toFixed(2)} ${(50 + (y / half) * 50).toFixed(2)}`).join("L") + "Z";
        el.style.transform = `translate3d(${b.x - half}px, ${b.y - half}px, 0)`;

        // shadow falls below and slightly to the right of each bubble
        const shadow = shadowRefs.current[i]!;
        shadow.style.width = shadow.style.height = `${b.r * 2.3}px`;
        shadow.style.transform = `translate3d(${b.x - b.r * 1.07}px, ${b.y - b.r * 0.93}px, 0)`;

        // subtle wobble as the pointer touches a bubble
        const inside = !falling && Math.hypot(mouse.x - b.x, mouse.y - b.y) < b.r;
        if (inside && !hovered[i]) poke(i, 0.004);
        hovered[i] = inside;

        // highlights and image parallax follow the pointer
        const light = lights[i];
        const active = mouse.x > -9999;
        light.x += ((active ? clamp((mouse.x - b.x) / (width / 2), -1, 1) : 0) - light.x) * 0.08;
        light.y += ((active ? clamp((mouse.y - b.y) / (height / 2), -1, 1) : 0) - light.y) * 0.08;
        el.style.setProperty("--lx", `${32 + light.x * 18}%`);
        el.style.setProperty("--ly", `${26 + light.y * 16}%`);
        el.style.setProperty("--px", `${-light.x * b.r * 0.05}px`);
        el.style.setProperty("--py", `${-light.y * b.r * 0.05}px`);
        const face = el.querySelector<HTMLElement>(".bubble-face")!;
        face.style.clipPath = `polygon(${pts.map(([x, y]) => `${50 + (x / half) * 50}% ${50 + (y / half) * 50}%`).join(",")})`;
        el.querySelector(".bubble-rim")!.setAttribute("d", path);
      });

      const age = poppedAt ? now - poppedAt : 0;
      // how far the reader has scrolled on past the top of Contact
      const beyond = Math.max(-contact.parentElement!.getBoundingClientRect().top, 0);
      const past = beyond > height * 0.25;
      const shown = poppedAt ? (past ? 1 : clamp((age - CONTACT_DELAY) / CONTACT_FADE)) : 0;
      const hidden = poppedAt ? "hidden" : "visible";

      layer.style.visibility = hidden;
      layer.style.opacity = String(reduced ? 1 - fall : 1);
      layer.style.pointerEvents = falling ? "none" : "auto";
      title.style.opacity = label.style.opacity = String(clamp(1 - fall * 2));
      contact.style.opacity = String(shown);
      contact.style.transform = `translate3d(0, ${(1 - shown) * 30}px, 0)`;
      contact.inert = shown < 0.5;
      contact.style.pointerEvents = shown < 0.5 ? "none" : "auto";

      ctx.clearRect(0, 0, width, height);
      if (poppedAt) {
        // the splatter stays on screen, so fade it as the reader moves down
        ctx.globalAlpha = (0.9 - shown * 0.35) * clamp(1 - beyond / (height * 0.4));
        drawSplatter(ctx, drops, age);
      }

      frame = requestAnimationFrame(tick);
    }

    resize();
    if (reduced) {
      // reduced motion: start already spread across the full page
      balls.forEach((b, i) => {
        b.x = clamp((width * (i + 0.5)) / balls.length, b.r, width - b.r);
        b.y = clamp(height * (i % 2 ? 0.68 : 0.32), b.r, height - b.r);
      });
    } else {
      // spawn above the top edge with staggered heights so they cascade in
      const order = balls.map((_, i) => i).sort(() => Math.random() - 0.5);
      order.forEach((idx, step) => {
        const b = balls[idx];
        const laneX = (width * (idx + 0.5)) / balls.length;
        b.x = clamp(laneX + (Math.random() - 0.5) * 40, b.r, width - b.r);
        b.y = -b.r - 24 - step * 80 - Math.random() * 40;
        b.vx = (Math.random() - 0.5) * 0.3;
        b.vy = 1.5;
      });
    }
    frame = requestAnimationFrame(tick);

    const move = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const leave = () => (mouse.x = mouse.y = -9999);
    const press = (e: PointerEvent) => {
      move(e);
      balls.forEach((b, i) => Math.hypot(mouse.x - b.x, mouse.y - b.y) < b.r && poke(i, 0.01));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", press);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointercancel", leave);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", press);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointercancel", leave);
    };
  }, []);

  return (
    <>
    <section ref={sectionRef} className="relative" style={{ height: `calc(100svh + ${TRAVEL_VH}vh)` }}>
      <div ref={stageRef} className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[linear-gradient(180deg,var(--color-cream),pink)]">
        <div
          ref={labelRef}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 pointer-events-none text-center text-ink/55 text-lg whitespace-nowrap"
        >
          Here are some choices:
        </div>

        <div ref={titleRef} className="absolute inset-0 z-10 pointer-events-none flex items-center justify-center text-center px-4">
          <h1 className="hero-title">Health is Wealth</h1>
        </div>

        <div ref={layerRef} className="absolute inset-0 z-20 [&>div]:pointer-events-none">
          {/* shadows first, so none is painted over a neighbouring bubble */}
          {ITEMS.map((item, i) => (
            <span
              key={item.id}
              ref={(el) => {
                shadowRefs.current[i] = el;
              }}
              className="bubble-shadow"
              aria-hidden="true"
            />
          ))}
          {ITEMS.map((item, i) => (
            <div
              key={item.id}
              ref={(el) => {
                ballRefs.current[i] = el;
              }}
              className="absolute top-0 left-0 will-change-transform"
            >
              {item.kind === "image" ? (
                <Link href={item.href} className="bubble" aria-label={`Open ${item.title}`}>
                  <span className="bubble-face">
                    <img src={item.image} alt="" className="bubble-image" />
                    <span className="bubble-lens" aria-hidden="true" />
                    <span className="bubble-film" aria-hidden="true" />
                    <span className="bubble-shine" aria-hidden="true" />
                    <span className="bubble-content">
                      <span className="bubble-title">{item.title}</span>
                      {item.subtitle && <span className="bubble-subtitle">{item.subtitle}</span>}
                    </span>
                  </span>
                  <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible pointer-events-none" aria-hidden="true">
                    <path className="bubble-rim" />
                  </svg>
                </Link>
              ) : (
                <div className={`bubble bubble-text bubble-text-${item.tone}`}>
                  <span className="bubble-face">
                    <span className="bubble-lens" aria-hidden="true" />
                    <span className="bubble-film" aria-hidden="true" />
                    <span className="bubble-shine" aria-hidden="true" />
                    <span
                      className={
                        item.isTitle
                          ? "bubble-text-copy bubble-text-title"
                          : item.isHeading
                            ? "bubble-text-copy bubble-text-heading"
                            : "bubble-text-copy"
                      }
                    >
                      {item.text}
                    </span>
                  </span>
                  <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible pointer-events-none" aria-hidden="true">
                    <path className="bubble-rim" />
                  </svg>
                </div>
              )}
            </div>
          ))}
        </div>

      </div>
    </section>

    {/* Contact sits in normal page flow, so it can grow. It overlaps the end of
        the hero by one screen and stays invisible until the bubbles have popped. */}
    <div id="contact" className="relative z-10 -mt-[100svh]">
      <div ref={contactRef} className="opacity-0 pointer-events-none">
        {children}
      </div>
    </div>
    <canvas ref={canvasRef} className="fixed top-0 left-0 z-40 h-[100svh] w-full pointer-events-none" aria-hidden="true" />
    </>
  );
}