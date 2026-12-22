/** Construction des huit iles et des ponts. */
import * as THREE from "three";
import type { IslandId } from "../data/islands";
import {
  PI, add, animated, ball, box, cone, cylinder, extrude, gable, group, halo, lampLight, paint, pick, random,
  range, rope, rough, torus,
} from "./kit";
import { places } from "./layout";
import {
  Island, balloon, crystals, fence, flag, garland, house, lantern, mushroom, path, pine, tree,
  waterfall, windowPane, type Palette,
} from "./props";

export type WaterMaterials = { water: THREE.Material; foam: THREE.Material };

const MEADOW: Palette = {
  top: "#86c95f", top2: "#5fae58", edge: "#4f9a50", leaf: "#3f8a52", rock: "#c08a72", rock2: "#76506a",
};
const create = (id: IslandId, palette: Palette) => new Island(places[id].position, places[id].radius, palette);

function buildProfil({ water, foam }: WaterMaterials) {
  const island = create("profil", MEADOW);
  const { root } = island;
  house(island, -0.85, -0.9, 1.3, "#fbf0da", "#dd5a43", 0.22);

  // Phare
  island.reserve(1.9, -1.3, 1);
  const g = group(root, 1.9, 0, -1.3);
  add(g, rough(cylinder(0.95, 1.1, 0.35, 9), 0.05), paint("#a8979c"), 0, 0.15, 0);
  for (let i = 0; i < 5; i++)
    add(g, cylinder(0.66 - i * 0.06, 0.72 - i * 0.06, 0.66, 14), paint(i % 2 ? "#dd5a43" : "#fff6e8"), 0, 0.6 + i * 0.66, 0);
  add(g, box(0.36, 0.62, 0.1), paint("#7a4329"), 0, 0.62, 0.68);
  windowPane(g, 0, 2, 0.57, 0, 0.2, 0.28);
  add(g, cylinder(0.72, 0.55, 0.16, 14), paint("#5b4350"), 0, 3.7, 0);
  for (let i = 0; i < 10; i++)
    add(g, cylinder(0.018, 0.018, 0.28, 4), paint("#5b4350"), Math.cos(i * 0.628) * 0.66, 3.9, Math.sin(i * 0.628) * 0.66);
  add(g, torus(0.66, 0.02, 4, 20), paint("#5b4350"), 0, 4.04, 0).rotation.x = PI / 2;
  add(g, cylinder(0.36, 0.36, 0.55, 10), paint("#ffe08a", 2), 0, 4.06, 0);
  add(g, cone(0.55, 0.55, 14), paint("#dd5a43"), 0, 4.6, 0);
  add(g, ball(0.08), paint("#ffd166", 0.6), 0, 4.92, 0);
  halo(g, 0, 4.06, 0, 5.5, "#ffcf6b", 1.2);
  lampLight(g, 0, 4.3, 0.9, "#ffcf6b", 18, 9);
  const beam = new THREE.Object3D();
  beam.position.set(0, 4.06, 0);
  beam.userData.beam = true;
  g.add(beam);

  path(island, [[-0.95, 0.6], [-0.62, 1.15], [-0.15, 1.6], [0.3, 2.05], [0.5, 2.6], [0.45, 3.15], [0.35, 3.7]]);
  waterfall(island, 2.35, -2.3, 1.75, 0.85, 5.6, water, foam);
  tree(island, -3.2, -0.3, 1.2);
  tree(island, -2.5, -2.6, 1.45, "#f6a36f");
  tree(island, 3.1, 1.3, 0.95, "#f3b27a");
  pine(island, 3.4, -0.9, 1.1);
  pine(island, 3, -2.7, 1.35);
  pine(island, 0.3, -3.5, 1.2);
  lantern(island, 0.95, 1.35);
  lantern(island, -0.6, 2.6);
  fence(island, [[1.3, 3.7], [1.95, 3.45], [2.55, 3.05], [3.05, 2.55]]);
  island.reserve(1.85, 2.3, 0.6);
  add(root, box(1, 0.09, 0.3), paint("#d19a68"), 1.85, 0.34, 2.3, undefined, 0.5);
  for (const t of [-0.36, 0.36]) add(root, box(0.09, 0.32, 0.26), paint("#8a5a3c"), 1.85 + t * 0.88, 0.17, 2.3 - t * 0.48);
  island.dress();
  return island;
}

