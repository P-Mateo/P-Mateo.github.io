/** Elements de decor reutilises d'une ile a l'autre. */
import * as THREE from "three";
import {
  PI, add, animated, ball, box, cone, cylinder, extrude, gable, group, halo, lampLight, mix, paint, pick,
  random, range, rope, rough, torus,
} from "./kit";

export const FLOWERS = ["#ff8fb3", "#ffd166", "#fff3e0", "#b79bff", "#ff9466"];

export type Palette = {
  top: string;
  top2: string;
  edge: string;
  leaf: string;
  rock: string;
  rock2: string;
};

/** Une ile : son groupe, son contour, et les zones deja occupees au sol. */
export class Island {
  readonly root = new THREE.Group();
  readonly taken: [x: number, z: number, radius: number][] = [];
  readonly marks = new Map<string, THREE.Object3D>();
  private readonly outline: number[];

  constructor(
    position: [number, number, number],
    readonly radius: number,
    readonly palette: Palette,
  ) {
    this.root.position.set(...position);
    const [px, , pz] = position;
    const phase = px * 0.7 + pz;
    const sides = 46;
    this.outline = Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * PI * 2;
      return (
        radius *
        (1 + 0.07 * Math.sin(a * 3 + phase) + 0.045 * Math.sin(a * 5 + phase * 2) +
          0.03 * Math.sin(a * 9 + phase) + range(-0.012, 0.012))
      );
    });
    this.buildGround(px, pz, phase);
  }

  /** Distance du bord dans une direction donnee. */
  edge(angle: number) {
    const n = this.outline.length;
    const f = (((angle / (2 * PI)) * n) % n + n) % n;
    const i = Math.floor(f);
    return this.outline[i] * (1 - (f - i)) + this.outline[(i + 1) % n] * (f - i);
  }

  reserve(x: number, z: number, radius: number) {
    this.taken.push([x, z, radius]);
  }

  isFree(x: number, z: number, margin: number) {
    return !this.taken.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + margin);
  }

  mark(name: string, parent: THREE.Object3D, x: number, y: number, z: number) {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    this.marks.set(name, o);
  }

  private buildGround(px: number, pz: number, phase: number) {
    const { palette: c, radius: r, outline, root } = this;
    const n = outline.length;
    const positions: number[] = [];
    const colors: number[] = [];
    type Tint = THREE.Color | ((a: THREE.Vector3, b: THREE.Vector3) => THREE.Color);
    const triangle = (points: THREE.Vector3[], color: THREE.Color, shade: number) =>
      points.forEach((v) => {
        positions.push(v.x, v.y, v.z);
        colors.push(color.r * shade, color.g * shade, color.b * shade);
      });
    const loft = (rows: THREE.Vector3[][], tints: Tint[], dark = 0.9, bright = 1.08) => {
      for (let j = 0; j < rows.length - 1; j++)
        for (let i = 0; i < n; i++) {
          const k = (i + 1) % n;
          const tint = tints[j];
          const tintOf = (a: THREE.Vector3, b: THREE.Vector3) => (tint instanceof THREE.Color ? tint : tint(a, b));
          const [a, b, d, e] = [rows[j][i], rows[j][k], rows[j + 1][i], rows[j + 1][k]];
          triangle([a, b, d], tintOf(a, d), range(dark, bright));
          triangle([b, e, d], tintOf(b, e), range(dark, bright));
        }
    };
    const at = (i: number, k: number, y: number) => {
      const a = (i / n) * PI * 2;
      return new THREE.Vector3(Math.cos(a) * outline[i] * k, y, Math.sin(a) * outline[i] * k);
    };
    const noise = (x: number, z: number) =>
      Math.sin(x * 1.3 + z * 0.7) * 0.5 + Math.sin(x * 0.6 - z * 1.7 + 2) * 0.35 + Math.sin(x * 2.7 + z * 2.3) * 0.15;

    // Herbe
    const green = new THREE.Color(c.top);
    const green2 = new THREE.Color(c.top2);
    const grassTint = (a: THREE.Vector3, b: THREE.Vector3) => {
      const u = noise((a.x + b.x + px * 2) * 0.45, (a.z + b.z + pz * 2) * 0.45);
      return green.clone().lerp(green2, THREE.MathUtils.smoothstep(u, -0.1, 0.6));
    };
    const rings = [0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.86, 1];
    const top = rings.map((k, j) =>
      outline.map((_, i) => {
        const v = at(i, k, 0);
        v.y = j === rings.length - 1 ? -0.05 : 0.05 * noise(v.x * 1.5, v.z * 1.5);
        return v;
      }),
    );
    loft(top, rings.slice(1).map(() => grassTint), 0.95, 1.05);

    // Herbe qui deborde
    const edgeColor = new THREE.Color(c.edge);
    const lip = outline.map((_, i) => at(i, 1.035, -0.2));
    const drip = outline.map((_, i) => at(i, 1.02, -0.34 - (i % 2 ? range(0.1, 0.5) : range(0, 0.1))));
    loft([top[top.length - 1], lip, drip], [edgeColor, edgeColor.clone().multiplyScalar(0.78)]);

    // Roche en couches
    const h = r / 4.4;
    const layers: [number, number][] = [
      [0.985, -0.3], [0.97, -0.62], [0.9, -0.95], [0.93, -1.3], [0.8, -1.75], [0.82, -2.15],
      [0.63, -2.8], [0.6, -3.2], [0.4, -4.1], [0.32, -4.7], [0.13, -5.9], [0, -6.7],
    ];
    const twist = outline.map((_, i) => 1 + 0.13 * Math.sin(i * 0.9 + phase) + 0.09 * Math.sin(i * 1.9 + phase * 3));
    const rock = layers.map(([k, d], j) =>
      outline.map((_, i) =>
        at(
          i,
          k * (j > 1 ? twist[i] * range(0.95, 1.05) : 1),
          d * h * (j > 1 ? range(0.96, 1.05) * (1 + 0.12 * Math.sin(i * 0.55 + phase)) : 1),
        ),
      ),
    );
    const soil = new THREE.Color("#7a4a36");
    const light = new THREE.Color(c.rock);
    const deep = new THREE.Color(c.rock2);
    const middle = light.clone().lerp(deep, 0.45);
    loft(
      rock,
      [soil, soil.clone().multiplyScalar(0.8), light, middle, light, middle, light.clone().lerp(deep, 0.5), deep, deep, deep, deep],
      0.88,
      1.1,
    );

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry);
    mesh.userData.painted = true;
    root.add(mesh);

    // Pics rocheux, cailloux flottants et lianes
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * PI * 2 + range(-0.3, 0.3);
      const d = r * range(0.42, 0.68);
      const length = range(1.6, 3) * h;
      add(root, rough(cone(range(0.45, 0.85) * h, length, 6), 0.09), paint(random() > 0.5 ? c.rock : c.rock2),
        Math.cos(a) * d, -2.1 * h - length * 0.32, Math.sin(a) * d).rotation.x = PI;
    }
    for (let i = 0; i < 9; i++) {
      const a = range(0, 6.3);
      const d = r * range(1.02, 1.45);
      const s = range(0.1, 0.36);
      const g = group(root, Math.cos(a) * d, -range(1.8, 4.6), Math.sin(a) * d);
      add(g, rough(ball(s), s * 0.2), paint(c.rock));
      if (s > 0.24) add(g, cylinder(s * 0.8, s * 0.7, 0.08, 6), paint(c.edge), 0, s * 0.75, 0);
    }
    for (let i = 0; i < 13; i++) {
      const j = Math.floor(random() * n);
      const length = 2 + Math.floor(random() * 5);
      for (let k = 0; k < length; k++) {
        const v = at(j, 1.03, -0.45 - k * 0.24);
        add(root, ball(0.1 - k * 0.009), paint(k % 2 ? c.edge : c.leaf), v.x + Math.sin(k) * 0.04, v.y, v.z);
      }
    }
  }

  /** Eparpille herbes, fleurs, buissons et champignons lumineux la ou il reste de la place. */
  dress(options: { grass?: number; flowers?: number; bushes?: number; rocks?: number; glowing?: number; colors?: string[] } = {}) {
    const { grass = 75, flowers = 34, bushes = 8, rocks = 6, glowing = 9, colors = FLOWERS } = options;
    const { root, palette: c } = this;
    const scatter = (count: number, margin: number, place: (x: number, z: number) => void) => {
      for (let done = 0, tries = 0; done < count && tries < count * 6; tries++) {
        const a = range(0, 6.3);
        const d = this.radius * 0.9 * Math.sqrt(random());
        const x = Math.cos(a) * d;
        const z = Math.sin(a) * d;
        if (!this.isFree(x, z, margin)) continue;
        place(x, z);
        done++;
      }
    };
    scatter(grass, 0, (x, z) => {
      for (let k = 0; k < 3; k++)
        add(root, cone(0.035, range(0.16, 0.32), 3), paint(random() > 0.5 ? c.edge : c.leaf),
          x + range(-0.09, 0.09), 0.1, z + range(-0.09, 0.09)).rotation.z = range(-0.35, 0.35);
    });
    scatter(flowers, 0, (x, z) => {
      add(root, cylinder(0.012, 0.012, 0.2, 3), paint("#4f8f4a"), x, 0.12, z);
      add(root, ball(0.062), paint(pick(colors), 0.45), x, 0.24, z);
    });
    scatter(bushes, 0.25, (x, z) => {
      const s = range(0.7, 1.2);
      [[0, 0, 0.26], [0.22, 0.05, 0.19], [-0.2, 0.08, 0.17]].forEach(([a, b, r]) =>
        add(root, rough(ball(r * s, 1), 0.03), paint(c.leaf), x + a * s, 0.13 * s, z + b * s));
    });
    scatter(rocks, 0.1, (x, z) => add(root, rough(ball(range(0.1, 0.24)), 0.04), paint("#b9a9ae"), x, 0.06, z));
    scatter(glowing, 0.1, (x, z) => {
      const color = pick(["#6ff5e0", "#9d8bff"]);
      for (let k = 0; k < 3; k++) {
        const a = x + range(-0.16, 0.16);
        const b = z + range(-0.16, 0.16);
        const h = range(0.1, 0.24);
        add(root, cylinder(0.018, 0.025, h, 4), paint("#dfe8ff", 0.2), a, h / 2, b);
        add(root, cone(0.07, 0.08, 6), paint(color, 1.2), a, h + 0.03, b);
      }
      halo(root, x, 0.2, z, 0.9, color, 0.7);
    });
  }
}

