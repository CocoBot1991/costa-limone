import {
  AmbientLight,
  BackSide,
  Box3,
  BufferAttribute,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer
} from "three";

function mulberry32(seed) {
  let a = seed;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makePoreTexture(renderer) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);

  const random = mulberry32(4917);
  for (let i = 0; i < 16000; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const r = 0.5 + random() * 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = random() < 0.52 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.15)";
    ctx.fill();
  }

  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(4.5, 6.5);
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

function createLemonGeometry() {
  const geometry = new SphereGeometry(1, 160, 112);
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const tintDeep = new Color("#e5b20d");
  const tintMid = new Color("#f5d124");
  const tintLight = new Color("#ffe04a");
  const tintGreen = new Color("#d7d12d");
  const color = new Color();

  for (let i = 0; i < position.count; i += 1) {
    const vx = position.getX(i);
    const vy = position.getY(i);
    const vz = position.getZ(i);
    const sign = vy < 0 ? -1 : 1;
    const ay = Math.abs(vy);

    // oval body, narrow shoulders, small pinched tips at the poles
    const taper = 1 - 0.21 * Math.pow(ay, 8);
    const bulge = 1 + 0.075 * Math.exp(-Math.pow((vy + 0.26) / 0.48, 2));
    const angle = Math.atan2(vz, vx);
    const wobble =
      1 +
      0.024 * Math.sin(angle * 3 + vy * 2.6 + 0.4) +
      0.012 * Math.sin(vx * 7.1 + vz * 5.3 + vy * 8.4) +
      0.006 * Math.sin(vy * 16.2 - vx * 11.1 + vz * 12.4);

    let x = vx * 0.94 * taper * bulge * wobble;
    let z = vz * 0.94 * taper * bulge * wobble;
    let y = vy * 1.135 + sign * 0.145 * Math.pow(ay, 18) + 0.055;

    // slight natural curve
    x += 0.045 * Math.sin(y * 1.4);
    position.setXYZ(i, x, y, z);

    const tone = MathUtils.clamp((y + 1.35) / 2.65, 0, 1);
    color.copy(tintDeep).lerp(tintMid, MathUtils.smoothstep(tone, 0.03, 0.5));
    color.lerp(tintLight, MathUtils.smoothstep(tone, 0.55, 1.04));
    color.lerp(tintGreen, Math.min(0.13, Math.abs(y - 0.1) < 0.05 ? 0.13 : 0));
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  return geometry;
}

function createLeafGeometry(length, halfWidth) {
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(length * 0.16, halfWidth, length * 0.54, halfWidth * 1.12, length, 0.025);
  shape.bezierCurveTo(length * 0.53, -halfWidth * 1.01, length * 0.18, -halfWidth * 0.88, 0, 0);

  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.03,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 20
  });
  geometry.translate(0, 0, -0.015);
  geometry.computeVertexNormals();
  return geometry;
}

function makeLeaf(length, halfWidth, color, veinColor, bend) {
  const group = new Group();
  const geometry = createLeafGeometry(length, halfWidth);
  const material = new MeshStandardMaterial({
    color,
    roughness: 0.68,
    metalness: 0,
    side: DoubleSide
  });
  const leaf = new Mesh(geometry, material);
  group.add(leaf);

  const veinCurve = new CatmullRomCurve3(
    [
      new Vector3(0.02, 0.0, 0.036),
      new Vector3(length * 0.34, halfWidth * 0.16, 0.047),
      new Vector3(length * 0.64, halfWidth * 0.1, 0.04),
      new Vector3(length * 0.93, 0.02, 0.032)
    ],
    false,
    "catmullrom",
    0.4
  );
  const vein = new Mesh(
    new TubeGeometry(veinCurve, 24, 0.007, 5, false),
    new MeshStandardMaterial({ color: veinColor, roughness: 0.8 })
  );
  group.add(vein);
  group.rotation.z = bend;
  return group;
}