function buildPerso() {
  const island = create("perso", {
    top: "#c3c95c", top2: "#8fb653", edge: "#8c9c46", leaf: "#c98a3e", rock: "#c49674", rock2: "#7d5462",
  });
  const { root } = island;
  house(island, 1.25, 0.4, 0.98, "#e2bd90", "#3f7f8c", -0.2);

  // Moulin
  island.reserve(-1.5, -1.3, 1.1);
  const mill = group(root, -1.5, 0, -1.3);
  add(mill, cylinder(1.02, 1.1, 0.3, 10), paint("#a8979c"), 0, 0.15, 0);
  add(mill, cylinder(0.55, 0.92, 2.6, 10), paint("#f8ead0"), 0, 1.55, 0);
  for (let i = 0; i < 3; i++) add(mill, cylinder(0.91 - i * 0.12, 0.94 - i * 0.12, 0.07, 10), paint("#b5793f"), 0, 0.6 + i * 0.85, 0);
  add(mill, cone(0.82, 0.95, 10), paint("#3f7f8c"), 0, 3.3, 0);
  add(mill, box(0.4, 0.7, 0.1), paint("#7a4329"), 0, 0.6, 0.88);
  windowPane(mill, 0, 1.75, 0.74, 0, 0.24, 0.28);
  const hub = group(mill, 0.05, 2.6, 0.8, 0.12);
  const blades = animated(group(hub));
  blades.userData.motion = "blades";
  add(blades, cylinder(0.09, 0.09, 0.5, 8), paint("#6b4430"), 0, 0, -0.15).rotation.x = PI / 2;
  add(blades, ball(0.17, 1), paint("#ffd166", 0.2));
  for (let i = 0; i < 4; i++) {
    const a = group(blades);
    a.rotation.z = (i * PI) / 2;
    add(a, box(0.08, 1.95, 0.06), paint("#8a5a3c"), 0, 1, 0);
    add(a, box(0.46, 1.4, 0.025), paint("#fff3dc"), 0.26, 1.2, 0);
    for (let k = 0; k < 6; k++) add(a, box(0.5, 0.03, 0.05), paint("#b5793f"), 0.26, 0.55 + k * 0.26, 0.01);
  }

  // Chantier du prochain projet
  island.reserve(-1.2, 2, 1.4);
  const site = group(root, -1.2, 0, 2, 0.1);
  const wood = paint("#d19a58");
  add(site, box(2.3, 0.14, 1.7), paint("#e6c88f"), 0, 0.09, 0);
  for (let i = 0; i < 6; i++) add(site, box(0.03, 0.02, 1.7), paint("#b5894f"), -0.95 + i * 0.38, 0.17, 0);
  for (const a of [-1, 0, 1]) for (const b of [-0.7, 0.7]) add(site, box(0.09, 1.3, 0.09), wood, a, 0.8, b);
  for (const b of [-0.7, 0.7]) for (const y of [0.75, 1.45]) add(site, box(2.1, 0.09, 0.09), wood, 0, y, b);
  for (const a of [-1, 0, 1]) for (const t of [-1, 1]) add(site, box(0.09, 0.95, 0.09), wood, a, 1.72, t * 0.36).rotation.x = -t * 0.95;
  add(site, box(2.1, 0.1, 0.1), wood, 0, 1.98, 0);
  add(site, box(0.9, 0.62, 0.1), paint("#f3dcae"), -0.5, 0.5, -0.7);
  for (let i = 0; i < 3; i++) add(site, box(0.8, 0.09, 0.18), paint("#e0aa66"), 1.6, 0.12 + i * 0.1, 0.2 + i * 0.03);
  add(site, box(0.42, 0.36, 0.36), paint("#ef8a3c"), 0.35, 0.35, 0.1);
  const ladder = group(site, 0.95, 0, 0.98);
  ladder.rotation.x = -0.28;
  for (const a of [-0.14, 0.14]) add(ladder, box(0.05, 1.7, 0.05), paint("#8a5a3c"), a, 0.85, 0);
  for (let i = 0; i < 6; i++) add(ladder, box(0.28, 0.04, 0.04), paint("#8a5a3c"), 0, 0.25 + i * 0.25, 0);
  island.mark("chantier", site, 0, 2.5, 0);

  // Ecran du portfolio
  island.reserve(2.75, 1.9, 0.7);
  const screen = group(root, 2.75, 0, 1.9, -0.25);
  for (const a of [-0.5, 0.5]) add(screen, box(0.09, 0.75, 0.09), paint("#8a5a3c"), a, 0.37, 0);
  add(screen, box(1.45, 0.95, 0.12), paint("#4b3b52"), 0, 1.05, 0);
  add(screen, box(1.28, 0.78, 0.05), paint("#a9e8ff", 0.8), 0, 1.05, 0.06);
  add(screen, box(0.5, 0.09, 0.05), paint("#e5533d", 0.3), -0.28, 1.28, 0.09);
  ["#ffd166", "#7ccf8a", "#b79bff"].forEach((c, i) => add(screen, box(0.32, 0.26, 0.05), paint(c, 0.3), -0.4 + i * 0.4, 0.98, 0.09));
  halo(screen, 0, 1, 0.3, 2.4, "#8fe3ff", 0.6);
  lampLight(screen, 0, 1, 0.9, "#8fe3ff", 4, 3.5);
  island.mark("portfolio", screen, 0, 1.9, 0);

  tree(island, -3.35, 0.1, 1.1, "#e2783c", "#ffd166");
  tree(island, -2.6, -2.6, 1.25, "#d9593c", "#ffb35c");
  tree(island, 3.2, -0.8, 1, "#f0a63c", "#ffe08a");
  pine(island, 0.4, -3, 1.3, "#5b8a4a");
  pine(island, 1.7, -2.6, 1.45, "#4d7f4a");
  lantern(island, 0.55, 2.6);
  lantern(island, -2.95, 1.5);
  for (let i = 0; i < 5; i++)
    add(root, new THREE.SphereGeometry(0.15, 8, 6), paint("#ef8a3c", 0.15), 2 + range(-0.3, 0.3), 0.12, -0.95 + range(-0.3, 0.3), [1, 0.8, 1]);
  path(island, [[0.75, 1.55], [1.15, 2.05], [1.55, 2.55], [1.75, 3.1]]);
  island.dress({ colors: ["#ff9466", "#ffd166", "#fff3e0"] });
  return island;
}

