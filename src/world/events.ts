/**
 * Les surprises : de temps en temps, quelque chose traverse le ciel derriere les iles.
 *
 * Chaque surprise decrit son modele et sa trajectoire. Les trajectoires sont en
 * coordonnees d'ecran (x et y de -1 a 1) pour rester visibles depuis n'importe
 * quelle ile et sur n'importe quel ecran, mais a une vraie profondeur : les iles
 * passent donc bien devant.
 */
import * as THREE from "three";
import {
  PI, add, animated, bake, ball, box, cone, cylinder, disposeTree, extrude, group, mix, paint, rope, torus,
} from "./kit";
import { balloon, mushroom } from "./props";
import { MOVING, shared } from "./atmosphere";

type Mode = "day" | "night" | "both";
type Place = { x: number; y: number; depth?: number };

type Actor = {
  object: THREE.Object3D;
  /** Anime les details. `p` va de 0 a 1 pendant la traversee, `t` est en secondes. */
  update?: (p: number, t: number) => void;
};

type Surprise = {
  id: string;
  mode: Mode;
  duration: number;
  build: (material: THREE.Material) => Actor;
  path: (p: number, t: number) => Place;
};

const across = (p: number, margin = 1.35) => -margin + p * margin * 2;
const smooth = THREE.MathUtils.smoothstep;
const fadeMaterial = (color: string, opacity: number) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

/* ---------- Modeles (tous orientes vers +x) ---------- */

const buildBirds = (material: THREE.Material): Actor => {
  const object = new THREE.Group();
  const wings: { side: number; phase: number; wing: THREE.Group }[] = [];
  [[0, 0], [-1.6, 1.1], [-1.7, -1.2], [-3.2, 2.2], [-3.4, -2.3], [-4.8, 3.2], [-5.1, -3.4]].forEach(([x, z], i) => {
    const bird = group(object, x * 1.7, Math.sin(i * 2) * 0.5 + Math.abs(z) * 0.5, z * 1.6, 0, 1.6);
    add(bird, cone(0.16, 1, 6), paint("#fff6ee", 0.1)).rotation.z = -PI / 2;
    for (const side of [-1, 1]) {
      const wing = animated(group(bird));
      add(wing, extrude([[-0.28, 0], [0.28, 0], [-0.12, 1.15]], 0.03), paint("#ffe9dc", 0.1)).rotation.x = (side * PI) / 2;
      wings.push({ side, phase: i * 0.7, wing });
    }
  });
  bake(object, material, [], false);
  return {
    object,
    update: (_, t) => wings.forEach(({ side, phase, wing }) => (wing.rotation.x = -side * (Math.sin(t * 7 + phase) * 0.55 + 0.15))),
  };
};

const buildPaperPlane = (material: THREE.Material): Actor => {
  const object = new THREE.Group();
  const plane = group(object);
  const white = paint("#fffaf2", 0.25);
  for (const side of [-1, 1]) {
    add(plane, extrude([[1.7, 0], [-1.3, 0], [-1.6, 1.25]], 0.03), white).rotation.x = (side * PI) / 2 - side * 0.18;
    add(plane, extrude([[1.7, 0], [-1.3, 0], [-1.1, -0.55]], 0.03), paint("#e8dccf", 0.15), 0, 0, side * 0.03);
  }
  // Pointilles derriere l'avion
  for (let i = 0; i < 16; i++) add(object, ball(0.13 - i * 0.005, 1), paint("#ffffff", 0.5), -2.6 - i * 1.05, Math.sin(i * 0.5) * 0.7, 0);
  bake(object, material, [], false);
  return { object, update: (p) => (object.rotation.z = Math.sin(p * PI * 4) * 0.3) };
};