/* ---------- Vegetation ---------- */

export const pine = (island: Island, x: number, z: number, s = 1, color = "#2f7d5b") => {
  island.reserve(x, z, 0.35 * s);
  const g = group(island.root, x, 0, z, range(0, 6), s);
  add(g, cylinder(0.08, 0.13, 0.6, 6), paint("#6b4430"), 0, 0.3, 0);
  [[0.68, 0.8, 0.75], [0.57, 0.72, 1.15], [0.44, 0.64, 1.53], [0.29, 0.56, 1.9]].forEach(([r, h, y], i) =>
    add(g, rough(cone(r, h, 9), 0.035), paint(mix(color, "#b9e08a", i * 0.07)), 0, y, 0, undefined, i));
};

export const tree = (island: Island, x: number, z: number, s = 1, color = "#f08a7a", light = "#ffd9a0") => {
  island.reserve(x, z, 0.35 * s);
  const g = group(island.root, x, 0, z, range(0, 6), s);
  add(g, cylinder(0.08, 0.17, 1.05, 6), paint("#7a4d36"), 0, 0.5, 0);
  add(g, cylinder(0.04, 0.07, 0.5, 5), paint("#7a4d36"), 0.2, 0.95, 0).rotation.z = -0.7;
  const bright = mix(color, light, 0.35);
  ([[0, 1.5, 0, 0.58, 1], [0.44, 1.2, 0.12, 0.4, 0], [-0.42, 1.22, -0.08, 0.42, 0], [0.06, 1.15, 0.42, 0.38, 0],
    [0.05, 1.2, -0.4, 0.38, 0], [0.2, 1.85, 0.05, 0.36, 1]] as const).forEach(([a, h, b, r, isLight]) =>
    add(g, rough(ball(r, 1), 0.045), paint(isLight ? bright : color), a, h, b));
};