function chessPiece(board: THREE.Object3D, column: number, row: number, white: boolean, h: number, kind = "pawn") {
  const x = (column - 2.5) * 0.4;
  const z = (row - 2.5) * 0.4;
  const p = paint(white ? "#fff6e6" : "#4a3a68", white ? 0.1 : 0);
  const gold = paint("#ffd166", 0.3);
  add(board, cylinder(0.16, 0.19, 0.1, 12), p, x, 0.27, z);
  add(board, cylinder(0.07, 0.14, h, 12), p, x, 0.32 + h / 2, z);
  add(board, cylinder(0.13, 0.1, 0.05, 12), p, x, 0.32 + h, z);
  if (kind === "king") {
    add(board, cylinder(0.15, 0.09, 0.2, 12), p, x, 0.45 + h, z);
    add(board, box(0.05, 0.22, 0.05), gold, x, 0.66 + h, z);
    add(board, box(0.16, 0.05, 0.05), gold, x, 0.68 + h, z);
  } else if (kind === "rook") {
    add(board, cylinder(0.15, 0.13, 0.18, 10), p, x, 0.43 + h, z);
    for (let k = 0; k < 4; k++) add(board, box(0.08, 0.09, 0.08), p, x + Math.cos(k * 1.57) * 0.1, 0.56 + h, z + Math.sin(k * 1.57) * 0.1);
  } else if (kind === "bishop") add(board, ball(0.13, 1), p, x, 0.46 + h, z, [1, 1.5, 1]);
  else add(board, ball(0.13, 1), p, x, 0.42 + h, z);
}

