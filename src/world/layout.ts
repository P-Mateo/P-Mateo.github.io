import type { IslandId } from "../data/islands";
import type { Vec3 } from "./kit";

type Place = {
  position: Vec3;
  radius: number;
  /** Direction de la camera depuis l'ile, distance, et hauteur du point regarde. */
  view: { from: Vec3; distance: number; lookAt: Vec3 };
};

/** Emplacement des iles et cadrage de la camera sur chacune. */
export const places: Record<IslandId, Place> = {
  profil: { position: [0, 0, 3], radius: 4.8, view: { from: [0, 6.6, 17.5], distance: 18.7, lookAt: [0.3, 0.6, -1] } },
  perso: { position: [-12.6, 0.6, 5.5], radius: 4.3, view: { from: [-6, 6.8, 16], distance: 18, lookAt: [0, 0.6, 0] } },
  univ: { position: [12.8, 0.2, 5], radius: 5.1, view: { from: [-4.9, 7.7, 17.5], distance: 19.4, lookAt: [0, 0.7, 0] } },
  experience: { position: [11, 4.2, -8], radius: 4.6, view: { from: [-7.4, 5.8, 18], distance: 20, lookAt: [0, 1.7, 0] } },
  competences: { position: [-11.5, 4.4, -8], radius: 4.4, view: { from: [-7.9, 6.5, 17.9], distance: 19.6, lookAt: [0, 0.6, 0] } },
  formation: { position: [0, 6, -17], radius: 5, view: { from: [-8.5, 6, 20], distance: 21.5, lookAt: [0, 1.8, 0] } },
  contact: { position: [21, 6.6, -19], radius: 3.5, view: { from: [-6.5, 3.6, 15.3], distance: 16.5, lookAt: [0, 1.8, 0] } },
  secret: { position: [-21.5, 7.8, -20], radius: 2.7, view: { from: [5.5, 3.2, 14], distance: 18.5, lookAt: [0, 2.3, 0] } },
};

export const hubView = { eye: [0, 16.5, 39] as Vec3, target: [0.2, 1.2, -3] as Vec3, fov: 38 };