export const mushroom = (parent: THREE.Object3D, x: number, z: number, s: number, color = "#8b4fc4") => {
  const g = group(parent, x, 0, z, range(0, 6), s);
  add(g, cylinder(0.12, 0.22, 1.1, 9), paint("#f0e0bd", 0.1), 0, 0.55, 0);
  add(g, cylinder(0.24, 0.17, 0.07, 9), paint("#e2cba0"), 0, 0.82, 0);
  add(g, cylinder(0.66, 0.5, 0.1, 12), paint("#e9c7f0", 0.45), 0, 1, 0);
  add(g, new THREE.SphereGeometry(0.72, 14, 7, 0, 6.3, 0, 1.6), paint(color, 0.28), 0, 1.03, 0, [1, 0.85, 1]);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const f = 0.35 + i * 0.115;
    add(g, ball(0.1 - i * 0.004, 1), paint("#f1c6ff", 0.75), Math.cos(a) * 0.7 * Math.sin(f), 1.03 + 0.61 * Math.cos(f),
      Math.sin(a) * 0.7 * Math.sin(f), [1, 0.6, 1]);
  }
  halo(g, 0, 1, 0, 3, "#b56cff", 0.6);
  lampLight(g, 0, 0.8, 0.6, "#b56cff", 5 * s, 4);
  return g;
};

