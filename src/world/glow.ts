/**
 * Halo lumineux autour des zones tres claires.
 *
 * Remplace la chaine d'effets standard de three.js : la scene est dessinee une
 * fois, le halo est calcule sur des images de plus en plus petites, puis tout est
 * assemble en une seule passe a l'ecran.
 */
import * as THREE from "three";

const LEVELS = 5;
const vertexShader = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";

const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, options: THREE.ShaderMaterialParameters = {}) =>
  new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...options });

export class Glow {
  strength = 0.2;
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
    void main(){
      gl_FragColor = vec4(texture2D(uSource, vUv).rgb + texture2D(uGlow, vUv).rgb * uStrength, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    { uSource: this.source, uGlow: { value: null }, uStrength: { value: 0 } },
  );

  constructor(private readonly renderer: THREE.WebGLRenderer, samples: number) {
    this.quad.frustumCulled = false;
    this.scene = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples });
    this.levels = Array.from({ length: LEVELS }, () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }));
    this.compose.uniforms.uGlow.value = this.levels[0].texture;
  }

  setSize(width: number, height: number) {
    this.scene.setSize(width, height);
    this.levels.forEach((level, i) => level.setSize(Math.max(1, width >> (i + 1)), Math.max(1, height >> (i + 1))));
  }

  private draw(material: THREE.ShaderMaterial, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget | null) {
    this.source.value = from.texture;
    this.texel.value.set(1 / from.width, 1 / from.height);
    this.quad.material = material;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.quad, this.camera);
  }

  render(scene: THREE.Scene, camera: THREE.Camera, threshold: number) {
    const { renderer, levels } = this;
    renderer.setRenderTarget(this.scene);
    renderer.render(scene, camera);

    renderer.autoClear = false;
    this.bright.uniforms.uThreshold.value = threshold;
    this.draw(this.bright, this.scene, levels[0]);
    for (let i = 1; i < LEVELS; i++) this.draw(this.shrink, levels[i - 1], levels[i]);
    for (let i = LEVELS - 1; i > 0; i--) this.draw(this.grow, levels[i], levels[i - 1]);
    this.compose.uniforms.uStrength.value = this.strength;
    this.draw(this.compose, this.scene, null);
    renderer.autoClear = true;
  }

  dispose() {
    [this.scene, ...this.levels].forEach((t) => t.dispose());
    [this.bright, this.shrink, this.grow, this.compose].forEach((m) => m.dispose());
    this.quad.geometry.dispose();
  }
}