function buildUniv() {
  const island = create("univ", { ...MEADOW, top: "#7cc56c", top2: "#4fa466", edge: "#3f9160", leaf: "#357f5a" });
  const { root } = island;

  // Temple du savoir
  island.reserve(0, -2.5, 2.3);
  const temple = group(root, -0.1, 0, -2.6);
  const marble = paint("#fbf1df");
  const stone = paint("#e8d8be");
  [[4.3, 2.1], [4, 1.85], [3.7, 1.6]].forEach(([a, b], i) => add(temple, box(a, 0.14, b), i % 2 ? marble : stone, 0, 0.07 + i * 0.14, 0.12));
  add(temple, box(3.1, 1.75, 1), marble, 0, 1.28, -0.15);
  for (let i = 0; i < 6; i++) {
    const x = -1.5 + i * 0.6;
    add(temple, cylinder(0.115, 0.14, 1.5, 12), paint("#fffaf0"), x, 1.2, 0.62);
    add(temple, box(0.34, 0.1, 0.34), stone, x, 0.47, 0.62);
    add(temple, box(0.34, 0.1, 0.34), stone, x, 1.98, 0.62);
  }
  add(temple, box(3.6, 0.2, 1.65), stone, 0, 2.12, 0.1);
  add(temple, gable(3.75, 0.85, 1.7), paint("#4a77b8"), 0, 2.22, 0.1);
  add(temple, gable(2.9, 0.58, 0.1), marble, 0, 2.3, 0.95);
  add(temple, cylinder(0.17, 0.17, 0.06, 14), paint("#ffd166", 0.6), 0, 2.52, 1.02).rotation.x = PI / 2;
  add(temple, box(0.56, 1.05, 0.06), paint("#7a4329"), 0, 0.95, 0.36);
  for (const x of [-1.15, -0.6, 0.6, 1.15]) add(temple, box(0.26, 0.6, 0.06), paint("#ffcf7a", 1.1), x, 1.25, 0.36);
  flag(temple, 0, 3.05, 0.1, "#e5533d", 1);
  halo(temple, 0, 1.1, 1, 3.2, "#ffb84d", 0.8);
  lampLight(temple, 0, 1.1, 1.5, "#ffb457", 15, 6);

  // Echecs
  island.reserve(-2.9, 1, 1.5);
  const board = group(root, -2.9, 0, 1, 0.2);
  add(board, box(2.6, 0.14, 2.6), paint("#8a5a3c"), 0, 0.08, 0);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++) add(board, box(0.39, 0.1, 0.39), paint((i + j) % 2 ? "#5b4a78" : "#fff1da"), (i - 2.5) * 0.4, 0.17, (j - 2.5) * 0.4);
  chessPiece(board, 0, 5, true, 0.55, "rook");
  chessPiece(board, 2, 3, true, 0.95, "king");
  chessPiece(board, 1, 4, true, 0.3);
  chessPiece(board, 3, 4, true, 0.3);
  chessPiece(board, 4, 5, true, 0.65, "bishop");
  chessPiece(board, 3, 1, false, 0.95, "king");
  chessPiece(board, 5, 0, false, 0.55, "rook");
  chessPiece(board, 4, 2, false, 0.3);
  chessPiece(board, 1, 1, false, 0.65, "bishop");
  chessPiece(board, 5, 2, false, 0.3);
  island.mark("echecs", board, 0, 2.1, 0);

  // Champignons de Shrooms
  island.reserve(3.3, -0.6, 0.75);
  island.reserve(4.15, 0.55, 0.45);
  island.reserve(2.35, 0.1, 0.35);
  island.reserve(4, -1.7, 0.4);
  mushroom(root, 3.3, -0.6, 1.5);
  mushroom(root, 4.15, 0.55, 0.85, "#a45bd6");
  mushroom(root, 2.35, 0.1, 0.62, "#7a45b5");
  mushroom(root, 4, -1.7, 0.7, "#c05bd0");
  island.mark("shrooms", root, 3.3, 2.8, -0.4);

  // Buvette
  island.reserve(2.3, 2.7, 1.2);
  const stall = group(root, 2.3, 0, 2.7, -0.25);
  add(stall, box(1.75, 0.72, 0.6), paint("#c98a52"), 0, 0.38, 0.1);
  for (let i = 0; i < 7; i++) add(stall, box(0.03, 0.68, 0.62), paint("#a86b3c"), -0.75 + i * 0.25, 0.38, 0.11);
  add(stall, box(1.9, 0.08, 0.78), paint("#eac08a"), 0, 0.78, 0.12);
  for (const a of [-0.85, 0.85]) for (const b of [-0.45, 0.4]) add(stall, cylinder(0.045, 0.045, 1.75, 6), paint("#7a4a30"), a, 0.87, b);
  for (let i = 0; i < 8; i++) {
    const p = paint(i % 2 ? "#fff3e0" : "#ef6a52");
    add(stall, box(0.255, 0.05, 1.25), p, -0.89 + i * 0.255, 1.78, 0.05).rotation.x = 0.24;
    add(stall, cylinder(0.127, 0.127, 0.05, 10), p, -0.89 + i * 0.255, 1.6, 0.68).rotation.x = PI / 2;
  }
  ["#ffd166", "#ff9466", "#fff3e0", "#ffd166"].forEach((c, i) => add(stall, cylinder(0.07, 0.055, 0.2, 8), paint(c, 0.5), -0.6 + i * 0.3, 0.92, 0.22));
  add(stall, box(0.4, 0.3, 0.3), paint("#8a5a3c"), 0.62, 0.97, 0.05);
  for (const a of [-0.65, 0.35]) add(stall, cylinder(0.17, 0.17, 0.42, 10), paint("#a86b3c"), a, 0.21, 0.85);
  garland(stall, [-0.85, 1.62, 0.62], [0.85, 1.62, 0.62], 7);
  halo(stall, 0, 1.1, 0.5, 2.4, "#ffb84d", 0.8);
  lampLight(stall, 0, 1.3, 0.8, "#ffb050", 8, 4);
  island.mark("buvette", stall, 0.9, 2.2, 0);

  // Arche des portes ouvertes
  island.reserve(-0.5, 3, 1);
  const arch = group(root, -0.5, 0, 3);
  for (const x of [-0.75, 0.75]) {
    add(arch, box(0.26, 1.6, 0.26), paint("#4a77b8"), x, 0.8, 0);
    add(arch, box(0.36, 0.14, 0.36), marble, x, 0.07, 0);
    add(arch, ball(0.12, 1), paint("#ffd166", 0.7), x, 1.98, 0);
  }
  add(arch, box(1.95, 0.4, 0.3), paint("#4a77b8"), 0, 1.72, 0);
  add(arch, box(1.55, 0.22, 0.33), paint("#fff6e6", 0.3), 0, 1.72, 0);
  add(arch, box(0.82, 0.56, 0.06), paint("#3b2f55"), 0, 0.92, 0.1);
  add(arch, box(0.72, 0.46, 0.07), paint("#9ff0e0", 0.8), 0, 0.92, 0.11);
  for (let i = 0; i < 4; i++) add(arch, box(0.09, 0.1 + i * 0.07, 0.03), paint("#e5533d", 0.4), -0.22 + i * 0.14, 0.76 + i * 0.035, 0.16);
  add(arch, cylinder(0.045, 0.06, 0.64, 6), paint("#5b4350"), 0, 0.32, 0.1);
  halo(arch, 0, 0.95, 0.3, 1.7, "#8ff5e0", 0.6);
  island.mark("portes", arch, 0, -0.25, 1.1);

  // Flamme olympique
  island.reserve(-3.6, -1.6, 0.6);
  const torch = group(root, -3.6, 0, -1.6);
  [0.55, 0.45, 0.35].forEach((r, i) => add(torch, cylinder(r, r + 0.04, 0.16, 12), i % 2 ? marble : stone, 0, 0.08 + i * 0.16, 0));
  add(torch, cylinder(0.1, 0.2, 1.1, 10), marble, 0, 1, 0);
  add(torch, cylinder(0.42, 0.16, 0.3, 12), paint("#e0a83c"), 0, 1.65, 0);
  const flame = animated(group(torch, 0, 1.75, 0));
  flame.userData.motion = "flame";
  add(flame, rough(cone(0.27, 0.8, 8), 0.04), paint("#ff7a2c", 1.6), 0, 0.4, 0);
  add(flame, cone(0.15, 0.5, 7), paint("#ffe08a", 2), 0.05, 0.27, 0.12);
  halo(torch, 0, 2.1, 0, 2.8, "#ff9a3c");
  lampLight(torch, 0, 2.2, 0.4, "#ff8a3c", 10, 5);
  island.mark("jo", torch, 0, 2.9, 0);

  // Lunettes de l'opticien
  island.reserve(0.95, 0.75, 0.75);
  const glasses = group(root, 0.95, 1.05, 0.75, -0.1);
  for (const x of [-0.44, 0.44]) {
    add(glasses, torus(0.35, 0.055, 8, 24), paint("#4a3a68"), x, 0, 0);
    add(glasses, cylinder(0.33, 0.33, 0.03, 20), paint("#b8ecff", 0.4), x, 0, 0).rotation.x = PI / 2;
    add(glasses, box(0.04, 0.04, 0.7), paint("#4a3a68"), x * 1.78, 0.05, -0.35);
    add(glasses, cylinder(0.04, 0.06, 0.72, 6), paint("#8a5a3c"), x, -0.7, 0);
  }
  add(glasses, torus(0.12, 0.035, 6, 10, PI), paint("#4a3a68"), 0, 0.02, 0);
  island.mark("opticien", glasses, 0, 0.55, 0);

  pine(island, -2.6, -3.4, 1.3);
  pine(island, -3.5, -2.8, 1);
  tree(island, 3.1, -3, 1.15);
  tree(island, 1.95, -3.9, 1, "#f6a36f");
  lantern(island, -1.35, 1.4);
  lantern(island, 0.95, 3.95);
  path(island, [[-0.2, -0.8], [-0.25, -0.2], [-0.4, 0.45], [-0.55, 1.1], [-0.5, 1.8]]);
  island.dress({ grass: 90 });
  return island;
}

