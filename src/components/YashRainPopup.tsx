import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import yashSticker from "@/assets/yash-sticker.png";

interface FallingHead {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  radius: number;
  angle: number;
  vAngle: number;
  spawnedAt: number;
  opacity: number;
}

const GRAVITY = 0.58;
const LIFETIME_MS = 20000;
const FADE_MS = 700;
const MAX_HEADS = 180;

export const YashRainPopup = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headsRef = useRef<FallingHead[]>([]);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [count, setCount] = useState(0);

  const drawFrame = () => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !img.complete) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    ctx.clearRect(0, 0, vw, vh);

    const heads = headsRef.current;
    for (let i = 0; i < heads.length; i++) {
      const h = heads[i];
      ctx.save();
      ctx.globalAlpha = h.opacity;
      ctx.translate(h.x, h.y);
      ctx.rotate(h.angle);
      ctx.drawImage(img, -h.size / 2, -h.size / 2, h.size, h.size);
      ctx.restore();
    }
  };

  const step = () => {
    const now = performance.now();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let heads = headsRef.current;

    // Remove expired heads & fade out near end of lifetime
    let removed = false;
    for (let i = heads.length - 1; i >= 0; i--) {
      const age = now - heads[i].spawnedAt;
      if (age >= LIFETIME_MS) {
        heads.splice(i, 1);
        removed = true;
      } else if (age > LIFETIME_MS - FADE_MS) {
        heads[i].opacity = Math.max(0, (LIFETIME_MS - age) / FADE_MS);
      } else {
        heads[i].opacity = 1;
      }
    }
    if (removed) {
      setCount(heads.length);
    }

    // Apply gravity and integrate positions
    for (let i = 0; i < heads.length; i++) {
      const h = heads[i];
      h.vy += GRAVITY;
      h.vx *= 0.96;
      h.vAngle *= 0.88;
      h.x += h.vx;
      h.y += h.vy;
      h.angle += h.vAngle;
    }

    // Circle-to-circle + boundary collision resolution (3 passes for solid stacking)
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < heads.length; i++) {
        const a = heads[i];

        // Floor
        const maxY = vh - a.radius - 4;
        if (a.y > maxY) {
          a.y = maxY;
          if (a.vy > 1.8) {
            a.vy = -a.vy * 0.2;
          } else {
            a.vy = 0;
          }
          a.vx *= 0.68;
          if (Math.abs(a.vx) < 0.15) a.vx = 0;
          a.vAngle *= 0.45;
        }

        // Left / right walls
        if (a.x < a.radius) {
          a.x = a.radius;
          a.vx = Math.abs(a.vx) * 0.35;
        } else if (a.x > vw - a.radius) {
          a.x = vw - a.radius;
          a.vx = -Math.abs(a.vx) * 0.35;
        }

        // Head-to-head collisions so upper heads rest on lower ones and fall when one vanishes
        for (let j = i + 1; j < heads.length; j++) {
          const b = heads[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = a.radius + b.radius;
          const distSq = dx * dx + dy * dy;

          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq) || 0.01;
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;

            // Separate overlapping heads
            const sep = overlap * 0.5;
            a.x -= nx * sep;
            a.y -= ny * sep;
            b.x += nx * sep;
            b.y += ny * sep;

            // Relative velocity along normal
            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;

            if (velAlongNormal < 0) {
              const restitution = 0.15;
              const impulse = -(1 + restitution) * velAlongNormal * 0.5;
              a.vx -= impulse * nx;
              a.vy -= impulse * ny;
              b.vx += impulse * nx;
              b.vy += impulse * ny;

              // Friction to reduce excessive sideways rolling
              a.vx *= 0.88;
              b.vx *= 0.88;
              a.vAngle += nx * 0.004;
              b.vAngle -= nx * 0.004;
            }
          }
        }
      }
    }

    drawFrame();

    if (heads.length > 0) {
      rafRef.current = requestAnimationFrame(step);
    } else {
      rafRef.current = null;
    }
  };

  const ensureRunning = () => {
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(step);
    }
  };

  useEffect(() => {
    const img = new Image();
    img.src = yashSticker;
    img.onload = () => drawFrame();
    imgRef.current = img;

    const resize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame();
    };

    resize();
    window.addEventListener("resize", resize);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const spawnBatch = () => {
    const now = performance.now();
    const vw = window.innerWidth;
    const batchSize = 6 + Math.floor(Math.random() * 5); // 6 to 10 items per click
    const nextHeads = [...headsRef.current];

    for (let i = 0; i < batchSize; i++) {
      const size = 92 + Math.random() * 48; // 92px - 140px
      const radius = size * 0.38;
      nextHeads.push({
        x: radius + Math.random() * Math.max(40, vw - radius * 2),
        y: -size - Math.random() * 160,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 1.5 + Math.random() * 3.5,
        size,
        radius,
        angle: (Math.random() - 0.5) * 0.45,
        vAngle: (Math.random() - 0.5) * 0.035,
        spawnedAt: now + i * 35,
        opacity: 1,
      });
    }

    if (nextHeads.length > MAX_HEADS) {
      nextHeads.splice(0, nextHeads.length - MAX_HEADS);
    }

    headsRef.current = nextHeads;
    setCount(nextHeads.length);
    ensureRunning();
  };

  const clearHeads = () => {
    headsRef.current = [];
    setCount(0);
    drawFrame();
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 h-screen w-screen"
      />

      <div className="fixed bottom-4 left-4 sm:bottom-5 sm:left-5 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={spawnBatch}
          aria-label="Drop halftone sticker popups"
          title="Click to drop more!"
          className="sticker group relative flex items-center gap-2 border-2 border-foreground bg-background px-2.5 py-1.5 font-mono text-xs font-bold uppercase tracking-tight active:scale-95 transition-transform"
        >
          <img
            src={yashSticker}
            alt="Yash sticker"
            className="h-8 w-8 object-contain transition-transform group-hover:rotate-[-8deg] group-hover:scale-110"
          />
          <span className="hidden sm:inline">{count > 0 ? `make it rain! (${count})` : "make it rain!"}</span>
          {count > 0 && (
            <span className="sm:hidden font-mono text-[11px]">{count}</span>
          )}
        </button>

        {count > 0 && (
          <button
            type="button"
            onClick={clearHeads}
            aria-label="Clear dropped stickers"
            className="sticker inline-flex h-9 w-9 items-center justify-center border-2 border-foreground bg-hot text-paper transition-transform hover:scale-105"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </>
  );
};