export const crystals = (island: Island, x: number, z: number, s: number, color: string) => {
  island.reserve(x, z, 0.75 * s);
  const p = paint(color, 0.42);
  [[0, 0, 1, 0, 0], [0.33, 0.1, 0.66, -0.32, 0.1], [-0.32, 0.1, 0.76, 0.3, 0.1], [0.1, 0.34, 0.48, -0.1, 0.36],
    [-0.12, -0.3, 0.6, 0.12, -0.3], [0.46, -0.18, 0.36, -0.55, -0.1]].forEach(([a, b, h, tilt, lean]) => {
    const g = group(island.root, x + a * s, 0, z + b * s);
    g.rotation.set(lean, range(0, 2), tilt);
    const r = 0.21 * s * (0.5 + h * 0.5);
    add(g, cylinder(r, 0.15 * s, 1.35 * h * s, 6), p, 0, 0.67 * h * s, 0);
    add(g, cone(r, 0.5 * h * s, 6), p, 0, 1.6 * h * s, 0);
  });
  for (let i = 0; i < 6; i++)
    add(island.root, cone(0.07 * s, range(0.18, 0.4) * s, 5), p, x + Math.cos(i * 1.05) * 0.62 * s, 0.12 * s, z + Math.sin(i * 1.05) * 0.62 * s);
  halo(island.root, x, 0.9 * s, z, 3.3 * s, color, 0.6);
  lampLight(island.root, x, s, z + 0.5, color, 8 * s, 5);
};

/* ---------- Constructions ---------- */

export const windowPane = (parent: THREE.Object3D, x: number, y: number, z: number, turn = 0, w = 0.32, h = 0.38) => {
  const g = group(parent, x, y, z, turn);
  const wood = paint("#7a4d36");
  add(g, box(w + 0.1, h + 0.1, 0.05), wood);
  add(g, box(w, h, 0.06), paint("#ffcf73", 1.2), 0, 0, 0.01);
  add(g, box(0.035, h, 0.08), wood);
  add(g, box(w, 0.035, 0.08), wood);
  add(g, box(w + 0.16, 0.06, 0.14), paint("#8f5c3f"), 0, -h / 2 - 0.06, 0.04);
};

export const house = (island: Island, x: number, z: number, s: number, wall: string, roof: string, turn = 0) => {
  island.reserve(x, z, 1.35 * s);
  const g = group(island.root, x, 0, z, turn, s);
  add(g, box(2.05, 0.18, 1.6), paint("#a8979c"), 0, 0.09, 0);
  add(g, box(1.85, 1.15, 1.4), paint(wall), 0, 0.72, 0);
  add(g, gable(1.4, 0.85, 1.8), paint(wall), 0, 1.29, 0, undefined, PI / 2);
  for (const side of [-1, 1]) {
    add(g, box(2.2, 0.1, 1.15), paint(roof), 0, 1.72, side * 0.43).rotation.x = side * 0.88;
    for (let i = 0; i < 3; i++)
      add(g, box(2.24, 0.05, 0.07), paint(mix(roof, "#000000", 0.3)), 0, 1.98 - i * 0.29, side * (0.27 + i * 0.235)).rotation.x = side * 0.88;
  }
  add(g, box(2.26, 0.1, 0.14), paint("#8f3a2c"), 0, 2.12, 0);
  for (const a of [-0.9, 0.9]) for (const b of [-0.68, 0.68]) add(g, box(0.1, 1.16, 0.1), paint("#8a5a3c"), a, 0.72, b);
  add(g, box(0.44, 0.78, 0.08), paint("#7a4329"), -0.42, 0.55, 0.71);
  add(g, ball(0.035), paint("#ffd166", 0.5), -0.28, 0.55, 0.77);
  add(g, box(0.7, 0.07, 0.36), paint(roof), -0.42, 1.06, 0.84);
  add(g, box(0.6, 0.1, 0.34), paint("#c9b8b4"), -0.42, 0.12, 0.95);
  windowPane(g, 0.38, 0.8, 0.71);
  windowPane(g, 0.93, 0.8, 0, PI / 2);
  windowPane(g, -0.93, 0.8, 0, -PI / 2);
  add(g, box(0.28, 0.8, 0.28), paint("#b98a78"), 0.55, 2.05, -0.25);
  add(g, box(0.36, 0.09, 0.36), paint("#8a6a62"), 0.55, 2.45, -0.25);
  for (let i = 0; i < 5; i++) add(g, ball(0.075), paint(pick(FLOWERS), 0.25), 0.2 + i * 0.09, 0.6, 0.82);
  const smoke = new THREE.Object3D();
  smoke.position.set(0.55, 2.6, -0.25);
  smoke.userData.smoke = s;
  g.add(smoke);
  halo(g, 0.4, 0.8, 1, 1.9, "#ffb84d");
  lampLight(g, 0.3, 0.8, 1.4, "#ffae52", 7 * s, 5);
};

