import {
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer
} from "three";

const vertexShader = /* glsl */ `
  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;

  uniform vec2 uRes;
  uniform float uTime;
  uniform vec2 uPointer;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    mat2 turn = mat2(1.58, 1.2, -1.2, 1.58);
    for (int i = 0; i < 5; i++) {
      value += amp * noise2(p);
      p = turn * p + vec2(7.1, 4.3);
      amp *= 0.5;
    }
    return value;
  }

  float caustic(vec2 p, float t) {
    float a = fbm(p * 1.55 + vec2(t * 0.11, -t * 0.07));
    float b = fbm(p * 1.9 + vec2(a * 1.25 + t * 0.05, -a * 0.85 - t * 0.04));
    float c = fbm(p * 2.75 + vec2(b * 1.35, a * 1.25) + vec2(-t * 0.04, t * 0.05));
    float ridge = 1.0 - abs(c * 2.0 - 1.0);
    return pow(clamp(ridge, 0.0, 1.0), 6.0);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    float aspect = uRes.x / uRes.y;
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    float t = uTime;

    vec2 q = p;
    q.x += (fbm(q * 1.45 + vec2(0.0, t * 0.03)) - 0.5) * 0.32;
    q.y += (fbm(q * 1.45 + vec2(4.5, -t * 0.025)) - 0.5) * 0.2;

    float c = caustic(q * 2.05, t);
    c += 0.58 * caustic(q * 3.2 + vec2(0.7, -0.3), t * 1.25 + 1.8);
    float water = fbm(q * 2.3 + vec2(t * 0.035, -t * 0.02));

    vec2 pointerOffset = vec2((uPointer.x - 0.5) * aspect * 0.65, (uPointer.y - 0.5) * 0.8);
    vec2 poolCentre = vec2(0.0, -0.05) + pointerOffset;
    float dist = length(p - poolCentre);
    float pool = exp(-dist * dist * 3.2);
    float hotPool = exp(-dist * dist * 13.0);

    float beamOne = exp(-pow((uv.x + (uv.y - 0.45) * 0.62 - 0.38 - (uPointer.x - 0.5) * 0.22) / 0.2, 2.0));
    float beamTwo = exp(-pow((uv.x + (uv.y - 0.5) * 0.45 - 0.58 - (uPointer.x - 0.5) * 0.15) / 0.095, 2.0));
    float beams = (beamOne * 0.48 + beamTwo * 0.2) * smoothstep(0.02, 0.75, uv.y) * (1.0 - smoothstep(0.8, 1.0, uv.y));

    vec3 deep = vec3(0.004, 0.047, 0.052);
    vec3 tea = vec3(0.005, 0.18, 0.17);
    vec3 em = vec3(0.035, 0.47, 0.36);
    vec3 mint = vec3(0.64, 0.91, 0.72);
    vec3 yellowGreen = vec3(0.85, 0.94, 0.5);

    vec3 col = deep;
    col = mix(col, tea, smoothstep(0.0, 0.9, pool + water * 0.16 + beams * 0.26));
    col += em * (0.09 + 0.44 * pool + 0.17 * beams);
    col += em * c * (0.44 + 0.62 * pool);
    col = mix(col, mint, clamp(c * (pool * 0.68 + hotPool * 0.55 + 0.11), 0.0, 1.0) * 0.76);
    col += yellowGreen * hotPool * (c * 1.15 + 0.05) * 0.23;

    float specks = smoothstep(0.81, 0.96, fbm(q * 10.0 + vec2(t * 0.08, 0.0)));
    col += mint * specks * pool * 0.26;

    vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
    float vig = smoothstep(0.2, 0.94, length(v * vec2(0.78, 1.0)));
    col *= 1.0 - vig * 0.82;
    col *= 0.82 + 0.2 * smoothstep(0.0, 0.35, uv.y);
    col *= 0.72 + 0.28 * smoothstep(1.0, 0.62, uv.y);
    col = mix(col, vec3(0.014, 0.03, 0.032), smoothstep(0.68, 1.0, uv.y) * 0.62);

    float grain = hash12(gl_FragCoord.xy + fract(uTime) * 191.0) - 0.5;
    col += grain * 0.022;

    gl_FragColor = vec4(max(col, 0.0), 1.0);
  }
`;

export function initGrotto() {
  const section = document.querySelector(".feature--grotto");
  const canvas = document.getElementById("grotto-canvas");
  if (!section || !canvas) return;

  let renderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "low-power"
    });
  } catch (error) {
    console.warn("[Costa Limone] WebGL is not available for the grotto.", error);
    section.classList.add("is-fallback");
    return;
  }

  renderer.setClearColor(0x002727, 1);

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uRes: { value: new Vector2(1, 1) },
    uTime: { value: 18.0 },
    uPointer: { value: new Vector2(0.5, 0.53) }
  };

  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    depthTest: false,
    depthWrite: false
  });
  material.toneMapped = false;

  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);

  const dot = new Vector2();
  let visible = false;
  let frameRaf = 0;
  let lastTime = 0;
  let time = 18;
  const pointer = { x: 0.5, y: 0.53 };
  const target = { x: 0.5, y: 0.53 };
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let lowPower = false;
  let lastRender = 0;

  function render() {
    renderer.render(scene, camera);
  }

  function resize() {
    const width = Math.max(1, Math.round(section.clientWidth));
    const height = Math.max(1, Math.round(section.clientHeight));
    lowPower = width < 700;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.2 : 1.55));
    renderer.setSize(width, height, false);
    renderer.getDrawingBufferSize(dot);
    uniforms.uRes.value.set(dot.x, dot.y);
    render();
  }

  function tick(now) {
    frameRaf = 0;
    if (!visible) return;
    if (!lastTime) lastTime = now;
    const delta = Math.min(60, now - lastTime) / 1000;
    lastTime = now;

    if (lowPower && !motionQuery.matches && now - lastRender < 30) {
      frameRaf = requestAnimationFrame(tick);
      return;
    }
    lastRender = now;

    if (!motionQuery.matches) time += delta;
    pointer.x += (target.x - pointer.x) * Math.min(1, delta * 2.7);
    pointer.y += (target.y - pointer.y) * Math.min(1, delta * 2.7);

    uniforms.uTime.value = time;
    uniforms.uPointer.value.set(pointer.x, pointer.y);
    render();
    frameRaf = requestAnimationFrame(tick);
  }

  function start() {
    if (frameRaf || !visible) return;
    lastTime = 0;
    frameRaf = requestAnimationFrame(tick);
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(section);
  resize();

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) start();
    },
    { threshold: 0.03 }
  );
  intersectionObserver.observe(section);

  section.addEventListener("pointermove", (event) => {
    const rect = section.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    target.x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    target.y = Math.min(1, Math.max(0, 1 - (event.clientY - rect.top) / rect.height));
  });

  section.addEventListener("pointerleave", () => {
    target.x = 0.5;
    target.y = 0.53;
  });

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    section.classList.add("is-fallback");
  });

  if (renderer.debug) {
    renderer.debug.onShaderError = () => {
      section.classList.add("is-fallback");
    };
  }
}
