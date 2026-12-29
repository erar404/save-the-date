"use client";

import { useEffect, useRef, useState } from "react";

/** One strip per perforation tooth. */
const TEETH = 18;
/** Pull distance, in px, that tears the whole line. */
const PULL = 170;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

type Phase = "attached" | "held" | "auto" | "carried" | "falling" | "gone" | "returning";

/**
 * A ticket stub that tears off along its perforation. The paper is cut into strips that are
 * sheared to follow one curve, so it bends without seams. The animation writes styles directly
 * and stops as soon as everything is at rest.
 */
export function TearStub({ children }: { children: React.ReactNode }) {
  const stubRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<() => void>(() => {});
  const [off, setOff] = useState(false);

  useEffect(() => {
    const stub = stubRef.current;
    if (!stub) return;
    const strips = Array.from(stub.children) as HTMLElement[];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

    let phase: Phase = "attached";
    let side: "left" | "right" = "right";
    let torn = 0; // 0 to 1, never goes back while attached
    let lift = 0; // how far the free corner hangs, in px
    let liftSpeed = 0;
    let liftTarget = 0;
    // The whole stub, once it has come away.
    let x = 0, y = 0, turn = 0;
    let vx = 0, vy = 0, spin = 0;
    let startX = 0, startY = 0, pointerX = 0, pointerY = 0;
    let frame = 0;
    let last = 0;
    let nudge = 0;

    function draw() {
      const width = stub!.offsetWidth / TEETH;
      // Height of the bend at a given edge between strips.
      const bend = (edge: number) => {
        const fromFree = side === "left" ? edge / TEETH : 1 - edge / TEETH;
        return fromFree < torn ? lift * Math.pow((torn - fromFree) / torn, 1.7) : 0;
      };
      strips.forEach((strip, i) => {
        const a = bend(i);
        const slope = width ? (bend(i + 1) - a) / width : 0;
        strip.style.transform = a || slope ? `matrix(1, ${slope}, 0, 1, 0, ${a})` : "";
      });
      stub!.style.transform = x || y || turn ? `translate3d(${x}px, ${y}px, 0) rotate(${turn}deg)` : "";
      stub!.style.visibility = phase === "gone" ? "hidden" : "";
    }

    function tearTo(next: number) {
      const teeth = Math.floor(clamp(next, 0, 1) * TEETH + 0.001) / TEETH;
      if (teeth <= torn) return;
      liftSpeed += (teeth - torn) * 420; // the paper jumps as each tooth gives
      torn = teeth;
    }

    function comeAway() {
      setOff(true);
      stub!.dataset.free = "true";
    }

    function step(now: number) {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;

      if (phase === "auto") {
        liftTarget = 80;
        tearTo(torn + dt * 2 + 1 / TEETH);
        if (torn >= 1) {
          phase = "falling";
          vx = side === "right" ? 60 : -60;
          vy = -180;
          spin = side === "right" ? 24 : -24;
          comeAway();
        }
      }

      // A lightly damped spring: it settles like paper, with one small overshoot.
      liftSpeed += ((liftTarget - lift) * 260 - liftSpeed * 22) * dt;
      lift += liftSpeed * dt;

      if (phase === "carried") {
        const targetX = pointerX - startX;
        const targetY = pointerY - startY;
        const follow = 1 - Math.exp(-dt * 22);
        vx = ((targetX - x) * follow) / dt;
        vy = ((targetY - y) * follow) / dt;
        x += vx * dt;
        y += vy * dt;
        turn += (clamp(vx * 0.02, -22, 22) - turn) * (1 - Math.exp(-dt * 10));
      } else if (phase === "falling") {
        vy += 2600 * dt;
        x += vx * dt;
        y += vy * dt;
        turn += spin * dt;
        if (y > window.innerHeight) phase = "gone";
      } else if (phase === "returning") {
        const ease = Math.exp(-dt * 9);
        x *= ease;
        y *= ease;
        turn *= ease;
        if (Math.abs(y) < 0.5) {
          x = y = turn = 0;
          phase = "attached";
        }
      }

      draw();

      const resting = Math.abs(liftTarget - lift) < 0.3 && Math.abs(liftSpeed) < 4;
      if ((phase === "attached" && resting) || phase === "gone") {
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(step);
    }

    function run() {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    }

    function down(event: PointerEvent) {
      if (calm.matches || event.button !== 0 || (phase !== "attached" && phase !== "returning")) return;
      clearTimeout(nudge);
      const box = stub!.getBoundingClientRect();
      const grabbed = (event.clientX - box.left) / box.width;
      // The tear starts from whichever end was grabbed first, and stays there.
      if (!torn) side = grabbed < 0.5 ? "left" : "right";
      startX = pointerX = event.clientX;
      startY = pointerY = event.clientY;
      phase = "held";
      x = y = turn = 0;
      stub!.setPointerCapture(event.pointerId);
      stub!.style.transformOrigin = `${grabbed * 100}% 0`;
      run();
    }

    function move(event: PointerEvent) {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (phase !== "held") return;
      const down = Math.max(0, pointerY - startY);
      const distance = down + Math.abs(pointerX - startX) * 0.35;
      tearTo((distance - 8) / PULL);
      liftTarget = Math.min(down * 0.75, 120);
      if (torn >= 1) {
        phase = "carried";
        // Carry on from where the paper already is, so nothing jumps.
        startX = pointerX;
        startY = pointerY - lift * 0.5;
        liftTarget = 0;
        comeAway();
      }
    }

    function up() {
      if (phase === "carried") {
        phase = "falling";
        spin = clamp(vx * 0.12, -200, 200) || 20;
      } else if (phase === "held") {
        if (torn >= 0.55) phase = "auto";
        else {
          phase = "attached";
          liftTarget = torn * 44; // the torn part hangs a little
        }
      }
      run();
    }

    function reset() {
      torn = lift = liftSpeed = liftTarget = 0;
      x = y = turn = vx = vy = spin = 0;
      delete stub!.dataset.free;
      setOff(false);
    }

    toggleRef.current = () => {
      clearTimeout(nudge);
      const wasOff = phase === "gone" || phase === "falling" || phase === "carried";
      if (calm.matches) {
        reset();
        phase = wasOff ? "attached" : "gone";
        if (!wasOff) {
          comeAway();
        }
        draw();
        return;
      }
      if (wasOff) {
        reset();
        phase = "returning";
        y = Math.min(window.innerHeight * 0.5, 420);
        turn = 7;
        stub!.style.transformOrigin = "50% 0";
        draw();
      } else if (phase !== "auto") {
        stub!.style.transformOrigin = "50% 0";
        phase = "auto";
      }
      run();
    };

    // Lift one corner shortly after arriving, to show that the paper tears.
    if (!calm.matches) {
      nudge = window.setTimeout(() => {
        tearTo(3 / TEETH);
        liftTarget = 16;
        run();
      }, 900);
    }

    stub.addEventListener("pointerdown", down);
    stub.addEventListener("pointermove", move);
    stub.addEventListener("pointerup", up);
    stub.addEventListener("pointercancel", up);
    window.addEventListener("resize", draw);
    return () => {
      clearTimeout(nudge);
      cancelAnimationFrame(frame);
      stub.removeEventListener("pointerdown", down);
      stub.removeEventListener("pointermove", move);
      stub.removeEventListener("pointerup", up);
      stub.removeEventListener("pointercancel", up);
      window.removeEventListener("resize", draw);
    };
  }, []);

  return (
    <div className="grid gap-4">
      <noscript>
        <style>{`.tear-stage > * { grid-area: auto } .tear-stub, .tear-button { display: none }`}</style>
      </noscript>
      <div className="tear-stage perforation">
        <div className="self-start py-6">{children}</div>
        {/* The printed face is repeated in every strip, so it is hidden from screen readers. */}
        <div ref={stubRef} className="tear-stub" aria-hidden="true">
          {Array.from({ length: TEETH }, (_, i) => (
            <div key={i} className="tear-strip" style={{ left: `${(i * 100) / TEETH}%`, width: `calc(${100 / TEETH}% + 1px)` }}>
              <div
                className="tear-face"
                style={{ width: `calc(${TEETH} * (100% - 1px))`, left: `calc(${-i} * (100% - 1px))` }}
              >
                <p className="font-display text-[clamp(3rem,15vw,6rem)] leading-[0.9] font-extrabold tracking-[-0.02em] lg:text-[clamp(3rem,6.5vw,5.5rem)]">
                  Admit one
                </p>
                <p className="text-xl font-bold">Pull a corner to see how it works.</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <button type="button" className="tear-button btn btn-primary justify-self-start" onClick={() => toggleRef.current()}>
        {off ? "Put the stub back" : "Tear off the stub"}
      </button>
    </div>
  );
}