export const lantern = (island: Island, x: number, z: number) => {
  island.reserve(x, z, 0.15);
  const iron = paint("#4a3a44");
  add(island.root, cylinder(0.03, 0.055, 1.05, 6), iron, x, 0.52, z);
  add(island.root, box(0.2, 0.24, 0.2), paint("#ffd98a", 1.6), x, 1.16, z);
  add(island.root, cone(0.19, 0.15, 4), iron, x, 1.36, z, undefined, PI / 4);
  halo(island.root, x, 1.16, z, 1.6, "#ffc05c", 0.9);
  lampLight(island.root, x, 1.1, z, "#ffb352", 4.5, 4);
};

export const flag = (parent: THREE.Object3D, x: number, y: number, z: number, color: string, h = 1.5) => {
  add(parent, cylinder(0.03, 0.035, h, 6), paint("#f3e6d0"), x, y + h / 2, z);
  add(parent, ball(0.06), paint("#ffd166", 0.5), x, y + h + 0.03, z);
  const cloth = animated(group(parent, x + 0.03, y + h - 0.54, z));
  cloth.userData.motion = "flag";
  add(cloth, extrude([[0, 0], [0.8, 0.06], [0.62, 0.25], [0.8, 0.46], [0, 0.5]], 0.04), paint(color, 0.2));
};

export const path = (island: Island, points: [number, number][]) =>
  points.forEach(([x, z], i) => {
    island.reserve(x, z, 0.36);
    add(island.root, rough(cylinder(0.3, 0.33, 0.08, 7), 0.025), paint(i % 2 ? "#ead7b4" : "#dcc49e"), x, 0.055, z, [1, 1, 0.8], range(0, 3));
  });

export const fence = (island: Island, points: [number, number][]) =>
  points.forEach(([x, z], i) => {
    island.reserve(x, z, 0.2);
    add(island.root, box(0.09, 0.5, 0.09), paint("#c08a5a"), x, 0.25, z);
    const next = points[i + 1];
    if (!next) return;
    const length = Math.hypot(next[0] - x, next[1] - z);
    const angle = -Math.atan2(next[1] - z, next[0] - x);
    for (const y of [0.2, 0.38])
      add(island.root, box(length, 0.055, 0.045), paint("#d19a68"), (x + next[0]) / 2, y, (z + next[1]) / 2, undefined, angle);
  });

export const garland = (parent: THREE.Object3D, from: [number, number, number], to: [number, number, number], count = 9) => {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  let previous: THREE.Vector3 | null = null;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const c = a.clone().lerp(b, t);
    c.y -= Math.sin(t * PI) * 0.4;
    if (previous) rope(parent, previous, c, 0.012, "#5b4350");
    if (i && i < count) {
      add(parent, ball(0.06), paint(pick(["#ffd166", "#ff9f6b", "#fff0c0"]), 1.5), c.x, c.y - 0.06, c.z);
      halo(parent, c.x, c.y - 0.06, c.z, 0.55, "#ffc05c", 0.7);
    }
    previous = c;
  }
};