function buildExperience() {
  const island = create("experience", {
    top: "#7fd0b0", top2: "#54ab9c", edge: "#418f8a", leaf: "#3a8583", rock: "#a792a4", rock2: "#5f5276",
  });
  const { root } = island;

  // Place en QR code
  island.reserve(-1.4, 1.3, 2);
  const plaza = group(root, -1.4, 0, 1.35);
  const size = 15;
  add(plaza, box(3.4, 0.14, 3.4), paint("#e8dfd6"), 0, 0.06, 0);
  add(plaza, box(3.15, 0.1, 3.15), paint("#fffaf0"), 0, 0.11, 0);
  const isFilled = (i: number, j: number) => {
    for (const [a, b] of [[3, 3], [11, 3], [3, 11]]) {
      const ring = Math.max(Math.abs(i - a), Math.abs(j - b));
      if (ring === 4 || ring === 2) return false;
      if (ring < 4) return true;
    }
    return random() > 0.52;
  };
  for (let i = 0; i < size; i++)
    for (let j = 0; j < size; j++)
      if (isFilled(i, j)) add(plaza, box(0.195, 0.1, 0.195), paint("#2f55a8", 0.35), (i - 7) * 0.2, 0.19, (j - 7) * 0.2);
  halo(plaza, 0, 0.4, 0, 3.6, "#5f8dff", 0.5);
  lampLight(plaza, 0, 1, 0, "#5f8dff", 6, 4);
  island.mark("qr", plaza, -0.6, 0.8, 0);

  // Tour
  island.reserve(1, -1.9, 1.7);
  const site = group(root, 1, 0, -2);
  add(site, box(3.2, 0.2, 2.3), paint("#d5d9e0"), 0, 0.1, 0);
  const tower = (x: number, z: number, w: number, d: number, h: number, color: string) => {
    add(site, box(w, h, d), paint(color), x, 0.2 + h / 2, z);
    const columns = Math.round(w / 0.36);
    const floors = Math.floor(h / 0.46);
    for (let j = 0; j < floors; j++) {
      for (let i = 0; i < columns; i++)
        add(site, box(0.23, 0.3, 0.05), paint(random() > 0.25 ? "#ffd98a" : "#8fc6e8", random() > 0.3 ? 1.15 : 0.25),
          x + ((i - (columns - 1) / 2) * w) / columns, 0.55 + j * 0.46, z + d / 2);
      for (let i = 0; i < 3; i++)
        add(site, box(0.05, 0.3, 0.22), paint(random() > 0.35 ? "#ffd98a" : "#8fc6e8", 0.9), x + w / 2, 0.55 + j * 0.46, z + ((i - 1) * d) / 3);
      add(site, box(w + 0.07, 0.06, d + 0.07), paint("#c3cedb"), x, 0.78 + j * 0.46, z);
    }
    add(site, box(w + 0.16, 0.12, d + 0.16), paint("#5f7fae"), x, 0.24 + h, z);
  };
  tower(-0.1, -0.1, 1.35, 1.25, 4.6, "#f4f7fa");
  tower(1.05, 0.1, 0.95, 1.1, 2.4, "#e3ebf2");
  tower(-1.15, 0.15, 0.8, 1, 1.6, "#e3ebf2");
  for (let i = 0; i < 4; i++) add(site, rough(ball(0.17, 1), 0.03), paint("#3f9a70"), 0.8 + i * 0.17, 2.8, 0.1 + range(-0.2, 0.2));
  add(site, cylinder(0.03, 0.06, 1.5, 6), paint("#5b4350"), -0.1, 5.6, -0.1);
  for (const y of [5.3, 5.7]) add(site, box(0.5, 0.03, 0.03), paint("#5b4350"), -0.1, y, -0.1);
  add(site, ball(0.12, 1), paint("#ff6b57", 2), -0.1, 6.4, -0.1);
  halo(site, -0.1, 6.4, -0.1, 2.4, "#ff6b57");
  add(site, box(0.5, 0.75, 0.08), paint("#ffcf7a", 1.2), -0.1, 0.58, 0.56);
  add(site, box(0.9, 0.08, 0.5), paint("#5f7fae"), -0.1, 1.05, 0.75);
  halo(site, 0, 2.2, 1, 4.5, "#ffb84d", 0.5);
  lampLight(site, 0, 1.1, 1.8, "#ffbf6b", 13, 6);

  // Automatisation : quatre blocs relies
  island.reserve(2.6, 1.35, 1.4);
  const flow = group(root, 2.6, 0, 1.4, -0.1);
  const nodes: [number, number, number, string][] = [
    [-0.95, 0.95, 0.35, "#ee4f74"], [-0.05, 1.55, -0.35, "#ff9466"], [0, 0.75, 0.75, "#7f8cf0"], [0.95, 1.15, 0.2, "#48c4a4"],
  ];
  const point = (i: number) => new THREE.Vector3(nodes[i][0], nodes[i][1], nodes[i][2]);
  for (const [a, b] of [[0, 1], [0, 2], [1, 3], [2, 3]]) {
    rope(flow, point(a), point(b), 0.055, "#ffe3e9");
    for (const t of [0.3, 0.6, 0.85]) {
      const c = point(a).lerp(point(b), t);
      add(flow, ball(0.09, 1), paint("#ffd166", 1.5), c.x, c.y, c.z);
    }
  }
  nodes.forEach(([x, y, z, c]) => {
    add(flow, cylinder(0.05, 0.09, y, 7), paint("#6b5d80"), x, y / 2, z);
    add(flow, cylinder(0.22, 0.26, 0.1, 9), paint("#6b5d80"), x, 0.06, z);
    add(flow, rough(box(0.52, 0.52, 0.52), 0.02), paint(c, 0.4), x, y, z, undefined, 0.3);
    add(flow, box(0.28, 0.2, 0.56), paint("#fff6ee", 0.3), x, y, z, undefined, 0.3);
    halo(flow, x, y, z, 1.4, c, 0.6);
  });
  lampLight(flow, 0, 1.4, 1, "#ff7a92", 7, 4);
  island.mark("n8n", flow, 0.1, 2.3, 0);

  const teal = "#2f7f7c";
  pine(island, -3, -1.4, 1.35, teal);
  pine(island, -2.2, -2.7, 1.15, teal);
  pine(island, -1.4, -3.3, 1.4, "#3a8f80");
  pine(island, 3.4, -1.2, 1.1, teal);
  lantern(island, 0.75, 1);
  lantern(island, 0.75, 2.9);
  lantern(island, -3.4, 0.6);
  path(island, [[0.95, -0.35], [1, 0.3], [1.05, 1.9], [0.95, 2.5], [0.8, 3.2]]);
  island.dress({ colors: ["#fff3e0", "#b79bff", "#8fe3ff"] });
  return island;
}

