import type { EmotionId, OledColor, SilhouetteMode } from '../types/bot';

export interface OledRenderParams {
  emotion: EmotionId;
  silhouette: SilhouetteMode;
  oledColor: OledColor;
  pixelGrid: boolean;
  lookX: number; // -1..1
  lookY: number; // -1..1
  blinkAmount: number; // 0 (open) .. 1 (closed)
  timeMs: number;
  batteryPercent: number;
  isCharging: boolean;
  distanceMm: number;
}

const OLED_WIDTH = 128;
const OLED_HEIGHT = 64;

const COLOR_MAP: Record<OledColor, { fg: string; glow: string; dim: string }> = {
  ice_blue: {
    fg: '#7DD3FC',
    glow: 'rgba(56, 189, 248, 0.32)',
    dim: '#1E3A5F',
  },
  crisp_white: {
    fg: '#F8FAFC',
    glow: 'rgba(248, 250, 252, 0.28)',
    dim: '#334155',
  },
  amber: {
    fg: '#FCD34D',
    glow: 'rgba(245, 158, 11, 0.32)',
    dim: '#451A03',
  },
};

// Offscreen 128x64 buffer for authentic pixelation
let offscreenCanvas: HTMLCanvasElement | null = null;

function getOffscreenContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!offscreenCanvas) {
    offscreenCanvas = document.createElement('canvas');
    offscreenCanvas.width = OLED_WIDTH;
    offscreenCanvas.height = OLED_HEIGHT;
  }
  return offscreenCanvas.getContext('2d', { willReadFrequently: false });
}

function drawRoundedRectPixels(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.max(1, Math.round(w));
  const rh = Math.max(1, Math.round(h));
  const rad = Math.min(r, rw / 2, rh / 2);

  ctx.beginPath();
  ctx.moveTo(rx + rad, ry);
  ctx.lineTo(rx + rw - rad, ry);
  ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rad);
  ctx.lineTo(rx + rw, ry + rh - rad);
  ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rad, ry + rh);
  ctx.lineTo(rx + rad, ry + rh);
  ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rad);
  ctx.lineTo(rx, ry + rad);
  ctx.quadraticCurveTo(rx, ry, rx + rad, ry);
  ctx.closePath();
  ctx.fill();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const s = size;
  ctx.fillRect(Math.round(cx - s), Math.round(cy - s / 2), s, s / 2);
  ctx.fillRect(Math.round(cx + 1), Math.round(cy - s / 2), s, s / 2);
  ctx.fillRect(Math.round(cx - s - 1), Math.round(cy), s * 2 + 2, Math.max(2, s / 2));
  ctx.fillRect(Math.round(cx - s + 1), Math.round(cy + s / 2), s * 2 - 2, 2);
  ctx.fillRect(Math.round(cx - 1), Math.round(cy + s / 2 + 2), 3, 2);
}