const bannerTexture = (text: string) => {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 128;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#fff6e4";
  c.fillRect(0, 0, 1024, 128);
  c.fillStyle = "#e5533d";
  c.fillRect(0, 0, 1024, 12);
  c.fillRect(0, 116, 1024, 12);
  c.fillStyle = "#2a1b3d";
  c.font = "600 62px Fredoka, 'Trebuchet MS', sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, 512, 67, 960);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};

const buildBiplane = (material: THREE.Material): Actor => {
  const object = new THREE.Group();
  const red = paint("#e5533d", 0.1);
  const cream = paint("#fff3dc", 0.1);
  add(object, cylinder(0.5, 0.28, 2.6, 10), red).rotation.z = -PI / 2;
  add(object, cylinder(0.52, 0.52, 0.35, 10), paint("#4a3a44"), 1.4, 0, 0).rotation.z = PI / 2;
  add(object, box(0.95, 0.09, 4.6), cream, 0.45, -0.3, 0);
  add(object, box(0.95, 0.09, 4.9), red, 0.5, 0.95, 0);
  for (const z of [-1.7, -0.5, 0.5, 1.7]) add(object, box(0.07, 1.25, 0.07), paint("#8a5a3c"), 0.5, 0.32, z);
  add(object, box(0.6, 0.07, 1.7), cream, -1.35, 0.1, 0);
  add(object, extrude([[-0.45, 0], [0.4, 0], [-0.25, 0.85]], 0.08), red, -1.3, 0.1, -0.04);
  add(object, ball(0.3, 1), paint("#ffd9b0"), -0.15, 0.62, 0);
  add(object, ball(0.32, 1), paint("#7a4a30"), -0.2, 0.7, 0, [1, 0.8, 1]);
  const propeller = animated(group(object, 1.65, 0, 0));
  add(propeller, box(0.06, 1.9, 0.18), paint("#8a5a3c"));
  add(propeller, ball(0.14, 1), paint("#ffd166"));
  for (const z of [-0.45, 0.45]) add(object, cylinder(0.24, 0.24, 0.12, 10), paint("#4a3a44"), 0.75, -0.95, z).rotation.x = PI / 2;
  rope(object, new THREE.Vector3(-1.5, 0.1, 0), new THREE.Vector3(-3.3, 0.1, 0), 0.03, "#f0dcb4");
  bake(object, material, [], false);

  const length = 14;
  const geometry = new THREE.PlaneGeometry(length, 1.75, 28, 1);
  const cloth = new THREE.MeshBasicMaterial({ map: bannerTexture("Stage ou alternance ? Parlons-en !"), fog: false });
  const front = new THREE.Mesh(geometry, cloth);
  const back = new THREE.Mesh(geometry, cloth);
  back.rotation.y = PI;
  const banner = group(object, -3.3 - length / 2, 0.1, 0);
  banner.add(front, back);
  const position = geometry.attributes.position;
  return {
    object,
    update: (_, t) => {
      propeller.rotation.x = t * 28;
      object.rotation.x = Math.sin(t * 0.9) * 0.08;
      cloth.color.setScalar(1 - shared.night.value * 0.35);
      for (let i = 0; i < position.count; i++) position.setZ(i, Math.sin(position.getX(i) * 0.9 + t * 4) * 0.16);
      position.needsUpdate = true;
    },
  };
};

const buildBalloons = (material: THREE.Material): Actor => {
  const object = new THREE.Group();
  const all = ([[0, 0, 0, 1.5, "#ef6a52", "#fff0d6"], [-7, 2.6, -3, 1.1, "#7a5bc4", "#ffd166"], [5.5, -2.4, 2, 0.95, "#3f8f9c", "#fff0d6"]] as const).map(
    ([x, y, z, s, a, b]) => animated(balloon(object, x, y, z, s, a, b)),
  );
  bake(object, material, [], false);
  return { object, update: (_, t) => all.forEach((b, i) => (b.rotation.z = Math.sin(t * 0.6 + i * 2) * 0.06)) };
};

const buildWhale = (material: THREE.Material): Actor => {
  const object = new THREE.Group();
  const skin = "#4f6fb0";
  const body = new THREE.SphereGeometry(1, 20, 14);
  const position = body.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const thin = x < 0 ? 1 - Math.pow(-x, 1.5) * 0.72 : 1;
    position.setXYZ(i, x * 5.4, position.getY(i) * 2 * thin + (x < 0 ? x * x * 0.7 : 0), position.getZ(i) * 2.1 * thin);
  }
  body.computeVertexNormals();
  add(object, body, paint(skin, 0.12));
  add(object, new THREE.SphereGeometry(1, 18, 8, 0, PI * 2, PI * 0.58, PI * 0.42), paint("#e8eefc", 0.18), 0.75, 0.16, 0, [4.6, 2.2, 1.95]);
  for (const side of [-1, 1]) {
    add(object, ball(0.2, 1), paint("#1c2140"), 3.75, 0.05, side * 1.42);
    add(object, ball(0.07, 1), paint("#ffffff", 1), 3.88, 0.13, side * 1.55);
    // Taches lumineuses
    for (let i = 0; i < 8; i++) add(object, ball(0.13 - i * 0.008, 1), paint("#8ff5ff", 1.5), 2.4 - i * 0.72, 0.75 + Math.sin(i * 1.3) * 0.22, side * (1.72 - Math.abs(i - 2.5) * 0.09));
  }
  // Petit jardin sur le dos
  add(object, cylinder(1.25, 1.5, 0.3, 12), paint("#7cc56c"), 0.9, 1.98, 0);
  add(object, cylinder(0.1, 0.16, 0.8, 6), paint("#7a4d36"), 0.4, 2.4, 0);
  add(object, ball(0.62, 1), paint("#f08a7a"), 0.4, 3.1, 0);
  add(object, box(0.75, 0.55, 0.6), paint("#fbf0da"), 1.4, 2.4, 0);
  add(object, cone(0.62, 0.5, 4), paint("#dd5a43"), 1.4, 2.92, 0, undefined, PI / 4);
  add(object, box(0.2, 0.2, 0.04), paint("#ffcf73", 1.4), 1.45, 2.42, 0.31);

  const fins = [-1, 1].map((side) => {
    const fin = animated(group(object, 1.7, -0.7, side * 1.6));
    add(fin, extrude([[0.6, 0], [-0.5, 0], [-1.5, 2.1], [-0.7, 2]], 0.16), paint(mix(skin, "#1c2140", 0.2), 0.1)).rotation.x = (side * PI) / 2;
    return { fin, side };
  });
  const tail = animated(group(object, -5, 0.65, 0));
  add(tail, cylinder(0.3, 0.55, 1.4, 8), paint(skin, 0.12), -0.4, 0.1, 0).rotation.z = PI / 2 - 0.2;
  for (const side of [-1, 1])
    add(tail, extrude([[0, 0], [-0.9, 0.1], [-1.9, 1.9], [-0.9, 1.7]], 0.14), paint(mix(skin, "#1c2140", 0.2), 0.1), -0.7, 0.25, 0).rotation.x = (side * PI) / 2;
  bake(object, material, [], false);
  return {
    object,
    update: (p, t) => {
      tail.rotation.z = Math.sin(t * 1.5) * 0.32;
      fins.forEach(({ fin, side }) => (fin.rotation.x = side * (0.3 + Math.sin(t * 1.5 + 0.8) * 0.28)));
      object.rotation.z = Math.cos(p * PI) * 0.32;
    },
  };
};

