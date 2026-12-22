export type IslandId =
  | "profil" | "perso" | "univ" | "experience" | "competences" | "formation" | "contact" | "secret";

export type IslandInfo = { id: IslandId; label: string; hint: string };

export const islands: IslandInfo[] = [
  { id: "profil", label: "Profil", hint: "Point de départ" },
  { id: "univ", label: "Projets universitaires", hint: "6 projets" },
  { id: "experience", label: "Expérience", hint: "Stage EPI, 2 projets" },
  { id: "perso", label: "Projets personnels", hint: "Atelier et chantier" },
  { id: "competences", label: "Compétences", hint: "4 familles de cristaux" },
  { id: "formation", label: "Formation", hint: "Du bac au BUT" },
  { id: "contact", label: "Contact", hint: "Embarquer" },
];
export const secretIsland: IslandInfo = { id: "secret", label: "L’escalade", hint: "Île secrète" };

export const isIslandId = (value: string): value is IslandId =>
  value === "secret" || islands.some((i) => i.id === value);