function buildCompetences({ water, foam }: WaterMaterials) {
  const island = create("competences", {
    top: "#76c4b4", top2: "#6a93b8", edge: "#4c8f98", leaf: "#3f7f92", rock: "#9484b4", rock2: "#54467c",
  });
  const { root } = island;
  waterfall(island, 1.75, 0.1, 0.75, 0.95, 6, water, foam);
  crystals(island, -2.35, 0.35, 1.35, "#4fc9f0");
  crystals(island, 0.35, -1.75, 2.05, "#ff9248");
  crystals(island, 2.5, 0.15, 1.3, "#8ade5c");
  crystals(island, 2, 2.55, 0.95, "#f268ac");
  island.mark("frontend", root, -2.35, 3, 0.35);
  island.mark("langages", root, 0.35, 4.5, -1.75);
  island.mark("donnees", root, 2.6, 3, 0.15);
  island.mark("outils", root, 2.9, 1.9, 2.9);

  // Cristaux accroches sous l'ile
  ([[0.5, "#8ade5c", 1], [1.25, "#f268ac", 1.2], [2.3, "#4fc9f0", 1.3], [2.9, "#ff9248", 0.9], [0.1, "#4fc9f0", 0.8]] as const).forEach(([a, c, s]) => {
    for (let k = 0; k < 3; k++) {
      const m = add(root, cone(0.19 * s, 1.1 * s * range(0.6, 1.1), 6), paint(c, 0.6), Math.cos(a + k * 0.09) * 3.75, -1.5 - k * 0.25, Math.sin(a + k * 0.09) * 3.75);
      m.rotation.set(Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9);
    }
    halo(root, Math.cos(a) * 4.1, -1.7, Math.sin(a) * 4.1, 1.8, c, 0.6);
  });
  const blue = "#357a8a";
  pine(island, -2.9, -1.7, 1.2, blue);
  pine(island, -1.7, -2.9, 1.3, blue);
  pine(island, 2.5, -2.3, 1.15, blue);
  lantern(island, -1.5, 2.7);
  island.dress({ colors: ["#8fe3ff", "#ff8fb3", "#d8c6ff"], glowing: 16 });
  return island;
}

