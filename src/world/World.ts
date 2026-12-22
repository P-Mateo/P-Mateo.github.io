import * as THREE from "three";
import type { IslandId } from "../data/islands";
import { buildArchipelago } from "./archipelago";
import {
  createClouds, createFireflies, createHalos, createSky, createWaterMaterials, createWorldMaterial, shared,
} from "./atmosphere";
import { SurpriseDirector } from "./events";
import { Glow } from "./glow";
import { bake, collectHalos, collectLamps, disposeTree, prune, resetSeed } from "./kit";
import { hubView, places } from "./layout";

type Shot = { eye: THREE.Vector3; target: THREE.Vector3; fov: number; shiftX: number; shiftY: number };
type Options = {
  night: boolean;
  motion: boolean;
  view: IslandId | null;
  onSelect: (id: IslandId) => void;
  onHover: (id: IslandId | null) => void;
};

const { lerp, clamp, degToRad, radToDeg } = THREE.MathUtils;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Safari ne connait pas encore les temps morts. */
const hasIdle = typeof requestIdleCallback === "function";
const FLIGHT_SECONDS = 1.9;
const FADE_SECONDS = 1.4;

const colors = {
  sky: ["#dcd0ff", "#8fa2f2"],
  ground: ["#ffa88a", "#2c2a66"],
  sun: ["#ffd3a0", "#b4c4ff"],
  rim: ["#ff9a7a", "#7f9bff"],
  fog: ["#f59a86", "#2b2c60"],
  cloud: ["#ffd3c8", "#595a94"],
  cloudGlow: ["#e0688a", "#2a2358"],
};
const palette = Object.fromEntries(
  Object.entries(colors).map(([key, pair]) => [key, pair.map((c) => new THREE.Color(c))]),
) as Record<keyof typeof colors, THREE.Color[]>;

/** Le monde 3D. React lui dit quoi montrer, il s'occupe du reste. */
export class World {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(38, 1, 0.5, 700);
  private glow: Glow | null = null;
  private readonly hemisphere = new THREE.HemisphereLight();
  private readonly sun = new THREE.DirectionalLight();
  private readonly rim = new THREE.DirectionalLight();
  private readonly firefly = new THREE.PointLight("#ffd27a", 0, 9, 1.5);
  private readonly fog = new THREE.Fog("#000", 36, 130);
  private readonly clouds: ReturnType<typeof createClouds>;
  private readonly surprises: SurpriseDirector;
  private readonly decor: THREE.Group;
  private readonly movers: { object: THREE.Object3D; motion: string; phase: number; y: number }[] = [];
  private readonly beams: THREE.Group[] = [];
  private readonly smoke: { mesh: THREE.Mesh; offset: number }[] = [];
  private readonly targets: { id: IslandId; sphere: THREE.Sphere }[] = [];
  private readonly anchors = new Map<string, THREE.Vector3>();
  private readonly labels = new Map<string, { element: HTMLElement; shown: string }>();
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2(0, 0);
  private readonly sway = new THREE.Vector2(0, 0);
  private readonly probe = new THREE.Vector3();
  private readonly origin = new THREE.Vector2(0, 0);
  private readonly resizeObserver: ResizeObserver;