const buildShip = (material: THREE.Material): Actor => {
  const object = new THREE.Group();
  const wood = paint("#a4683c", 0.05);
  const hull = extrude([[-3.4, 1.3], [-3, -0.4], [-1.9, -1.2], [2, -1.2], [3.2, 0.1], [4.1, 1], [2.6, 0.75], [-1.9, 0.75], [-2, 1.3]], 1.9);
  add(object, hull, wood, 0, 0, -0.95);
  add(object, box(4.4, 0.1, 1.7), paint("#d19a68"), 0.2, 0.78, 0);
  for (const y of [-0.5, 0.15]) add(object, box(5, 0.12, 2.02), paint("#ffd166", 0.2), 0, y, 0);
  add(object, box(1.2, 0.8, 1.7), wood, -2.6, 1.5, 0);
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) add(object, box(0.36, 0.3, 0.06), paint("#ffcf73", 1.4), -1.7 + i * 1.05, -0.18, side * 0.98);
  for (const [x, h] of [[1.5, 3.6], [-0.7, 4.3]]) {
    add(object, cylinder(0.08, 0.12, h, 7), paint("#7a4a30"), x, 0.8 + h / 2, 0);
    for (const [y, w, sh] of [[0.36, 2.7, 1.45], [0.78, 1.9, 1]]) {
      const holder = group(object, x, 0.8 + h * y, 0, -0.85);
      const sail = add(holder, new THREE.CylinderGeometry(1.6, 1.6, w, 8, 1, true, PI * 0.2, PI * 0.6), paint("#fff3dc", 0.22), -0.95, 0, 0, [1, 1, sh / 1.9]);
      sail.rotation.x = PI / 2;
      sail.rotation.order = "YXZ";
    }
    add(object, extrude([[0, 0], [-0.9, 0.22], [0, 0.45]], 0.04), paint("#e5533d", 0.3), x, 0.8 + h, 0);
  }
  add(object, cylinder(0.05, 0.09, 1.9, 6), paint("#7a4a30"), 4.4, 1.35, 0).rotation.z = -1.1;
  add(object, box(0.25, 0.3, 0.25), paint("#ffd98a", 1.8), -3.35, 2.15, 0);
  bake(object, material, [], false);
  return {
    object,
    update: (_, t) => {
      object.rotation.z = Math.sin(t * 0.8) * 0.07;
      object.rotation.x = Math.sin(t * 0.6 + 1) * 0.05;
    },
  };
};

