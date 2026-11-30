import {
  Direction,
  FloatingText,
  GoldenApple,
  Particle,
  Point,
  ThemeConfig,
} from "./types";

export function pushJuiceParticles(
  particles: Particle[],
  x: number,
  y: number,
  color: string,
  count = 16
) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = Math.random() * 3.5 + 1.2;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      size: Math.random() * 3.5 + 1.5,
      alpha: 1,
      decay: Math.random() * 0.03 + 0.015,
      gravity: 0.08,
    });
  }
}

export function pushGoldenStars(
  particles: Particle[],
  x: number,
  y: number,
  count = 26
) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 4.5 + 2;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color: i % 2 === 0 ? "#fbbf24" : "#fef08a",
      size: Math.random() * 4 + 2,
      alpha: 1,
      decay: Math.random() * 0.02 + 0.01,
      gravity: 0.04,
    });
  }
}

export function pushDeathParticles(
  particles: Particle[],
  x: number,
  y: number,
  color: string
) {
  for (let i = 0; i < 35; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 5 + 1.5;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color: i % 3 === 0 ? "#ef4444" : color,
      size: Math.random() * 4 + 2,
      alpha: 1,
      decay: Math.random() * 0.025 + 0.01,
      gravity: 0.12,
    });
  }
}

export function pushFloatingText(
  floatingTexts: FloatingText[],
  text: string,
  x: number,
  y: number,
  color = "#ffffff"
) {
  floatingTexts.push({
    id: Date.now() + Math.random(),
    text,
    x,
    y,
    color,
    alpha: 1,
    vy: -1.2,
    scale: 1,
  });
}

const coinImageCache: Record<string, HTMLImageElement> = {};
const coinMipCache: Record<string, HTMLCanvasElement> = {};

