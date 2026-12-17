"use client";

import { useEffect, useRef, useState } from "react";
import type { SpotlightTheme } from "@/lib/spotlight";

interface SnowFlake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftX: number;
  phase: number;
  alpha: number;
  crystal: boolean;
  rotation: number;
  spin: number;
  tint: string | null;
}

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
}

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  sparkle: boolean;
}

const KP2_CHRISTMAS_SNOW_TINTS = ["18, 186, 255", "216, 180, 254", "168, 228, 44"] as const;
const KP2_FIREWORK_COLORS = ["#ffde59", "#9b5de5", "#c4a6ff", "#ffffff", "#f7be1d", "#e0aaff"];

function drawCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotation: number,
  alpha: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.lineWidth = Math.max(0.8, r * 0.22);
  for (let i = 0; i < 3; i += 1) {
    const angle = (i * Math.PI) / 3;
    const dx = Math.cos(angle) * r;
    const dy = Math.sin(angle) * r;
    ctx.beginPath();
    ctx.moveTo(-dx, -dy);
    ctx.lineTo(dx, dy);
    ctx.stroke();
  }
  ctx.restore();
}

function spawnBurst(particles: FireworkParticle[], x: number, y: number, primary: string) {
  const count = 36 + Math.floor(Math.random() * 24);
  const secondary =
    KP2_FIREWORK_COLORS[Math.floor(Math.random() * KP2_FIREWORK_COLORS.length)] ?? "#ffffff";
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
    const speed = 1.5 + Math.random() * 4;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0,
      maxLife: 46 + Math.random() * 34,
      size: 1.4 + Math.random() * 1.9,
      color: i % 3 === 0 ? secondary : primary,
      sparkle: Math.random() > 0.5,
    });
  }
}