function buildFormation({ water, foam }: WaterMaterials) {
  const island = create("formation", { ...MEADOW, rock: "#b98d86", rock2: "#6f5272" });
  const { root } = island;
  island.reserve(0.2, -1.1, 3);
  const rock = paint("#a898ac");
  const grass = paint("#7cc065");
  const tier = (top: number, bottom: number, h: number, y: number, x: number, z: number) => {
    add(root, rough(cylinder(top, bottom, h, 14), 0.11), rock, x, y + h / 2, z);
    add(root, rough(cylinder(top + 0.05, top + 0.1, 0.14, 14), 0.03), grass, x, y + h, z);
  };
  tier(2.75, 3.15, 1.15, -0.05, 0.2, -1.2);
  tier(1.85, 2.2, 1.15, 1.1, 0.4, -1.45);
  add(root, rough(cone(1.6, 3.1, 9), 0.13), rock, 0.5, 3.75, -1.65);
  add(root, rough(cone(0.83, 1.62, 9), 0.05), paint("#fffaf6"), 0.5, 4.6, -1.65);
  const step = paint("#ead7b4");
  for (let i = 0; i < 9; i++) {
    const a = 2.15 - i * 0.13;
    add(root, box(0.55, 0.14, 0.34), step, 0.2 + Math.cos(a) * 3.15, 0.1 + i * 0.125, -1.2 + Math.sin(a) * 3.15, undefined, -a + PI / 2);
    const b = 0.75 + i * 0.14;
    add(root, box(0.48, 0.14, 0.3), step, 0.4 + Math.cos(b) * 2.2, 1.25 + i * 0.125, -1.45 + Math.sin(b) * 2.2, undefined, -b + PI / 2);
  }
  const school = (x: number, y: number, z: number, s: number, wall: string, roof: string, turn: number) => {
    const g = group(root, x, y, z, turn, s);
    add(g, box(1.5, 0.8, 0.85), paint(wall), 0, 0.4, 0);
    add(g, gable(1.05, 0.5, 1.65), paint(roof), 0, 0.8, 0, undefined, PI / 2);
    for (const a of [-0.5, 0.5]) add(g, box(0.26, 0.3, 0.05), paint("#ffcf73", 1.2), a, 0.45, 0.43);
    add(g, box(0.28, 0.5, 0.05), paint("#7a4329"), 0, 0.27, 0.43);
    halo(g, 0, 0.4, 0.6, 1.6, "#ffb84d", 0.7);
    lampLight(g, 0, 0.5, 0.9, "#ffb457", 6, 4);
  };
  island.reserve(-2.3, 2.3, 1);
  school(-2.3, 0.02, 2.3, 1.05, "#fbf0da", "#5fa8d8", 0.2);
  flag(root, -3.4, 0, 2.1, "#5fb4e8", 1.9);
  island.mark("bac", root, -3.2, 2.2, 2.3);
  school(1.95, 1.12, 0.75, 0.8, "#fff6e6", "#e0a83c", -0.35);
  flag(root, 2.65, 1.1, 0.2, "#ffd166", 1.6);
  island.mark("but", root, 3.3, 3, 0.8);
  school(-0.35, 2.27, -0.05, 0.56, "#eef3f8", "#e5533d", 0.1);
  flag(root, 0.5, 5.2, -1.65, "#ff6b57", 1.3);
  island.mark("stage", root, -1.4, 3.3, 0);
  waterfall(island, 1, 2.35, 2.6, 0.62, 5.6, water, foam);
  pine(island, 3.9, 0.6, 1.15);
  pine(island, -3.7, 0.5, 1.35);
  pine(island, -3.4, -1.1, 1.5);
  pine(island, 3.7, -1.9, 1.4);
  lantern(island, -1.1, 3.2);
  lantern(island, 0.8, 3.3);
  path(island, [[-1.6, 3.2], [-0.6, 3.7], [0.1, 3.9]]);
  island.dress();
  return island;
}

function buildContact() {
  const island = create("contact", MEADOW);
  const { root } = island;
  island.reserve(-1.3, 0.7, 0.8);
  const mail = group(root, -1.3, 0, 0.8, 0.25, 1.25);
  const red = paint("#ef5a4c");
  add(mail, box(0.16, 0.95, 0.16), paint("#8a5a3c"), 0, 0.47, 0);
  add(mail, box(0.62, 0.42, 0.95), red, 0, 1.13, 0, undefined, PI / 2);
  add(mail, cylinder(0.31, 0.31, 0.95, 14), red, 0, 1.33, 0).rotation.z = PI / 2;
  add(mail, box(0.62, 0.3, 0.05), paint("#c9402f"), 0, 1.18, 0.32);
  add(mail, box(0.4, 0.24, 0.05), paint("#fff6e6", 0.4), 0, 1.2, 0.36);
  add(mail, box(0.05, 0.42, 0.05), paint("#ffd166"), 0.5, 1.55, 0);
  add(mail, box(0.24, 0.16, 0.05), paint("#ffd166", 0.4), 0.6, 1.7, 0);
  island.mark("email", mail, -0.2, 2.1, 0);

  island.reserve(0.35, 1.9, 0.6);
  const sign = group(root, 0.35, 0, 1.9, 0.05);
  add(sign, cylinder(0.06, 0.08, 2, 7), paint("#8a5a3c"), 0, 1, 0);
  add(sign, extrude([[-0.45, -0.17], [0.5, -0.17], [0.72, 0], [0.5, 0.17], [-0.45, 0.17]], 0.08), paint("#4a77b8", 0.15), 0, 1.7, 0.05);
  add(sign, extrude([[0.45, 0.17], [-0.5, 0.17], [-0.72, 0], [-0.5, -0.17], [0.45, -0.17]], 0.08), paint("#3b2f55", 0.15), 0, 1.25, 0.05);
  add(sign, ball(0.08, 1), paint("#ffd166", 0.6), 0, 2.06, 0);

  island.reserve(1.7, -0.4, 1);
  add(root, cylinder(0.9, 1, 0.16, 12), paint("#d19a68"), 1.7, 0.09, -0.4);
  const ride = animated(balloon(root, 1.7, 0.75, -0.4, 1.1));
  ride.userData.motion = "balloon";
  tree(island, -2.3, -1, 1.15);
  tree(island, -1.1, -2.3, 1.25, "#f6a36f");
  pine(island, 0.6, -2.7, 1.2);
  pine(island, 2.9, 0.9, 0.9);
  lantern(island, -0.45, 2.7);
  path(island, [[-0.6, 1.5], [-0.1, 1], [0.45, 0.55]]);
  island.dress({ grass: 45, flowers: 26, bushes: 5 });
  return island;
}

