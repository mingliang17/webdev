"use client";

import { useEffect, useRef } from "react";

// Tuning. Blur is in globals.css (--forest-blur).
const FOREST = {
  walkSpeed: 0.00045, // how fast we walk in (depth per frame)
  scrollBoost: 0.00012, // extra steps per pixel scrolled
  caustics: 0.07, // 0 turns them off
  lightRays: 0.16,
  fish: 22,
  jellyfish: 3,
  rocks: 16,
  plants: 90,
  resolution: 0.4, // canvas pixels per screen pixel; lower is softer and cheaper
};

const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;

export default function ForestBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // seeded, so the same forest grows on every visit
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

    const plants = Array.from({ length: FOREST.plants }, (_, i) => ({
      x: (i % 2 ? 1 : -1) * (0.28 + rnd() * 2.4), // a clear path down the middle
      z: rnd(),
      h: i % 3 === 0 ? 0.08 + rnd() * 0.1 : 0.35 + rnd() * 0.55,
      phase: rnd() * 6.28,
      hue: rnd(),
    }));
    const motes = Array.from({ length: 45 }, () => ({ x: rnd(), y: rnd(), s: 0.4 + rnd() }));

    const fish = Array.from({ length: FOREST.fish }, (_, i) => {
      const school = i % 3;
      return {
        x: rnd() * 0.3 + school * 0.33,
        y: 0.18 + school * 0.17 + rnd() * 0.1,
        size: 0.6 + rnd() * 0.7,
        dir: school === 1 ? -1 : 1,
        speed: 0.014 + school * 0.006 + rnd() * 0.004,
        phase: rnd() * 6.28,
        colour: ["#ffb36b", "#9fe8ff", "#f4e58a"][school],
      };
    });
    const jellies = Array.from({ length: FOREST.jellyfish }, (_, i) => ({ x: 0.12 + i * 0.37, phase: rnd() * 6.28 }));
    const rocks = Array.from({ length: FOREST.rocks }, (_, i) => ({
      x: (i % 2 ? 1 : -1) * (0.35 + rnd() * 2),
      z: rnd(),
      size: 0.4 + rnd(),
      coral: i % 3 === 0,
    }));

    // fades to nothing with depth, so the rays end softly
    function rays(t: number, depth: number) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const light = ctx.createLinearGradient(0, 0, 0, H);
      light.addColorStop(0, `rgba(215,255,230,${FOREST.lightRays * (1 - depth * 0.6)})`);
      light.addColorStop(1, "rgba(215,255,230,0)");
      ctx.fillStyle = light;
      for (let i = 0; i < 9; i++) {
        const x = W * (i / 8) + Math.sin(t * 0.3 + i * 2.1) * W * 0.04;
        const wide = W * (0.02 + 0.025 * (1 + Math.sin(t * 0.5 + i * 1.7)));
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + wide, 0);
        ctx.lineTo(x + wide * 3 + (x - W / 2) * 0.35, H);
        ctx.lineTo(x + (x - W / 2) * 0.35, H);
        ctx.fill();
      }
      // the rippling surface and the bright patch where the sun enters
      const sun = ctx.createRadialGradient(W / 2, -H * 0.1, 0, W / 2, -H * 0.1, H * 0.7);
      sun.addColorStop(0, `rgba(235,255,225,${0.55 * (1 - depth)})`);
      sun.addColorStop(1, "rgba(235,255,225,0)");
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = `rgba(230,255,245,${0.14 * (1 - depth)})`;
      for (let row = 0; row < 6; row++) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 6) {
          const y = row * H * 0.022 + Math.sin(x * 0.05 + t * 1.3 + row * 2) * 3 + Math.sin(x * 0.023 - t + row) * 4;
          if (x) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    let W = 0;
    let H = 0;
    let frame = 0;
    let last = 0;
    let lastScroll = window.scrollY;

    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      if (now - last < 32) return; // 30fps is plenty for a blurred backdrop
      const dt = Math.min((now - last) / 16.67, 4);
      last = now;

      const w = Math.round(canvas.clientWidth * FOREST.resolution);
      const h = Math.round(canvas.clientHeight * FOREST.resolution);
      if (!w || !h) return;
      if (w !== W || h !== H) {
        W = canvas.width = w;
        H = canvas.height = h;
      }

      const scrolled = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const depth = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
      const t = still ? 0 : now / 1000;
      const advance = still ? 0 : FOREST.walkSpeed * dt + Math.abs(scrolled) * FOREST.scrollBoost * 0.1;
      // head bob, and the view tilts down as the reader descends
      const horizon = H * (0.6 - 0.22 * depth) + (still ? 0 : Math.sin(t * 3) * H * 0.003);

      const water = ctx.createLinearGradient(0, 0, 0, H);
      water.addColorStop(0, mix([92, 170, 160], [22, 74, 78], depth));
      water.addColorStop(Math.max(horizon / H, 0.05), mix([44, 112, 104], [14, 52, 56], depth));
      water.addColorStop(1, mix([14, 46, 40], [4, 20, 24], depth));
      ctx.fillStyle = water;
      ctx.fillRect(0, 0, W, H);

      rays(t, depth);

      // caustics: faint, and only on the floor, away from most bubbles
      ctx.strokeStyle = `rgba(200,255,230,${FOREST.caustics})`;
      ctx.lineWidth = 2;
      for (let row = 1; row <= 9; row++) {
        const y = horizon + (H - horizon) * (row / 9) ** 1.6;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 8) {
          const k = x / (14 + row * 5);
          const yy = y + Math.sin(k + t * 0.9 + row) * row * 0.8 + Math.sin(k * 2.3 - t * 0.6) * row * 0.5;
          if (x) ctx.lineTo(x, yy);
          else ctx.moveTo(x, yy);
        }
        ctx.stroke();
      }

      // rocks and coral, with soft shadows cast on the sand
      rocks.forEach((p) => (p.z = (((p.z - advance) % 1) + 1) % 1));
      [...rocks]
        .sort((a, b) => b.z - a.z)
        .forEach((p) => {
          const s = 0.32 / (p.z + 0.08);
          const x = W / 2 + p.x * W * 0.32 * s;
          const base = horizon + H * 0.22 * s;
          const size = W * 0.025 * s * p.size;
          ctx.globalAlpha = Math.min((1 - p.z) * 5, p.z * 10, 1);
          ctx.fillStyle = "rgba(0,12,14,0.35)";
          ctx.beginPath();
          ctx.ellipse(x + size * 0.5, base, size * 1.8, size * 0.35, 0, 0, 6.29);
          ctx.fill();
          ctx.fillStyle = ctx.strokeStyle = mix(p.coral ? [150, 70, 84] : [30, 58, 54], [52, 116, 108], p.z);
          if (p.coral) {
            ctx.lineWidth = Math.max(size * 0.18, 1);
            ctx.lineCap = "round";
            for (let i = -3; i <= 3; i++) {
              ctx.beginPath();
              ctx.moveTo(x, base);
              ctx.quadraticCurveTo(x + i * size * 0.15, base - size, x + i * size * 0.4, base - size * (1.6 - Math.abs(i) * 0.2));
              ctx.stroke();
            }
          } else {
            ctx.beginPath();
            ctx.ellipse(x, base, size, size * 0.75, 0, Math.PI, Math.PI * 2);
            ctx.fill();
          }
        });

      // kelp and ferns, far to near
      plants.forEach((p) => (p.z = (((p.z - advance) % 1) + 1) % 1));
      [...plants]
        .sort((a, b) => b.z - a.z)
        .forEach((p) => {
          const s = 0.32 / (p.z + 0.08);
          const x = W / 2 + p.x * W * 0.32 * s;
          if (x < -W * 0.4 || x > W * 1.4) return;
          const base = horizon + H * 0.22 * s;
          const tall = p.h * H * s;
          const sway = Math.sin(t * 0.7 + p.phase) * tall * 0.07;
          ctx.globalAlpha = Math.min((1 - p.z) * 5, p.z * 10, 1); // fade in far away, out up close
          ctx.strokeStyle = ctx.fillStyle = mix(
            p.hue > 0.5 ? [8, 42, 30] : [18, 52, 24],
            [52, 116, 108],
            Math.min(p.z * 1.1, 1),
          );
          const stemColour = ctx.fillStyle;
          ctx.fillStyle = "rgba(0,12,14,0.3)";
          ctx.beginPath();
          ctx.ellipse(x + tall * 0.15, base, tall * 0.22, tall * 0.035, 0, 0, 6.29);
          ctx.fill();
          ctx.fillStyle = stemColour;
          ctx.lineWidth = Math.max(W * 0.006 * s, 1);
          ctx.beginPath();
          ctx.moveTo(x, base);
          ctx.quadraticCurveTo(x - sway, base - tall / 2, x + sway, base - tall);
          ctx.stroke();
          for (let i = 1; i <= 7; i++) {
            const u = i / 7.5;
            const side = i % 2 ? 1 : -1;
            const lx = x + sway * (2 * u * u - u * 2 * (1 - u));
            const size = W * 0.022 * s * (1.2 - u * 0.5);
            ctx.beginPath();
            ctx.ellipse(lx + side * size, base - tall * u, size, size * 0.3, side * -0.6, 0, 6.29);
            ctx.fill();
          }
        });
      ctx.globalAlpha = 1;

      // fish cross the view in three loose schools, tails beating
      fish.forEach((f) => {
        const span = 1.3;
        const x = (((((f.x + f.dir * f.speed * t) % span) + span) % span) - 0.15) * W;
        const y = (f.y - depth * 0.08) * H + Math.sin(t * 1.4 + f.phase) * H * 0.012;
        const len = Math.max(W * 0.016 * f.size, 4);
        const tail = Math.sin(t * 9 + f.phase) * len * 0.3;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(f.dir, 1);
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = f.colour;
        ctx.beginPath();
        ctx.ellipse(0, 0, len, len * 0.42, 0, 0, 6.29);
        ctx.moveTo(-len * 0.8, 0);
        ctx.lineTo(-len * 1.7, -len * 0.5 + tail);
        ctx.lineTo(-len * 1.7, len * 0.5 + tail);
        ctx.fill();
        ctx.fillStyle = "#06201f";
        ctx.beginPath();
        ctx.arc(len * 0.55, -len * 0.08, len * 0.1, 0, 6.29);
        ctx.fill();
        ctx.restore();
      });

      // jellyfish pulse slowly upwards
      jellies.forEach((j) => {
        const rise = (((t * 0.012 + j.phase) % 1.3) + 1.3) % 1.3;
        const x = j.x * W + Math.sin(t * 0.3 + j.phase) * W * 0.04;
        const y = (1.15 - rise) * H;
        const pulse = 1 + Math.sin(t * 2 + j.phase) * 0.15;
        const r = W * 0.022;
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = ctx.strokeStyle = "#f3c4ff";
        ctx.beginPath();
        ctx.ellipse(x, y, r * pulse, r / pulse, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(x + i * r * 0.35, y);
          ctx.quadraticCurveTo(x + i * r * 0.35 + Math.sin(t * 2 + i) * r * 0.5, y + r, x + i * r * 0.4, y + r * 2.2);
          ctx.stroke();
        }
      });

      // strings of small air bubbles rising from the floor
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = "#dffff5";
      ctx.lineWidth = 0.8;
      for (let i = 0; i < 18; i++) {
        const u = (t * 0.07 + i * 0.173) % 1;
        const x = W * [0.08, 0.3, 0.9][i % 3] + Math.sin(t * 2 + i) * 3;
        ctx.beginPath();
        ctx.arc(x, H * (1 - u * 0.95), 1 + (i % 4) * 0.6, 0, 6.29);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // darkened corners draw the eye into the lit middle
      const edge = ctx.createRadialGradient(W / 2, H * 0.35, H * 0.3, W / 2, H * 0.5, Math.max(W, H) * 0.8);
      edge.addColorStop(0, "rgba(0,14,18,0)");
      edge.addColorStop(1, "rgba(0,14,18,0.55)");
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "rgba(220,255,240,0.3)";
      motes.forEach((m) => {
        const y = (((m.y - t * 0.008 * m.s - depth) % 1) + 1) % 1;
        ctx.beginPath();
        ctx.arc(m.x * W + Math.sin(t * 0.5 + m.y * 20) * 6, y * H, m.s, 0, 6.29);
        ctx.fill();
      });
    }

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="forest fixed top-0 left-0 -z-10 h-[100lvh] w-full scale-105 pointer-events-none [filter:blur(var(--forest-blur))]"
    />
  );
}
