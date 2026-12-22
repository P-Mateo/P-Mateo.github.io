import { useEffect, useRef } from "react";

const TRAIL = 14;

/** La luciole : elle suit la souris avec un peu de retard et laisse une trainee. */
export function FireflyCursor({ motion }: { motion: boolean }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current!;
    const [body, ...dots] = Array.from(element.children) as HTMLElement[];
    const goal = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const trail = Array.from({ length: TRAIL + 1 }, () => ({ ...goal }));
    let frame = 0;
    let previous = 0;

    const paint = () => {
      body.style.transform = `translate(${trail[0].x}px, ${trail[0].y}px)`;
      dots.forEach((dot, i) => (dot.style.transform = `translate(${trail[i + 1].x}px, ${trail[i + 1].y}px)`));
    };
    const tick = (now: number) => {
      const delta = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      const t = now / 1000;
      // Petit vol sur place, pour qu'elle ait l'air vivante meme immobile.
      const x = goal.x + Math.sin(t * 2.3) * 4;
      const y = goal.y + Math.cos(t * 3.1) * 4;
      const follow = 1 - Math.exp(-delta * 16);
      trail[0].x += (x - trail[0].x) * follow;
      trail[0].y += (y - trail[0].y) * follow;
      const drag = 1 - Math.exp(-delta * 26);
      for (let i = 1; i < trail.length; i++) {
        trail[i].x += (trail[i - 1].x - trail[i].x) * drag;
        trail[i].y += (trail[i - 1].y - trail[i].y) * drag;
      }
      paint();
      frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      goal.x = event.clientX;
      goal.y = event.clientY;
      if (element.dataset.visible !== "true") {
        trail.forEach((p) => Object.assign(p, goal));
        element.dataset.visible = "true";
      }
      if (!motion) {
        trail.forEach((p) => Object.assign(p, goal));
        paint();
      }
    };
    const onLeave = () => (element.dataset.visible = "false");

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    if (motion) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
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