export const balloon = (parent: THREE.Object3D, x: number, y: number, z: number, s: number, a = "#ef6a52", b = "#fff0d6") => {
  const g = group(parent, x, y, z, 0.2, s);
  for (let i = 0; i < 16; i++)
    add(g, new THREE.SphereGeometry(1.35, 3, 14, (i * PI) / 8, PI / 8, 0, PI * 0.8), paint(i % 2 ? a : b, 0.28), 0, 2.7, 0, [1, 1.13, 1]);
  add(g, cylinder(0.8, 0.36, 0.62, 16), paint(a, 0.28), 0, 1.17, 0);
  add(g, cylinder(0.38, 0.38, 0.09, 16), paint("#ffd166"), 0, 0.86, 0);
  add(g, cylinder(0.36, 0.28, 0.44, 10), paint("#b5793f"), 0, 0.05, 0);
  add(g, torus(0.36, 0.05, 6, 14), paint("#8a5a3c"), 0, 0.28, 0).rotation.x = PI / 2;
  for (let i = 0; i < 4; i++) {
    const c = Math.cos(i * 1.57 + 0.78);
    const d = Math.sin(i * 1.57 + 0.78);
    rope(g, new THREE.Vector3(c * 0.33, 0.28, d * 0.33), new THREE.Vector3(c * 0.36, 0.86, d * 0.36), 0.014, "#5b4350");
    add(g, ball(0.1), paint("#e6c88f"), c * 0.4, -0.02, d * 0.4);
  }
  add(g, cone(0.09, 0.26, 6), paint("#ff9a3c", 2), 0, 0.68, 0);
  halo(g, 0, 0.9, 0, 2.8, "#ffb050", 0.9);
  return g;
};

/** Mare et cascade. L'eau garde ses propres materiaux, elle n'est pas fusionnee. */
export const waterfall = (
  island: Island,
  angle: number,
  x: number,
  z: number,
  s: number,
  length: number,
  water: THREE.Material,
  foam: THREE.Material,
) => {
  island.reserve(x, z, 1.05 * s);
  const { root } = island;
  const r = island.edge(angle);
  const ex = Math.cos(angle) * r;
  const ez = Math.sin(angle) * r;
  const pond = new THREE.Mesh(rough(cylinder(0.95 * s, 0.9 * s, 0.1, 18), 0.05), water);
  pond.position.set(x, 0.05, z);
  pond.receiveShadow = true;
  root.add(pond);
  const outflow = Math.atan2(ez - z, ex - x);
  for (let i = 0; i < 13; i++) {
    const b = (i / 13) * 6.28;
    if (Math.cos(b - outflow) > 0.8) continue;
    add(root, rough(ball(range(0.1, 0.2) * s), 0.03), paint("#b9a9ae"), x + Math.cos(b) * s, 0.07, z + Math.sin(b) * s);
  }
  const run = Math.hypot(ex - x, ez - z);
  for (let t = 0; t <= 1; t += 0.25) island.reserve(x + (ex - x) * t, z + (ez - z) * t, 0.45);
  const stream = new THREE.Mesh(box(run, 0.08, 0.6 * s), water);
  stream.position.set((x + ex) / 2 + Math.cos(angle) * 0.06, 0.055, (z + ez) / 2);
  stream.rotation.y = -outflow;
  root.add(stream);

  const fall = group(root, ex, 0, ez, PI / 2 - angle);
  ([[0, 0.62 * s, length, 0], [-0.17 * s, 0.16 * s, length * 0.82, 0.05], [0.16 * s, 0.12 * s, length * 0.9, 0.06]] as const).forEach(
    ([ox, width, l, offset]) => {
      const g = new THREE.PlaneGeometry(width, l, 2, 14);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = Math.max(0, (l / 2 - p.getY(i)) / l);
        p.setXYZ(i, p.getX(i) * (1 + t * 0.5) + range(-0.02, 0.02), p.getY(i) - l / 2 + 0.09,
          0.1 + offset + 0.95 * Math.sqrt(t) + range(-0.015, 0.015));
      }
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, foam);
      mesh.position.x = ox;
      fall.add(mesh);
    },
  );
  for (let i = 0; i < 7; i++) halo(fall, range(-0.4, 0.4), -length + range(-0.3, 0.9), 0.9, range(0.9, 1.9), "#d8f6ff", 0.55);
};
