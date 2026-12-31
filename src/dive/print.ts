import { Color, DoubleSide, FrontSide, ShaderMaterial, Vector3 } from 'three'
import type { Side, Texture } from 'three'

/**
 * Everything in the dive is printed, not lit: three flat tones per colour with a hard edge
 * between them, and distance that arrives in steps. The water itself is stacked in layers of
 * flat colour with a wavy edge, one per project, and things far away take the colour of the
 * layer behind them. There is no blend anywhere.
 */
export const LAYERS = 10

export const shared = {
  uTime: { value: 0 },
  uCam: { value: new Vector3() },
  uSky: { value: new Color('#f1f3f8') },
  uSun: { value: new Color('#ff5b37') },
  uSunAt: { value: new Vector3(0, 0.1, -1) },
  uSunSize: { value: 0.2 },
  uNight: { value: 0 },
  uLayer: { value: Array.from({ length: LAYERS }, () => new Color()) },
  uEdge: { value: new Float32Array(LAYERS) },
  uNear: { value: 40 },
  uFar: { value: 130 },
  /** How far away the wall of water is. */
  uWall: { value: 74 },
  /** Where the sun's path on the sea begins, so it never runs under the words. */
  uPath: { value: 20 },
}

const BACKDROP = /* glsl */ `
  uniform float uTime, uSunSize, uNight, uWall, uPath;
  uniform vec3 uCam, uSky, uSun, uSunAt;
  uniform vec3 uLayer[${LAYERS}];
  uniform float uEdge[${LAYERS}];

  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }

  /* The colour of the water, or the sky, in one direction. */
  vec3 behind(vec3 dir) {
    if (uCam.y > 0.0 && dir.y > -0.004) {
      float d = distance(dir, uSunAt);
      if (d < uSunSize) {
        // At night the moon: a disc with a bite taken out of it.
        if (uNight > 0.5 && distance(dir, uSunAt + vec3(uSunSize * 0.42, uSunSize * 0.2, 0.0)) < uSunSize * 0.86) return uSky;
        return uSun;
      }
      if (uNight > 0.5) {
        vec2 g = vec2(atan(dir.x, -dir.z), asin(dir.y)) * 34.0;
        vec2 cell = floor(g);
        float h = hash(cell);
        vec2 off = vec2(hash(cell + 3.1), hash(cell + 7.7)) * 0.6 + 0.2;
        if (h > 0.86 && length(fract(g) - off) < 0.035 + 0.05 * fract(h * 71.0)) return vec3(0.95, 0.96, 1.0);
      }
      return uSky;
    }
    float a = atan(dir.x, dir.z);
    float y = uCam.y + dir.y * uWall + sin(a * 9.0 + uTime * 0.35) * 1.5 + sin(a * 23.0 - uTime * 0.5) * 0.5;
    vec3 c = uLayer[0];
    for (int i = 1; i < ${LAYERS}; i++) if (y < uEdge[i]) c = uLayer[i];
    return c;
  }
`