function getCoinImage(src: string): HTMLImageElement | null {
  if (typeof window === "undefined") return null;
  let img = coinImageCache[src];
  if (!img) {
    img = new window.Image();
    img.src = src;
    coinImageCache[src] = img;
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/**
 * Downscales the 512px coin sprite in <=2x halving steps so small cells (20-48px) stay razor-sharp.
 */
function getCoinMipCanvas(src: string, targetBackingPx: number): HTMLCanvasElement | null {
  const img = getCoinImage(src);
  if (!img || typeof document === "undefined") return null;

  const size = Math.max(16, Math.round(targetBackingPx));
  const key = `${src}@${size}`;
  if (coinMipCache[key]) return coinMipCache[key];

  let curr: HTMLImageElement | HTMLCanvasElement = img;
  let currW = img.naturalWidth;
  let currH = img.naturalHeight;

  while (currW > size * 1.8) {
    const nextW = Math.max(size, Math.floor(currW / 2));
    const nextH = Math.max(size, Math.floor(currH / 2));
    const stepCanvas = document.createElement("canvas");
    stepCanvas.width = nextW;
    stepCanvas.height = nextH;
    const sctx = stepCanvas.getContext("2d");
    if (!sctx) break;
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(curr, 0, 0, nextW, nextH);
    curr = stepCanvas;
    currW = nextW;
    currH = nextH;
  }

  const outCanvas = document.createElement("canvas");
  outCanvas.width = size;
  outCanvas.height = size;
  const octx = outCanvas.getContext("2d");
  if (!octx) return null;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = "high";
  octx.drawImage(curr, 0, 0, size, size);

  coinMipCache[key] = outCanvas;
  return outCanvas;
}

function drawFallbackCoin(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  isGold: boolean
) {
  const grad = ctx.createRadialGradient(
    cx - radius * 0.25,
    cy - radius * 0.25,
    radius * 0.1,
    cx,
    cy,
    radius
  );
  if (isGold) {
    grad.addColorStop(0, "#fef08a");
    grad.addColorStop(0.55, "#facc15");
    grad.addColorStop(1, "#b45309");
  } else {
    grad.addColorStop(0, "#a5b4fc");
    grad.addColorStop(0.55, "#c084fc");
    grad.addColorStop(1, "#ec4899");
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isGold ? "#fef9c3" : "#f5d0fe";
  ctx.lineWidth = Math.max(1.5, radius * 0.12);
  ctx.stroke();
}

function drawSpinningCoin(params: {
  ctx: CanvasRenderingContext2D;
  src: string;
  cx: number;
  cy: number;
  baseY: number;
  c: number;
  coinSize: number;
  spinAngle: number;
  auraColorInner: string;
  auraColorOuter: string;
  auraRadius: number;
  rimColors: [string, string, string];
  isGold: boolean;
  dpr: number;
}) {
  const {
    ctx,
    src,
    cx,
    cy,
    baseY,
    c,
    coinSize,
    spinAngle,
    auraColorInner,
    auraColorOuter,
    auraRadius,
    rimColors,
    isGold,
    dpr,
  } = params;

  const cosA = Math.cos(spinAngle);
  const sinA = Math.sin(spinAngle);
  const absCos = Math.abs(cosA);
  const scaleX = Math.max(0.14, absCos);
  const rimShift = sinA * c * 0.13;
  const rx = coinSize * 0.47 * scaleX;
  const ry = coinSize * 0.47;

  // Ambient glow aura
  const aura = ctx.createRadialGradient(cx, cy, c * 0.1, cx, cy, auraRadius);
  aura.addColorStop(0, auraColorInner);
  aura.addColorStop(1, auraColorOuter);
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, auraRadius, 0, Math.PI * 2);
  ctx.fill();

  // Dynamic ground shadow that narrows as coin rotates edge-on
  ctx.fillStyle = "rgba(0,0,0,0.38)";
  ctx.beginPath();
  ctx.ellipse(
    cx,
    baseY + c * 0.41,
    c * 0.34 * (0.45 + 0.55 * scaleX),
    c * 0.12,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // 3D metallic coin edge thickness during 360-degree rotation
  const backX = cx - rimShift * 0.5;
  const frontX = cx + rimShift * 0.5;
  if (Math.abs(rimShift) > 0.4) {
    const rimGrad = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
    rimGrad.addColorStop(0, rimColors[0]);
    rimGrad.addColorStop(0.5, rimColors[1]);
    rimGrad.addColorStop(1, rimColors[2]);
    ctx.fillStyle = rimGrad;

    ctx.beginPath();
    ctx.ellipse(backX, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    const leftX = Math.min(backX, frontX);
    const rightX = Math.max(backX, frontX);
    ctx.fillRect(leftX, cy - ry, rightX - leftX, ry * 2);
  }

  // Coin face (360-degree Y-axis flip with crisp mipmap sprite)
  const mip = getCoinMipCanvas(src, coinSize * dpr);
  ctx.save();
  ctx.translate(frontX, cy);
  ctx.scale(cosA < 0 ? -scaleX : scaleX, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (mip) {
    ctx.drawImage(mip, -coinSize / 2, -coinSize / 2, coinSize, coinSize);
  } else {
    drawFallbackCoin(ctx, 0, 0, coinSize * 0.45, isGold);
  }

  // Subtle specular sheen sweep as the coin turns past oblique angles
  const sheenAlpha = 0.16 * Math.abs(sinA);
  if (sheenAlpha > 0.01) {
    ctx.fillStyle = `rgba(255, 255, 255, ${sheenAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, 0, coinSize * 0.46, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCoins(
  ctx: CanvasRenderingContext2D,
  food: Point,
  golden: GoldenApple | null,
  c: number,
  _theme: ThemeConfig,
  timeNow: number,
  dpr = 1
) {
  // Gold Bonus Coin (360° 3D spin in place)
  if (golden && golden.active) {
    const gx = (golden.x + 0.5) * c;
    const gy = (golden.y + 0.5) * c;
    const bob = Math.sin(timeNow * 0.006) * (c * 0.05);
    const coinSize = Math.round(c * 1.08);
    const auraPulse = 0.45 + 0.2 * Math.sin(timeNow * 0.008);

    drawSpinningCoin({
      ctx,
      src: "/coin-gold.png",
      cx: gx,
      cy: gy + bob,
      baseY: gy,
      c,
      coinSize,
      spinAngle: (timeNow * 0.0036) % (Math.PI * 2),
      auraColorInner: `rgba(250, 204, 21, ${auraPulse.toFixed(2)})`,
      auraColorOuter: "rgba(250, 204, 21, 0)",
      auraRadius: c * 0.94,
      rimColors: ["#fef08a", "#eab308", "#92400e"],
      isGold: true,
      dpr,
    });

    const progress = golden.timeLeft / golden.maxTime;
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = Math.max(2, c * 0.08);
    ctx.beginPath();
    ctx.arc(gx, gy + bob, c * 0.56, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.stroke();
  }

  // Regular AFR Coin (360° 3D spin in place)
  const ax = (food.x + 0.5) * c;
  const ay = (food.y + 0.5) * c;
  const coinBob = Math.sin(timeNow * 0.005) * (c * 0.045);
  const coinSize = Math.round(c * 1.04);
  const auraGlow = 0.28 + 0.12 * Math.sin(timeNow * 0.006);

  drawSpinningCoin({
    ctx,
    src: "/coin-regular.png",
    cx: ax,
    cy: ay + coinBob,
    baseY: ay,
    c,
    coinSize,
    spinAngle: (timeNow * 0.0028) % (Math.PI * 2),
    auraColorInner: `rgba(192, 132, 252, ${auraGlow.toFixed(2)})`,
    auraColorOuter: "rgba(236, 72, 153, 0)",
    auraRadius: c * 0.8,
    rimColors: ["#a5b4fc", "#a855f7", "#9d174d"],
    isGold: false,
    dpr,
  });
}

export const drawApples = drawCoins;

export function drawParticlesAndTexts(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  floatingTexts: FloatingText[],
  c: number
) {
  for (let pIdx = particles.length - 1; pIdx >= 0; pIdx--) {
    const p = particles[pIdx];
    p.x += p.vx;
    p.y += p.vy;
    if (p.gravity) p.vy += p.gravity;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.alpha -= p.decay;

    if (p.alpha <= 0) {
      particles.splice(pIdx, 1);
      continue;
    }

    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.alpha;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (let tIdx = floatingTexts.length - 1; tIdx >= 0; tIdx--) {
    const ft = floatingTexts[tIdx];
    ft.y += ft.vy;
    ft.alpha -= 0.018;

    if (ft.alpha <= 0) {
      floatingTexts.splice(tIdx, 1);
      continue;
    }

    ctx.save();
    ctx.font = `900 ${Math.round(c * 0.7)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(0,0,0,0.85)";
    ctx.lineWidth = Math.max(2.5, c * 0.14);
    ctx.globalAlpha = ft.alpha;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

export function drawReadyHint(
  ctx: CanvasRenderingContext2D,
  cols: number,
  rows: number,
  c: number,
  timeNow: number
) {
  ctx.save();
  const pulse = 0.8 + Math.sin(timeNow * 0.006) * 0.2;
  ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
  ctx.font = `bold ${Math.max(12, Math.round(c * 0.52))}px sans-serif`;
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0,0,0,0.9)";
  ctx.shadowBlur = 6;
  ctx.fillText("👆 Swipe or tap D-Pad to move", (cols * c) / 2, Math.round((rows - 2.5) * c));
  ctx.restore();
}

export function drawResumeGraceOverlay(
  ctx: CanvasRenderingContext2D,
  head: Point,
  dir: Direction,
  width: number,
  height: number,
  c: number,
  accent: string,
  graceMs: number
) {
  const countNum = Math.ceil(graceMs / 400);
  const hx = (head.x + dir.x * 1.15 + 0.5) * c;
  const hy = (head.y + dir.y * 1.15 + 0.5) * c;

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(Math.atan2(dir.y, dir.x));
  ctx.fillStyle = "rgba(52, 211, 153, 0.85)";
  ctx.beginPath();
  ctx.moveTo(c * 0.28, 0);
  ctx.lineTo(-c * 0.14, -c * 0.18);
  ctx.lineTo(-c * 0.14, c * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, Math.max(24, c * 1.15), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${Math.max(22, Math.round(c * 1.1))}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(countNum), width / 2, height / 2 + 1);
  ctx.restore();
}
