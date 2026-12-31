import { AdditiveBlending, BackSide, Color, FrontSide, ShaderMaterial, Vector3 } from 'three'
import type { Side, Texture } from 'three'

/**
 * The light of the city, in one place. There are no three.js lights: a moon, the glow that comes
 * up from the streets, and eight coloured pools under the landmarks are worked out per pixel,
 * so six thousand buildings cost the same as one.
 */
export const LAMPS = 9

export const shared = {
  uTime: { value: 0 },
  uCam: { value: new Vector3() },
  /** How far from the centre of the name the power has come back on. */
  uPower: { value: 0 },
  /** Where on the ground the pointer is. Windows come on there. */
  uHand: { value: new Vector3(0, 0, 0) },
  uFog: { value: 0.0034 },
  uLamp: { value: Array.from({ length: LAMPS }, () => new Vector3(0, 0, 9999)) },
  uLampColour: { value: Array.from({ length: LAMPS }, () => new Color(0, 0, 0)) },
}

export const COMMON = /* glsl */ `
  uniform float uTime, uPower, uFog;
  uniform vec3 uCam, uHand;
  uniform vec3 uLamp[${LAMPS}];
  uniform vec3 uLampColour[${LAMPS}];
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  /* Night over a big town: black overhead, a band of its own light at the horizon. */
  vec3 sky(vec3 dir) {
    float h = max(dir.y, 0.0);
    vec3 c = mix(vec3(0.010, 0.020, 0.052), vec3(0.0012, 0.0022, 0.0075), pow(min(1.0, h * 2.1), 0.55));
    c += vec3(0.115, 0.050, 0.020) * exp(-h * 13.0) * min(1.0, uPower / 260.0);
    return c;
  }
  /* The grid comes back block by block, and some blocks take two tries. */
  float powered(vec2 at) {
    vec2 block = floor(at / 14.0);
    float r = hash(block + 5.0);
    float edge = uPower - length(block * 14.0 + 7.0) - r * 26.0;
    if (edge < 0.0) return 0.0;
    if (edge < 9.0 && r > 0.35) return step(0.45, fract(edge * (0.35 + r * 0.3)));
    return 1.0;
  }
  float touched(vec2 at) {
    vec2 d = at - uHand.xy;
    return uHand.z * exp(-dot(d, d) / 190.0);
  }
  vec3 pools(vec3 at) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < ${LAMPS}; i++) {
      vec2 d = at.xz - uLamp[i].xz;
      float k = dot(d, d) + at.y * at.y * 0.35;
      sum += uLampColour[i] * exp(-k / uLamp[i].y);
    }
    return sum;
  }
  vec3 mist(vec3 c, vec3 to) {
    float d = length(to);
    float f = 1.0 - exp(-pow(d * uFog, 1.7));
    vec3 dir = to / d;
    return mix(c, sky(vec3(dir.x, 0.03 + abs(dir.y) * 0.5, dir.z)), f);
  }
`

type Look = {
  /** Light the surface gives off by itself, and how much of it. Above 1 it blooms. */
  glow?: string
  power?: number
  /** A lit picture: a screen. `map` is what it shows. */
  map?: Texture
  /** Windows: share of them that are lit. */
  windows?: number
  /** Colour of the light behind the windows. */
  inside?: string
  /** Width and height of a window, in metres of this world. */
  cell?: [number, number]
  metal?: number
  side?: Side
  /** Keeps its light whether or not the power has come back. */
  always?: boolean
}

