/**
 * Photographie du decor, halo lumineux compris.
 *
 * Le decor fixe est dessine une fois, le halo est calcule sur des images de plus
 * en plus petites, puis le tout est range dans une image finie (`image`) avec sa
 * profondeur (`depth`). Tant que la camera ne bouge pas, il suffit de reafficher
 * cette image : voir `Screen` plus bas.
 */
import * as THREE from "three";
import { shared } from "./atmosphere";

const LEVELS = 5;
const vertexShader = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";

const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, options: THREE.ShaderMaterialParameters = {}) =>
  new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...options });

export class Photo {
  readonly image = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  private readonly scene: THREE.WebGLRenderTarget;
  private readonly levels: THREE.WebGLRenderTarget[];
  private readonly quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private readonly camera = new THREE.OrthographicCamera();
  private readonly source = { value: null as THREE.Texture | null };
  private readonly texel = { value: new THREE.Vector2() };

  /** Garde uniquement ce qui est assez lumineux. */
  private readonly bright = pass(
    `varying vec2 vUv; uniform sampler2D uSource; uniform float uThreshold;
    void main(){
      vec3 c = min(texture2D(uSource, vUv).rgb, vec3(12.));
      gl_FragColor = vec4(c * smoothstep(uThreshold, uThreshold + .05, dot(c, vec3(.2126, .7152, .0722))), 1.);
    }`,
    { uSource: this.source, uThreshold: { value: 0.9 } },
  );
  private readonly shrink = pass(
    `varying vec2 vUv; uniform sampler2D uSource; uniform vec2 uTexel;
    void main(){
      vec3 c = texture2D(uSource, vUv).rgb * 4.;
      c += texture2D(uSource, vUv + uTexel).rgb + texture2D(uSource, vUv - uTexel).rgb;
      c += texture2D(uSource, vUv + vec2(uTexel.x, -uTexel.y)).rgb + texture2D(uSource, vUv + vec2(-uTexel.x, uTexel.y)).rgb;
      gl_FragColor = vec4(c / 8., 1.);
    }`,
    { uSource: this.source, uTexel: this.texel },
  );
  private readonly grow = pass(
    `varying vec2 vUv; uniform sampler2D uSource; uniform vec2 uTexel;
    void main(){
      vec2 a = uTexel, b = uTexel * 2.;
      vec3 c = texture2D(uSource, vUv + vec2(-b.x, 0.)).rgb + texture2D(uSource, vUv + vec2(b.x, 0.)).rgb;
      c += texture2D(uSource, vUv + vec2(0., b.y)).rgb + texture2D(uSource, vUv + vec2(0., -b.y)).rgb;
      c += 2. * (texture2D(uSource, vUv + a).rgb + texture2D(uSource, vUv - a).rgb);
      c += 2. * (texture2D(uSource, vUv + vec2(a.x, -a.y)).rgb + texture2D(uSource, vUv + vec2(-a.x, a.y)).rgb);
      gl_FragColor = vec4(c / 12., 1.);
    }`,
    { uSource: this.source, uTexel: this.texel },
    { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true },
  );
  private readonly compose = pass(
    `varying vec2 vUv; uniform sampler2D uSource; uniform sampler2D uGlow; uniform float uStrength;
    #include <tonemapping_pars_fragment>
    void main(){
      vec3 c = texture2D(uSource, vUv).rgb + texture2D(uGlow, vUv).rgb * uStrength;
      gl_FragColor = sRGBTransferOETF(vec4(ACESFilmicToneMapping(c), 1.));
    }`,
    { uSource: this.source, uGlow: { value: null }, uStrength: { value: 0 } },
  );

