import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  contacts, education, experienceProjects, personalProjects, profile, skills, universityProjects, type Project,
} from "../data/content";
import type { IslandId } from "../data/islands";
import type { World } from "../world/World";
import { WorldLabel } from "./Hub";

type Props = {
  id: IslandId;
  world: World;
  night: boolean;
  onNight: (night: boolean) => void;
  onBack: () => void;
  onSelect: (id: IslandId) => void;
  onProject: (project: Project) => void;
};

export const Chips = ({ items }: { items: string[] }) => (
  <ul className="chips">{items.map((item) => <li key={item}>{item}</li>)}</ul>
);

function Panel({ title, className = "", children }: { title: string; className?: string; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <section className={`card panel ${className}`}>
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      {children}
    </section>
  );
}

/** Les iles a projets : on choisit dans la liste ou directement sur le decor. */
function ProjectsPanel({ title, intro, projects, id, world, onProject, children }: {
  title: string;
  intro?: string;
  projects: Project[];
  id: IslandId;
  world: World;
  onProject: (project: Project) => void;
  children?: ReactNode;
}) {
  const [selected, setSelected] = useState(projects[0]);
  return (
    <>
      {projects.map((p) => (
        <WorldLabel key={p.id} world={world} anchor={`${id}:${p.id}`} className={`is-pin ${p === selected ? "is-active" : ""}`} onClick={() => setSelected(p)}>
          <strong>{p.shortName}</strong>
        </WorldLabel>
      ))}
      <Panel title={title}>
        {intro && <p>{intro}</p>}
        {projects.length > 1 && (
          <div className="rows">
            {projects.map((p) => (
              <button key={p.id} type="button" aria-pressed={p === selected} onClick={() => setSelected(p)}>
                <span>{p.shortName}</span>
                <span>{p.year}</span>
              </button>
            ))}
          </div>
        )}
        <div className="summary" key={selected.id}>
          {selected.pictures[0] && <img src={selected.pictures[0].src} alt={selected.pictures[0].alt} />}
          {projects.length === 1 && <h2>{selected.name}</h2>}
          <p>{selected.summary}</p>
          <Chips items={selected.technologies} />
        </div>
        {children}
        <button type="button" className="button is-strong" onClick={() => onProject(selected)}>Voir le projet</button>
      </Panel>
    </>
  );
}

function ProfilePanel({ onSelect }: { onSelect: (id: IslandId) => void }) {
  const lines = [`${profile.intro} Suis ma luciole, je te fais visiter !`, ...profile.about];
  const [line, setLine] = useState(0);
  return (
    <Panel title={profile.name} className="is-dialogue">
      <p className="speech" key={line} aria-live="polite">{lines[line]}</p>
      <div className="answers">
        <button type="button" className="button is-main" onClick={() => setLine((line + 1) % lines.length)}>
          {line === 0 ? "Parle-moi de toi" : line === lines.length - 1 ? "Reprendre au début" : "Continue"}
        </button>
        <button type="button" className="button" onClick={() => onSelect("univ")}>Voir tes projets</button>
        <a className="button" href={profile.cv} target="_blank" rel="noreferrer">Ouvrir le CV</a>
        <button type="button" className="button" onClick={() => onSelect("contact")}>Te contacter</button>
      </div>
    </Panel>
  );
}

function Pins({ id, world, items }: { id: IslandId; world: World; items: { id: string; text: string }[] }) {
  const reveal = (item: string) => {
    const element = document.getElementById(`detail-${item}`);
    element?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    element?.animate([{ transform: "scale(1.04)" }, { transform: "none" }], { duration: 350, easing: "ease-out" });
  };
  return items.map((item) => (
    <WorldLabel key={item.id} world={world} anchor={`${id}:${item.id}`} className="is-pin" onClick={() => reveal(item.id)}>
      <strong>{item.text}</strong>
    </WorldLabel>
  ));
}

export function IslandView({ id, world, night, onNight, onBack, onSelect, onProject }: Props) {
  const shared = { id, world, onProject };
  return (
    <>
      <nav className="island-nav" aria-label="Navigation">
        <button type="button" className="button" onClick={onBack}>Retour à l’archipel</button>
        <button type="button" className="button" onClick={() => onNight(!night)}>{night ? "Jour" : "Nuit"}</button>
      </nav>

      {id === "profil" && <ProfilePanel onSelect={onSelect} />}
      {id === "univ" && <ProjectsPanel {...shared} title="Projets universitaires" projects={universityProjects} />}
      {id === "experience" && (
        <ProjectsPanel {...shared} title="Stage chez EPI" intro="10 semaines en 2026, à la cellule innovation" projects={experienceProjects} />
      )}
      {id === "perso" && (
        <>
          <Pins id={id} world={world} items={[{ id: "chantier", text: "En chantier" }]} />
          <ProjectsPanel {...shared} title="Projets personnels" projects={personalProjects}>
            <p id="detail-chantier" className="note">Chaque nouveau projet fait pousser un bâtiment sur l’île. Le prochain est déjà en chantier.</p>
          </ProjectsPanel>
        </>
      )}
      {id === "competences" && (
        <>
          <Pins id={id} world={world} items={skills.map((s) => ({ id: s.id, text: s.title }))} />
          <Panel title="Compétences">
            {skills.map((s) => (
              <div key={s.id} id={`detail-${s.id}`} className="group">
                <h2>
                  <svg width="16" height="22" viewBox="0 0 18 24" aria-hidden="true">
                    <path d="M9 0 18 8 14 24H4L0 8Z" fill={s.color} />
                    <path d="M9 0v24H4L0 8Z" fill="#fff" opacity=".28" />
                  </svg>
                  {s.title}
                </h2>
                <Chips items={s.items} />
              </div>
            ))}
          </Panel>
        </>
      )}
      {id === "formation" && (
        <>
          <Pins id={id} world={world} items={education.map((e) => ({ id: e.id, text: e.shortTitle }))} />
          <Panel title="Formation">
            <ol className="steps">
              {education.map((e) => (
                <li key={e.id} id={`detail-${e.id}`}>
                  <svg width="30" height="40" viewBox="0 0 34 44" aria-hidden="true">
                    <path d="M4 2v41" stroke="currentColor" strokeOpacity=".45" strokeWidth="4" strokeLinecap="round" />
                    <path d="M6 4h26l-7 8 7 8H6Z" fill={e.color} />
                  </svg>
                  <div>
                    <small>{e.period}</small>
                    <h2>{e.title}</h2>
                    <p>{e.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </>
      )}
      {id === "contact" && (
        <Panel title="Contact">
          <p>{profile.availability}</p>
          <div className="ways">
            {contacts.map((c) => (
              <a key={c.label} href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                <strong>{c.label}</strong>
                <span>{c.value}</span>
              </a>
            ))}
          </div>
          <a className="button is-strong" href={profile.cv} target="_blank" rel="noreferrer">Ouvrir mon CV</a>
        </Panel>
      )}
      {id === "secret" && (
        <Panel title="Tu as trouvé l’île cachée !" className="is-dialogue">
          <p className="speech">Tu as visité tout l’archipel. Ici, c’est mon mur d’escalade : une prise après l’autre, comme pour un projet.</p>
          <div className="answers">
            <button type="button" className="button is-main" onClick={() => onSelect("contact")}>Me contacter</button>
            <button type="button" className="button" onClick={onBack}>Revenir à l’archipel</button>
          </div>
        </Panel>
      )}
    </>
  );
}
