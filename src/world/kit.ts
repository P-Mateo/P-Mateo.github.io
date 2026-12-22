/**
 * Boite a outils pour construire le decor.
 *
 * Tout le decor fixe est assemble avec de petits objets three.js, puis `bake()`
 * les fusionne en un seul maillage par ile. Les couleurs, la lueur propre et la
 * lumiere des lampes sont stockees par sommet : le jour et la nuit ne sont alors
 * que deux valeurs a faire varier, sans aucune lumiere supplementaire a calculer.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const PI = Math.PI;
export type Vec3 = [number, number, number];

/* ---------- Hasard reproductible : le monde est identique a chaque visite ---------- */

let seed = 11;
export const resetSeed = (value = 11) => {
  seed = value;
};
export const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
export const range = (min: number, max: number) => min + random() * (max - min);
export const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)];

/* ---------- Peintures ---------- */

export type Paint = { color: THREE.Color; glow: number };
const paints = new Map<string, Paint>();
/** Une couleur, et l'intensite avec laquelle elle brille la nuit. */
export const paint = (hex: string, glow = 0): Paint => {
  const key = `${hex}|${glow}`;
  let found = paints.get(key);
  if (!found) {
    found = { color: new THREE.Color(hex), glow };
    paints.set(key, found);
  }
  return found;
};
export const mix = (a: string, b: string, t: number) =>
  `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

/* ---------- Formes ---------- */

export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const cylinder = (top: number, bottom: number, h: number, sides = 8) =>
  new THREE.CylinderGeometry(top, bottom, h, sides);
export const cone = (r: number, h: number, sides = 7) => new THREE.ConeGeometry(r, h, sides);
export const ball = (r: number, detail = 0) => new THREE.IcosahedronGeometry(r, detail);
export const torus = (r: number, tube: number, a = 6, b = 16, arc = PI * 2) =>
  new THREE.TorusGeometry(r, tube, a, b, arc);

export const extrude = (points: [number, number][], depth: number) => {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
};
export const gable = (w: number, h: number, d: number) =>
  extrude([[-w / 2, 0], [w / 2, 0], [0, h]], d).translate(0, 0, -d / 2);

/** Deforme legerement une forme pour lui donner un aspect taille a la main. */
export const rough = <G extends THREE.BufferGeometry>(geometry: G, amount: number): G => {
  const position = geometry.attributes.position;
  const moved = new Map<string, Vec3>();
  for (let i = 0; i < position.count; i++) {
    const p: Vec3 = [position.getX(i), position.getY(i), position.getZ(i)];
    const key = p.map((v) => Math.round(v * 500) + 0 || 0).join();
    let offset = moved.get(key);
    if (!offset) {
      offset = [range(-amount, amount), range(-amount, amount), range(-amount, amount)];
      moved.set(key, offset);
    }
    position.setXYZ(i, p[0] + offset[0], p[1] + offset[1], p[2] + offset[2]);
  }
  geometry.computeVertexNormals();
  return geometry;
};

/* ---------- Assemblage ---------- */

const carrier = new THREE.MeshBasicMaterial();

export const add = (
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  color: Paint,
  x = 0,
  y = 0,
  z = 0,
  scale?: Vec3,
  rotationY = 0,
) => {
  const mesh = new THREE.Mesh(geometry, carrier);
  mesh.position.set(x, y, z);
  if (scale) mesh.scale.set(...scale);
  mesh.rotation.y = rotationY;
  mesh.userData.paint = color;
  parent.add(mesh);
  return mesh;
};

export const group = (parent: THREE.Object3D, x = 0, y = 0, z = 0, rotationY = 0, scale = 1) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotationY;
  g.scale.setScalar(scale);
  parent.add(g);
  return g;
};

/** Marque un groupe anime : il garde son propre maillage au lieu d'etre fusionne. */
export const animated = <T extends THREE.Object3D>(object: T): T => {
  object.userData.animated = true;
  return object;
};

export const rope = (
  parent: THREE.Object3D,
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  color: string,
) => {
  const direction = b.clone().sub(a);
  const mesh = add(
    parent,
    cylinder(radius, radius, direction.length(), 4),
    paint(color),
    (a.x + b.x) / 2,
    (a.y + b.y) / 2,
    (a.z + b.z) / 2,
  );
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  return mesh;
};

/** Halo lumineux (simple point brillant, tres peu couteux). */
export const halo = (
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  size: number,
  color: string,
  strength = 1,
) => {
  const o = new THREE.Object3D();
  o.position.set(x, y, z);
  o.userData.halo = { size, color, strength };
  parent.add(o);
};

/** Lampe : eclaire le decor autour d'elle la nuit. */
export const lampLight = (
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  color: string,
  intensity = 9,
  distance = 6,
) => {
  const o = new THREE.Object3D();
  o.position.set(x, y, z);
  o.userData.lamp = { color, intensity, distance };
  parent.add(o);
};

/* ---------- Fusion ---------- */

export type Halo = { position: THREE.Vector3; size: number; color: THREE.Color; strength: number };
type Lamp = { position: THREE.Vector3; color: THREE.Color; distance: number };

export const collectHalos = (root: THREE.Object3D): Halo[] => {
  const halos: Halo[] = [];
  root.updateWorldMatrix(true, true);
  root.traverse((o) => {
    const h = o.userData.halo;
    if (!h) return;
    halos.push({
      position: o.getWorldPosition(new THREE.Vector3()),
      size: h.size * o.getWorldScale(new THREE.Vector3()).x,
      color: new THREE.Color(h.color),
      strength: h.strength,
    });
  });
  return halos;
};

export const collectLamps = (root: THREE.Object3D): Lamp[] => {
  const lamps: Lamp[] = [];
  root.updateWorldMatrix(true, true);
  root.traverse((o) => {
    const l = o.userData.lamp;
    if (!l) return;
    lamps.push({
      position: o.getWorldPosition(new THREE.Vector3()),
      color: new THREE.Color(l.color).multiplyScalar(l.intensity / PI),
      distance: l.distance,
    });
  });
  return lamps;
};

const applyLamps = (geometry: THREE.BufferGeometry, toWorld: THREE.Matrix4, lamps: Lamp[]) => {
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const light = new Float32Array(position.count * 3);
  geometry.computeBoundingSphere();
  const sphere = geometry.boundingSphere!.clone().applyMatrix4(toWorld);
  const near = lamps.filter(
    (l) => sphere.center.distanceTo(l.position) < sphere.radius + l.distance,
  );
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const toLamp = new THREE.Vector3();
  for (let i = 0; i < position.count && near.length; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(toWorld);
    n.fromBufferAttribute(normal, i).transformDirection(toWorld);
    for (const lamp of near) {
      toLamp.subVectors(lamp.position, p);
      const distance = toLamp.length();
      if (distance >= lamp.distance) continue;
      const facing = Math.max(0, n.dot(toLamp) / Math.max(distance, 0.001)) * 0.88 + 0.12;
      const fade = (1 - (distance / lamp.distance) ** 4) ** 2;
      const amount = (facing * fade) / Math.max(distance, 0.45) ** 1.6;
      light[i * 3] += lamp.color.r * amount;
      light[i * 3 + 1] += lamp.color.g * amount;
      light[i * 3 + 2] += lamp.color.b * amount;
    }
  }
  geometry.setAttribute("aLamp", new THREE.BufferAttribute(light, 3));
};

/** Valeurs maximales representables une fois les attributs compresses (voir le shader). */
export const GLOW_RANGE = 2.5;
export const LAMP_RANGE = 8;

/** Range les attributs sur 8 ou 16 bits : deux fois moins de memoire a lire pour la carte graphique. */
const compress = (geometry: THREE.BufferGeometry) => {
  const pack = (name: string, size: number, output: Int8Array | Uint8Array | Uint16Array, max: number, divide: number) => {
    const source = geometry.attributes[name];
    for (let i = 0; i < source.count; i++)
      for (let k = 0; k < source.itemSize; k++)
        output[i * size + k] = Math.round(Math.max(-1, Math.min(1, source.getComponent(i, k) / divide)) * max);
    geometry.setAttribute(name, new THREE.BufferAttribute(output, size, true));
  };
  const count = geometry.attributes.position.count;
  pack("normal", 4, new Int8Array(count * 4), 127, 1);
  pack("color", 4, new Uint16Array(count * 4).fill(65535), 65535, 1);
  pack("aLamp", 4, new Uint16Array(count * 4), 65535, LAMP_RANGE);
  pack("aGlow", 4, new Uint8Array(count * 4), 255, GLOW_RANGE);
};

/**
 * Remplace tous les petits objets de `root` par un seul maillage.
 * Les sous-groupes animes sont fusionnes a part et continuent de bouger.
 */
export const bake = (
  root: THREE.Object3D,
  material: THREE.Material,
  lamps: Lamp[] = [],
  castShadow = true,
) => {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const parts: THREE.BufferGeometry[] = [];
  const consumed: THREE.Object3D[] = [];
  const moving: THREE.Object3D[] = [];

  const visit = (o: THREE.Object3D) => {
    if (o !== root && o.userData.animated) {
      moving.push(o);
      return;
    }
    const color = o.userData.paint as Paint | undefined;
    if (o instanceof THREE.Mesh && (color || o.userData.painted)) {
      const source = o.geometry as THREE.BufferGeometry;
      const g = source.clone();
      g.deleteAttribute("uv");
      // Toutes les formes doivent etre indexees pour partager leurs sommets une fois fusionnees.
      if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
      const count = g.attributes.position.count;
      if (color) {
        const rgb = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) color.color.toArray(rgb, i * 3);
        g.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
      }
      g.setAttribute(
        "aGlow",
        new THREE.BufferAttribute(new Float32Array(count).fill(color?.glow ?? 0), 1),
      );
      parts.push(g);
      consumed.push(o);
      source.dispose();
    }
    o.children.forEach(visit);
  };
  visit(root);
  consumed.forEach((o) => o.removeFromParent());

  if (parts.length) {
    const merged = mergeGeometries(parts);
    parts.forEach((g) => g.dispose());
    applyLamps(merged, root.matrixWorld, lamps);
    compress(merged);
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  moving.forEach((o) => bake(o, material, lamps, castShadow));
};

/** Libere la memoire graphique d'un objet et de tout ce qu'il contient. */
export const disposeTree = (root: THREE.Object3D) =>
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
    o.geometry.dispose();
    for (const material of [o.material].flat() as THREE.Material[]) {
      (material as THREE.MeshBasicMaterial).map?.dispose();
      material.dispose();
    }
  });

/** Retire les groupes vides laisses par la fusion : autant d'objets en moins a parcourir a chaque image. */
export const prune = (root: THREE.Object3D) => {
  [...root.children].forEach(prune);
  const empty = root.children.length === 0 && !(root instanceof THREE.Mesh || root instanceof THREE.Points);
  if (empty && root.parent) root.removeFromParent();
};