const buildDragon = (material: THREE.Material): Actor => {
  const object = new THREE.Group();
  const count = 26;
  const sizeOf = (i: number) => (i === 0 ? 1 : (0.9 - (i / count) * 0.72) * (i < 3 ? 0.85 : 1));
  // Position de chaque anneau le long du corps : ils se touchent toujours
  const along = Array.from({ length: count }, (_, i) => Array.from({ length: i }, (_, k) => sizeOf(k + 1) * 1.25).reduce((a, b) => a + b, 0));
  const segments = Array.from({ length: count }, (_, i) => {
    const part = animated(group(object));
    const size = sizeOf(i);
    if (i === 0) {
      add(part, box(1.5, 0.95, 1.05), paint("#2f9c8c", 0.2), 0.1, 0, 0);
      add(part, box(1.1, 0.5, 0.75), paint("#46b8a2", 0.2), 1.1, -0.12, 0);
      add(part, box(0.9, 0.16, 0.6), paint("#e5533d", 0.3), 1, -0.5, 0);
      for (const side of [-1, 1]) {
        add(part, ball(0.17, 1), paint("#ffe08a", 1.6), 0.62, 0.36, side * 0.5);
        add(part, cone(0.13, 1.2, 6), paint("#ffd166", 0.3), -0.35, 0.95, side * 0.32).rotation.z = 0.7;
        add(part, cylinder(0.025, 0.05, 1.7, 4), paint("#ffd166", 0.5), 1.2, 0.15, side * 0.75).rotation.set(side * 1.1, 0, 0.8);
      }
      add(part, ball(0.75, 1), paint("#ff9466", 0.4), -0.75, 0.2, 0, [1.1, 1.1, 1.25]);
    } else {
      add(part, ball(size, 1), paint(i % 2 ? "#2f9c8c" : "#3aa896", 0.16));
      add(part, cone(0.2 * size, 0.75 * size, 4), paint("#ffb347", 0.5), -0.1, size * 1.05, 0).rotation.z = 0.35;
      add(part, ball(size * 0.78, 1), paint("#ffe9b8", 0.18), 0, -size * 0.32, 0);
      if (i === 6 || i === 15) for (const side of [-1, 1]) add(part, cone(0.2, 1.1, 5), paint("#2f9c8c", 0.16), 0.1, -0.85, side * 0.55).rotation.x = PI + side * 0.4;
      if (i === count - 1) add(part, cone(0.5, 1.3, 5), paint("#ff9466", 0.4), -0.7, 0, 0).rotation.z = PI / 2;
    }
    return part;
  });
  bake(object, material, [], false);
  const at = (s: number, t: number) =>
    new THREE.Vector3(-s, Math.sin(t * 1.7 - s * 0.42) * 1.9, Math.cos(t * 1.1 - s * 0.3) * 1.4);
  return {
    object,
    update: (_, t) =>
      segments.forEach((part, i) => {
        const here = at(along[i], t);
        const ahead = at(along[i] - 0.5, t);
        part.position.copy(here);
        part.rotation.set(0, Math.atan2(-(ahead.z - here.z), ahead.x - here.x), 0);
        part.rotateZ(Math.atan2(ahead.y - here.y, ahead.x - here.x));
      }),
  };
};

