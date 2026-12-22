import { useCallback, useEffect, useRef, useState } from "react";
import { FireflyCursor } from "./components/FireflyCursor";
import { Hub } from "./components/Hub";
import { IslandView } from "./components/IslandView";
import { ProjectDialog } from "./components/ProjectDialog";
import { QuickView } from "./components/QuickView";
import type { Project } from "./data/content";
import { isIslandId, islands, type IslandId } from "./data/islands";
import { useStored } from "./hooks/useStored";
import type { World } from "./world/World";

type Route = { page: "world"; island: IslandId | null } | { page: "quick" };

const readRoute = (): Route => {
  const hash = decodeURIComponent(window.location.hash.slice(1));
  if (hash === "rapide") return { page: "quick" };
  return { page: "world", island: isIslandId(hash) ? hash : null };
};

const prefersCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute);
  const [night, setNight] = useStored("archipel-nuit", false);
  const [motion, setMotion] = useStored("archipel-animations", !prefersCalm());
  const [found, setFound] = useStored<IslandId[]>("archipel-iles", []);
  const [project, setProject] = useState<Project | null>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);

  const quick = route.page === "quick" || failed;
  const requested = route.page === "world" ? route.island : null;
  const unlocked = islands.every((i) => found.includes(i.id));
  const island = requested === "secret" && !unlocked ? null : requested;

  const go = useCallback((target: IslandId | "rapide" | null) => {
    setMessage("");
    const url = target ? `#${target}` : window.location.pathname + window.location.search;
    window.history.pushState(null, "", url);
    setRoute(readRoute());
  }, []);

  const select = useCallback(
    (id: IslandId) => {
      if (id === "secret" && !unlocked) {
        setMessage("Cette île est encore fermée. Visite les sept autres pour l’ouvrir.");
        return;
      }
      go(id);
    },
    [go, unlocked],
  );
  const selectRef = useRef(select);
  selectRef.current = select;

  useEffect(() => {
    const sync = () => {
      setProject(null);
      setRoute(readRoute());
    };
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  useEffect(() => {
    if (island) setFound((list) => (list.includes(island) ? list : [...list, island]));
  }, [island, setFound]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  // Le monde 3D n'est charge que si on en a besoin.
  const settings = useRef({ night, motion, island });
  settings.current = { night, motion, island };
  useEffect(() => {
    if (quick || !canvas.current) return;
    let cancelled = false;
    let created: World | null = null;
    import("./world/World")
      // Laisse l'ecran de chargement s'afficher avant la construction.
      .then((module) => new Promise<typeof module>((done) => setTimeout(() => done(module), 40)))
      .then((module) => {
        if (cancelled || !canvas.current) return;
        const { night, motion, island } = settings.current;
        created = new module.World(canvas.current, {
          night,
          motion,
          view: island,
          onSelect: (id) => selectRef.current(id),
          onHover: (id) => document.documentElement.toggleAttribute("data-hover", id !== null),
        });
        if (import.meta.env.DEV) Object.assign(window, { __world: created });
        setWorld(created);
      })
      .catch((error) => {
        console.error("Le monde 3D n'a pas pu démarrer", error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      created?.dispose();
      setWorld(null);
    };
  }, [quick]);

  useEffect(() => world?.setView(island), [world, island]);
  useEffect(() => world?.setNight(night), [world, night]);
  useEffect(() => world?.setMotion(motion), [world, motion]);
  useEffect(() => world?.setPaused(project !== null), [world, project]);

  useEffect(() => {
    document.documentElement.dataset.mode = night ? "night" : "day";
  }, [night]);

  useEffect(() => {
    if (!island || project) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && go(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [island, project, go]);

  return (
    <>
      {quick ? (
        <QuickView failed={failed} night={night} onNight={setNight} onExplore={() => go(null)} onProject={setProject} />
      ) : (
        <main className="world">
          <canvas ref={canvas} className="world-canvas" aria-hidden="true" />
          {!world && (
            <div className="loader" role="status">
              <span className="loader-light" aria-hidden="true" />
              Les îles prennent leur envol…
            </div>
          )}
          {world && !island && (
            <Hub
              world={world}
              found={found}
              unlocked={unlocked}
              night={night}
              motion={motion}
              onNight={setNight}
              onMotion={setMotion}
              onSelect={select}
              onQuick={() => go("rapide")}
            />
          )}
          {world && island && (
            <IslandView key={island} id={island} world={world} night={night} onNight={setNight} onBack={() => go(null)} onSelect={select} onProject={setProject} />
          )}
          <p className="toast" role="status" data-visible={message !== ""}>{message}</p>
        </main>
      )}
      {project && <ProjectDialog project={project} onClose={() => setProject(null)} />}
      <FireflyCursor motion={motion} />
    </>
  );
}
