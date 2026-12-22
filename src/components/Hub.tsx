import { useCallback, type ReactNode } from "react";
import { profile } from "../data/content";
import { islands, secretIsland, type IslandId } from "../data/islands";
import type { World } from "../world/World";

type LabelProps = {
  world: World;
  anchor: string;
  className?: string;
  onClick: () => void;
  children: ReactNode;
};

/** Bouton HTML accroche a un point du decor 3D. */
export function WorldLabel({ world, anchor, className = "", onClick, children }: LabelProps) {
  const bind = useCallback((element: HTMLButtonElement | null) => world.bindLabel(anchor, element), [world, anchor]);
  return (
    <button ref={bind} type="button" className={`label ${className}`} onClick={onClick}>
      {children}
    </button>
  );
}

type HubProps = {
  world: World;
  found: IslandId[];
  unlocked: boolean;
  night: boolean;
  motion: boolean;
  onNight: (night: boolean) => void;
  onMotion: (motion: boolean) => void;
  onSelect: (id: IslandId) => void;
  onQuick: () => void;
};

export function Hub({ world, found, unlocked, night, motion, onNight, onMotion, onSelect, onQuick }: HubProps) {
  const all = [...islands, secretIsland];
  const count = all.filter((i) => found.includes(i.id)).length;
  return (
    <>
      <nav aria-label="Les îles">
        {all.map(({ id, label, hint }) => {
          const locked = id === "secret" && !unlocked;
          return (
            <WorldLabel
              key={id}
              world={world}
              anchor={id}
              className={!found.length && id === "profil" ? "is-start" : ""}
              onClick={() => onSelect(id)}
            >
              <strong>{locked ? "???" : label}</strong>
              <small>{locked ? "Île cachée" : hint}</small>
            </WorldLabel>
          );
        })}
      </nav>
      <header className="hud">
        <div className="card hud-name">
          <h1>{profile.name}</h1>
          <p>{profile.role}</p>
          <p className="hud-hint">Glisse le doigt pour voir toutes les îles</p>
        </div>
        <div className="card hud-progress">
          <div className="dots" aria-hidden="true">
            {all.map(({ id }) => <i key={id} data-found={found.includes(id)} />)}
          </div>
          <p>{count === 0 ? "Clique sur une île pour y voler" : `${count} île${count > 1 ? "s" : ""} découverte${count > 1 ? "s" : ""} sur ${all.length}`}</p>
        </div>
        <div className="hud-actions">
          <button type="button" className="button" aria-pressed={motion} onClick={() => onMotion(!motion)}>
            {motion ? "Figer" : "Animer"}
          </button>
          <button type="button" className="button" onClick={() => onNight(!night)}>{night ? "Jour" : "Nuit"}</button>
          <button type="button" className="button" onClick={onQuick}>Version rapide</button>
          <a className="button is-main" href={profile.cv} target="_blank" rel="noreferrer">Mon CV</a>
        </div>
      </header>
    </>
  );
}