const buildShrooms = (material: THREE.Material): Actor => {
  const object = new THREE.Group();
  const all = [[0, 0, 0, 1.9, "#8b4fc4"], [-6, 3.4, -2, 1.3, "#c05bd0"], [5, 4.6, 1, 1.45, "#a45bd6"], [-2.6, 7.6, 2, 1, "#7a45b5"], [8.6, 0.6, -3, 1.05, "#e5533d"]].map(
    ([x, y, z, s, c]) => {
      const holder = animated(group(object, x as number, y as number, z as number));
      mushroom(holder, 0, 0, s as number, c as string).position.y = -(s as number);
      return holder;
    },
  );
  bake(object, material, [], false);
  return {
    object,
    update: (_, t) =>
      all.forEach((m, i) => {
        m.rotation.z = Math.sin(t * 1.1 + i * 1.9) * 0.28;
        m.rotation.y = t * 0.5 + i;
      }),
  };
};

const buildUfo = (material: THREE.Material): Actor => {
  const object = new THREE.Group();
  const ship = animated(group(object));
  add(ship, new THREE.SphereGeometry(1, 20, 8), paint("#aab6d8", 0.12), 0, 0, 0, [3, 0.62, 3]);
  add(ship, new THREE.SphereGeometry(1.25, 14, 7, 0, PI * 2, 0, PI / 2), paint("#9ff5e6", 0.8), 0, 0.35, 0);
  add(ship, torus(2.55, 0.16, 6, 24), paint("#7f8bb8", 0.2)).rotation.x = PI / 2;
  for (let i = 0; i < 12; i++) add(ship, ball(0.2, 1), paint(["#ff8fb3", "#ffd166", "#8ff5e0"][i % 3], 2), Math.cos(i * 0.524) * 2.62, -0.12, Math.sin(i * 0.524) * 2.62);
  add(ship, ball(0.3, 1), paint("#7bd66b", 0.8), 0.15, 0.85, 0.2);
  bake(object, material, [], false);
  const light = fadeMaterial("#9fffe8", 0);
  const beam = new THREE.Mesh(cylinder(0.9, 3.6, 13, 24).translate(0, -6.9, 0), light);
  object.add(beam);
  return {
    object,
    update: (p, t) => {
      ship.rotation.y = t * 1.3;
      object.rotation.z = Math.sin(t * 2.1) * 0.09;
      light.opacity = 0.07 * smooth(p, 0.3, 0.38) * (1 - smooth(p, 0.62, 0.7)) * (0.85 + Math.sin(t * 17) * 0.15);
    },
  };
};

