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
  inside: boolean; // fully below the top edge, so it can bounce off it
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
const GAP = 8; // clear space kept between bubbles, enough to cover their slight wobble
const COVERAGE = 0.3; // before SIZE_SCALE: share of the screen the bubbles aim to fill
const DROP_TIME = 150; // frames for the first bubble to reach the bottom; higher = weaker gravity
const DROP_SPACING = 0.07; // extra height between successive bubbles, as a share of the screen
const BOUNCE_SPEED = 4; // speed as gravity switches off, easing down to BALL_SPEED
const SETTLE = 0.98; // share of the extra speed kept each frame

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
    let releaseOrder: number[] = [];
    let spots: { x: number; y: number }[] = []; // where the drop-in ends
    let ranks: number[] = []; // lowest spot first
    let dropTime = 0; // frames of drop-in played so far
    let bouncing = reduced; // gravity is off
    let speed = BALL_SPEED;
    let held = -1; // the bubble under the pointer or with keyboard focus
    let focused = -1;
    let poppedAt = 0;
    let drops: ReturnType<typeof makeSplatter> = [];
    let last = performance.now();
    let frame = 0;
    const mouse = { x: -9999, y: -9999 };
    const hovered = ITEMS.map(() => false);
    const lights = ITEMS.map(() => ({ x: 0, y: 0 })); // -1..1, eased towards the pointer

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
      inside: reduced,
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
      });

      // shrink until every bubble has its own place on screen
      let packed = pack();
      while (!packed) {
        balls.forEach((b) => (b.r *= 0.96));
        packed = pack();
      }
      spots = packed;
      ranks = lowestFirst(spots.map((spot) => spot.y));
      balls.forEach((b, i) => {
        const el = ballRefs.current[i]!;
        el.style.width = el.style.height = `${(b.r * 2) / BOX}px`;
      });

      // the new size may leave bubbles touching, so move them apart
      if (falling) {
        const starts = balls.map((b) => ({ x: b.x0, y: b.y0, r: b.r }));
        const fixed = separate(starts) ? starts : spots;
        fixed.forEach((start, i) => ((balls[i].x0 = start.x), (balls[i].y0 = start.y)));
      } else if (bouncing && !separate(balls)) {
        balls.forEach((b, i) => ((b.x = spots[i].x), (b.y = spots[i].y), (b.inside = true)));
      }
    }

    // Finds a resting place for every bubble with no two touching, filling from
    // the bottom up. Returns null if they cannot all fit at their current size.
    function pack() {
      const placed: { x: number; y: number }[] = [];
      const done: number[] = [];
      const biggestFirst = balls.map((_, i) => i).sort((i, j) => balls[j].r - balls[i].r);

      for (const i of biggestFirst) {
        const { r } = balls[i];
        const lane = (width * (i + 0.5)) / balls.length;
        const max = Math.max(width - r, r);
        let best = { x: r, y: -Infinity };
        for (let step = 0; step <= 200; step++) {
          const x = r + ((max - r) * step) / 200;
          let y = height - r;
          for (const j of done) {
            const reach = r + balls[j].r + GAP;
            const dx = x - placed[j].x;
            if (Math.abs(dx) < reach) y = Math.min(y, placed[j].y - Math.sqrt(reach * reach - dx * dx));
          }
          if (y > best.y + 1 || (y > best.y - 1 && Math.abs(x - lane) < Math.abs(best.x - lane))) best = { x, y };
        }
        if (best.y - r < 0 || r * 2 > width) return null;
        placed[i] = best;
        done.push(i);
      }
      return placed;
    }

    // Moves overlapping bubbles apart while keeping them on screen. The held
    // bubble stays put unless that leaves no other way to separate them.
    // Returns false if they are too jammed to separate.
    function separate(list: { x: number; y: number; r: number; inside?: boolean }[], still?: object) {
      for (let pass = 0; pass < 100; pass++) {
        for (const b of list) {
          b.x = clamp(b.x, b.r, width - b.r);
          // bubbles still on their way in may be above the top edge
          b.y = clamp(b.y, b.inside === false ? -Infinity : b.r, height - b.r);
        }
        let worst = 0;
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            const a = list[i];
            const c = list[j];
            const dx = c.x - a.x;
            const dy = c.y - a.y;
            const dist = Math.hypot(dx, dy) || 1;
            const overlap = a.r + c.r + GAP - dist;
            if (overlap <= 0) continue;
            worst = Math.max(worst, overlap);
            const nx = dx / dist;
            const ny = dy / dist;
            const share = pass < 50 && a === still ? 0 : pass < 50 && c === still ? 1 : 0.5;
            a.x -= nx * overlap * share;
            a.y -= ny * overlap * share;
            c.x += nx * overlap * (1 - share);
            c.y += ny * overlap * (1 - share);
          }
        }
        if (worst < 0.5) return true;
      }
      return false;
    }

    // Position of each value when sorted from largest (lowest on screen) down.
    function lowestFirst(ys: number[]) {
      const rank = new Array<number>(ys.length);
      ys.map((_, i) => i)
        .sort((i, j) => ys[j] - ys[i])
        .forEach((i, n) => (rank[i] = n));
      return rank;
    }

    // The bubbles fall together under light gravity. Those that start higher stay
    // higher, so none can overlap. Gravity switches off when the first one lands.
    function stepIntro(dt: number) {
      dropTime += dt;
      const gravity = (2 * height) / DROP_TIME ** 2;
      const fallen = Math.min((gravity * dropTime ** 2) / 2, height);
      balls.forEach((b, i) => {
        b.x = spots[i].x;
        b.y = spots[i].y - height - ranks[i] * height * DROP_SPACING + fallen;
        b.inside = b.y >= b.r;
      });
      if (fallen < height) return;

      bouncing = true;
      speed = BOUNCE_SPEED;
      balls.forEach((b, i) => {
        // those on screen bounce up and outwards; the rest carry on down into view
        const heading = ((i + 0.5) / balls.length) * Math.PI;
        b.vx = b.inside ? Math.cos(heading) * speed : 0;
        b.vy = b.inside ? -Math.sin(heading) * speed : speed;
      });
    }

    // Billiard motion with no gravity.
    function stepBubbles(dt: number) {
      speed = BALL_SPEED + (speed - BALL_SPEED) * SETTLE ** dt;
      const still = balls[held];

      for (const b of balls) {
        if (b === still) continue;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y >= b.r) b.inside = true;
        if (b.x - b.r < 0) b.vx = Math.abs(b.vx);
        else if (b.x + b.r > width) b.vx = -Math.abs(b.vx);
        if (b.y - b.r < 0 && b.inside) b.vy = Math.abs(b.vy);
        else if (b.y + b.r > height) b.vy = -Math.abs(b.vy);
      }

      // bounce off each other
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i];
          const c = balls[j];
          const dx = c.x - a.x;
          const dy = c.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist >= a.r + c.r + GAP) continue;
          const nx = dx / dist;
          const ny = dy / dist;
          if (a === still || c === still) {
            // bounce off the paused bubble as if it were a wall
            const other = a === still ? c : a;
            const side = a === still ? 1 : -1;
            const towards = (other.vx * nx + other.vy * ny) * side;
            if (towards >= 0) continue;
            other.vx -= 2 * towards * nx * side;
            other.vy -= 2 * towards * ny * side;
            continue;
          }
          const vn = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
          if (vn > 0) continue;
          a.vx += nx * vn;
          a.vy += ny * vn;
          c.vx -= nx * vn;
          c.vy -= ny * vn;
        }
      }
      separate(balls, still);

      // keep a steady speed
      for (const b of balls) {
        if (b === still) continue;
        // bubbles not yet in view head straight down until they are
        if (!b.inside) (b.vx = 0), (b.vy = 1);
        const current = Math.hypot(b.vx, b.vy) || 1;
        b.vx *= speed / current;
        b.vy *= speed / current;
      }
    }

    // Straight down from where each bubble broke loose. Lower bubbles move first
    // and each one stops on whatever is beneath it.
    function stepFall(fall: number) {
      const order = balls.map((_, i) => i).sort((i, j) => releaseOrder[i] - releaseOrder[j]);
      order.forEach((i, rank) => {
        const b = balls[i];
        const t = clamp((fall - rank * 0.035) / (1 - rank * 0.035));
        const floorY = Math.max(b.y0, height - b.r);
        let y = b.y0 + (floorY - b.y0) * t * t;
        for (const j of order.slice(0, rank)) {
          const c = balls[j];
          const reach = Math.min(b.r + c.r + GAP, Math.hypot(b.x0 - c.x0, b.y0 - c.y0));
          const dx = b.x0 - c.x0;
          if (Math.abs(dx) < reach) y = Math.min(y, c.y - Math.sqrt(reach * reach - dx * dx));
        }
        b.x = b.x0;
        b.y = y;
      });
    }

    function contactsFor(b: Ball): Contact[] {
      // bubbles still dropping in stay perfectly round
      if (!falling && !bouncing) return [];
      const list: Contact[] = [
        { nx: -1, ny: 0, h: Math.max(b.x, b.r * 0.96) },
        { nx: 1, ny: 0, h: Math.max(width - b.x, b.r * 0.96) },
        { nx: 0, ny: 1, h: Math.max(height - b.y, b.r * 0.96) },
      ];
      if (!falling && b.inside) list.push({ nx: 0, ny: -1, h: Math.max(b.y, b.r * 0.96) });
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

      // break loose: remember where each bubble was, then pull straight down to the bottom
      if (fall > 0 && !falling) {
        balls.forEach((b) => ((b.x0 = b.x), (b.y0 = b.y)));
        releaseOrder = lowestFirst(balls.map((b) => b.y0));
      }
      // back at the top: carry on from where they left off
      if (fall === 0 && falling) balls.forEach((b) => ((b.x = b.x0), (b.y = b.y0)));
      falling = fall > 0;

      if (falling) {
        if (!reduced) stepFall(fall);
      } else if (!bouncing) stepIntro(dt);
      else if (!reduced) {
        const hit = balls.findIndex((b) => Math.hypot(mouse.x - b.x, mouse.y - b.y) < b.r);
        // stay with the bubble already held while the pointer is still on it
        const kept = balls[held] && Math.hypot(mouse.x - balls[held].x, mouse.y - balls[held].y) < balls[held].r;
        held = focused >= 0 ? focused : kept ? held : hit;
        stepBubbles(dt);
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
    // reduced motion: start at rest, otherwise start just above the screen
    balls.forEach((b, i) => {
      b.x = spots[i].x;
      b.y = spots[i].y - (reduced ? 0 : height + ranks[i] * height * DROP_SPACING);
    });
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
    const focus = (e: FocusEvent) => {
      const link = e.target as HTMLElement;
      // only for keyboard focus, so a tapped bubble is not left paused
      focused = link.matches(":focus-visible") ? ballRefs.current.findIndex((el) => el?.contains(link)) : -1;
    };
    const blur = () => (focused = -1);
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    layer.addEventListener("focusin", focus);
    layer.addEventListener("focusout", blur);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", press);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointercancel", leave);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      layer.removeEventListener("focusin", focus);
      layer.removeEventListener("focusout", blur);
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