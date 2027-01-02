"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { causticTile } from "@/lib/caustics";
import ForestBackground from "@/components/ForestBackground";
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
  outline: Outline;
};

const BASE_RADII = [260, 260, 260, 150, 150];
const TEXT_BUBBLES: TextBubble[] = [
  {
    id: "text-1",
    text: "The Immune System is the Best Doctor of the Human Body",
    baseRadius: 175,
    tone: "sun",
  },

  {
    id: "text-3",
    text: "Prevention Is Better Than Cure. \n 预防胜于治疗",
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
const SQUEEZE = 0.05; // how far (share of radius) bubbles press into each other and the walls
const GRAVITY = 0.3; // px per frame² for the drop-in
const MAX_ENTRY_SPEED = 7; // speed cap when the drop turns into bouncing
// Scroll tuning
const TRAVEL_VH = 260; // scroll distance of the whole transition (longer = slower)
const FALL_START = 0.12; // progress at which the bubbles break loose
const POP_AT = 0.97; // a little short of the end, so it is always reachable
const FALL_FRAMES = 55; // shortest time for the full fall (about 0.9s at 60fps)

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
    section.parentElement!.style.setProperty("--caustic-tile", `url(${causticTile()})`);

    let width = 0;
    let height = 0;
    let falling = false;
    let releaseOrder: number[] = [];
    let spots: { x: number; y: number }[] = []; // where the drop-in ends
    let ranks: number[] = []; // lowest spot first
    let introDone = false;
    // waiting: title only, scroll locked. dropping: still locked. live: free.
    let phase: "waiting" | "dropping" | "live" = "waiting";
    let dropStart = 0;
    let unlockedAt = 0;
    let quietUntil = 0;
    let fallNow = 0; // eases towards the scroll position so the fall is never skipped
    const cruise = reduced ? BALL_SPEED * 0.4 : BALL_SPEED;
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
      outline: newOutline(),
    }));

    function resize() {
      width = stage.clientWidth;
      height = stage.clientHeight;
      // Leaving the page collapses the stage to 0×0. Packing can never succeed
      // then, and the shrink loop below would freeze the tab.
      if (!width || !height) return;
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
        const scale = width < 640 ? 1.05 : SIZE_SCALE;
        b.r = radii[i] * Math.min(Math.max(k * scale, floor), fitCap);
      });

      // shrink until every bubble has its own place on screen
      let packed = pack();
      for (let tries = 0; !packed && tries < 80; tries++) {
        balls.forEach((b) => (b.r *= 0.96));
        packed = pack();
      }
      // on a screen too cramped to pack, fall back to the middle
      spots = packed ?? balls.map(() => ({ x: width / 2, y: height / 2 }));
      ranks = lowestFirst(spots.map((spot) => spot.y));
      balls.forEach((b, i) => {
        const el = ballRefs.current[i]!;
        el.style.width = el.style.height = `${(b.r * 2) / BOX}px`;
      });

      if (phase === "waiting") park();

      // the new size may leave bubbles touching, so move them apart
      if (falling) {
        const starts = balls.map((b) => ({ x: b.x0, y: b.y0, r: b.r }));
        const fixed = separate(starts) ? starts : spots;
        fixed.forEach((start, i) => ((balls[i].x0 = start.x), (balls[i].y0 = start.y)));
      } else if (introDone && !separate(balls)) {
        balls.forEach((b, i) => ((b.x = spots[i].x), (b.y = spots[i].y)));
      }
    }

    function park() {
      balls.forEach((b, i) => {
        b.x = spots[i].x;
        b.y = spots[i].y - height - b.r * (0.35 + ranks[i] * 0.4);
        b.vx = b.vy = 0;
      });
    }

    function lock(on: boolean) {
      document.documentElement.style.overflow = on ? "hidden" : "";
    }

    function start() {
      if (phase !== "waiting") return;
      phase = "dropping";
      dropStart = performance.now();
    }

    function release() {
      phase = "live";
      lock(false);
      unlockedAt = quietUntil = performance.now() + 200;
    }

    // Skips the intro (Contact Us, a #contact link or a restored scroll position).
    function skipIntro() {
      if (!introDone) {
        introDone = true;
        balls.forEach((b, i) => {
          const heading = ((i + 0.5) / balls.length) * Math.PI * 2;
          b.x = spots[i].x;
          b.y = spots[i].y;
          b.vx = Math.cos(heading) * cruise;
          b.vy = Math.sin(heading) * cruise;
        });
      }
      release();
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

    // Moves overlapping bubbles apart while keeping them on screen.
    // Returns false if they are too jammed to separate.
    function separate(list: { x: number; y: number; r: number }[]) {
      for (let pass = 0; pass < 100; pass++) {
        for (const b of list) {
          b.x = clamp(b.x, b.r, width - b.r);
          b.y = clamp(b.y, b.r, height - b.r);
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
            a.x -= (nx * overlap) / 2;
            a.y -= (ny * overlap) / 2;
            c.x += (nx * overlap) / 2;
            c.y += (ny * overlap) / 2;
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

    // Every bubble falls under gravity from above the screen. The first one to
    // touch the floor switches the whole set to bouncing motion.
    function stepIntro(dt: number) {
      for (const b of balls) {
        b.vy += GRAVITY * dt;
        b.y += b.vy * dt;
      }
      const first = balls.find((b) => b.y + b.r >= height);
      if (!first) return;

      introDone = true;
      balls.forEach((b, i) => {
        const heading = ((i + 0.5) / balls.length) * Math.PI * 2;
        b.vx = Math.cos(heading) * cruise;
        b.vy = Math.min(b.vy, MAX_ENTRY_SPEED);
      });
      first.y = height - first.r;
      first.vy = -first.vy;
    }

    // Bouncing motion. A hovered bubble holds still (keeping its velocity for
    // later) and the others bounce off it as if it were fixed.
    function stepBubbles(dt: number) {
      const reach = 1 - SQUEEZE;
      balls.forEach((b, i) => {
        // still above the screen: keep falling until fully inside
        const entering = b.y - b.r * reach < 0;
        if (hovered[i] && !entering) return;
        if (entering && b.vy < 1) b.vy += GRAVITY * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x - b.r * reach < 0) b.vx = Math.abs(b.vx);
        else if (b.x + b.r * reach > width) b.vx = -Math.abs(b.vx);
        if (b.y + b.r * reach > height) b.vy = -Math.abs(b.vy);
        else if (entering && b.vy < 0 && b.y + b.r > 0) b.vy = Math.abs(b.vy);

        // ease towards the cruising speed once on screen
        if (!entering) {
          const speed = Math.hypot(b.vx, b.vy);
          if (speed < 0.01) b.vx = cruise;
          else {
            const k = 1 + (cruise / speed - 1) * Math.min(0.04 * dt, 1);
            b.vx *= k;
            b.vy *= k;
          }
        }
      });

      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i];
          const c = balls[j];
          const dx = c.x - a.x;
          const dy = c.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          const overlap = (a.r + c.r) * reach - dist;
          if (overlap <= 0) continue;
          const nx = dx / dist;
          const ny = dy / dist;
          const wa = hovered[i] ? 0 : hovered[j] ? 1 : 0.5;
          const wc = hovered[j] ? 0 : hovered[i] ? 1 : 0.5;
          a.x -= nx * overlap * wa;
          a.y -= ny * overlap * wa;
          c.x += nx * overlap * wc;
          c.y += ny * overlap * wc;
          const vn = (hovered[j] ? 0 : c.vx * nx + c.vy * ny) - (hovered[i] ? 0 : a.vx * nx + a.vy * ny);
          if (vn > 0) continue;
          a.vx += 2 * vn * wa * nx;
          a.vy += 2 * vn * wa * ny;
          c.vx -= 2 * vn * wc * nx;
          c.vy -= 2 * vn * wc * ny;
        }
      }

      for (const b of balls) {
        b.x = clamp(b.x, b.r * reach, width - b.r * reach);
        b.y = Math.min(b.y, height - b.r * reach);
      }
    }

    // Straight down from where each bubble broke loose. Lower bubbles move first
    // and each one stops on whatever is beneath it.
    function stepFall(fall: number) {
      const order = balls.map((_, i) => i).sort((i, j) => releaseOrder[i] - releaseOrder[j]);
      order.forEach((i, rank) => {
        const b = balls[i];
        const t = clamp((fall - rank * 0.035) / (1 - rank * 0.035));
        const floorY = Math.max(b.y0, height - b.r * (1 - SQUEEZE));
        let y = b.y0 + (floorY - b.y0) * t * t;
        for (const j of order.slice(0, rank)) {
          const c = balls[j];
          const reach = Math.min((b.r + c.r) * (1 - SQUEEZE), Math.hypot(b.x0 - c.x0, b.y0 - c.y0));
          const dx = b.x0 - c.x0;
          if (Math.abs(dx) < reach) y = Math.min(y, c.y - Math.sqrt(reach * reach - dx * dx));
        }
        b.x = b.x0;
        b.y = y;
      });
    }

    function contactsFor(b: Ball): Contact[] {
      const min = b.r * 0.82;
      const list: Contact[] = [
        { nx: -1, ny: 0, h: Math.max(b.x, min) },
        { nx: 1, ny: 0, h: Math.max(width - b.x, min) },
        { nx: 0, ny: 1, h: Math.max(height - b.y, min) },
      ];
      // the top edge is open while a bubble is still coming in
      if (!falling && introDone && b.y > min) list.push({ nx: 0, ny: -1, h: b.y });
      for (const c of balls) {
        if (c === b) continue;
        const dx = c.x - b.x;
        const dy = c.y - b.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d >= b.r + c.r) continue;
        const h = (d * d + b.r * b.r - c.r * c.r) / (2 * d);
        list.push({ nx: dx / d, ny: dy / d, h: Math.max(h, min) });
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
      if (!stage.clientWidth) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const p = progress();
      const target = clamp((p - FALL_START) / (POP_AT - FALL_START));
      const step = dt / FALL_FRAMES;
      fallNow += clamp(target - fallNow, -step, step);
      const fall = fallNow;

      // break loose: remember where each bubble was, then pull straight down to the bottom
      if (fall > 0 && !falling) {
        balls.forEach((b) => ((b.x0 = b.x), (b.y0 = b.y)));
        releaseOrder = lowestFirst(balls.map((b) => b.y0));
      }
      // back at the top: carry on from where they left off
      if (fall === 0 && falling) balls.forEach((b) => ((b.x = b.x0), (b.y = b.y0)));
      falling = fall > 0;

      if (phase !== "live" && window.scrollY > 4) skipIntro();
      // unlock once the first bubble has landed and every bubble is on screen
      if (phase === "dropping") {
        const allIn = balls.every((b) => b.y - b.r * (1 - SQUEEZE) >= -1);
        if ((introDone && allIn) || now - dropStart > 6000) release();
      }

      if (falling) stepFall(fall);
      else if (introDone) stepBubbles(dt);
      else if (phase === "dropping") stepIntro(dt);

      if (fall === 1 && !poppedAt) {
        poppedAt = now;
        drops = makeSplatter(balls, width, height);
      } else if (fall < 1) poppedAt = 0;

      balls.forEach((b, i) => {
        const el = ballRefs.current[i]!;
        const half = b.r / BOX;
        const pts = shapeBubble(b.outline, b.r, contactsFor(b));
        const path = "M" + pts.map(([x, y]) => `${(50 + (x / half) * 50).toFixed(2)} ${(50 + (y / half) * 50).toFixed(2)}`).join("L") + "Z";
        el.style.transform = `translate3d(${b.x - half}px, ${b.y - half}px, 0)`;

        // shadow falls below and slightly to the right of each bubble
        const shadow = shadowRefs.current[i]!;
        shadow.style.opacity = ITEMS[i].kind === "text" ? "0.35" : "1";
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
      const shown = clamp((fall - 0.45) / 0.4);
      const hidden = poppedAt ? "hidden" : "visible";

      layer.style.visibility = hidden;
      layer.style.opacity = "1"; // hidden until the first positioned frame
      layer.style.pointerEvents = falling ? "none" : "auto";
      title.style.opacity = label.style.opacity = String(clamp(1 - fall * 2));
      contact.style.opacity = String(shown);
      contact.inert = shown < 0.5;
      contact.style.pointerEvents = shown < 0.5 ? "none" : "auto";

      ctx.clearRect(0, 0, width, height);
      if (poppedAt) {
        // the splatter stays on screen, so fade it as the reader moves down
        ctx.globalAlpha = 0.45 * clamp(1 - beyond / (height * 0.4));
        drawSplatter(ctx, drops, age);
      }

      frame = requestAnimationFrame(tick);
    }

    resize();
    if (window.location.hash || window.scrollY > 4) skipIntro();
    else lock(true);
    frame = requestAnimationFrame(tick);

    // While locked, any attempt to scroll down starts the drop instead.
    const block = (e: Event) => {
      const now = performance.now();
      // also swallow leftover trackpad momentum just after unlocking
      const momentum = e.type === "wheel" && now < quietUntil && now - unlockedAt < 1200;
      if (momentum) quietUntil = now + 180;
      if (phase !== "live" || momentum) e.preventDefault();
    };
    const wheel = (e: WheelEvent) => {
      block(e);
      if (e.deltaY > 0) start();
    };
    let touchY = 0;
    const touchStart = (e: TouchEvent) => (touchY = e.touches[0].clientY);
    const touchMove = (e: TouchEvent) => {
      block(e);
      if (touchY - e.touches[0].clientY > 10) start();
    };
    const key = (e: KeyboardEvent) => {
      if (phase === "live") return;
      const down = ["ArrowDown", "PageDown", "End", " "].includes(e.key);
      if (down || ["ArrowUp", "PageUp", "Home"].includes(e.key)) e.preventDefault();
      if (down) start();
    };
    label.addEventListener("click", start);
    window.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("touchstart", touchStart, { passive: true });
    window.addEventListener("touchmove", touchMove, { passive: false });
    window.addEventListener("keydown", key);

    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = stage.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const leave = () => (mouse.x = mouse.y = -9999);
    const press = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      balls.forEach((b, i) => {
        if (!reduced && Math.hypot(x - b.x, y - b.y) < b.r) pokeBubble(b.outline, Math.atan2(y - b.y, x - b.x), 0.01);
      });
    };
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", press);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointercancel", leave);

    return () => {
      cancelAnimationFrame(frame);
      lock(false);
      label.removeEventListener("click", start);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchmove", touchMove);
      window.removeEventListener("keydown", key);
      observer.disconnect();
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", press);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointercancel", leave);
    };
  }, []);

  return (
    <>
    <ForestBackground />
    <section ref={sectionRef} className="relative" style={{ height: `calc(100svh + ${TRAVEL_VH}svh)` }}>
      <div ref={stageRef} className="sticky top-0 h-[100svh] w-full overflow-hidden">
        <div ref={labelRef} className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30">
          <button type="button" className="intro-hint flex flex-col items-center gap-1 whitespace-nowrap text-lg text-cream">
            Scroll to explore more
            <span className="animate-bounce text-2xl" aria-hidden="true">↓</span>
          </button>
        </div>

        <div ref={titleRef} className="absolute inset-0 z-10 pointer-events-none flex items-center justify-center text-center px-4">
          <h1 className="hero-title intro-title">Health is Wealth</h1>
        </div>

        <div ref={layerRef} className="absolute inset-0 z-20 opacity-0 [&>div]:pointer-events-none">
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
                    <span className="bubble-caustic" aria-hidden="true" />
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
                    <span className="bubble-caustic" aria-hidden="true" />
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