export function renderOledFrame(
  targetCanvas: HTMLCanvasElement,
  params: OledRenderParams
) {
  const off = getOffscreenContext();
  const targetCtx = targetCanvas.getContext('2d');
  if (!off || !targetCtx) return;

  const palette = COLOR_MAP[params.oledColor];
  const t = params.timeMs / 1000;

  // Clear 128x64 monochrome OLED buffer
  off.fillStyle = '#04070D';
  off.fillRect(0, 0, OLED_WIDTH, OLED_HEIGHT);

  off.fillStyle = palette.fg;
  off.strokeStyle = palette.fg;
  off.lineWidth = 2;

  const { emotion, blinkAmount, lookX, lookY, silhouette } = params;
  const pxOffset = Math.round(lookX * 4);
  const pyOffset = Math.round(lookY * 2.5);

  const leftEyeX = 36 + pxOffset;
  const rightEyeX = 92 + pxOffset;
  const baseEyeY = 26 + pyOffset;

  // Subtle idle breathing bounce
  const breath = Math.round(Math.sin(t * 2.4) * 0.8);
  const eyeY = baseEyeY + breath;

  // 1. Draw Eyes based on Emotion
  if (blinkAmount > 0.82) {
    // Closed blink line
    off.fillRect(leftEyeX - 12, eyeY, 24, 3);
    off.fillRect(rightEyeX - 12, eyeY, 24, 3);
  } else if (emotion === 'happy' || emotion === 'purring') {
    // Joyful upward ^_^ arcs
    for (const cx of [leftEyeX, rightEyeX]) {
      off.beginPath();
      off.lineWidth = 3;
      off.arc(cx, eyeY + 5, 11, Math.PI * 1.12, Math.PI * 1.88, false);
      off.stroke();
    }
    // Floating little heart on purring
    if (emotion === 'purring') {
      const floatY = Math.round(Math.sin(t * 4) * 2);
      drawHeart(off, 64, 10 + floatY, 3);
    }
  } else if (emotion === 'sleepy' || emotion === 'low_battery') {
    // Half-lidded drooping eyes
    const openH = emotion === 'low_battery' ? 6 : 8;
    drawRoundedRectPixels(off, leftEyeX - 12, eyeY + 2, 24, openH, 3);
    drawRoundedRectPixels(off, rightEyeX - 12, eyeY + 2, 24, openH, 3);
    // Heavy upper lid bar
    off.fillStyle = '#04070D';
    off.fillRect(leftEyeX - 14, eyeY - 4, 28, 7);
    off.fillRect(rightEyeX - 14, eyeY - 4, 28, 7);
    off.fillStyle = palette.fg;

    if (emotion === 'sleepy') {
      // Animated Zzz
      const zShift = Math.floor(t * 2) % 3;
      off.font = 'bold 8px monospace';
      off.fillText('z', 106, 16 - zShift * 2);
      off.font = 'bold 10px monospace';
      off.fillText('Z', 113, 12 - zShift * 2);
    }
  } else if (emotion === 'annoyed') {
    // Slanted inward angry/grumpy eyes
    drawRoundedRectPixels(off, leftEyeX - 12, eyeY - 6, 24, 16, 4);
    drawRoundedRectPixels(off, rightEyeX - 12, eyeY - 6, 24, 16, 4);
    // Cut angry diagonal brows out of top
    off.fillStyle = '#04070D';
    off.beginPath();
    off.moveTo(leftEyeX - 14, eyeY - 9);
    off.lineTo(leftEyeX + 14, eyeY - 1);
    off.lineTo(leftEyeX + 14, eyeY - 12);
    off.closePath();
    off.fill();

    off.beginPath();
    off.moveTo(rightEyeX + 14, eyeY - 9);
    off.lineTo(rightEyeX - 14, eyeY - 1);
    off.lineTo(rightEyeX - 14, eyeY - 12);
    off.closePath();
    off.fill();
    off.fillStyle = palette.fg;
  } else if (emotion === 'startled') {
    // Wide tall eyes with tiny dark pupils
    drawRoundedRectPixels(off, leftEyeX - 13, eyeY - 14, 26, 28, 8);
    drawRoundedRectPixels(off, rightEyeX - 13, eyeY - 14, 26, 28, 8);
    off.fillStyle = '#04070D';
    drawRoundedRectPixels(off, leftEyeX - 3, eyeY - 3, 6, 6, 2);
    drawRoundedRectPixels(off, rightEyeX - 3, eyeY - 3, 6, 6, 2);
    off.fillStyle = palette.fg;
    // Exclamation mark
    off.fillRect(63, 4, 3, 7);
    off.fillRect(63, 13, 3, 2);
  } else if (emotion === 'curious') {
    // Asymmetric curious eyes (left slightly larger, right cocked brow)
    const blinkH = Math.max(3, Math.round(24 * (1 - blinkAmount)));
    drawRoundedRectPixels(off, leftEyeX - 13, eyeY - blinkH / 2, 26, blinkH, 7);
    const rightH = Math.max(3, Math.round(18 * (1 - blinkAmount)));
    drawRoundedRectPixels(off, rightEyeX - 11, eyeY - rightH / 2 + 2, 22, rightH, 6);

    // Cute catchlight pupil glint
    if (blinkAmount < 0.4) {
      off.fillStyle = '#04070D';
      off.fillRect(leftEyeX - 4, eyeY - 5, 4, 4);
      off.fillRect(rightEyeX - 3, eyeY - 3, 3, 3);
      off.fillStyle = palette.fg;
    }
  } else {
    // Neutral / attentive default: big expressive rounded squares with subtle glints
    const eyeH = Math.max(3, Math.round(22 * (1 - blinkAmount)));
    const eyeW = 24;
    drawRoundedRectPixels(off, leftEyeX - eyeW / 2, eyeY - eyeH / 2, eyeW, eyeH, 6);
    drawRoundedRectPixels(off, rightEyeX - eyeW / 2, eyeY - eyeH / 2, eyeW, eyeH, 6);

    if (blinkAmount < 0.35) {
      off.fillStyle = '#04070D';
      off.fillRect(leftEyeX - 6, eyeY - 6, 4, 4);
      off.fillRect(rightEyeX - 6, eyeY - 6, 4, 4);
      off.fillStyle = palette.fg;
    }
  }

  // 2. Nose & Mouth (Cat ':3' vs Bat cute fangs!)
  const mouthY = 47 + breath;
  const mouthX = 64 + Math.round(pxOffset * 0.5);

  // Tiny nose triangle
  off.fillRect(mouthX - 2, mouthY - 5, 4, 2);
  off.fillRect(mouthX - 1, mouthY - 3, 2, 1);

  if (emotion === 'startled') {
    // Surprised 'o' mouth
    off.beginPath();
    off.lineWidth = 2;
    off.arc(mouthX, mouthY + 3, 4, 0, Math.PI * 2);
    off.stroke();
  } else if (emotion === 'annoyed') {
    // Grumpy wavy frown
    off.beginPath();
    off.lineWidth = 2;
    off.moveTo(mouthX - 8, mouthY + 4);
    off.lineTo(mouthX - 3, mouthY + 1);
    off.lineTo(mouthX + 3, mouthY + 1);
    off.lineTo(mouthX + 8, mouthY + 4);
    off.stroke();
  } else if (emotion === 'sleepy' || emotion === 'low_battery') {
    // Small flat sleepy mouth
    off.fillRect(mouthX - 4, mouthY + 2, 8, 2);
  } else if (emotion === 'curious') {
    // Tilted 'w' / 'o'
    off.beginPath();
    off.lineWidth = 2;
    off.arc(mouthX + 2, mouthY + 2, 3, 0, Math.PI * 2);
    off.stroke();
  } else {
    // Classic ':3' cat mouth, with tiny bat fangs if silhouette === 'bat'
    off.beginPath();
    off.lineWidth = 2;
    off.arc(mouthX - 4, mouthY + 1, 4, 0.1 * Math.PI, 0.9 * Math.PI);
    off.stroke();
    off.beginPath();
    off.arc(mouthX + 4, mouthY + 1, 4, 0.1 * Math.PI, 0.9 * Math.PI);
    off.stroke();

    if (silhouette === 'bat') {
      // Cute 2px tiny bat fangs
      off.fillRect(mouthX - 6, mouthY + 4, 2, 3);
      off.fillRect(mouthX + 4, mouthY + 4, 2, 3);
    }
  }

  // Whiskers on cheeks (subtle 2px lines)
  if (silhouette === 'cat') {
    off.fillRect(8, 40 + breath, 7, 1);
    off.fillRect(9, 45 + breath, 6, 1);
    off.fillRect(113, 40 + breath, 7, 1);
    off.fillRect(113, 45 + breath, 6, 1);
  }

  // 3. Minimal Top-Corner Hardware Status Glyphs (authentic OLED micro-HUD)
  // Battery icon (top right: x=110..124, y=3..9)
  off.strokeStyle = palette.fg;
  off.lineWidth = 1;
  off.strokeRect(111.5, 3.5, 11, 6);
  off.fillRect(123, 5, 2, 3);
  const fillW = Math.max(0, Math.round((params.batteryPercent / 100) * 9));
  if (params.batteryPercent > 15 || Math.floor(t * 2) % 2 === 0) {
    off.fillRect(112, 4, fillW, 5);
  }

  // Charging bolt if USB-C plugged in
  if (params.isCharging) {
    off.fillRect(104, 3, 2, 3);
    off.fillRect(103, 5, 4, 1);
    off.fillRect(105, 6, 2, 3);
  }

  // Proximity indicator dot in top-left when VL53L0X detects person < 450 mm
  if (params.distanceMm < 450) {
    const bars = params.distanceMm < 180 ? 3 : params.distanceMm < 320 ? 2 : 1;
    for (let b = 0; b < bars; b++) {
      off.fillRect(4 + b * 3, 8 - b * 2, 2, 2 + b * 2);
    }
  }

  // 4. Blit 128x64 crisp buffer onto high-res target canvas
  const w = targetCanvas.width;
  const h = targetCanvas.height;

  targetCtx.clearRect(0, 0, w, h);
  targetCtx.imageSmoothingEnabled = false;
  targetCtx.drawImage(offscreenCanvas!, 0, 0, w, h);

  // Optional subtle OLED pixel-matrix grid overlay
  if (params.pixelGrid) {
    const scaleX = w / OLED_WIDTH;
    const scaleY = h / OLED_HEIGHT;
    targetCtx.fillStyle = 'rgba(2, 6, 23, 0.36)';
    for (let gx = 0; gx < OLED_WIDTH; gx++) {
      targetCtx.fillRect(Math.round(gx * scaleX), 0, 1, h);
    }
    for (let gy = 0; gy < OLED_HEIGHT; gy++) {
      targetCtx.fillRect(0, Math.round(gy * scaleY), w, 1);
    }
  }
}
