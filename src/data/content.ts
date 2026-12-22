import echecs from "../assets/projects/echecs.webp";
import n8n from "../assets/projects/n8n.webp";
import n8nMensuel from "../assets/projects/n8n-mensuel.webp";
import n8nQuotidien from "../assets/projects/n8n-quotidien.webp";
import qrCreation from "../assets/projects/qr-creation.webp";
import qrDashboard from "../assets/projects/qr-dashboard.webp";
import qrExemple from "../assets/projects/qr-exemple.webp";
import qrLogo from "../assets/projects/qr-logo.webp";
import qrStats from "../assets/projects/qr-stats.webp";
import qrStatsAdmin from "../assets/projects/qr-stats-admin.webp";
import shrooms from "../assets/projects/shrooms.webp";

export type Picture = { src: string; alt: string };
export type Project = {
  /** Sert aussi a retrouver l'objet correspondant sur l'ile. */
  id: string;
  name: string;
  shortName: string;
  year: string;
  summary: string;
  details: string[];
  technologies: string[];
  learned: string[];
  pictures: Picture[];
};

export const profile = {
  name: "Mateo Pereira",
  role: "Développeur en devenir",
  intro:
    "Étudiant en BUT Informatique, je me spécialise dans la compréhension et la conception de systèmes applicatifs.",
  about: [
    "Je prends du plaisir à concevoir des solutions logiques, que ce soit à travers des projets de type jeu, des exercices techniques ou des applications plus structurées.",
    "Je m’intéresse au développement fullstack, même si mon point fort reste la logique et la compréhension du fonctionnement des systèmes plutôt que le visuel.",
    "J’aime travailler de manière autonome, analyser un problème et construire une solution propre, claire et évolutive.",
    "Mon objectif est de progresser vers un profil capable de comprendre un besoin global et de le transformer en application fonctionnelle et bien structurée.",
  ],
  availability: "Ouvert aux stages, alternances et projets formateurs.",
  cv: `${import.meta.env.BASE_URL}cv-mateo-pereira.pdf`,
};

export const contacts = [
  { label: "Email", value: "mateopereira.06@gmail.com", href: "mailto:mateopereira.06@gmail.com" },
  { label: "GitHub", value: "P-Mateo", href: "https://github.com/P-Mateo" },
  { label: "LinkedIn", value: "Mateo Pereira", href: "https://www.linkedin.com/in/mateo-pereira-466301345/" },
];

export const experienceProjects: Project[] = [
  {
    id: "qr",
    name: "Application QR Code dynamique EPI",
    shortName: "QR codes dynamiques",
    year: "2026",
    summary: "Application interne de génération et de gestion de QR codes dynamiques, sécurisée par la connexion Microsoft.",
    details: [
      "Génération de QR codes dynamiques personnalisés : liens, PDF et WiFi.",
      "Système sécurisé avec authentification SSO Microsoft et JWT.",
      "Statistiques de consultation pour chaque QR code, avec suivi en base de données.",
      "Interface admin pour la gestion globale et l’analyse des données d’utilisation.",
    ],
    technologies: ["React", "TypeScript", "Tailwind CSS", "Python", "MySQL", "SSO Microsoft", "JWT", "Docker"],
    learned: ["Sécurité applicative", "Authentification SSO", "Gestion de données", "Architecture fullstack", "Systèmes de tracking"],
    pictures: [
      { src: qrLogo, alt: "Logo EPI" },
      { src: qrExemple, alt: "Exemple de QR code généré avec le logo EPI" },
      { src: qrDashboard, alt: "Tableau de bord avec la liste des QR codes" },
      { src: qrStatsAdmin, alt: "Statistiques globales de l’application, côté admin" },
      { src: qrStats, alt: "Statistiques de consultation d’un QR code par jour" },
      { src: qrCreation, alt: "Fenêtre de création d’un QR code de type lien, WiFi ou PDF" },
    ],
  },
  {
    id: "n8n",
    name: "Automatisation de la veille technologique",
    shortName: "Veille automatisée",
    year: "2026",
    summary: "Système d’automatisation de veille technologique basé sur n8n et les données OneDrive.",
    details: [
      "Récupération quotidienne et mensuelle de journaux technologiques depuis OneDrive.",
      "Tri et analyse automatique des informations pour dégager des tendances.",
      "Classement des informations importantes pour l’entreprise.",
      "Envoi automatique d’un email récapitulatif mensuel avec le top 10 global.",
    ],
    technologies: ["n8n", "Docker", "OneDrive API", "Automation"],
    learned: ["Automatisation de workflows", "Traitement de données", "Intégration API", "Organisation de données"],
    pictures: [
      { src: n8n, alt: "Logo n8n" },
      { src: n8nQuotidien, alt: "Workflow n8n du résumé quotidien" },
      { src: n8nMensuel, alt: "Workflow n8n du résumé mensuel" },
    ],
  },
];