function makeCalyx() {
  const shape = new Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? 0.17 : 0.06;
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: false,
    curveSegments: 1
  });
  const calyx = new Mesh(
    geometry,
    new MeshStandardMaterial({ color: "#4d7630", roughness: 0.8, side: DoubleSide })
  );
  calyx.rotation.x = -Math.PI / 2;
  calyx.position.y = 1.285;
  return calyx;
}

export function initLemon() {
  const stage = document.getElementById("lemon-stage");
  const canvas = document.getElementById("lemon-canvas");
  if (!stage || !canvas) return;

  let renderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
  } catch (error) {
    console.warn("[Costa Limone] WebGL is not available for the lemon.", error);
    stage.classList.add("is-fallback");
    return;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.18, 7.6);
  camera.lookAt(0, 0.14, 0);

  const hemi = new HemisphereLight(0xfff3c2, 0x0b5b60, 1.6);
  scene.add(hemi);

  const keyLight = new DirectionalLight(0xffeab0, 3.2);
  keyLight.position.set(3.8, 4.6, 6.2);
  scene.add(keyLight);

  const fillLight = new DirectionalLight(0x9be9e3, 1.35);
  fillLight.position.set(-4.5, -1.2, 3.8);
  scene.add(fillLight);

  const rimLight = new DirectionalLight(0xfff7dd, 1.1);
  rimLight.position.set(-2, 3, -4);
  scene.add(rimLight);

  scene.add(new AmbientLight(0xffefc5, 0.36));

  const spinGroup = new Group();
  spinGroup.position.y = -0.1;
  scene.add(spinGroup);

  const tiltGroup = new Group();
  tiltGroup.rotation.z = 0.32;
  tiltGroup.rotation.x = 0.05;
  spinGroup.add(tiltGroup);

  const poreTexture = makePoreTexture(renderer);
  const lemonGeometry = createLemonGeometry();
  const lemonMaterial = new MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.46,
    metalness: 0,
    clearcoat: 0.48,
    clearcoatRoughness: 0.36,
    bumpMap: poreTexture,
    bumpScale: 0.028,
    sheen: 0.35,
    sheenColor: new Color("#ffe885"),
    sheenRoughness: 0.65
  });
  const lemon = new Mesh(lemonGeometry, lemonMaterial);
  tiltGroup.add(lemon);

  const outline = new Mesh(
    lemonGeometry,
    new MeshBasicMaterial({ color: 0x12352f, side: BackSide })
  );
  outline.scale.setScalar(1.018);
  tiltGroup.add(outline);

  const stemCurve = new CatmullRomCurve3(
    [
      new Vector3(0, 1.235, 0),
      new Vector3(0.015, 1.36, 0.005),
      new Vector3(0.055, 1.49, 0.015)
    ],
    false,
    "catmullrom",
    0.45
  );
  const stem = new Mesh(
    new TubeGeometry(stemCurve, 18, 0.033, 8, false),
    new MeshStandardMaterial({ color: "#5d762e", roughness: 0.86 })
  );
  tiltGroup.add(stem);

  const calyx = makeCalyx();
  tiltGroup.add(calyx);

  const leafGroup = new Group();
  leafGroup.position.set(0.015, 1.37, 0.01);
  const leafRight = makeLeaf(0.98, 0.285, "#4f8b3d", "#8faf54", 0.16);
  leafRight.rotation.y = 0.26;
  leafRight.rotation.x = -0.08;
  leafGroup.add(leafRight);

  const leafLeft = makeLeaf(0.76, 0.24, "#427d38", "#84a54c", Math.PI - 0.24);
  leafLeft.rotation.y = -0.3;
  leafLeft.rotation.x = 0.12;
  leafLeft.scale.setScalar(0.94);
  leafGroup.add(leafLeft);

  tiltGroup.add(leafGroup);

  // Center the whole still life visually inside the square stage.
  spinGroup.updateMatrixWorld(true);
  const box = new Box3().setFromObject(tiltGroup);
  spinGroup.position.y -= (box.min.y + box.max.y) / 2;

  let visible = true;
  let frameRaf = 0;
  let lastTime = 0;
  let spinNow = 0.42;
  let spinTarget = 0.42;
  let tiltNow = 0.05;
  let tiltTarget = 0.05;
  let velocity = 0;
  let dragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let lastMoveTime = 0;
  let lastDx = 0;

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  spinGroup.rotation.y = spinNow;
  tiltGroup.rotation.x = tiltNow;

  function renderFrame(now) {
    frameRaf = 0;
    if (!visible) return;

    const dt = Math.min(2.2, Math.max(0.2, (now - (lastTime || now)) / 16.6667));
    lastTime = now;

    if (!dragging) {
      if (Math.abs(velocity) > 0.00003) {
        spinTarget += velocity * dt;
        velocity *= Math.pow(0.925, dt);
      } else {
        velocity = 0;
      }
      if (!motionQuery.matches) spinTarget += 0.00175 * dt;
      tiltTarget += (0.05 - tiltTarget) * Math.min(1, 0.018 * dt);
    }

    spinNow += (spinTarget - spinNow) * Math.min(1, 0.14 * dt);
    tiltNow += (tiltTarget - tiltNow) * Math.min(1, 0.13 * dt);
    spinGroup.rotation.y = spinNow;
    tiltGroup.rotation.x = tiltNow;

    renderer.render(scene, camera);
    frameRaf = requestAnimationFrame(renderFrame);
  }

  function startLoop() {
    if (frameRaf || !visible) return;
    if (!lastTime) lastTime = performance.now();
    frameRaf = requestAnimationFrame(renderFrame);
  }

  function resize() {
    const width = stage.clientWidth || 420;
    const height = stage.clientHeight || width;
    const dpr = Math.min(window.devicePixelRatio || 1, width < 520 ? 1.7 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    stage.classList.add("is-webgl");
  }

  if ("ResizeObserver" in window) {
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
  } else {
    window.addEventListener("resize", resize);
  }
  resize();

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) startLoop();
    },
    { threshold: 0.01 }
  );
  intersectionObserver.observe(stage);

  function clampTilt(value) {
    return Math.max(-0.34, Math.min(0.32, value));
  }

  stage.addEventListener("pointerdown", (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    dragging = true;
    velocity = 0;
    lastDx = 0;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    lastMoveTime = performance.now();
    stage.setPointerCapture?.(event.pointerId);
    stage.classList.add("is-dragging");
  });

  stage.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const dx = event.clientX - lastPointerX;
    const dy = event.clientY - lastPointerY;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    lastDx = dx;
    lastMoveTime = performance.now();
    spinTarget += dx * 0.0095;
    tiltTarget = clampTilt(tiltTarget + dy * 0.0055);
    if (frameRaf === 0) startLoop();
  });

  function endDrag(event) {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove("is-dragging");
    if (performance.now() - lastMoveTime < 90) {
      velocity = Math.max(-0.085, Math.min(0.085, lastDx * 0.0055));
    } else {
      velocity = 0;
    }
    try {
      stage.releasePointerCapture?.(event.pointerId);
    } catch (error) {
      /* pointer capture may already have been released */
    }
    if (frameRaf === 0) startLoop();
  }

  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  stage.addEventListener("dblclick", () => {
    spinTarget = 0.42;
    tiltTarget = 0.05;
    velocity = 0;
    if (frameRaf === 0) startLoop();
  });

  stage.addEventListener("keydown", (event) => {
    let handled = true;
    if (event.key === "ArrowLeft") spinTarget -= 0.24;
    else if (event.key === "ArrowRight") spinTarget += 0.24;
    else if (event.key === "ArrowUp") tiltTarget = clampTilt(tiltTarget - 0.1);
    else if (event.key === "ArrowDown") tiltTarget = clampTilt(tiltTarget + 0.1);
    else if (event.key === "Home") {
      spinTarget = 0.42;
      tiltTarget = 0.05;
    } else handled = false;

    if (!handled) return;
    event.preventDefault();
    velocity = 0;
    if (frameRaf === 0) startLoop();
  });

  motionQuery.addEventListener?.("change", () => {
    if (motionQuery.matches) velocity = 0;
  });
}
