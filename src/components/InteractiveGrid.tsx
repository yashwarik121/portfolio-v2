import { useEffect, useRef } from "react";

const SPACING = 32;
const RADIUS = 135;
const STIFFNESS = 0.09;
const DAMPING = 0.82;

interface Node {
  restX: number;
  restY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export const InteractiveGrid = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let nodes: Node[] = [];
    let rafId: number | null = null;
    let strokeColor = "hsl(25 15% 78% / 0.5)";

    let lastPointerX: number | null = null;
    let lastPointerY: number | null = null;

    const updateThemeColor = () => {
      const borderHsl = getComputedStyle(document.documentElement)
        .getPropertyValue("--border")
        .trim();
      strokeColor = borderHsl ? `hsl(${borderHsl} / 0.55)` : "hsl(25 15% 78% / 0.55)";
    };

    const buildMesh = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(width / SPACING) + 1;
      rows = Math.ceil(height / SPACING) + 1;
      nodes = new Array(cols * rows);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const rx = c * SPACING;
          const ry = r * SPACING;
          nodes[r * cols + c] = { restX: rx, restY: ry, x: rx, y: ry, vx: 0, vy: 0 };
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1;
      ctx.beginPath();

      // Horizontal threads
      for (let r = 0; r < rows; r++) {
        const start = nodes[r * cols];
        ctx.moveTo(start.x, start.y);
        for (let c = 1; c < cols - 1; c++) {
          const curr = nodes[r * cols + c];
          const next = nodes[r * cols + c + 1];
          const midX = (curr.x + next.x) * 0.5;
          const midY = (curr.y + next.y) * 0.5;
          ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
        }
        const end = nodes[r * cols + cols - 1];
        ctx.lineTo(end.x, end.y);
      }

      // Vertical threads
      for (let c = 0; c < cols; c++) {
        const start = nodes[c];
        ctx.moveTo(start.x, start.y);
        for (let r = 1; r < rows - 1; r++) {
          const curr = nodes[r * cols + c];
          const next = nodes[(r + 1) * cols + c];
          const midX = (curr.x + next.x) * 0.5;
          const midY = (curr.y + next.y) * 0.5;
          ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
        }
        const end = nodes[(rows - 1) * cols + c];
        ctx.lineTo(end.x, end.y);
      }

      ctx.stroke();
    };

    const step = () => {
      let moving = false;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const dx = n.restX - n.x;
        const dy = n.restY - n.y;

        n.vx = (n.vx + dx * STIFFNESS) * DAMPING;
        n.vy = (n.vy + dy * STIFFNESS) * DAMPING;
        n.x += n.vx;
        n.y += n.vy;

        if (
          Math.abs(dx) > 0.05 ||
          Math.abs(dy) > 0.05 ||
          Math.abs(n.vx) > 0.05 ||
          Math.abs(n.vy) > 0.05
        ) {
          moving = true;
        } else {
          n.x = n.restX;
          n.y = n.restY;
          n.vx = 0;
          n.vy = 0;
        }
      }

      draw();

      if (moving) {
        rafId = requestAnimationFrame(step);
      } else {
        rafId = null;
      }
    };

    const ensureAnimating = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(step);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      if (px < -RADIUS || py < -RADIUS || px > width + RADIUS || py > height + RADIUS) {
        lastPointerX = null;
        lastPointerY = null;
        return;
      }

      const rawVx = lastPointerX !== null ? px - lastPointerX : 0;
      const rawVy = lastPointerY !== null ? py - lastPointerY : 0;
      lastPointerX = px;
      lastPointerY = py;

      const pvx = Math.max(-24, Math.min(24, rawVx));
      const pvy = Math.max(-24, Math.min(24, rawVy));

      const minC = Math.max(0, Math.floor((px - RADIUS) / SPACING));
      const maxC = Math.min(cols - 1, Math.ceil((px + RADIUS) / SPACING));
      const minR = Math.max(0, Math.floor((py - RADIUS) / SPACING));
      const maxR = Math.min(rows - 1, Math.ceil((py + RADIUS) / SPACING));

      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          const n = nodes[r * cols + c];
          const dx = n.x - px;
          const dy = n.y - py;
          const dist = Math.hypot(dx, dy);

          if (dist < RADIUS && dist > 0.001) {
            const falloff = 1 - dist / RADIUS;
            const force = falloff * falloff;
            // Drag threads with cursor velocity + slight radial pluck
            n.vx += pvx * 0.32 * force + (dx / dist) * 1.4 * force;
            n.vy += pvy * 0.32 * force + (dy / dist) * 1.4 * force;
          }
        }
      }

      ensureAnimating();
    };

    const handlePointerLeave = () => {
      lastPointerX = null;
      lastPointerY = null;
    };

    updateThemeColor();
    buildMesh();
    draw();

    const resizeObserver = new ResizeObserver(() => {
      buildMesh();
      draw();
    });
    resizeObserver.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      updateThemeColor();
      draw();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", handlePointerLeave);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      document.documentElement.removeEventListener("mouseleave", handlePointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
};