export const universityProjects: Project[] = [
  {
    id: "shrooms",
    name: "Shrooms",
    shortName: "Shrooms",
    year: "2025",
    summary: "Jeu 2D type Terraria développé en Java avec une architecture MVC.",
    details: [
      "Jeu développé entièrement en Java avec JavaFX.",
      "Architecture MVC et programmation orientée objet.",
      "Inventaire, créatures hostiles, craft, exploration et interactions du joueur.",
      "Projet construit progressivement depuis zéro.",
    ],
    technologies: ["Java", "JavaFX", "MVC", "POO"],
    learned: ["Architecture logicielle", "Programmation orientée objet", "Gestion de projet", "Conception de jeu"],
    pictures: [{ src: shrooms, alt: "Logo en pixel art du jeu Shrooms, avec des champignons violets" }],
  },
  {
    id: "portes",
    name: "Application portes ouvertes IUT",
    shortName: "Portes ouvertes",
    year: "2026",
    summary: "Application web qui permet aux visiteurs de s’enregistrer et de consulter les informations de l’événement.",
    details: [
      "Application utilisée sur tablette lors des journées portes ouvertes.",
      "Les visiteurs peuvent s’enregistrer et laisser des informations.",
      "Interface admin avec statistiques et graphiques.",
      "Export des données au format CSV.",
    ],
    technologies: ["React", "Python", "Vite"],
    learned: ["Développement fullstack", "Gestion de données utilisateur", "API backend", "Visualisation de données"],
    pictures: [],
  },
  {
    id: "buvette",
    name: "Plateforme buvette associative",
    shortName: "Buvette",
    year: "2025",
    summary: "Application de gestion complète pour buvette associative, avec comptes et commandes.",
    details: [
      "Gestion de plusieurs buvettes et création de menus personnalisés.",
      "Système de commandes avec validation et gestion des rôles.",
      "Gestion des utilisateurs et des accès par permissions.",
      "Base de données MySQL via phpMyAdmin.",
    ],
    technologies: ["PHP", "MySQL", "HTML", "CSS"],
    learned: ["Gestion backend PHP", "Base de données relationnelle", "Système de rôles", "Gestion de commandes"],
    pictures: [],
  },
  {
    id: "echecs",
    name: "Jeu d’échecs",
    shortName: "Échecs",
    year: "2024",
    summary: "Premier projet majeur de programmation : un jeu d’échecs en Java, sans programmation orientée objet.",
    details: [
      "Implémentation complète d’un jeu d’échecs en Java.",
      "Projet réalisé en début de formation, sans utilisation de la POO.",
      "Interface en terminal avec logique de jeu complète.",
      "Projet formateur sur les bases de la programmation.",
    ],
    technologies: ["Java"],
    learned: ["Logique algorithmique", "Structures de base", "Résolution de problèmes"],
    pictures: [{ src: echecs, alt: "Illustration du jeu d’échecs" }],
  },
  {
    id: "jo",
    name: "Site JO Los Angeles 2028",
    shortName: "JO 2028",
    year: "2024",
    summary: "Site informatif sur les infrastructures et les impacts des JO 2028.",
    details: [
      "Site web informatif réalisé dans un cadre académique.",
      "Analyse des impacts économiques et environnementaux.",
      "Projet de type SAE avec documentation et présentation.",
    ],
    technologies: ["HTML", "CSS"],
    learned: ["Structuration web", "Recherche documentaire"],
    pictures: [],
  },
  {
    id: "opticien",
    name: "Base de données opticien",
    shortName: "Opticien",
    year: "2024",
    summary: "Projet de modélisation et de manipulation d’une base de données relationnelle.",
    details: [
      "Création d’un schéma de base de données pour une boutique d’optique.",
      "Requêtes SQL et gestion de données relationnelles.",
    ],
    technologies: ["SQL", "MySQL"],
    learned: ["Modélisation de données", "SQL"],
    pictures: [],
  },
];

export const personalProjects: Project[] = [
  {
    id: "portfolio",
    name: "L’archipel, ce portfolio",
    shortName: "Ce portfolio",
    year: "2026",
    summary: "Le site que tu visites : un monde 3D d’îles volantes à explorer dans le navigateur.",
    details: [
      "Un archipel modélisé en code, avec un mode jour et un mode nuit.",
      "Une luciole qui suit la souris et éclaire vraiment le décor.",
      "Des surprises qui traversent le ciel au hasard.",
      "Une version rapide, sans 3D, pour lire l’essentiel en un coup d’œil.",
    ],
    technologies: ["React", "TypeScript", "Three.js", "Vite"],
    learned: [],
    pictures: [],
  },
];

export const skills = [
  { id: "frontend", title: "Frontend", color: "#4fc9f0", items: ["React", "TypeScript", "Tailwind CSS", "Vite"] },
  { id: "langages", title: "Langages", color: "#ff9248", items: ["JavaScript", "HTML5", "CSS3", "C", "Python", "PHP", "Java", "Macro VBA"] },
  { id: "donnees", title: "Bases de données", color: "#8ade5c", items: ["MySQL", "PostgreSQL", "MongoDB", "Oracle", "phpMyAdmin"] },
  { id: "outils", title: "Outils", color: "#f268ac", items: ["Git", "GitHub", "GitLab", "Figma", "VSCode", "WebStorm", "PyCharm", "IntelliJ", "n8n", "Docker", "Excel"] },
];

export const education = [
  { id: "stage", color: "#e5533d", shortTitle: "Stage EPI", title: "Stage de 2e année", period: "2026", text: "EPI, Bry-sur-Marne. 10 semaines au sein de la cellule innovation." },
  { id: "but", color: "#ffd166", shortTitle: "BUT Informatique", title: "BUT Informatique", period: "2024 à 2027", text: "IUT de Montreuil, Université Paris 8. Parcours A : conception, développement et validation d’applications." },
  { id: "bac", color: "#5fb4e8", shortTitle: "Bac général", title: "Baccalauréat général", period: "2021 à 2024", text: "Lycée Jean Renoir, Bondy. Spécialités Mathématiques et Physique-Chimie." },
];