/** The far wall, drawn first and behind everything. */
export const backdrop = () =>
  new ShaderMaterial({
    uniforms: shared,
    depthWrite: false,
    depthTest: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vec4 v = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0);
        vDir = (inverse(viewMatrix) * vec4(v.xyz / v.w, 0.0)).xyz;
        gl_Position = vec4(position.xy, 1.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      ${BACKDROP}
      void main() {
        gl_FragColor = vec4(behind(normalize(vDir)), 1.0);
        #include <colorspace_fragment>
      }`,
  })

type Print = {
  /** Texture of a flat drawing, used in place of the colour. */
  map?: Texture
  /** The page's own bytes: written on the object wherever it is under water. */
  bytes?: Texture
  /** Same colour whatever the light: screens, eyes, lamps. */
  flat?: boolean
  side?: Side
  /** 0..1, how much the far water takes it. */
  fog?: number
  /** Faces that do not look at you get this instead of a shade. Tops are lighter. */
  sides?: string
  dark?: string
  light?: string
}

export function print(colour: string, options: Print = {}) {
  const base = new Color(colour)
  const dark = options.dark
    ? new Color(options.dark)
    : base.clone().lerp(new Color('#070b3a'), 0.34)
  const light = options.light
    ? new Color(options.light)
    : base.clone().lerp(new Color('#fff'), 0.24)
  const defines: Record<string, string> = {}
  if (options.map) defines.HAS_MAP = ''
  if (options.bytes) defines.HAS_BYTES = ''
  if (options.flat) defines.IS_FLAT = ''
  if (options.sides) defines.HAS_SIDES = ''
  return new ShaderMaterial({
    defines,
    side: options.side ?? FrontSide,
    uniforms: {
      ...shared,
      uBase: { value: base },
      uDark: { value: dark },
      uLight: { value: light },
      uMap: { value: options.map ?? null },
      uBytes: { value: options.bytes ?? null },
      uFog: { value: options.fog ?? 1 },
      uSides: { value: new Color(options.sides ?? '#fff') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld, vNormalW;
      varying vec2 vUv;
      void main() {
        vec4 p = vec4(position, 1.0);
        vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
          n = mat3(instanceMatrix) * n;
        #endif
        vec4 w = modelMatrix * p;
        vWorld = w.xyz;
        vNormalW = normalize(mat3(modelMatrix) * n);
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld, vNormalW;
      varying vec2 vUv;
      uniform vec3 uBase, uDark, uLight, uSides;
      uniform sampler2D uMap, uBytes;
      uniform float uNear, uFar, uFog;
      ${BACKDROP}
      void main() {
        vec3 to = vWorld - uCam;
        float d = length(to);
        vec3 n = normalize(vNormalW);
        if (!gl_FrontFacing) n = -n;
        // The lamp hangs over the diver's left shoulder, so there is a shadow side everywhere.
        vec3 back = normalize(vec3(-to.x, 0.0, -to.z));
        vec3 lamp = normalize(back * 0.8 + vec3(back.z, 0.0, -back.x) * -0.75 + vec3(0.0, 0.75, 0.0));
        float l = dot(n, lamp);
        vec3 base = uBase;
        #ifdef HAS_MAP
          vec4 texel = texture2D(uMap, vUv);
          if (texel.a < 0.5) discard;
          base = texel.rgb;
        #endif
        #ifdef IS_FLAT
          vec3 c = base;
        #else
          #ifdef HAS_MAP
            vec3 c = l > 0.05 ? base : base * 0.72;
          #else
            vec3 c = l > 0.74 ? uLight : l > 0.12 ? base : uDark;
          #endif
        #endif
        #ifdef HAS_SIDES
          c = abs(n.z) > 0.7 ? uBase : n.y > 0.5 ? uLight : uSides;
        #endif
        #ifdef HAS_BYTES
          float wave = sin(vWorld.x * 0.7 + uTime * 1.4) * 0.16 + sin(vWorld.x * 1.9 - uTime * 2.0) * 0.08;
          if (vWorld.y < wave) {
            vec2 at = abs(n.x) > abs(n.z) ? vWorld.zy : vWorld.xy;
            float ink = texture2D(uBytes, vec2(at.x, at.y + uTime * 0.25) * 0.135).a;
            c = l > 0.12 ? vec3(1.0) : vec3(0.72, 0.77, 1.0);
            #ifdef HAS_SIDES
              c = abs(n.z) > 0.7 ? vec3(1.0) : vec3(0.33, 0.42, 1.0);
            #endif
            if (ink > 0.42) c = vec3(0.133, 0.212, 0.941);
          }
        #endif
        float f = floor(clamp((d - uNear) / (uFar - uNear), 0.0, 0.999) * 6.0) / 5.0;
        c = mix(c, behind(to / d), min(1.0, f) * uFog);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  })
}

/** The sea. Seen from above it is ink on a poster; seen from below it is a bright ceiling. */
export const sea = (foam: Texture, reach: Vector3) =>
  new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      ...shared,
      uFoam: { value: foam },
      uReach: { value: reach },
      uDeep: { value: new Color('#2236f0') },
      uCrest: { value: new Color('#5a70ff') },
      uTouch: { value: new Vector3(0, 0, -99) },
      uRise: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime, uRise;
      uniform vec3 uTouch;
      varying vec3 vWorld;
      varying float vHigh;
      void main() {
        vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
        float far = length(p.xz);
        float amp = 1.0 / (1.0 + far * 0.012);
        float h = sin(p.x * 0.21 + uTime * 0.9) * 0.34 + sin(p.z * 0.33 - uTime * 1.1 + p.x * 0.08) * 0.3;
        h += sin((p.x + p.z) * 0.71 + uTime * 1.7) * 0.12;
        // The name coming up pushes the water ahead of it.
        h += uRise * sin(far * 0.55 - uTime * 5.0) * exp(-far * 0.045) * 1.5;
        float t = uTime - uTouch.z;
        float r = distance(p.xz, uTouch.xy);
        h += sin(r * 1.3 - t * 7.0) * exp(-r * 0.12 - t * 0.9) * step(r, t * 9.0) * 0.7;
        p.y += h * amp;
        vHigh = h;
        vWorld = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uFoam;
      uniform vec3 uReach, uDeep, uCrest;
      uniform float uNear, uFar;
      varying vec3 vWorld;
      varying float vHigh;
      ${BACKDROP}
      float net(vec2 p) {
        return sin(p.x + sin(p.y * 1.3 + uTime * 0.8) * 1.4) * sin(p.y + sin(p.x * 1.1 - uTime * 0.7) * 1.4);
      }
      void main() {
        vec3 to = vWorld - uCam;
        float d = length(to);
        vec3 c;
        if (uCam.y > 0.0) {
          c = vHigh > 0.36 ? uCrest : uDeep;
          // The path the sun lays on the water, in broken strokes.
          vec2 s = normalize(uSunAt.xz);
          vec2 away = vWorld.xz - uCam.xz;
          float along = dot(away, s), across = abs(dot(away, vec2(-s.y, s.x)));
          float wide = uSunSize * along * (0.85 + 0.25 * sin(along * 0.4));
          if (along > uPath && across < wide && sin(vWorld.z * 1.5 + sin(vWorld.x * 0.5 + uTime) * 1.2 + uTime * 1.3) > 0.42) c = uSun;
          // Foam stands off the letters in rings.
          vec2 uv = vWorld.xz / uReach.xy * 0.5 + 0.5;
          if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
            float k = texture2D(uFoam, uv).r * uReach.z;
            float w = sin(vWorld.x * 1.7 + uTime) * 0.14 + sin(vWorld.z * 2.3 - uTime * 1.3) * 0.12;
            if (k + w < 0.42) c = vec3(1.0);
            else if (abs(k + w - 1.15 - 0.25 * sin(uTime * 1.2)) < 0.1) c = vec3(1.0);
            else if (abs(k + w - 2.1 - 0.25 * sin(uTime * 1.2 - 1.0)) < 0.05) c = uCrest;
          }
        } else {
          float w = abs(net(vWorld.xz * 0.36));
          c = w < 0.1 ? vec3(1.0) : w < 0.26 ? vec3(0.62, 0.69, 1.0) : uCrest;
        }
        float f = floor(clamp((d - uNear * 1.4) / (uFar * 1.5 - uNear), 0.0, 0.999) * 6.0) / 5.0;
        c = mix(c, uCam.y > 0.0 ? uDeep : behind(to / d), min(1.0, f));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  })
