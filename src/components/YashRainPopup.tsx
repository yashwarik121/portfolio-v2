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

interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
}

const GRAVITY = 0.58;
const LIFETIME_MS = 20000;
const FADE_MS = 700;
const MAX_HEADS = 180;
const HOLD_EXPLODE_MS = 650;
const EXPLOSION_COLORS = ["#ff4d1c", "#b8f238", "#f7e633", "#1d4ed8", "#171412"];

export const YashRainPopup = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headsRef = useRef<FallingHead[]>([]);
  const particlesRef = useRef<PixelParticle[]>([]);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastSoundAtRef = useRef(0);
  const lastHapticAtRef = useRef(0);

  const dragRef = useRef<{
    head: FallingHead;
    offsetX: number;
    offsetY: number;
    lastX: number;
    lastY: number;
    vx: number;
    vy: number;
    holdStart: number;
  } | null>(null);

  const [hasHeads, setHasHeads] = useState(false);

  const getAudioCtx = () => {
    if (typeof window === "undefined") return null;
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        audioCtxRef.current = new Ctx();
      }
    }
    if (audioCtxRef.current?.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const triggerHaptic = (pattern: number | number[], throttleMs = 0) => {
    const now = performance.now();
    if (throttleMs > 0 && now - lastHapticAtRef.current < throttleMs) return;
    lastHapticAtRef.current = now;
    try {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore unsupported environments
    }
  };

  const playPixelBounce = (strength = 1) => {
    const nowMs = performance.now();
    if (nowMs - lastSoundAtRef.current < 45) return;
    lastSoundAtRef.current = nowMs;

    const ctx = getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";

    const baseFreq = 220 + Math.min(180, strength * 22);
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.65, t + 0.045);

    const vol = Math.min(0.055, 0.02 + strength * 0.004);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.06);
  };

  const playPixelExplode = () => {
    const ctx = getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(360, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.16);

    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.17);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.18);
  };

  const explodeHead = (target: FallingHead) => {
    const heads = headsRef.current;
    const idx = heads.indexOf(target);
    if (idx !== -1) {
      heads.splice(idx, 1);
    }

    // Spawn pixel explosion particles
    for (let i = 0; i < 22; i++) {
      const angle = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.3;
      const speed = 4 + Math.random() * 9;
      particlesRef.current.push({
        x: target.x,
        y: target.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        size: 6 + Math.random() * 7,
        color: EXPLOSION_COLORS[i % EXPLOSION_COLORS.length],
        alpha: 1,
      });
    }

    // Blast nearby heads outward
    const blastRadius = 230;
    for (let i = 0; i < heads.length; i++) {
      const h = heads[i];
      const dx = h.x - target.x;
      const dy = h.y - target.y;
      const dist = Math.hypot(dx, dy);
      if (dist < blastRadius && dist > 0.01) {
        const force = (1 - dist / blastRadius) * 16;
        h.vx += (dx / dist) * force;
        h.vy += (dy / dist) * force - 4;
        h.vAngle += (Math.random() - 0.5) * 0.08;
      }
    }

    playPixelExplode();
    triggerHaptic([35, 25, 65]);
    setHasHeads(heads.length > 0);
  };

  const drawFrame = (now = performance.now()) => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !img.complete) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    ctx.clearRect(0, 0, vw, vh);

    const activeDrag = dragRef.current;
    const heads = headsRef.current;

    for (let i = 0; i < heads.length; i++) {
      const h = heads[i];
      const isHeld = activeDrag?.head === h;
      let scale = 1;
      let jitterX = 0;
      let jitterY = 0;

      if (isHeld && activeDrag) {
        const progress = Math.min(1, (now - activeDrag.holdStart) / HOLD_EXPLODE_MS);
        scale = 1 + progress * 0.26;
        const shake = progress * 4.5;
        jitterX = (Math.random() - 0.5) * shake;
        jitterY = (Math.random() - 0.5) * shake;

        // Charge-up ring around held head
        ctx.save();
        ctx.beginPath();
        ctx.arc(h.x + jitterX, h.y + jitterY, h.radius * scale + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
        ctx.strokeStyle = "#ff4d1c";
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = h.opacity;
      ctx.translate(h.x + jitterX, h.y + jitterY);
      ctx.rotate(h.angle);
      const drawSize = h.size * scale;
      ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      ctx.restore();
    }

    // Draw pixel explosion particles
    const particles = particlesRef.current;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      ctx.restore();
    }
  };

  const step = () => {
    const now = performance.now();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const heads = headsRef.current;
    const activeDrag = dragRef.current;

    // Check if held head reached explosion threshold
    if (activeDrag && now - activeDrag.holdStart >= HOLD_EXPLODE_MS) {
      const target = activeDrag.head;
      dragRef.current = null;
      explodeHead(target);
    }

    // Remove expired heads & fade out near end of lifetime
    let removed = false;
    for (let i = heads.length - 1; i >= 0; i--) {
      if (dragRef.current?.head === heads[i]) continue;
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
      setHasHeads(heads.length > 0);
    }

    // Integrate head physics (skip gravity on currently dragged head)
    for (let i = 0; i < heads.length; i++) {
      const h = heads[i];
      if (dragRef.current?.head === h) continue;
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
        const aDragged = dragRef.current?.head === a;

        // Floor
        const maxY = vh - a.radius - 4;
        if (a.y > maxY) {
          a.y = maxY;
          if (!aDragged) {
            if (a.vy > 2.4) {
              if (pass === 0) {
                playPixelBounce(a.vy * 0.45);
                triggerHaptic(8, 55);
              }
              a.vy = -a.vy * 0.22;
            } else {
              a.vy = 0;
            }
            a.vx *= 0.68;
            if (Math.abs(a.vx) < 0.15) a.vx = 0;
            a.vAngle *= 0.45;
          }
        }

        // Left / right walls
        if (a.x < a.radius) {
          a.x = a.radius;
          if (!aDragged) a.vx = Math.abs(a.vx) * 0.35;
        } else if (a.x > vw - a.radius) {
          a.x = vw - a.radius;
          if (!aDragged) a.vx = -Math.abs(a.vx) * 0.35;
        }

        // Head-to-head collisions
        for (let j = i + 1; j < heads.length; j++) {
          const b = heads[j];
          const bDragged = dragRef.current?.head === b;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = a.radius + b.radius;
          const distSq = dx * dx + dy * dy;

          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq) || 0.01;
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;

            if (aDragged && !bDragged) {
              b.x += nx * overlap;
              b.y += ny * overlap;
            } else if (bDragged && !aDragged) {
              a.x -= nx * overlap;
              a.y -= ny * overlap;
            } else {
              const sep = overlap * 0.5;
              a.x -= nx * sep;
              a.y -= ny * sep;
              b.x += nx * sep;
              b.y += ny * sep;
            }

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;

            if (velAlongNormal < 0) {
              if (pass === 0 && Math.abs(velAlongNormal) > 3.2) {
                playPixelBounce(Math.abs(velAlongNormal) * 0.3);
                triggerHaptic(6, 65);
              }
              const restitution = 0.16;
              const impulse = -(1 + restitution) * velAlongNormal * 0.5;
              if (!aDragged) {
                a.vx -= impulse * nx;
                a.vy -= impulse * ny;
                a.vx *= 0.88;
                a.vAngle += nx * 0.004;
              }
              if (!bDragged) {
                b.vx += impulse * nx;
                b.vy += impulse * ny;
                b.vx *= 0.88;
                b.vAngle -= nx * 0.004;
              }
            }
          }
        }
      }
    }

    // Update explosion particles
    const particles = particlesRef.current;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy += 0.35;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= 0.032;
      if (p.alpha <= 0) {
        particles.splice(i, 1);
      }
    }

    drawFrame(now);

    if (heads.length > 0 || particles.length > 0 || dragRef.current) {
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

  const clearHeads = () => {
    dragRef.current = null;
    headsRef.current = [];
    particlesRef.current = [];
    setHasHeads(false);
    drawFrame();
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

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (headsRef.current.length > 0 || particlesRef.current.length > 0)) {
        clearHeads();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest("a, button, input, textarea, select")) return;

      const heads = headsRef.current;
      for (let i = heads.length - 1; i >= 0; i--) {
        const h = heads[i];
        const dist = Math.hypot(e.clientX - h.x, e.clientY - h.y);
        if (dist <= h.radius * 1.15) {
          getAudioCtx();
          triggerHaptic(14);
          h.vx = 0;
          h.vy = 0;
          h.vAngle = 0;
          dragRef.current = {
            head: h,
            offsetX: h.x - e.clientX,
            offsetY: h.y - e.clientY,
            lastX: e.clientX,
            lastY: e.clientY,
            vx: 0,
            vy: 0,
            holdStart: performance.now(),
          };
          ensureRunning();
          break;
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.vx = Math.max(-28, Math.min(28, dx));
      drag.vy = Math.max(-28, Math.min(28, dy));
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.head.x = e.clientX + drag.offsetX;
      drag.head.y = e.clientY + drag.offsetY;
      drag.head.vx = drag.vx;
      drag.head.vy = drag.vy;
    };

    const handlePointerUp = () => {
      const drag = dragRef.current;
      if (!drag) return;
      drag.head.vx = drag.vx * 0.85;
      drag.head.vy = drag.vy * 0.85;
      dragRef.current = null;
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, []);

  const spawnBatch = () => {
    getAudioCtx();
    triggerHaptic(15);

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
    setHasHeads(nextHeads.length > 0);
    ensureRunning();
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
          title="Click to drop more! Drag a head or hold to explode. Esc to clear."
          className="sticker group relative flex items-center gap-2 border-2 border-foreground bg-background px-2.5 py-1.5 font-mono text-xs font-bold uppercase tracking-tight active:scale-95 transition-transform"
        >
          <img
            src={yashSticker}
            alt="Yash sticker"
            className="h-8 w-8 object-contain transition-transform group-hover:rotate-[-8deg] group-hover:scale-110"
          />
          <span className="hidden sm:inline">make it rain!</span>
        </button>

        {hasHeads && (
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
