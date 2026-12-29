"use client";

import { useEffect, useRef } from "react";

/** A repeatable scatter, so the paper lands in the same places every visit. */
const noise = (i: number, seed: number) => {
  const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Paper tickets, confetti, rings and stars drifting behind the page. They move at different depths
 * as the page scrolls and step aside from the pointer. With motion off they are printed still.
 */
export function Backdrop({ fg, accent, still }: { fg: string; accent: string; still: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const colours = useRef([fg, accent]);
  const redraw = useRef(() => {});

  useEffect(() => {
    colours.current = [fg, accent];
    redraw.current();
  }, [fg, accent]);

  useEffect(() => {
    const el = canvas.current!;
    const ink = el.getContext("2d")!;
    const calm = still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0, height = 0, frame = 0;
    const pointer = { x: -999, y: -999 };

    function draw(time: number) {
      const count = Math.min(56, Math.round((width * height) / 22000));
      ink.clearRect(0, 0, width, height);
      for (let i = 0; i < count; i++) {
        const depth = 0.3 + noise(i, 1) * 0.7;
        const size = 8 + depth * 22;
        const seconds = calm ? 0 : time / 1000;
        const span = height + 80;
        let x = noise(i, 2) * width + Math.sin(seconds * 0.4 + i) * 24 * depth;
        let y = ((((noise(i, 3) * span + seconds * 14 * depth - (calm ? 0 : scrollY * depth * 0.25)) % span) + span) % span) - 40;
        const dx = x - pointer.x, dy = y - pointer.y;
        const near = Math.hypot(dx, dy);
        if (near < 140 && near > 0) {
          x += (dx / near) * (140 - near) * 0.45;
          y += (dy / near) * (140 - near) * 0.45;
        }
        ink.save();
        ink.translate(x, y);
        ink.rotate(noise(i, 4) * 6.28 + seconds * (noise(i, 5) - 0.5));
        // Kept faint: text is printed over this.
        ink.globalAlpha = 0.07 + depth * 0.09;
        ink.fillStyle = ink.strokeStyle = colours.current[i % 2];
        ink.lineWidth = 2.5;
        ink.beginPath();
        const kind = i % 5;
        if (kind === 0) {
          const w = size * 2, h = size * 1.1, notch = h * 0.2;
          ink.moveTo(-w / 2, -h / 2);
          ink.arc(w * 0.18, -h / 2, notch, Math.PI, 0, true);
          ink.lineTo(w / 2, -h / 2);
          ink.lineTo(w / 2, h / 2);
          ink.arc(w * 0.18, h / 2, notch, 0, Math.PI, true);
          ink.lineTo(-w / 2, h / 2);
          ink.closePath();
          ink.fill();
        } else if (kind === 1) {
          ink.arc(0, 0, size / 2.4, 0, 6.29);
          ink.stroke();
        } else if (kind === 2) {
          // The paper turns over as it falls.
          ink.rect(-size / 2, -size / 6, size, (size / 3) * Math.cos(seconds * 2 * depth + i));
          ink.fill();
        } else if (kind === 3) {
          for (let p = 0; p < 8; p++) {
            const r = p % 2 ? size * 0.14 : size * 0.55;
            ink.lineTo(Math.cos((p * Math.PI) / 4) * r, Math.sin((p * Math.PI) / 4) * r);
          }
          ink.fill();
        } else {
          ink.moveTo(-size, 0);
          ink.bezierCurveTo(-size / 2, -size / 2, 0, size / 2, size / 2, 0);
          ink.stroke();
        }
        ink.restore();
      }
    }

    function loop(time: number) {
      draw(time);
      frame = requestAnimationFrame(loop);
    }
    function size() {
      const scale = Math.min(devicePixelRatio || 1, 2);
      width = el.clientWidth;
      height = el.clientHeight;
      el.width = width * scale;
      el.height = height * scale;
      ink.setTransform(scale, 0, 0, scale, 0, 0);
      draw(performance.now());
    }
    const move = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };

    redraw.current = () => draw(performance.now());
    size();
    addEventListener("resize", size);
    if (!calm) {
      addEventListener("pointermove", move, { passive: true });
      frame = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", size);
      removeEventListener("pointermove", move);
    };
  }, [still]);

  return <canvas ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 h-full w-full" />;
}