function buildSecret() {
  const island = create("secret", {
    top: "#a9a2c8", top2: "#8f8ab6", edge: "#7d779c", leaf: "#6f6a96", rock: "#9a93b8", rock2: "#575080",
  });
  const { root } = island;
  island.reserve(0, -0.2, 1.4);
  add(root, rough(cylinder(0.75, 1.5, 4.8, 9), 0.17), paint("#b5adcc"), 0, 2.3, -0.2);
  add(root, rough(cylinder(0.4, 0.8, 1.2, 8), 0.1), paint("#c5bedb"), 0.1, 5, -0.2);
  for (let i = 0; i < 11; i++)
    add(root, ball(0.13), paint(pick(["#ff6b57", "#ffd166", "#5fd4f2", "#9be36b", "#f277b5"]), 0.8), Math.sin(i * 2.1) * 0.6, 0.6 + i * 0.4, 1.2 - i * 0.075);
  flag(root, 0.1, 5.5, -0.2, "#ffd166", 0.9);
  halo(root, 0, 2.5, 1.2, 4, "#b79bff", 0.5);
  island.dress({ grass: 25, flowers: 8, bushes: 2, rocks: 6 });
  return island;
}

function buildBridge(parent: THREE.Object3D, a: Island, b: Island) {
  const from = a.root.position;
  const to = b.root.position;
  const direction = new THREE.Vector3(to.x - from.x, 0, to.z - from.z).normalize();
  const angle = Math.atan2(direction.z, direction.x);
  const start = from.clone().addScaledVector(direction, a.edge(angle) * 0.97);
  const end = to.clone().addScaledVector(direction, -b.edge(angle + PI) * 0.97);
  start.y += 0.1;
  end.y += 0.1;
  const side = new THREE.Vector3(-direction.z, 0, direction.x);
  const up = (v: THREE.Vector3, h: number) => v.clone().setY(v.y + h);

  for (const [anchor, sign] of [[start, -1], [end, 1]] as const)
    for (const k of [-0.56, 0.56]) {
      const c = anchor.clone().addScaledVector(side, k).addScaledVector(direction, sign * 0.12);
      add(parent, cylinder(0.07, 0.09, 1.1, 7), paint("#7a4a30"), c.x, c.y + 0.5, c.z);
      add(parent, ball(0.1, 1), paint("#ffd98a", 1.6), c.x, c.y + 1.12, c.z);
      halo(parent, c.x, c.y + 1.12, c.z, 1, "#ffc05c", 0.9);
    }

  const count = Math.round(start.distanceTo(end) / 0.3);
  let previous: THREE.Vector3 | null = null;
  for (let i = 0; i <= count; i++) {
    const c = start.clone().lerp(end, i / count);
    c.y -= Math.sin((i / count) * PI) * 0.6;
    add(parent, box(0.24, 0.07, range(0.96, 1.06)), paint(pick(["#b07a4a", "#9a673c", "#c08a58"])), c.x, c.y, c.z, undefined, -angle + range(-0.03, 0.03));
    for (const k of [-0.5, 0.5]) {
      const u = c.clone().addScaledVector(side, k);
      if (i % 3 === 0) rope(parent, u, up(u, 0.58), 0.018, "#e9d6b0");
      if (previous) {
        const w = previous.clone().addScaledVector(side, k);
        for (const h of [0.03, 0.58]) rope(parent, up(w, h), up(u, h), 0.024, "#f0dcb4");
      }
      if (i % 5 === 2 && k > 0) {
        add(parent, ball(0.055), paint("#ffd98a", 1.7), u.x, u.y + 0.5, u.z);
        halo(parent, u.x, u.y + 0.5, u.z, 0.6, "#ffc05c", 0.8);
      }
    }
    previous = c;
  }
  lampLight(parent, (start.x + end.x) / 2, (start.y + end.y) / 2 + 0.3, (start.z + end.z) / 2, "#ffb352", 5, 5);
}

export function buildArchipelago(materials: WaterMaterials) {
  const islands: Record<IslandId, Island> = {
    profil: buildProfil(materials),
    perso: buildPerso(),
    univ: buildUniv(),
    experience: buildExperience(),
    competences: buildCompetences(materials),
    formation: buildFormation(materials),
    contact: buildContact(),
    secret: buildSecret(),
  };
  const bridges = new THREE.Group();
  for (const id of ["perso", "univ", "competences", "experience", "formation"] as const)
    buildBridge(bridges, islands.profil, islands[id]);
  const extras = new THREE.Group();
  const drifting = animated(balloon(extras, -7, 8.5, -20, 1, "#3f8f9c"));
  drifting.userData.motion = "balloon";
  return { islands, bridges, extras };
}