  private view: IslandId | null;
  private from: Shot;
  private now: Shot;
  private goal: Shot;
  private mood = -1;
  private idle = 0;
  private flight = 1;
  private night: number;
  private wantsNight: boolean;
  private motion: boolean;
  private paused = false;
  private pan = 0;
  private panGoal = 0;
  private width = 1;
  private height = 1;
  private frame = 0;
  private last = 0;
  private time = 0;
  private fireflyDepth = 40;
  private hovered: IslandId | null = null;
  private drag: { x: number; pan: number; moved: boolean } | null = null;
  private quality: number;
  private slow = { frames: 0, total: 0, before: Infinity };
  private compact: boolean;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly options: Options) {
    this.compact = window.matchMedia("(pointer: coarse)").matches || Math.min(window.innerWidth, window.innerHeight) < 600;
    this.quality = this.compact ? 1 : 3;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: this.compact, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;

    this.view = options.view;
    this.wantsNight = options.night;
    this.night = options.night ? 1 : 0;
    this.motion = options.motion;

    resetSeed();
    const material = createWorldMaterial();
    const water = createWaterMaterials();
    const { islands, bridges, extras } = buildArchipelago(water);
    const world = new THREE.Group();
    for (const island of Object.values(islands)) world.add(island.root);
    world.add(bridges, extras);
    this.scene.add(world);

    const halos = collectHalos(world);
    const lamps = collectLamps(world);
    for (const [id, island] of Object.entries(islands) as [IslandId, (typeof islands)[IslandId]][]) {
      island.marks.forEach((o, name) => this.anchors.set(`${id}:${name}`, o.getWorldPosition(new THREE.Vector3())));
      const [x, y, z] = places[id].position;
      this.targets.push({ id, sphere: new THREE.Sphere(new THREE.Vector3(x, y + 0.4, z), places[id].radius * 1.05) });
      this.anchors.set(id, new THREE.Vector3(x, y - places[id].radius * 0.42, z + places[id].radius * 0.86));
    }
    this.anchors.set("formation", new THREE.Vector3(0.5, 13.9, -18.6));

    world.traverse((o) => {
      if (o.userData.motion) this.movers.push({ object: o, motion: o.userData.motion, phase: this.movers.length * 1.7, y: o.position.y });
    });
    this.addSmoke(world);
    this.addBeams(world);
    for (const root of [...Object.values(islands).map((i) => i.root), bridges, extras]) bake(root, material, lamps);
    prune(world);

    this.clouds = createClouds(this.compact);
    const clear = createWorldMaterial(THREE.DoubleSide); // voiles et ailes se voient des deux cotes
    clear.fog = false; // les surprises restent nettes malgre la distance
    this.surprises = new SurpriseDirector(clear);
    this.decor = world;
    this.scene.add(createSky(), this.clouds.group, createHalos(halos), createFireflies(this.compact ? 45 : 100), this.surprises.root);
    this.scene.fog = this.fog;

    this.sun.position.set(-22, 26, 17);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(this.compact ? 2048 : 4096);
    Object.assign(this.sun.shadow.camera, { left: -32, right: 32, top: 28, bottom: -28, far: 110 });
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.035;
    this.rim.position.set(-6, 7, -30);
    this.scene.add(this.hemisphere, this.sun, this.rim, this.firefly);
    this.renderer.shadowMap.needsUpdate = true;

    this.goal = this.now = this.from = this.shotFor(this.view);
    this.freeze();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement!);
    this.resize();
    canvas.addEventListener("pointerdown", this.onDown);
    canvas.addEventListener("click", this.onClick);
    window.addEventListener("pointermove", this.onMove, { passive: true });
    window.addEventListener("pointerup", this.onUp);
    document.addEventListener("visibilitychange", this.onVisibility);
    this.schedule();
    this.prepare();
  }

  /** Les objets fixes n'ont plus besoin de recalculer leur position a chaque image. */
  private freeze() {
    this.scene.updateMatrixWorld(true);
    const moving = new Set<THREE.Object3D>([this.surprises.root, this.firefly, this.clouds.group, ...this.beams]);
    this.movers.forEach(({ object }) => moving.add(object));
    this.smoke.forEach(({ mesh }) => moving.add(mesh));
    this.scene.traverse((o) => (o.matrixAutoUpdate = moving.has(o)));
  }

  /** Prepare les surprises pendant les temps morts, pour qu'aucune ne fasse saccader l'image. */
  private prepare() {
    const later = (task: () => void) => (hasIdle ? requestIdleCallback(task, { timeout: 4000 }) : +setTimeout(task, 400));
    const step = () => {
      if (this.frame === -1) return;
      const object = this.surprises.prepareNext();
      if (!object) return;
      this.renderer.compileAsync(object, this.camera, this.scene).then(() => {
        if (this.frame !== -1) this.idle = later(step);
      });
    };
    this.idle = later(step);
  }

  /* ---------- Commandes ---------- */

  setView(view: IslandId | null) {
    if (view === this.view) return;
    this.view = view;
    this.from = this.now;
    this.goal = this.shotFor(view);
    this.flight = this.motion ? 0 : 1;
    this.setHovered(null);
    this.schedule();
  }

  setNight(night: boolean) {
    this.wantsNight = night;
    if (!this.motion) this.night = night ? 1 : 0;
    this.schedule();
  }

  setMotion(motion: boolean) {
    this.motion = motion;
    if (!motion) {
      this.flight = 1;
      this.night = this.wantsNight ? 1 : 0;
      this.surprises.stop();
    }
    this.schedule();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (!paused) this.schedule();
  }

  /** Accroche une etiquette HTML a un point du decor. */
  bindLabel(key: string, element: HTMLElement | null) {
    if (element) this.labels.set(key, { element, shown: "" });
    else this.labels.delete(key);
    this.schedule();
  }

  /** Outils de verification, utilises seulement en developpement. */
  debug = {
    surprise: (id: string, p: number, direction: 1 | -1 = 1) => {
      this.surprises.play(id, direction);
      this.surprises.seek(p);
    },
    stats: () => ({ ...this.renderer.info.render, geometries: this.renderer.info.memory.geometries, quality: this.quality }),
    solo: (on: boolean) => (this.decor.visible = !on),
    keepQuality: () => (this.slow.frames = -1e9),
  };

  dispose() {
    cancelAnimationFrame(this.frame);
    this.frame = -1;
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener("pointerdown", this.onDown);
    this.canvas.removeEventListener("click", this.onClick);
    window.removeEventListener("pointermove", this.onMove);
    window.removeEventListener("pointerup", this.onUp);
    document.removeEventListener("visibilitychange", this.onVisibility);
    if (hasIdle) cancelIdleCallback(this.idle);
    else clearTimeout(this.idle);
    disposeTree(this.scene);
    this.surprises.dispose();
    this.glow?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  /* ---------- Decor anime ---------- */

  private addSmoke(world: THREE.Object3D) {
    const geometry = new THREE.IcosahedronGeometry(0.2, 2);
    const chimneys: THREE.Object3D[] = [];
    world.traverse((o) => o.userData.smoke && chimneys.push(o));
    for (const chimney of chimneys)
      for (let i = 0; i < 5; i++) {
        const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: "#fff1ea", transparent: true, depthWrite: false }));
        chimney.add(mesh);
        this.smoke.push({ mesh, offset: i / 5 });
      }
  }

  private addBeams(world: THREE.Object3D) {
    const sources: THREE.Object3D[] = [];
    world.traverse((o) => o.userData.beam && sources.push(o));
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uNight: shared.night },
      vertexShader: "varying float far; void main(){far=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "varying float far; uniform float uNight; void main(){gl_FragColor=vec4(vec3(1.,.82,.45)*pow(far,1.8)*.09*uNight,1.);}",
    });
    for (const source of sources) {
      const beams = new THREE.Group();
      for (const side of [0, Math.PI]) {
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 2.1, 15, 20, 1, true).translate(0, -7.8, 0).rotateZ(Math.PI / 2 - 0.05), material);
        beam.rotation.y = side;
        beams.add(beam);
      }
      source.add(beams);
      this.beams.push(beams);
    }
  }

  private animate(time: number) {
    for (const { object, motion, phase, y } of this.movers) {
      if (motion === "blades") object.rotation.z = -time * 0.55;
      else if (motion === "flag") object.rotation.y = Math.sin(time * 2.2 + phase) * 0.28;
      else if (motion === "flame") object.scale.set(1 + Math.sin(time * 9) * 0.06, 1 + Math.sin(time * 12 + 1) * 0.13, 1);
      else if (motion === "balloon") {
        object.position.y = y + Math.sin(time * 0.6 + phase) * 0.28;
        object.rotation.z = Math.sin(time * 0.45 + phase) * 0.035;
      }
    }
    for (const beams of this.beams) beams.rotation.y = time * 0.45;
    for (const { mesh, offset } of this.smoke) {
      const p = (time * 0.16 + offset) % 1;
      mesh.position.set(p * 0.75 + Math.sin(p * 5) * 0.06, p * 1.7, 0);
      mesh.scale.setScalar(0.45 + p * 1.5);
      (mesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(p * Math.PI) * lerp(0.5, 0.2, this.night);
    }
    this.clouds.group.position.x = Math.sin(time * 0.03) * 5;
  }

  private applyMood() {
    const n = this.night;
    if (n === this.mood) return;
    this.mood = n;
    shared.night.value = n;
    const blend = (target: THREE.Color, key: keyof typeof palette) => target.lerpColors(palette[key][0], palette[key][1], n);
    blend(this.hemisphere.color, "sky");
    blend(this.hemisphere.groundColor, "ground");
    this.hemisphere.intensity = lerp(1.5, 0.95, n);
    blend(this.sun.color, "sun");
    this.sun.intensity = lerp(3.5, 1.35, n);
    blend(this.rim.color, "rim");
    this.rim.intensity = 1.5;
    blend(this.fog.color, "fog");
    blend(this.clouds.material.color, "cloud");
    blend(this.clouds.material.emissive, "cloudGlow");
    this.renderer.toneMappingExposure = lerp(1.02, 1.1, n);
  }

  /* ---------- Camera ---------- */

  private shotFor(view: IslandId | null): Shot {
    const aspect = this.width / this.height;
    if (!view) {
      // Sur un ecran etroit, on elargit le champ puis on laisse glisser le doigt.
      const wanted = (Math.tan(degToRad(hubView.fov / 2)) * 1.6) / aspect;
      const fov = clamp(radToDeg(Math.atan(wanted)) * 2, hubView.fov, 54);
      return { eye: new THREE.Vector3(...hubView.eye), target: new THREE.Vector3(...hubView.target), fov, shiftX: 0, shiftY: aspect < 1 ? 0.12 : 0 };
    }
    const { position, view: v } = places[view];
    const wide = this.width >= 960;
    const target = new THREE.Vector3(...position).add(new THREE.Vector3(...v.lookAt));
    const reach = wide ? Math.max(1, 1.5 / aspect) : clamp(1.05 / aspect, 1, 1.75);
    const eye = new THREE.Vector3(...v.from).normalize().multiplyScalar(v.distance * reach).add(target);
    const bottomPanel = !wide || view === "profil" || view === "secret";
    return { eye, target, fov: 37, shiftX: bottomPanel ? 0 : 0.17, shiftY: bottomPanel ? (wide ? 0.1 : 0.24) : 0 };
  }

  private updateCamera(delta: number) {
    if (this.flight < 1) {
      this.flight = Math.min(1, this.flight + delta / FLIGHT_SECONDS);
      const t = ease(this.flight);
      const { from, goal } = this;
      const eye = from.eye.clone().lerp(goal.eye, t);
      eye.y += Math.sin(t * Math.PI) * Math.min(5, from.eye.distanceTo(goal.eye) * 0.16);
      this.now = {
        eye,
        target: from.target.clone().lerp(goal.target, t),
        fov: lerp(from.fov, goal.fov, t),
        shiftX: lerp(from.shiftX, goal.shiftX, t),
        shiftY: lerp(from.shiftY, goal.shiftY, t),
      };
    } else this.now = this.goal;
    const { eye, target } = this.now;

    this.panGoal = this.view ? 0 : clamp(this.panGoal, -this.panLimit(), this.panLimit());
    this.pan = this.motion ? lerp(this.pan, this.panGoal, 1 - Math.exp(-delta * 9)) : this.panGoal;
    const follow = this.motion ? 1 - Math.exp(-delta * 2.5) : 0;
    this.sway.lerp(this.compact || !this.motion ? this.origin : this.pointer, follow);
    // Tres leger : si le decor bougeait trop, la souris semblerait plus rapide qu'elle ne l'est.
    const reach = eye.distanceTo(target) * 0.007;
    this.camera.position.copy(eye).add(this.probe.set(this.pan + this.sway.x * reach, this.sway.y * reach * 0.6, 0));
    this.camera.lookAt(this.probe.copy(target).setX(target.x + this.pan));
    this.camera.fov = this.now.fov;
    this.camera.setViewOffset(this.width, this.height, this.now.shiftX * this.width, this.now.shiftY * this.height, this.width, this.height);
    this.camera.updateMatrixWorld();
  }

  private panLimit() {
    const half = Math.tan(degToRad(this.now.fov / 2)) * (this.width / this.height) * 42;
    return Math.max(0, 20.5 - half);
  }

  /* ---------- Souris et doigt ---------- */

  private pick(): IslandId | null {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const { ray } = this.raycaster;
    let found: IslandId | null = null;
    let nearest = Infinity;
    for (const { id, sphere } of this.targets) {
      if (!ray.intersectSphere(sphere, this.probe)) continue;
      const distance = ray.origin.distanceTo(this.probe);
      if (distance < nearest) [nearest, found] = [distance, id];
    }
    this.fireflyDepth = lerp(this.fireflyDepth, found ? nearest + 1.5 : this.now.eye.distanceTo(this.now.target), 0.12);
    return found;
  }

  private setHovered(id: IslandId | null) {
    if (id === this.hovered) return;
    this.hovered = id;
    this.options.onHover(id);
  }

  private onMove = (event: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((event.clientY - rect.top) / rect.height) * 2);
    if (this.drag) {
      const dx = event.clientX - this.drag.x;
      if (Math.abs(dx) > 6) this.drag.moved = true;
      this.panGoal = this.drag.pan - (dx / this.width) * 26;
    }
    if (!this.motion) this.schedule();
  };
  private onDown = (event: PointerEvent) => {
    this.onMove(event);
    this.drag = { x: event.clientX, pan: this.panGoal, moved: false };
  };
  private onUp = () => {
    // Le clic arrive juste apres : il doit encore savoir si le doigt a glisse.
    const { drag } = this;
    setTimeout(() => {
      if (this.drag === drag) this.drag = null;
    });
  };
  private onClick = () => {
    if (this.view || this.drag?.moved) return;
    const id = this.pick();
    if (id) this.options.onSelect(id);
  };
  private onVisibility = () => {
    if (!document.hidden) this.schedule();
  };

  /* ---------- Affichage ---------- */

  private resize() {
    const parent = this.canvas.parentElement!;
    this.width = Math.max(1, parent.clientWidth);
    this.height = Math.max(1, parent.clientHeight);
    this.goal = this.shotFor(this.view);
    this.applyQuality();
    this.schedule();
  }

  /** 3 : tous les effets. 2 : effets en resolution reduite. 1 : rendu direct. 0 : direct et reduit. */
  private applyQuality() {
    const ratio = Math.min(window.devicePixelRatio || 1, [0.85, 1.5, 1.1, 1.75][this.quality]);
    this.camera.aspect = this.width / this.height;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(this.width, this.height, false);
    shared.height.value = this.height * ratio;
    if (this.quality < 2) {
      this.glow?.dispose();
      this.glow = null;
      return;
    }
    this.glow ??= new Glow(this.renderer, 4);
    this.glow.setSize(Math.round(this.width * ratio), Math.round(this.height * ratio));
  }

  /** Allege le rendu si la machine peine, et revient en arriere si cela n'apporte rien. */
  private watchSpeed(milliseconds: number) {
    if (milliseconds > 400) return;
    this.slow.frames++;
    if (this.slow.frames <= 30) return; // mise en route
    this.slow.total += milliseconds;
    if (this.slow.frames < 110) return;
    const average = this.slow.total / 80;
    const { before } = this.slow;
    this.slow = { frames: 0, total: 0, before: Infinity };
    if (average > before * 0.92) {
      // Meme vitesse en plus leger : l'ecran est limite (economie d'energie), pas la carte graphique.
      this.quality++;
      this.slow.frames = -Infinity;
    } else if (average > 22 && this.quality > 0) {
      this.quality--;
      this.slow.before = average;
    } else return;
    this.applyQuality();
  }

  private updateLabels() {
    const { width, height } = this;
    this.labels.forEach((label, key) => {
      const anchor = this.anchors.get(key);
      if (!anchor) return;
      const p = this.probe.copy(anchor).project(this.camera);
      const x = ((p.x + 1) / 2) * width;
      const y = ((1 - p.y) / 2) * height;
      const visible = p.z < 1 && x > -80 && x < width + 80 && y > -60 && y < height + 60;
      const shown = visible ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)` : "";
      if (shown === label.shown) return;
      label.shown = shown;
      label.element.style.visibility = visible ? "visible" : "hidden";
      if (visible) label.element.style.transform = shown;
    });
  }

  private schedule() {
    if (this.frame === 0) this.frame = requestAnimationFrame(this.render);
  }

  private render = (stamp: number) => {
    if (this.frame === -1) return;
    this.frame = 0;
    const elapsed = this.last ? stamp - this.last : 16;
    this.last = stamp;
    const delta = Math.min(0.1, Math.max(0, elapsed) / 1000);
    if (this.motion) {
      this.time += delta;
      const goal = this.wantsNight ? 1 : 0;
      this.night = goal > this.night ? Math.min(goal, this.night + delta / FADE_SECONDS) : Math.max(goal, this.night - delta / FADE_SECONDS);
    }
    shared.time.value = this.time;

    this.updateCamera(delta);
    this.applyMood();
    this.animate(this.time);
    const over = this.pick();
    if (!this.view && !this.compact) this.setHovered(over);
    this.raycaster.ray.at(this.fireflyDepth, this.probe);
    this.firefly.position.lerp(this.probe, this.motion ? 1 - Math.exp(-delta * 8) : 1);
    this.firefly.intensity = lerp(2, 15, this.night);
    if (this.motion) this.surprises.update(delta, this.time, this.camera, this.now.eye.distanceTo(this.now.target), this.night > 0.5);

    if (this.glow) {
      this.glow.strength = lerp(0.084, 0.16, this.night);
      this.glow.render(this.scene, this.camera, lerp(0.95, 0.9, this.night));
    } else this.renderer.render(this.scene, this.camera);
    this.updateLabels();
    this.watchSpeed(elapsed);
    if (this.motion && !this.paused && !document.hidden) this.schedule();
  };
}
