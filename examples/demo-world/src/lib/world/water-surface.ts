import { AdditiveBlending, Color, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from "three";
import type { WaterVolume } from "./water";

/**
 * The look of the water in `water.json`: a moving, see-through surface (clear
 * when looking down into it, mirror-like at a low angle) and light ripples on
 * the bottom. No textures and no second picture of the scene: it stays light.
 */

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
`;

const VERTEX = /* glsl */ `
  varying vec3 vWorld;
  varying vec2 vLocal;
  void main() {
    vLocal = position.xy;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const SURFACE = /* glsl */ `
  uniform float time;
  uniform vec2 halfSize;
  uniform vec3 shallow;
  uniform vec3 deep;
  uniform vec3 sky;
  varying vec3 vWorld;
  varying vec2 vLocal;
  ${NOISE}
  float waves(vec2 p) {
    return noise(p * 1.3 + vec2(time * 0.35, time * 0.22)) + 0.5 * noise(p * 3.1 - vec2(time * 0.5, -time * 0.3))
      + 0.25 * noise(p * 7.3 + vec2(-time * 0.7, time * 0.8));
  }
  void main() {
    vec2 p = vWorld.xz;
    float e = 0.06, h = waves(p);
    vec3 n = normalize(vec3((h - waves(p + vec2(e, 0.0))) * 1.6, 1.0, (h - waves(p + vec2(0.0, e))) * 1.6));
    vec3 v = normalize(cameraPosition - vWorld);
    float facing = abs(dot(n, v));
    float mirror = pow(1.0 - facing, 3.0);
    // Two lamps far away: enough for glints that travel with the waves.
    vec3 r = reflect(-v, n);
    float glint = pow(max(dot(r, normalize(vec3(0.4, 0.75, 0.5))), 0.0), 90.0)
      + 0.6 * pow(max(dot(r, normalize(vec3(-0.6, 0.6, -0.5))), 0.0), 60.0);
    vec2 toEdge = halfSize - abs(vLocal);
    float edge = min(toEdge.x, toEdge.y);
    float foam = smoothstep(0.16, 0.0, edge + (h - 0.85) * 0.12) * 0.55;
    vec3 color = mix(mix(shallow, deep, 0.35 + 0.3 * h), sky, mirror * 0.7);
    color += vec3(0.75, 0.95, 1.0) * (glint + foam + 0.16 * smoothstep(1.15, 1.45, h));
    float alpha = clamp(0.24 + mirror * 0.6 + glint + foam, 0.0, 0.94);
    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const RIPPLES = /* glsl */ `
  uniform float time;
  varying vec3 vWorld;
  ${NOISE}
  void main() {
    vec2 p = vWorld.xz * 1.5;
    vec2 q = p + 0.7 * vec2(noise(p + time * 0.4), noise(p + 9.0 - time * 0.35));
    float line = 1.0 - abs(2.0 * noise(q * 1.4 + time * 0.12) - 1.0);
    float light = pow(line, 14.0) * 0.11;
    gl_FragColor = vec4(vec3(0.45, 0.85, 1.0) * light, 1.0);
    #include <colorspace_fragment>
  }
`;

export class WaterSurface {
  readonly object = new Group();
  private time = { value: 0 };

  constructor(volumes: readonly WaterVolume[]) {
    this.object.name = "water-surface";
    for (const v of volumes) {
      const at = (y: number, material: ShaderMaterial, order: number) => {
        const mesh = new Mesh(new PlaneGeometry(v.half.x * 2, v.half.z * 2), material);
        mesh.rotation.set(-Math.PI / 2, 0, v.yaw);
        mesh.position.set(v.center.x, y, v.center.z);
        mesh.renderOrder = order;
        this.object.add(mesh);
      };
      at(v.center.y - v.half.y + 0.03, new ShaderMaterial({
        vertexShader: VERTEX, fragmentShader: RIPPLES, uniforms: { time: this.time },
        transparent: true, depthWrite: false, blending: AdditiveBlending,
      }), 1);
      at(v.surfaceY, new ShaderMaterial({
        vertexShader: VERTEX, fragmentShader: SURFACE, side: DoubleSide, transparent: true, depthWrite: false,
        uniforms: {
          time: this.time,
          halfSize: { value: new Vector2(v.half.x, v.half.z) },
          shallow: { value: new Color("#4fd6e6") },
          deep: { value: new Color("#0f6f9c") },
          sky: { value: new Color("#8fb4d8") },
        },
      }), 2);
    }
  }

  update(dt: number): void {
    this.time.value += dt;
  }

  dispose(): void {
    this.object.removeFromParent();
    for (const mesh of this.object.children as Mesh<PlaneGeometry, ShaderMaterial>[]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
