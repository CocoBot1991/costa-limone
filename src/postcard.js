const W = 1200;
const H = 1500;

const SCENES = {
  positano: {
    src: "assets/img/stop-positano.jpg",
    title: "Positano",
    sub: "La città verticale",
    focus: [0.56, 0.5]
  },
  amalfi: {
    src: "assets/img/stop-amalfi.jpg",
    title: "Amalfi",
    sub: "L'antica repubblica",
    focus: [0.5, 0.5]
  },
  ravello: {
    src: "assets/img/stop-ravello.jpg",
    title: "Ravello",
    sub: "Il giardino sul mare",
    focus: [0.45, 0.46]
  },
  trail: {
    src: "assets/img/trail.jpg",
    title: "Sentiero degli Dei",
    sub: "Sopra il mare",
    focus: [0.5, 0.5]
  }
};

const COLORS = {
  paper: "#f7efd9",
  paperBright: "#fffaf0",
  ink: "#123331",
  inkSoft: "#48625b",
  lemon: "#f3db3c",
  lemonLight: "#fbea7d",
  orange: "#c2491a",
  white: "#fffaf0"
};

const FONT_DISPLAY = '"Fraunces", "Noto Serif SC", serif';
const FONT_BODY = '"Noto Serif SC", "Songti SC", serif';

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCover(ctx, image, x, y, w, h, focus) {
  const iw = image.naturalWidth || image.width;
  const ih = image.naturalHeight || image.height;
  const imageAspect = iw / ih;
  const boxAspect = w / h;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;

  if (imageAspect > boxAspect) {
    sw = ih * boxAspect;
    sx = (iw - sw) * (focus?.[0] ?? 0.5);
  } else {
    sh = iw / boxAspect;
    sy = (ih - sh) * (focus?.[1] ?? 0.5);
  }
  ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
}