const buildLanterns = (material: THREE.Material): Actor => {
  const object = new THREE.Group();
  const all = Array.from({ length: 26 }, (_, i) => {
    const holder = group(object, Math.sin(i * 12.9) * 30, ((i * 7) % 26) - 13, Math.cos(i * 5.3) * 9);
    const lantern = animated(group(holder, 0, 0, 0, i, 0.75 + (i % 4) * 0.16));
    add(lantern, cylinder(0.62, 0.42, 1.25, 8), paint(i % 3 ? "#ff9a3a" : "#ff6f4a", 0.85));
    add(lantern, cylinder(0.3, 0.62, 0.3, 8), paint("#ffb04f", 0.8), 0, 0.77, 0);
    add(lantern, ball(0.16, 1), paint("#fff3c4", 2.4), 0, -0.6, 0);
    return lantern;
  });
  bake(object, material, [], false);
  return {
    object,
    update: (_, t) =>
      all.forEach((l, i) => {
        l.position.set(Math.sin(t * 0.4 + i) * 0.8, Math.sin(t * 0.55 + i * 2) * 0.5, 0);
        l.rotation.z = Math.sin(t * 0.8 + i) * 0.12;
      }),
  };
};

const buildShootingStars = (): Actor => {
  const object = new THREE.Group();
  const stars = Array.from({ length: 9 }, (_, i) => {
    const star = new THREE.Group();
    const trail = new THREE.Mesh(cone(0.13, 11, 6).rotateZ(-PI / 2).translate(-5.5, 0, 0), fadeMaterial("#cfe4ff", 0.75));
    const head = new THREE.Mesh(ball(0.3, 1), fadeMaterial("#ffffff", 1));
    star.add(trail, head);
    star.rotation.z = -0.42;
    object.add(star);
    return { star, trail, head, start: (i / 9) * 0.8, x: Math.sin(i * 5.7) * 24 - 14, y: 9 + Math.cos(i * 3.1) * 5 };
  });
  return {
    object,
    update: (p) =>
      stars.forEach(({ star, trail, head, start, x, y }) => {
        const k = (p - start) / 0.17;
        star.visible = k > 0 && k < 1;
        star.position.set(x + k * 30, y - k * 13.4, 0);
        const shine = Math.sin(Math.min(1, Math.max(0, k)) * PI);
        (trail.material as THREE.MeshBasicMaterial).opacity = shine * 0.75;
        (head.material as THREE.MeshBasicMaterial).opacity = shine;
      }),
  };
};

/* ---------- Programme ---------- */

const SURPRISES: Surprise[] = [
  { id: "oiseaux", mode: "day", duration: 17, build: buildBirds, path: (p) => ({ x: across(p), y: 0.62 + Math.sin(p * 7) * 0.07 }) },
  { id: "avion-papier", mode: "both", duration: 15, build: buildPaperPlane, path: (p) => ({ x: across(p, 1.6), y: 0.55 + Math.sin(p * PI * 4 + 0.6) * 0.16 }) },
  { id: "banderole", mode: "day", duration: 26, build: buildBiplane, path: (p) => ({ x: across(p, 1.75), y: 0.68 + Math.sin(p * 9) * 0.03 }) },
  { id: "montgolfieres", mode: "both", duration: 48, build: buildBalloons, path: (p) => ({ x: across(p), y: 0.28 + p * 0.3 }) },
  { id: "baleine", mode: "both", duration: 32, build: buildWhale, path: (p) => ({ x: across(p, 1.3), y: -0.35 + Math.sin(p * PI) * 0.95, depth: 1.05 }) },
  { id: "navire", mode: "both", duration: 38, build: buildShip, path: (p, t) => ({ x: across(p), y: 0.5 + Math.sin(t * 0.7) * 0.03 }) },
  { id: "dragon", mode: "both", duration: 22, build: buildDragon, path: (p) => ({ x: across(p, 1.75), y: 0.5 + Math.sin(p * 6) * 0.18 }) },
  { id: "champignons", mode: "both", duration: 30, build: buildShrooms, path: (p) => ({ x: -0.25 + p * 0.45, y: 1.3 - p * 2.6 }) },
  {
    id: "ovni", mode: "night", duration: 17, build: buildUfo,
    // Arrive, s'arrete pour eclairer, puis file
    path: (p) => ({ x: -1.4 + smooth(p, 0, 0.3) * 1.75 + Math.pow(smooth(p, 0.7, 1), 2) * 1.3, y: 0.58 + Math.pow(smooth(p, 0.7, 1), 2) * 0.6 }),
  },
  { id: "lanternes", mode: "night", duration: 40, build: buildLanterns, path: (p) => ({ x: Math.sin(p * 3) * 0.05, y: -1.7 + p * 3.6 }) },
  { id: "etoiles-filantes", mode: "night", duration: 9, build: buildShootingStars, path: () => ({ x: 0, y: 0.35, depth: 1.5 }) },
];
export const SURPRISE_IDS = SURPRISES.map((s) => s.id);

