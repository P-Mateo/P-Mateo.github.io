import { useEffect, useRef } from "react";

const TRAIL = 14;

/**
 * La luciole : son corps est exactement sous la souris (aucun retard, aucune
 * acceleration), seule la trainee flotte derriere. Rien ne tourne quand la
 * souris est immobile.
 */
export function FireflyCursor({ motion }: { motion: boolean }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current!;
    const [body, ...dots] = Array.from(element.children) as HTMLElement[];
    const goal = { x: 0, y: 0 };
    const trail = dots.map(() => ({ x: 0, y: 0 }));
    let frame = 0;
    let previous = 0;

    const place = (target: HTMLElement, p: { x: number; y: number }) => {
      target.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
    };
    const tick = (now: number) => {
      const delta = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      const follow = 1 - Math.exp(-delta * 26);
      let ahead = goal;
      let farthest = 0;
      trail.forEach((p, i) => {
        const dx = ahead.x - p.x;
        const dy = ahead.y - p.y;
        farthest = Math.max(farthest, Math.abs(dx), Math.abs(dy));
        p.x += dx * follow;
        p.y += dy * follow;
        place(dots[i], p);
        ahead = p;
      });
      frame = farthest > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      goal.x = event.clientX;
      goal.y = event.clientY;
      place(body, goal);
      if (element.dataset.visible !== "true") {
        trail.forEach((p) => Object.assign(p, goal));
        element.dataset.visible = "true";
      }
      if (motion && !frame) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    const onLeave = () => (element.dataset.visible = "false");

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [motion]);

  return (
    <div ref={root} className="firefly" data-motion={motion} aria-hidden="true">
      <span className="firefly-body" />
      {Array.from({ length: TRAIL }, (_, i) => (
        <span key={i} className="firefly-dot" style={{ width: 11 - i * 0.65, height: 11 - i * 0.65, opacity: 0.75 - i * 0.05 }} />
      ))}
    </div>
  );
}