function wrapText(ctx, text, maxWidth) {
  const paragraphs = String(text).replace(/\r\n/g, "\n").split("\n");
  const lines = [];
  for (const paragraph of paragraphs) {
    if (!paragraph.length) {
      lines.push("");
      continue;
    }
    let line = "";
    for (const character of Array.from(paragraph)) {
      const candidate = line + character;
      if (ctx.measureText(candidate).width > maxWidth && line) {
        lines.push(line);
        line = character;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

function fitMessage(ctx, text, maxWidth, maxLines) {
  for (let size = 44; size >= 30; size -= 2) {
    ctx.font = "600 " + size + "px " + FONT_BODY;
    const lines = wrapText(ctx, text, maxWidth);
    if (lines.length <= maxLines) return { size, lines, lineHeight: Math.round(size * 1.58) };
  }
  ctx.font = "600 30px " + FONT_BODY;
  const lines = wrapText(ctx, text, maxWidth).slice(0, maxLines);
  if (lines.length) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] = last.charAt(last.length - 1) === "…" ? last : last + "…";
  }
  return { size: 30, lines, lineHeight: 47 };
}

function drawSparkle(ctx, x, y, size, color, rotation = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.16, -size * 0.16, size, 0);
  ctx.quadraticCurveTo(size * 0.16, size * 0.16, 0, size);
  ctx.quadraticCurveTo(-size * 0.16, size * 0.16, -size, 0);
  ctx.quadraticCurveTo(-size * 0.16, -size * 0.16, 0, -size);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawWavyLine(ctx, x1, y, x2, amplitude, period, color, lineWidth) {
  ctx.save();
  ctx.beginPath();
  for (let x = x1; x <= x2; x += 2) {
    const py = y + Math.sin((x - x1) / period * Math.PI * 2) * amplitude;
    if (x === x1) ctx.moveTo(x, py);
    else ctx.lineTo(x, py);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();
}

function drawLemonWheel(ctx, cx, cy, radius, color, fill) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, radius * 0.085);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = Math.max(1.5, radius * 0.055);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = Math.max(1.3, radius * 0.05);
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * radius * 0.18, Math.sin(angle) * radius * 0.18);
    ctx.lineTo(Math.cos(angle) * radius * 0.74, Math.sin(angle) * radius * 0.74);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStamp(ctx, cx, cy, width, height, rotation) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.translate(-width / 2, -height / 2);

  // Cream scalloped silhouette: little circles peeking out of the edges.
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, width, height);
  const holeR = 7;
  for (let x = 18; x < width - 8; x += 18) {
    for (const y of [-3, height + 3]) {
      ctx.beginPath();
      ctx.arc(x, y, holeR, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let y = 18; y < height - 8; y += 18) {
    for (const x of [-3, width + 3]) {
      ctx.beginPath();
      ctx.arc(x, y, holeR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Yellow inner field.
  ctx.fillStyle = COLORS.lemon;
  ctx.fillRect(10, 10, width - 20, height - 20);
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, width - 36, height - 36);
  ctx.lineWidth = 1.8;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = "italic 600 27px " + FONT_DISPLAY;
  ctx.fillText("Costiera", width / 2, 54);
  ctx.font = "600 15px " + FONT_DISPLAY;
  ctx.fillText("AMALFITANA", width / 2, 73);

  drawLemonWheel(ctx, width / 2, height / 2 + 20, 34, COLORS.ink, COLORS.lemonLight);

  ctx.font = "600 18px " + FONT_DISPLAY;
  ctx.fillText("POSTE · 50", width / 2, height - 25);

  drawSparkle(ctx, 36, 56, 7, COLORS.orange, 0.3);
  drawSparkle(ctx, width - 36, 56, 7, COLORS.orange, -0.2);

  ctx.restore();
}

function drawArcText(ctx, text, cx, cy, radius, midAngle, fontSize, tracking) {
  ctx.save();
  ctx.font = "600 " + fontSize + "px " + FONT_DISPLAY;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(20, 56, 50, 0.84)";
  const characters = Array.from(text);
  const widths = characters.map((character) => ctx.measureText(character).width + tracking);
  const totalWidth = widths.reduce((sum, width) => sum + width, 0);
  const totalAngle = totalWidth / radius;
  let angle = midAngle - totalAngle / 2;
  for (let i = 0; i < characters.length; i += 1) {
    const step = widths[i] / radius;
    const a = angle + step / 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(characters[i], 0, 0);
    ctx.restore();
    angle += step;
  }
  ctx.restore();
}

function drawPostmark(ctx, cx, cy) {
  ctx.save();
  ctx.strokeStyle = "rgba(20, 56, 50, 0.78)";
  ctx.fillStyle = "rgba(20, 56, 50, 0.84)";
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 84, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 7]);
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  drawArcText(ctx, "COSTIERA AMALFITANA · AMALFI", cx, cy, 58, -Math.PI / 2, 17, 2.1);

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = "italic 500 31px " + FONT_DISPLAY;
  ctx.fillText("Amalfi", cx, cy + 8);
  ctx.font = "600 15px " + FONT_DISPLAY;
  ctx.fillText("ESTATE", cx, cy + 32);

  // Cancellation waves to the left.
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = "rgba(20, 56, 50, 0.72)";
  for (let i = 0; i < 4; i += 1) {
    const y = cy - 32 + i * 22;
    ctx.beginPath();
    for (let x = cx - 310; x <= cx - 94; x += 4) {
      const py = y + Math.sin((x - (cx - 310)) / 36 * Math.PI * 2 + i * 0.35) * 4.5;
      if (x === cx - 310) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function createGrainCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = 140;
  canvas.height = 140;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(140, 140);
  let seed = 207;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < image.data.length; i += 4) {
    const value = Math.floor(rand() * 255);
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = Math.floor(rand() * 20);
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function initPostcard() {
  const canvas = document.getElementById("postcard-canvas");
  const form = document.getElementById("postcard-form");
  if (!canvas || !form) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const preview = canvas.closest(".studio__preview");
  const messageInput = document.getElementById("pc-message");
  const signInput = document.getElementById("pc-sign");
  const countEl = document.getElementById("pc-count");
  const downloadButton = document.getElementById("pc-download");
  const statusEl = document.getElementById("pc-status");
  const descEl = document.getElementById("pc-canvas-desc");
  const radioInputs = Array.from(form.querySelectorAll('input[name="pc-scene"]'));
  const grainCanvas = createGrainCanvas();
  const imagePromises = new Map();

  let scheduled = false;
  let drawToken = 0;
  let ready = false;
  let downloading = false;

  function loadSceneImage(key) {
    if (!imagePromises.has(key)) {
      imagePromises.set(
        key,
        new Promise((resolve, reject) => {
          const image = new Image();
          image.decoding = "async";
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error("Could not load " + SCENES[key].src));
          image.src = SCENES[key].src;
        })
      );
    }
    return imagePromises.get(key);
  }

  function selectedScene() {
    const checked = radioInputs.find((radio) => radio.checked);
    return SCENES[checked?.value] ? checked.value : "positano";
  }

  function updateCount() {
    if (countEl) countEl.textContent = messageInput.value.length + " / 72";
  }

  function fitSignature(text) {
    let size = 36;
    ctx.font = "600 " + size + "px " + FONT_BODY;
    while (size > 25 && ctx.measureText(text).width > 1060) {
      size -= 2;
      ctx.font = "600 " + size + "px " + FONT_BODY;
    }
    return { size, text };
  }

  function drawPostcard(image, sceneKey) {
    const scene = SCENES[sceneKey];
    const message = messageInput.value.trim() || "把这一角海岸，寄给以后的自己。";
    const sign = signInput.value.trim() || "未来的你";
    const signature = sign + "  ·  写于阿马尔菲";

    ctx.save();
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(0, 0, W, H);

    // Photo panel.
    const px = 44;
    const py = 44;
    const pw = 1112;
    const ph = 834;

    ctx.save();
    roundRectPath(ctx, px, py, pw, ph, 30);
    ctx.clip();
    drawCover(ctx, image, px, py, pw, ph, scene.focus);

    const photoShade = ctx.createLinearGradient(0, py + 470, 0, py + ph);
    photoShade.addColorStop(0, "rgba(5, 27, 34, 0)");
    photoShade.addColorStop(0.6, "rgba(5, 27, 34, 0.18)");
    photoShade.addColorStop(1, "rgba(5, 27, 34, 0.76)");
    ctx.fillStyle = photoShade;
    ctx.fillRect(px, py + 400, pw, ph - 400);

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "rgba(255, 250, 240, 0.96)";
    ctx.shadowColor = "rgba(1, 19, 24, 0.52)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 3;
    ctx.font = "italic 500 78px " + FONT_DISPLAY;
    ctx.fillText(scene.title, 84, 804);
    ctx.shadowBlur = 10;
    ctx.font = "600 24px " + FONT_BODY;
    ctx.fillStyle = "rgba(255, 250, 240, 0.87)";
    ctx.fillText(scene.sub, 88, 842);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    drawSparkle(ctx, 104, 116, 20, "rgba(255, 250, 240, 0.9)", 0.1);
    drawSparkle(ctx, 142, 148, 8, "rgba(255, 250, 240, 0.8)", -0.2);
    drawWavyLine(ctx, 110, 198, 280, 5, 48, "rgba(255, 250, 240, 0.7)", 2.4);
    ctx.restore();

    // Round the photo edge with a fine ink line.
    ctx.save();
    roundRectPath(ctx, px, py, pw, ph, 30);
    ctx.strokeStyle = "rgba(18, 51, 49, 0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // The stamp, postmark and their paper textures.
    drawStamp(ctx, 1030, 208, 180, 228, 0.06);
    drawPostmark(ctx, 880, 244);

    // Message area.
    const fitted = fitMessage(ctx, message, 1044, 4);
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "600 " + fitted.size + "px " + FONT_BODY;
    const messageTop = 968;
    fitted.lines.forEach((line, index) => {
      ctx.fillText(line, 70, messageTop + index * fitted.lineHeight);
    });

    // Signature.
    const signatureData = fitSignature(signature);
    ctx.textAlign = "right";
    ctx.font = "600 " + signatureData.size + "px " + FONT_BODY;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(signatureData.text, 1130, 1274);

    // A faint handwritten underline below the signature.
    drawWavyLine(ctx, 936, 1297, 1132, 2.6, 52, "rgba(18, 51, 49, 0.35)", 1.8);

    // Footer rule and imprint.
    ctx.strokeStyle = "rgba(18, 51, 49, 0.24)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(68, 1325);
    ctx.lineTo(1132, 1325);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = COLORS.ink;
    ctx.font = "italic 500 64px " + FONT_DISPLAY;
    ctx.fillText("Costa Limone", 68, 1402);

    ctx.font = "600 17px " + FONT_DISPLAY;
    if ("letterSpacing" in ctx) ctx.letterSpacing = "3px";
    ctx.fillText("AMALFI · ITALIA", 72, 1434);
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";

    ctx.textAlign = "right";
    ctx.font = "italic 500 25px " + FONT_DISPLAY;
    ctx.fillText("40°38′N  ·  14°36′E", 1130, 1434);

    // Small handmade marks at the corner.
    drawSparkle(ctx, 1136, 1384, 13, COLORS.orange, 0.15);
    ctx.strokeStyle = COLORS.orange;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(1143, 1405, 11, 0.2, Math.PI * 1.5);
    ctx.stroke();

    // Print grain over the whole postcard.
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = ctx.createPattern(grainCanvas, "repeat");
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    ctx.restore();

    if (descEl) {
      descEl.textContent =
        "阿马尔菲主题明信片实时预览：" +
        scene.title +
        "，留言“" +
        message.replace(/\s+/g, " ") +
        "”，署名“" +
        sign +
        "”。";
    }
    canvas.setAttribute(
      "aria-label",
      "阿马尔菲主题明信片实时预览：" + scene.title + "，留言“" + message.replace(/\s+/g, " ") + "”。"
    );
  }

  async function drawCurrent() {
    const token = ++drawToken;
    const sceneKey = selectedScene();
    if (!ready) return;
    let image;
    try {
      image = await loadSceneImage(sceneKey);
    } catch (error) {
      console.error("[Costa Limone] postcard image", error);
      if (statusEl) statusEl.textContent = "风景照片没有载入成功，请刷新后再试。";
      return;
    }
    if (token !== drawToken) return;
    drawPostcard(image, sceneKey);

    if (preview && !preview.classList.contains("is-ready")) {
      preview.classList.add("is-ready");
    }
    if (statusEl && !downloading) {
      statusEl.textContent = "实时预览 · 1200 × 1500 px";
    }
  }

  function scheduleDraw() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      drawCurrent();
    });
  }

  messageInput?.addEventListener("input", () => {
    updateCount();
    scheduleDraw();
  });

  signInput?.addEventListener("input", scheduleDraw);

  radioInputs.forEach((radio) => {
    radio.addEventListener("change", scheduleDraw);
  });

  downloadButton?.addEventListener("click", async () => {
    if (downloading) return;
    downloading = true;
    downloadButton.disabled = true;
    downloadButton.setAttribute("aria-busy", "true");
    if (statusEl) statusEl.textContent = "正在盖邮戳…";
    try {
      ready = true;
      await drawCurrent();
      await document.fonts.ready;
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Canvas returned an empty image (it may be tainted).");

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "costa-limone-postcard.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);

      if (preview) {
        preview.classList.remove("is-stamping");
        void preview.offsetWidth;
        preview.classList.add("is-stamping");
        window.setTimeout(() => preview.classList.remove("is-stamping"), 700);
      }
      if (statusEl) statusEl.textContent = "盖好邮戳了，明信片已保存。";
    } catch (error) {
      console.error("[Costa Limone] postcard export", error);
      if (statusEl) statusEl.textContent = "保存失败。请用本地服务器打开页面，再试一次。";
    } finally {
      downloading = false;
      downloadButton.disabled = false;
      downloadButton.removeAttribute("aria-busy");
    }
  });

  updateCount();

  (async function start() {
    try {
      await Promise.allSettled(Object.keys(SCENES).map(loadSceneImage));
      await document.fonts.ready;
      ready = true;
      await drawCurrent();
    } catch (error) {
      console.error("[Costa Limone] postcard start", error);
    }
  })();
}
