/** Materiaux partages, ciel, nuages, halos et lucioles. Tout reagit a `night` (0 = jour, 1 = nuit). */
import * as THREE from "three";
import { GLOW_RANGE, LAMP_RANGE, ball, pick, range, type Halo } from "./kit";

/** Calque des objets animes, redessines a chaque image. Le reste est photographie. */
export const MOVING = 1;

export const shared = {
  night: { value: 0 },
  time: { value: 0 },
  /** Hauteur de l'image en pixels, pour dimensionner les halos. */
  height: { value: 900 },
};

/** Materiau unique du decor : couleur, lueur propre et lumiere des lampes par sommet. */
export const createWorldMaterial = (side: THREE.Side = THREE.FrontSide) => {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = shared.night;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aGlow;\nattribute vec3 aLamp;\nvarying float vGlow;\nvarying vec3 vLamp;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvGlow = aGlow * ${GLOW_RANGE.toFixed(1)};\nvLamp = aLamp * ${LAMP_RANGE.toFixed(1)};`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uNight;\nvarying float vGlow;\nvarying vec3 vLamp;")
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * (vGlow * mix(0.32, 1.05, uNight) + vLamp * 0.62 * uNight);",
      );
  };
  return material;
};

export const createWaterMaterials = () => {
  const water = new THREE.MeshStandardMaterial({
    color: "#69cfe4", roughness: 0.14, metalness: 0.1, emissive: "#2ba6cf", emissiveIntensity: 0.2, flatShading: true,
  });
  const foam = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: { uTime: shared.time, uNight: shared.night },
    vertexShader: "varying vec2 vUv;\nvoid main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 vUv; uniform float uTime; uniform float uNight;
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        float streak=noise(vec2(vUv.x*9.,vUv.y*5.+uTime*1.9))*.6+noise(vec2(vUv.x*21.,vUv.y*11.+uTime*2.7))*.4;
        vec3 day=mix(vec3(.30,.68,.82),vec3(.95,.99,1.),smoothstep(.35,.75,streak));
        vec3 color=mix(day,day*vec3(.55,.75,.95),uNight);
        gl_FragColor=vec4(color,.88*smoothstep(0.,.22,vUv.y));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return { water, foam };
};

export const createSky = () => {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { n: shared.night, uTime: shared.time },
    vertexShader: "varying vec3 p;\nvoid main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 p; uniform float n; uniform float uTime;
      float hash(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5453);}
      float noise(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        vec3 d=normalize(p); float y=d.y+.27;
        // Coucher de soleil
        vec3 a=mix(vec3(1.,.66,.45),vec3(1.,.50,.45),smoothstep(-.12,.05,y));
        a=mix(a,vec3(.66,.33,.60),smoothstep(.03,.2,y));
        a=mix(a,vec3(.27,.21,.55),smoothstep(.15,.42,y));
        float s=max(0.,dot(d,normalize(vec3(-.2,-.125,-1.))));
        a+=vec3(1.,.62,.3)*pow(s,30.)*.4+vec3(1.,.9,.65)*smoothstep(.9982,.9988,s)*1.2;
        // Nuit et aurore boreale
        vec3 b=mix(vec3(.19,.19,.40),vec3(.13,.12,.34),smoothstep(-.1,.16,y));
        b=mix(b,vec3(.05,.05,.19),smoothstep(.12,.42,y));
        float x=atan(d.x,-d.z), t=uTime*.05;
        float w=noise(vec2(x*5.+t,2.+t*.4))*.09+noise(vec2(x*13.-t*2.,5.))*.03;
        float r=smoothstep(.13+w,.17+w,y)*smoothstep(.40+w,.17+w,y);
        float st=.55+.45*noise(vec2(x*46.+t*6.,1.+t*3.));
        b+=mix(vec3(.12,.75,.6),vec3(.55,.3,.85),smoothstep(.16,.36,y))*r*st*.42*smoothstep(.95,.2,abs(x-.1));
        float m=max(0.,dot(d,normalize(vec3(-.2,-.105,-1.))));
        b+=vec3(.45,.5,.8)*pow(m,70.)*.45;
        b=mix(b,vec3(1.,.97,.86)*(1.-.14*noise(d.xy*55.)),smoothstep(.9986,.9990,m));
        vec2 g=vec2(x*95.,d.y*95.); float star=hash(floor(g));
        float twinkle=.6+.4*sin(uTime*(1.+star*2.)+star*90.);
        b+=vec3(.9,.94,1.)*step(.975,star)*smoothstep(.32,.0,length(fract(g)-.5))*twinkle*smoothstep(.0,.12,y)*(1.-smoothstep(.995,.997,m));
        gl_FragColor=vec4(pow(mix(a,b,n),vec3(2.2))*mix(1.15,1.,n),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 32), material);
  sky.frustumCulled = false;
  sky.renderOrder = 10; // dessine en dernier : seuls les pixels encore visibles sont calcules
  return sky;
};

/** Mer de nuages, en un seul objet instancie. */
export const createClouds = (light: boolean) => {
  const material = new THREE.MeshLambertMaterial({ color: "#ffd3c8", emissive: "#e0688a", emissiveIntensity: 0.24 });
  const puffs: THREE.Matrix4[] = [];
  const cloud = (x: number, y: number, z: number, s: number) => {
    const count = light ? 8 : 13;
    for (let i = 0; i < count; i++) {
      const a = (i / (count - 1) - 0.5) * 2;
      const k = s * (1.05 - Math.abs(a) * 0.6) * range(0.75, 1.1) * (light ? 1.2 : 1);
      puffs.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x + a * 2.9 * s, y + k * 0.32 * range(0.6, 1.3), z + range(-0.5, 0.5) * s),
          new THREE.Quaternion(),
          new THREE.Vector3(k * 1.05, k * 0.72, k),
        ),
      );
    }
  };
  for (let i = 0; i < 95; i++) {
    const z = range(-85, 3);
    const width = 32 + Math.abs(z) * 0.95;
    cloud(range(-width, width), -14.5 - range(0, 2), z, range(1.8, 3.8));
  }
  ([[-17, -3.8, -6, 0.9], [-31, 8, -40, 2], [33, 12, -48, 2], [-13, 15, -56, 1.5]] as const).forEach(([x, y, z, s]) => cloud(x, y, z, s));
  // Du plus proche au plus lointain, pour ne pas peindre ce qui sera cache,
  // et avec des spheres plus simples au loin.
  const depth = (m: THREE.Matrix4) => m.elements[14];
  puffs.sort((a, b) => depth(b) - depth(a));
  const group = new THREE.Group();
  const layer = (from: number, to: number, detail: number) => {
    const part = puffs.filter((m) => depth(m) <= from && depth(m) > to);
    const mesh = new THREE.InstancedMesh(ball(1, detail), material, part.length);
    part.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    group.add(mesh);
  };
  layer(Infinity, -14, light ? 2 : 3);
  layer(-14, -40, 2);
  layer(-40, -Infinity, 1);
  return { group, material };
};

const pointShader = (moving: boolean) => ({
  vertexShader: `attribute float aSize; attribute float aStrength; attribute vec3 aColor;
    uniform float uTime; uniform float uNight; uniform float uHeight; varying vec4 vTint;
    void main(){
      vec3 p=position; float power=aStrength*mix(.2,.42,uNight);
      ${moving ? `float k=aStrength*40.; p+=vec3(sin(uTime*.35+k)*1.1,sin(uTime*.5+k*1.7)*.7,cos(uTime*.3+k*.6)*1.1);
      power*=.55+.45*sin(uTime*2.+k*3.);` : ""}
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=min(aSize*projectionMatrix[1][1]*uHeight*.5/-mv.z,900.);
      vTint=vec4(aColor,power);
    }`,
  fragmentShader: `varying vec4 vTint;
    void main(){
      float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard;
      float g=pow(1.-d,2.6)+.55*smoothstep(.16,.0,d);
      gl_FragColor=vec4(vTint.rgb*g*vTint.a,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

const createPoints = (halos: Halo[], moving: boolean) => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(halos.flatMap((h) => h.position.toArray()), 3));
  geometry.setAttribute("aColor", new THREE.Float32BufferAttribute(halos.flatMap((h) => h.color.toArray()), 3));
  geometry.setAttribute("aSize", new THREE.Float32BufferAttribute(halos.map((h) => h.size), 1));
  geometry.setAttribute("aStrength", new THREE.Float32BufferAttribute(halos.map((h) => h.strength), 1));
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      ...pointShader(moving),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: shared.time, uNight: shared.night, uHeight: shared.height },
    }),
  );
  points.frustumCulled = false;
  return points;
};

export const createHalos = (halos: Halo[]) => createPoints(halos, false);

export const createFireflies = (count: number) =>
  createPoints(
    Array.from({ length: count }, () => ({
      position: new THREE.Vector3(range(-19, 19), range(-1.5, 8), range(-12, 9)),
      size: range(0.25, 0.55),
      color: new THREE.Color(pick(["#ffd766", "#ffe9a3"])),
      strength: range(1.2, 2.2),
    })),
    true,
  );
