import { useEffect, useRef } from "react";
import type { Project } from "../data/content";
import { Chips } from "./IslandView";

export function ProjectDialog({ project, onClose }: { project: Project; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="card project"
      aria-labelledby="project-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      <div className="project-body">
        <header>
          <div>
            <small>{project.year}</small>
            <h1 id="project-title">{project.name}</h1>
          </div>
          <button type="button" className="button" onClick={onClose}>Fermer</button>
        </header>
        <p>{project.summary}</p>
        <ul className="details">{project.details.map((d) => <li key={d}>{d}</li>)}</ul>
        {project.pictures.length > 0 && (
          <div className="gallery">
            {project.pictures.map((p) => (
              <a key={p.src} href={p.src} target="_blank" rel="noreferrer" title="Voir en grand">
                <img src={p.src} alt={p.alt} loading="lazy" />
              </a>
            ))}
          </div>
        )}
        <h2>Technologies</h2>
        <Chips items={project.technologies} />
        {project.learned.length > 0 && (
          <>
            <h2>Compétences développées</h2>
            <Chips items={project.learned} />
          </>
        )}
      </div>
    </dialog>
  );
}