export function KpSpotlightBackdropFX({ theme }: { theme: SpotlightTheme }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const enabled = theme === "christmas" || theme === "nye";

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let paintStatic: (() => void) | null = null;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reducedMotion && paintStatic) paintStatic();
    };

    resize();
    window.addEventListener("resize", resize);

    let raf = 0;

    if (theme === "christmas") {
      const makeFlakes = () => {
        const count = Math.min(130, Math.max(55, Math.floor((width * height) / 14000)));
        return Array.from({ length: count }, (): SnowFlake => {
          const depth = Math.random();
          const crystal = depth > 0.84;
          return {
            x: Math.random() * width,
            y: Math.random() * height,
            radius: crystal ? 3.2 + Math.random() * 2.8 : 1 + depth * 2.5,
            speedY: 0.5 + depth * 1.5,
            driftX: (Math.random() - 0.5) * 0.45,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.32 + depth * 0.62,
            crystal,
            rotation: Math.random() * Math.PI,
            spin: (Math.random() - 0.5) * 0.014,
            tint:
              !crystal && Math.random() > 0.78
                ? (KP2_CHRISTMAS_SNOW_TINTS[
                    Math.floor(Math.random() * KP2_CHRISTMAS_SNOW_TINTS.length)
                  ] ?? null)
                : null,
          };
        });
      };
      const flakes = makeFlakes();
      let tick = 0;

      const drawFrame = () => {
        ctx.clearRect(0, 0, width, height);
        tick += 0.012;
        for (const flake of flakes) {
          if (!reducedMotion) {
            flake.y += flake.speedY;
            flake.x += flake.driftX + Math.sin(tick + flake.phase) * 0.42;
            flake.rotation += flake.spin;
            if (flake.y > height + 12) {
              flake.y = -12;
              flake.x = Math.random() * width;
            }
            if (flake.x > width + 12) flake.x = -12;
            if (flake.x < -12) flake.x = width + 12;
          }

          if (flake.crystal) {
            drawCrystal(ctx, flake.x, flake.y, flake.radius, flake.rotation, flake.alpha);
          } else {
            ctx.beginPath();
            ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
            ctx.fillStyle = flake.tint
              ? `rgba(${flake.tint}, ${flake.alpha * 0.9})`
              : `rgba(255, 255, 255, ${flake.alpha})`;
            ctx.fill();
          }
        }
        if (!reducedMotion) {
          raf = window.requestAnimationFrame(drawFrame);
        }
      };

      if (reducedMotion) {
        paintStatic = () => {
          const staticFlakes = makeFlakes();
          ctx.clearRect(0, 0, width, height);
          for (const flake of staticFlakes) {
            if (flake.crystal) {
              drawCrystal(ctx, flake.x, flake.y, flake.radius, flake.rotation, flake.alpha);
            } else {
              ctx.beginPath();
              ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
              ctx.fillStyle = flake.tint
                ? `rgba(${flake.tint}, ${flake.alpha * 0.9})`
                : `rgba(255, 255, 255, ${flake.alpha})`;
              ctx.fill();
            }
          }
        };
        paintStatic();
      } else {
        drawFrame();
      }
    } else if (theme === "nye") {
      const rockets: FireworkRocket[] = [];
      const particles: FireworkParticle[] = [];

      const launchRocket = () => {
        const x = width * (0.08 + Math.random() * 0.84);
        const targetY = height * (0.1 + Math.random() * 0.42);
        const color =
          KP2_FIREWORK_COLORS[Math.floor(Math.random() * KP2_FIREWORK_COLORS.length)] ?? "#ffde59";
        rockets.push({
          x,
          y: height + 10,
          vx: (Math.random() - 0.5) * 1.4,
          vy: -(8 + Math.random() * 3.4),
          targetY,
          color,
          trail: [],
        });
      };

      if (reducedMotion) {
        paintStatic = () => {
          ctx.clearRect(0, 0, width, height);
          const spots = [
            [width * 0.12, height * 0.22, "#ffde59"],
            [width * 0.88, height * 0.2, "#9b5de5"],
            [width * 0.1, height * 0.72, "#ffffff"],
            [width * 0.9, height * 0.68, "#ffde59"],
          ] as const;
          for (const [cx, cy, color] of spots) {
            for (let i = 0; i < 18; i += 1) {
              const angle = (Math.PI * 2 * i) / 18;
              const len = 18 + (i % 3) * 12;
              ctx.strokeStyle = color;
              ctx.globalAlpha = 0.7;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(angle) * 6, cy + Math.sin(angle) * 6);
              ctx.lineTo(cx + Math.cos(angle) * len, cy + Math.sin(angle) * len);
              ctx.stroke();
            }
          }
          ctx.globalAlpha = 1;
        };
        paintStatic();
      } else {
        spawnBurst(particles, width * 0.14, height * 0.25, "#ffde59");
        spawnBurst(particles, width * 0.86, height * 0.24, "#9b5de5");

        let cooldown = 16;
        const drawFrame = () => {
          ctx.clearRect(0, 0, width, height);
          cooldown -= 1;
          if (cooldown <= 0 && rockets.length < 4) {
            launchRocket();
            cooldown = 24 + Math.floor(Math.random() * 26);
          }

          for (let i = rockets.length - 1; i >= 0; i -= 1) {
            const r = rockets[i]!;
            r.trail.push({ x: r.x, y: r.y });
            if (r.trail.length > 7) r.trail.shift();
            r.x += r.vx;
            r.y += r.vy;
            r.vy += 0.08;

            for (let t = 0; t < r.trail.length; t += 1) {
              const point = r.trail[t]!;
              ctx.beginPath();
              ctx.arc(point.x, point.y, 1.6, 0, Math.PI * 2);
              ctx.fillStyle = r.color;
              ctx.globalAlpha = ((t + 1) / r.trail.length) * 0.55;
              ctx.fill();
            }

            ctx.beginPath();
            ctx.arc(r.x, r.y, 2.3, 0, Math.PI * 2);
            ctx.fillStyle = "#ffffff";
            ctx.globalAlpha = 0.95;
            ctx.fill();

            if (r.y <= r.targetY || r.vy >= -0.8) {
              spawnBurst(particles, r.x, r.y, r.color);
              rockets.splice(i, 1);
            }
          }

          for (let i = particles.length - 1; i >= 0; i -= 1) {
            const p = particles[i]!;
            p.life += 1;
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.975;
            p.vy = p.vy * 0.975 + 0.045;

            const remaining = 1 - p.life / p.maxLife;
            if (remaining <= 0) {
              particles.splice(i, 1);
              continue;
            }

            const flicker = p.sparkle && p.life % 4 < 2 ? 0.5 : 1;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (0.45 + remaining * 0.65), 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.globalAlpha = Math.max(0, remaining * 0.92 * flicker);
            ctx.fill();
          }

          ctx.globalAlpha = 1;
          raf = window.requestAnimationFrame(drawFrame);
        };

        raf = window.requestAnimationFrame(drawFrame);
      }
    }

    return () => {
      window.removeEventListener("resize", resize);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [enabled, theme, reducedMotion]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[2001] h-full w-full"
    />
  );
}