export function shade(colour: string, look: Look = {}) {
  const defines: Record<string, string> = {}
  if (look.map) defines.HAS_MAP = ''
  if (look.windows !== undefined) defines.HAS_WINDOWS = ''
  if (look.always) defines.ALWAYS = ''
  return new ShaderMaterial({
    defines,
    side: look.side ?? FrontSide,
    uniforms: {
      ...shared,
      uBase: { value: new Color(colour) },
      uGlow: { value: new Color(look.glow ?? '#000') },
      uGlowPower: { value: look.glow || look.map ? (look.power ?? 1) : 0 },
      uMap: { value: look.map ?? null },
      uLit: { value: look.windows ?? 0 },
      uInside: { value: new Color(look.inside ?? '#ffb45e') },
      uCell: { value: new Vector3(...(look.cell ?? [0.82, 1.1]), 0) },
      uMetal: { value: look.metal ?? 0.15 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld, vNormalW, vBox;
      varying vec2 vUv;
      flat varying vec3 vNormalO;
      flat varying vec2 vHome;
      flat varying float vTall;
      void main() {
        vec4 p = vec4(position, 1.0);
        vec3 n = normal;
        vec3 size = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
        vHome = modelMatrix[3].xz;
        #ifdef USE_INSTANCING
          size *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          p = instanceMatrix * p;
          n = mat3(instanceMatrix) * (normal / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)));
          vHome = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xz;
        #endif
        vec4 w = modelMatrix * p;
        vWorld = w.xyz;
        vNormalW = normalize(mat3(modelMatrix) * n);
        vNormalO = normal;
        vBox = position * size;
        vTall = size.y;
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld, vNormalW, vBox;
      varying vec2 vUv;
      flat varying vec3 vNormalO;
      flat varying vec2 vHome;
      flat varying float vTall;
      uniform vec3 uBase, uGlow, uInside, uCell;
      uniform float uGlowPower, uLit, uMetal;
      uniform sampler2D uMap;
      ${COMMON}
      void main() {
        vec3 to = vWorld - uCam;
        vec3 v = -normalize(to);
        vec3 n = normalize(vNormalW);
        if (!gl_FrontFacing) n = -n;
        float y = abs(vWorld.y);
        #ifdef ALWAYS
          float on = 1.0;
        #else
          float on = powered(vHome);
        #endif

        vec3 moon = normalize(vec3(-0.55, 0.62, 0.35));
        moon.y *= vWorld.y < 0.0 ? -1.0 : 1.0;
        float m = max(dot(n, moon), 0.0);
        vec3 light = vec3(0.022, 0.032, 0.062) + vec3(0.11, 0.15, 0.27) * m;
        // The street lights the walls from below.
        light += vec3(1.0, 0.56, 0.24) * exp(-y * 0.16) * (1.0 - abs(n.y) * 0.7) * 0.42 * on;
        light += pools(vec3(vWorld.x, y, vWorld.z));
        vec3 c = uBase * light;
        vec3 h = normalize(moon + v);
        c += vec3(0.6, 0.72, 1.0) * pow(max(dot(n, h), 0.0), 60.0) * uMetal;
        c += sky(reflect(-v, n)) * pow(1.0 - max(dot(n, v), 0.0), 3.0) * (0.5 + uMetal * 2.0);

        #ifdef HAS_WINDOWS
          if (abs(vNormalO.y) < 0.5) {
            vec2 face = abs(vNormalO.x) > abs(vNormalO.z) ? vBox.zy : vBox.xy;
            face.y += vTall * 0.5;
            vec2 at = face / uCell.xy + vec2(0.5, 0.0);
            vec2 id = floor(at), f = fract(at);
            vec2 wide = fwidth(at);
            float home = hash(vHome * 0.37 + vNormalO.xz * 3.0);
            float r = hash(id + vHome + vNormalO.xz * 17.0);
            float lit = uLit * (0.35 + 1.1 * home) + touched(vHome) * 0.75;
            // Whole floors are often lit at once: somebody forgot to go home.
            float floorOn = step(0.93, hash(vec2(id.y, home * 90.0)));
            float open = max(step(1.0 - lit, r), floorOn * step(0.25, r));
            vec2 s = smoothstep(vec2(0.16, 0.2) - wide, vec2(0.16, 0.2) + wide, f) * smoothstep(vec2(0.84, 0.86) + wide, vec2(0.84, 0.86) - wide, f);
            float pane = s.x * s.y;
            vec3 tone = mix(uInside, home > 0.72 ? vec3(0.62, 0.78, 1.0) : vec3(1.0, 0.86, 0.66), step(0.55, hash(id * 1.7 + vHome)) * 0.75);
            float strong = 0.45 + 1.7 * hash(id + 9.0 + vHome) * hash(id.yx + 2.0);
            float far = smoothstep(0.45, 1.1, max(wide.x, wide.y));
            float glass = mix(open * pane * strong, lit * 0.5, far);
            // The mirror finish between the lit ones.
            c += sky(reflect(-v, n)) * pane * (1.0 - far) * 0.6;
            c += tone * glass * on * 1.05;
          }
        #endif
        #ifdef HAS_MAP
          vec4 texel = texture2D(uMap, vUv);
          if (texel.a < 0.4) discard;
          c = c * 0.15 + texel.rgb * uGlowPower * on;
        #else
          c += uGlow * uGlowPower * on;
        #endif
        gl_FragColor = vec4(mist(c, to), 1.0);
      }`,
  })
}

/** The eight letters: glass blocks with bands of lit floors, and a roof made of lamps. */
export const letters = (height: number) =>
  new ShaderMaterial({
    uniforms: { ...shared, uHeight: { value: height } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld, vNormalW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vNormalW = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld, vNormalW;
      uniform float uHeight;
      ${COMMON}
      void main() {
        vec3 to = vWorld - uCam;
        vec3 n = normalize(vNormalW);
        float y = abs(vWorld.y);
        float on = powered(vWorld.xz);
        float hand = touched(vWorld.xz);
        vec3 c;
        if (abs(n.y) > 0.5) {
          vec2 at = vWorld.xz / 1.32;
          vec2 id = floor(at), f = abs(fract(at) - 0.5);
          float wide = max(fwidth(at.x), fwidth(at.y));
          float tile = 1.0 - smoothstep(0.40 - wide, 0.40 + wide, max(f.x, f.y));
          tile = mix(tile, 0.72, smoothstep(0.3, 0.9, wide));
          float r = hash(id);
          float wave = 0.5 + 0.5 * sin(uTime * 1.3 - vWorld.x * 0.075 + vWorld.z * 0.03);
          float level = 0.62 + 0.42 * r + 0.55 * pow(wave, 6.0) + hand * 2.6;
          level *= 1.0 - 0.75 * step(0.985, r) * step(0.5, fract(uTime * 0.7 + r * 90.0));
          vec3 lamp = mix(vec3(1.0, 0.60, 0.26), vec3(1.0, 0.84, 0.58), r) * 1.25;
          c = vec3(0.012, 0.015, 0.026) + lamp * level * (0.10 + 0.90 * tile) * on;
        } else {
          float along = abs(n.x) > abs(n.z) ? vWorld.z : vWorld.x;
          vec2 at = vec2(along / 0.95, y / 1.15);
          vec2 id = floor(at), f = fract(at);
          float wide = fwidth(at.y);
          float band = smoothstep(0.18 - wide, 0.18 + wide, f.y) * (1.0 - smoothstep(0.80 - wide, 0.80 + wide, f.y));
          float r = hash(id + 3.0);
          float open = step(0.36 - hand * 0.4, r) * (0.35 + 0.65 * hash(id + 11.0));
          c = vec3(0.010, 0.013, 0.024) + vec3(1.0, 0.56, 0.22) * band * open * on * 0.62;
          // The last floor under the roof is a solid line of light, so the shape keeps its edge.
          c += vec3(1.0, 0.66, 0.32) * smoothstep(uHeight - 0.75, uHeight - 0.6, y) * on * 1.3;
        }
        gl_FragColor = vec4(mist(c, to), 1.0);
      }`,
  })

/** Stars over the horizon, and the glow of the town under them. */
export const dome = () =>
  new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: shared,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
        gl_Position.z = gl_Position.w * 0.99999;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      ${COMMON}
      void main() {
        vec3 dir = normalize(vDir);
        vec3 c = sky(dir);
        if (dir.y > 0.02) {
          vec2 g = vec2(atan(dir.x, dir.z) * 60.0, asin(dir.y) * 60.0);
          vec2 id = floor(g);
          float r = hash(id);
          vec2 off = vec2(hash(id + 3.0), hash(id + 8.0)) * 0.7 + 0.15;
          float star = smoothstep(0.09, 0.0, length(fract(g) - off)) * step(0.9, r);
          c += star * smoothstep(0.02, 0.4, dir.y) * (0.4 + 0.9 * fract(r * 57.0)) * vec3(0.8, 0.9, 1.0);
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  })

/** The board itself: black lacquer after rain. What stands on it shows through, upside down. */
export const lacquer = (silk: Texture) =>
  new ShaderMaterial({
    transparent: true,
    uniforms: { ...shared, uSilk: { value: silk }, uMirror: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      uniform sampler2D uSilk;
      uniform float uMirror;
      ${COMMON}
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec3 to = vWorld - uCam;
        vec3 v = -normalize(to);
        float on = powered(vWorld.xz);
        vec3 c = vec3(0.0030, 0.0075, 0.0105);
        c += vec3(0.060, 0.029, 0.010) * on * (0.25 + 0.75 * noise(vWorld.xz * 0.07)) * 0.42;
        c += vec3(1.0, 0.62, 0.3) * touched(vWorld.xz) * 0.035;
        c += pools(vec3(vWorld.x, 0.0, vWorld.z)) * 0.20;
        float silk = texture2D(uSilk, vec2(vWorld.x, -vWorld.z) / 96.0).r;
        c += vec3(0.30, 0.34, 0.36) * silk * (0.10 + 0.5 * on * 0.5);
        float wet = smoothstep(0.35, 0.7, noise(vWorld.xz * 0.045) * 0.6 + noise(vWorld.xz * 0.21) * 0.4);
        float grazing = pow(1.0 - max(v.y, 0.0), 2.6);
        float mirror = uMirror * clamp(0.10 + grazing * 0.85, 0.0, 0.88) * (0.35 + 0.65 * wet);
        gl_FragColor = vec4(mist(c, to), 1.0 - mirror * exp(-length(to) * uFog * 0.7));
      }`,
  })

/** Copper. Each trace carries its distance along itself, so a pulse can run down it. */
export const copper = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: shared,
    vertexShader: /* glsl */ `
      attribute vec4 aRun; // along, length, seed, across
      attribute vec3 aTint;
      varying vec4 vRun;
      varying vec3 vWorld, vTint;
      void main() {
        vRun = aRun;
        vTint = aTint;
        vWorld = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec4 vRun;
      varying vec3 vWorld, vTint;
      ${COMMON}
      void main() {
        vec3 to = vWorld - uCam;
        float on = powered(vWorld.xz);
        float speed = 16.0 + vRun.z * 34.0;
        float gap = 46.0 + vRun.z * 90.0;
        float k = fract((vRun.x - uTime * speed) / gap + vRun.z * 7.0);
        float pulse = pow(k, 14.0) * on;
        float body = 1.0 - smoothstep(0.55, 1.0, abs(vRun.w));
        vec3 metal = vec3(0.22, 0.115, 0.05);
        vec3 c = metal * (0.12 + 0.85 * on) + vTint * pulse * 4.2;
        gl_FragColor = vec4(mist(c, to), body);
      }`,
  })

/** A searchlight, or the light a sign throws into wet air. */
export const beam = (colour: string, power: number) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: 2,
    uniforms: { ...shared, uTint: { value: new Color(colour) }, uStrong: { value: power } },
    vertexShader: /* glsl */ `
      varying float vAlong;
      varying vec3 vN, vWorld;
      void main() {
        vAlong = uv.y;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying float vAlong;
      varying vec3 vN, vWorld;
      uniform vec3 uTint;
      uniform float uStrong;
      ${COMMON}
      void main() {
        vec3 v = normalize(uCam - vWorld);
        float soft = pow(abs(dot(normalize(vN), v)), 1.6);
        gl_FragColor = vec4(uTint * uStrong * soft * pow(vAlong, 1.4), 1.0);
      }`,
  })

/** The last pass: film curve, darker corners, and a dimmer patch wherever the words are. */
export const GRADE = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: shared.uTime,
    /** Strength of the dim patch at the top and bottom left, and across the bottom. */
    uDim: { value: new Vector3() },
    /** 1 on a phone, where the words are as wide as the screen. */
    uTall: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec3 uDim;
    uniform float uTall;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec2 p = vUv - 0.5;
      c *= 1.0 - 0.62 * smoothstep(0.22, 0.95, dot(p, p) * 2.0);
      float top = smoothstep(0.72, 0.98, vUv.y) * smoothstep(0.75, 0.15, vUv.x);
      float low = smoothstep(0.62, 0.02, vUv.y) * max(uTall, smoothstep(0.80, 0.10, vUv.x));
      float line = smoothstep(0.20, 0.03, vUv.y);
      c *= 1.0 - 0.6 * smoothstep(0.86, 1.0, vUv.y);
      c *= (1.0 - uDim.x * top) * (1.0 - uDim.y * low) * (1.0 - uDim.z * line);
      c *= 1.12;
      c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
      c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      float grain = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453);
      gl_FragColor = vec4(c + (grain - 0.5) * 0.018, 1.0);
    }`,
}