const REFERENCE_DEPTH = 72;
/** Les surprises sont un peu plus grandes que nature pour se lire de loin. */
const SIZE = 1.4;

export class SurpriseDirector {
  readonly root = new THREE.Group();
  private actors = new Map<string, Actor>();
  private current: { surprise: Surprise; actor: Actor; elapsed: number; direction: 1 | -1 } | null = null;
  private wait = 6;
  private recent: string[] = [];
  private readonly ray = new THREE.Vector3();

  constructor(private readonly material: THREE.Material) {}

  /** Choisit au hasard, sans repeter les dernieres surprises. */
  private choose(night: boolean) {
    const allowed = SURPRISES.filter((s) => s.mode === "both" || s.mode === (night ? "night" : "day"));
    const fresh = allowed.filter((s) => !this.recent.includes(s.id));
    return fresh[Math.floor(Math.random() * fresh.length)];
  }

  private actorFor(surprise: Surprise) {
    let actor = this.actors.get(surprise.id);
    if (!actor) {
      actor = surprise.build(this.material);
      actor.object.traverse((o) => o.layers.set(MOVING));
      this.actors.set(surprise.id, actor);
    }
    return actor;
  }

  /** Construit un modele de plus pendant un temps mort. Renvoie `null` quand tout est pret. */
  prepareNext(): THREE.Object3D | null {
    const next = SURPRISES.find((s) => !this.actors.has(s.id));
    return next ? this.actorFor(next).object : null;
  }

  dispose() {
    this.actors.forEach(({ object }) => disposeTree(object));
  }

  play(id: string, direction: 1 | -1 = 1) {
    const surprise = SURPRISES.find((s) => s.id === id);
    if (!surprise) return;
    this.stop();
    const actor = this.actorFor(surprise);
    this.current = { surprise, actor, elapsed: 0, direction };
    this.recent = [...this.recent, id].slice(-4);
  }

  /** Avance directement a un moment de la traversee (utile en developpement). */
  seek(p: number) {
    if (this.current) this.current.elapsed = p * this.current.surprise.duration;
  }

  stop() {
    this.current?.actor.object.removeFromParent();
    this.current = null;
    this.wait = 8 + Math.random() * 12;
  }

  update(delta: number, time: number, camera: THREE.PerspectiveCamera, focus: number, night: boolean) {
    if (!this.current) {
      this.wait -= delta;
      if (this.wait > 0) return;
      const next = this.choose(night);
      this.play(next.id, Math.random() > 0.5 ? 1 : -1);
      return;
    }
    const { surprise, actor, direction } = this.current;
    this.current.elapsed += delta;
    const p = this.current.elapsed / surprise.duration;
    if (p >= 1) {
      this.stop();
      return;
    }
    const place = surprise.path(p, time);
    const depth = (focus + 30) * (place.depth ?? 1);
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    this.ray
      .set(place.x * direction * half * camera.aspect, place.y * half, -1)
      .multiplyScalar(depth)
      .applyMatrix4(camera.matrixWorld);
    this.root.position.copy(this.ray);
    // Aligne le vol avec l'ecran, la tete dans le sens de la marche.
    const e = camera.matrixWorld.elements;
    this.root.rotation.y = Math.atan2(-e[2], e[0]) + (direction === 1 ? 0 : PI);
    const wide = Math.min(1, 0.55 + camera.aspect * 0.3);
    this.root.scale.setScalar((depth / REFERENCE_DEPTH) * (half / 0.344) * wide * SIZE);
    actor.update?.(p, time);
    if (actor.object.parent !== this.root) this.root.add(actor.object);
  }
}