  constructor(private readonly renderer: THREE.WebGLRenderer, samples: number) {
    this.quad.frustumCulled = false;
    this.scene = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
    this.levels = Array.from({ length: LEVELS }, () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }));
    this.compose.uniforms.uGlow.value = this.levels[0].texture;
  }

  get depth() {
    return this.scene.depthTexture!;
  }

  setSize(width: number, height: number) {
    this.scene.setSize(width, height);
    this.image.setSize(width, height);
    this.levels.forEach((level, i) => level.setSize(Math.max(1, width >> (i + 1)), Math.max(1, height >> (i + 1))));
  }

  private draw(material: THREE.ShaderMaterial, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget) {
    this.source.value = from.texture;
    this.texel.value.set(1 / from.width, 1 / from.height);
    this.quad.material = material;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.quad, this.camera);
  }

  /** `night` va de 0 a 1 et regle la force du halo. */
  take(scene: THREE.Scene, camera: THREE.Camera, night: number) {
    const { renderer, levels } = this;
    shared.height.value = this.scene.height;
    renderer.setRenderTarget(this.scene);
    renderer.render(scene, camera);

    renderer.autoClear = false;
    this.bright.uniforms.uThreshold.value = 0.95 - 0.05 * night;
    this.draw(this.bright, this.scene, levels[0]);
    for (let i = 1; i < LEVELS; i++) this.draw(this.shrink, levels[i - 1], levels[i]);
    for (let i = LEVELS - 1; i > 0; i--) this.draw(this.grow, levels[i], levels[i - 1]);
    this.compose.uniforms.uStrength.value = 0.084 + 0.076 * night;
    this.draw(this.compose, this.scene, this.image);
    renderer.autoClear = true;
    renderer.setRenderTarget(null);
  }

  dispose() {
    [this.scene, this.image, ...this.levels].forEach((t) => t.dispose());
    [this.bright, this.shrink, this.grow, this.compose].forEach((m) => m.dispose());
    this.quad.geometry.dispose();
  }
}

/**
 * Affiche une photo a l'ecran, avec sa profondeur : les objets animes dessines
 * ensuite passent correctement devant ou derriere le decor. La lumiere de la
 * luciole et les reflets de l'aurore sont ajoutes ici, pour presque rien.
 */
export class Screen {
  readonly light = new THREE.Vector3();
  private readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly camera = new THREE.OrthographicCamera();
  private readonly uniforms = {
    uImage: { value: null as THREE.Texture | null },
    uDepth: { value: null as THREE.Texture | null },
    uUnproject: { value: new THREE.Matrix4() },
    uEye: { value: new THREE.Vector3() },
    uLight: { value: this.light },
    uNight: shared.night,
    uTime: shared.time,
  };

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    const material = pass(
      `varying vec2 vUv; uniform sampler2D uImage; uniform sampler2D uDepth; uniform mat4 uUnproject;
      uniform vec3 uEye; uniform vec3 uLight; uniform float uNight; uniform float uTime;
      void main(){
        vec3 c = texture2D(uImage, vUv).rgb;
        float z = texture2D(uDepth, vUv).r;
        gl_FragDepth = z;
        vec4 p = uUnproject * vec4(vec3(vUv, z) * 2. - 1., 1.);
        vec3 world = p.xyz / p.w;
        if (z > .99999) {
          vec3 d = normalize(world - uEye);
          float x = d.x / -d.z;
          c *= 1. + uNight * .2 * smoothstep(-.16, .02, d.y) * sin(x * 11. + uTime * .6) * sin(x * 24. - uTime * .9);
        } else {
          float near = max(0., 1. - distance(world, uLight) / 6.5);
          c = sqrt(c * c * (1. + vec3(1.9, 1.25, .5) * near * near * mix(.12, 1., uNight)));
        }
        gl_FragColor = vec4(c, 1.);
      }`,
      this.uniforms,
      { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, toneMapped: false },
    );
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    this.quad.frustumCulled = false;
  }

  show(photo: Photo, camera: THREE.PerspectiveCamera) {
    this.uniforms.uImage.value = photo.image.texture;
    this.uniforms.uDepth.value = photo.depth;
    this.uniforms.uUnproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    this.uniforms.uEye.value.copy(camera.position);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quad, this.camera);
  }

  dispose() {
    this.quad.geometry.dispose();
    this.quad.material.dispose();
  }
}
