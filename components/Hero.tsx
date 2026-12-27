"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { bubbles } from "@/lib/bubbles";
import { newOutline, shapeBubble, pokeBubble, makeSplatter, drawSplatter, type Contact, type Outline } from "@/lib/bubbleFx";

type Ball = { x: number; y: number; vx: number; vy: number; r: number; x0: number; y0: number; outline: Outline };

const BASE_RADII = [260, 260, 260, 150, 150];
const SIZE_SCALE = 1.25;
const BOX = 0.9; // bubble radius as a share of its DOM box, leaving room to bulge

// Motion tuning (per 60fps frame)
const KICK = 1.4; // random jostling that drives the Brownian motion
const DRAG = 0.985;
const SOFTNESS = 0.0045; // higher = firmer bounces, less squishing
const MAX_SPEED = 9;

// Scroll tuning
const TRAVEL_VH = 220; // scroll distance of the whole transition
const FALL_START = 0.08; // progress at which the bubbles break loose
const POP_AT = 0.995; // burst as Contact reaches the top of the screen
const CONTACT_DELAY = 800; // ms after the pop before Contact fades in
const CONTACT_FADE = 700;

const clamp = (n: number, min = 0, max = 1) => Math.min(Math.max(n, min), max);

export default function Hero({ children }: { children: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const contactRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ballRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadowRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const section = sectionRef.current!;
    const stage = stageRef.current!;
    const text = textRef.current!;
    const layer = layerRef.current!;
    const contact = contactRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let ceiling = 0;
    let falling = false;
    let poppedAt = 0;
    let drops: ReturnType<typeof makeSplatter> = [];
    let last = performance.now();
    let frame = 0;
    const mouse = { x: -9999, y: -9999 };
    const hovered = bubbles.map(() => false);
    const lights = bubbles.map(() => ({ x: 0, y: 0 })); // -1..1, eased towards the pointer

    function poke(i: number, strength: number) {
      const b = balls[i];
      if (!reduced) pokeBubble(b.outline, Math.atan2(mouse.y - b.y, mouse.x - b.x), strength);
    }

    const balls: Ball[] = bubbles.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0, x0: 0, y0: 0, outline: newOutline() }));

    function resize() {
      width = stage.clientWidth;
      height = stage.clientHeight;
      ceiling = Math.min(text.offsetHeight, height * 0.6);
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // size the bubbles so they fit the free area, keeping their proportions
      const radii = balls.map((_, i) => BASE_RADII[i % BASE_RADII.length]);
      const free = width * (height - ceiling);
      const k = Math.min(
        1,
        Math.sqrt((free * 0.5) / radii.reduce((s, r) => s + Math.PI * r * r, 0)),
        (Math.min(width, height - ceiling) * 0.45) / Math.max(...radii),
      );
      const fitCap = (Math.min(width, height - ceiling) * 0.49) / Math.max(...radii);
      balls.forEach((b, i) => {
        b.r = radii[i] * Math.min(k * SIZE_SCALE, fitCap);
        const el = ballRefs.current[i]!;
        el.style.width = el.style.height = `${(b.r * 2) / BOX}px`;
      });
    }

    function drift(dt: number) {
      for (const b of balls) {
        if (!reduced) {
          b.vx += (Math.random() - 0.5) * KICK * Math.sqrt(dt);
          b.vy += (Math.random() - 0.5) * KICK * Math.sqrt(dt);
        }
        // a bubble under the pointer holds still so it can be read and clicked;
        // one just outside it is nudged away
        const dx = b.x - mouse.x;
        const dy = b.y - mouse.y;
        const dist = Math.hypot(dx, dy) || 1;
        let drag = DRAG;
        if (dist < b.r) drag = 0.85;
        else if (dist < b.r + 60) {
          b.vx += (dx / dist) * 0.36 * dt;
          b.vy += (dy / dist) * 0.36 * dt;
        }
        b.vx = clamp(b.vx * drag ** dt, -MAX_SPEED, MAX_SPEED);
        b.vy = clamp(b.vy * drag ** dt, -MAX_SPEED, MAX_SPEED);
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // soft walls: sink in a little, get pushed back
        const push = (overlap: number) => Math.max(overlap, 0) * SOFTNESS * 4 * dt;
        b.vx += push(b.r - b.x) - push(b.x + b.r - width);
        b.vy += push(ceiling + b.r - b.y) - push(b.y + b.r - height);
        b.x = clamp(b.x, b.r * 0.9, width - b.r * 0.9);
        b.y = clamp(b.y, ceiling + b.r * 0.9, height - b.r * 0.9);
      }

      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i];
          const c = balls[j];
          const dx = c.x - a.x;
          const dy = c.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          const overlap = a.r + c.r - dist;
          if (overlap <= 0) continue;
          const f = overlap * SOFTNESS * dt;
          a.vx -= (dx / dist) * f;
          a.vy -= (dy / dist) * f;
          c.vx += (dx / dist) * f;
          c.vy += (dy / dist) * f;
        }
      }
    }

    function contactsFor(b: Ball): Contact[] {
      const list: Contact[] = [
        { nx: -1, ny: 0, h: b.x },
        { nx: 1, ny: 0, h: width - b.x },
        { nx: 0, ny: 1, h: height - b.y },
      ];
      if (!falling) list.push({ nx: 0, ny: -1, h: b.y - ceiling });
      for (const c of balls) {
        if (c === b) continue;
        const dx = c.x - b.x;
        const dy = c.y - b.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d >= b.r + c.r) continue;
        const h = (d * d + b.r * b.r - c.r * c.r) / (2 * d);
        list.push({ nx: dx / d, ny: dy / d, h: Math.max(h, b.r * 0.86) });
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

      // break loose: remember where each bubble was, then let gravity take over
      if (fall > 0 && !falling) balls.forEach((b) => ((b.x0 = b.x), (b.y0 = b.y)));
      if (fall === 0 && falling) balls.forEach((b) => ((b.x = b.x0), (b.y = b.y0), (b.vx = b.vy = 0)));
      falling = fall > 0;

      if (!falling) drift(dt);
      else if (!reduced) {
        balls.forEach((b, i) => {
          // staggered release, constant acceleration, all land at POP_AT
          const delay = i * 0.06;
          const t = clamp((fall - delay) / (1 - delay));
          b.x = b.x0;
          b.y = b.y0 + (height - b.r * 0.65 - b.y0) * t * t;
        });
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

        // wobble as the pointer touches a bubble
        const inside = !falling && Math.hypot(mouse.x - b.x, mouse.y - b.y) < b.r;
        if (inside && !hovered[i]) poke(i, 0.01);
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
      text.style.opacity = String(clamp(1 - fall * 2));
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
    // start spread across the free area
    balls.forEach((b, i) => {
      b.x = clamp((width * (i + 0.5)) / balls.length, b.r, width - b.r);
      b.y = clamp(ceiling + (height - ceiling) * (i % 2 ? 0.7 : 0.35), ceiling + b.r, height - b.r);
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
      balls.forEach((b, i) => Math.hypot(mouse.x - b.x, mouse.y - b.y) < b.r && poke(i, 0.025));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    observer.observe(text);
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
      <div ref={stageRef} className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[linear-gradient(180deg,#FDF8EC,var(--color-cream))]">
        <div ref={textRef} className="relative z-10 pointer-events-none pt-28 pb-6 text-center px-6">
          <h1 className="text-[clamp(32px,10vw,54px)] mt-2">Wealth & Health</h1>
          <p className="text-ink/60 text-sm mt-3 whitespace-pre-line leading-relaxed">
            {`Creating wealth builds financial freedom, while maintaining good health brings happiness and energy. Both are essential for living a successful, balanced, and fulfilling life.\n\nHow to Maintain Good Health – Prevention Is Better Than Cure\nMaintain good health through balanced meals, regular exercise, sufficient sleep, and routine check-ups. Prevention today supports a healthier future.`}
          </p>
          <div className="text-xl mt-4">Here are some choices:</div>
        </div>

        <div ref={layerRef} className="absolute inset-0 z-20 [&>div]:pointer-events-none">
          {/* shadows first, so none is painted over a neighbouring bubble */}
          {bubbles.map((bubble, i) => (
            <span
              key={bubble.id}
              ref={(el) => {
                shadowRefs.current[i] = el;
              }}
              className="bubble-shadow"
              aria-hidden="true"
            />
          ))}
          {bubbles.map((bubble, i) => (
            <div
              key={bubble.id}
              ref={(el) => {
                ballRefs.current[i] = el;
              }}
              className="absolute top-0 left-0 will-change-transform"
            >
              <Link href={bubble.href} className="bubble" aria-label={`Open ${bubble.title}`}>
                <span className="bubble-face">
                  <img src={bubble.image} alt="" className="bubble-image" />
                  <span className="bubble-lens" aria-hidden="true" />
                  <span className="bubble-film" aria-hidden="true" />
                  <span className="bubble-shine" aria-hidden="true" />
                  <span className="bubble-content">
                    <span className="bubble-title">{bubble.title}</span>
                    {bubble.subtitle && <span className="bubble-subtitle">{bubble.subtitle}</span>}
                  </span>
                </span>
                <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible pointer-events-none" aria-hidden="true">
                  <path className="bubble-rim" />
                </svg>
              </Link>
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
