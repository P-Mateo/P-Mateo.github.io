import {
  contacts, education, experienceProjects, personalProjects, profile, skills, universityProjects, type Project,
} from "../data/content";
import { Chips } from "./IslandView";

type Props = {
  failed: boolean;
  night: boolean;
  onNight: (night: boolean) => void;
  onExplore: () => void;
  onProject: (project: Project) => void;
};

/** Tout le contenu sur une page simple : pour les visiteurs presses et les navigateurs sans 3D. */
export function QuickView({ failed, night, onNight, onExplore, onProject }: Props) {
  const sections = [
    { title: "Expérience : stage chez EPI", projects: experienceProjects },
    { title: "Projets universitaires", projects: universityProjects },
    { title: "Projets personnels", projects: personalProjects },
  ];
  return (
    <main className="quick">
      <header>
        <div>
          <h1>{profile.name}</h1>
          <p>{profile.role}. {profile.availability}</p>
        </div>
        <div className="quick-actions">
          {!failed && <button type="button" className="button" onClick={onExplore}>Explorer l’archipel</button>}
          <button type="button" className="button" onClick={() => onNight(!night)}>{night ? "Jour" : "Nuit"}</button>
          <a className="button is-main" href={profile.cv} target="_blank" rel="noreferrer">Mon CV</a>
        </div>
      </header>
      {failed && <p className="card notice">Ton navigateur n’a pas pu afficher les îles en 3D. Voici tout le contenu ici.</p>}
      <p className="lead">{profile.intro}</p>
      {sections.map(({ title, projects }) => (
        <section key={title}>
          <h2>{title}</h2>
          <div className="tiles">
            {projects.map((p) => (
              <button key={p.id} type="button" className="card tile" onClick={() => onProject(p)}>
                <small>{p.year}</small>
                <strong>{p.name}</strong>
                <span>{p.summary}</span>
                <span className="tile-tech">{p.technologies.join(", ")}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      <section>
        <h2>Compétences</h2>
        <div className="columns">
          {skills.map((s) => <div key={s.id}><h3>{s.title}</h3><Chips items={s.items} /></div>)}
        </div>
      </section>
      <section>
        <h2>Formation</h2>
        <ul className="plain">{education.map((e) => <li key={e.id}><strong>{e.title}</strong> ({e.period})<br />{e.text}</li>)}</ul>
      </section>
      <section>
        <h2>Contact</h2>
        <ul className="plain">{contacts.map((c) => <li key={c.label}>{c.label} : <a href={c.href}>{c.value}</a></li>)}</ul>
      </section>
    </main>
  );
}
