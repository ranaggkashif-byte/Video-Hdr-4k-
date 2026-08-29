import { ColorGradeSettings, VisualEffectSettings } from '../types';

export interface FXEngineRenderOptions {
  video: HTMLVideoElement | HTMLCanvasElement;
  sourceWidth: number;
  sourceHeight: number;
  destCanvas: HTMLCanvasElement;
  colorSettings: ColorGradeSettings;
  effectSettings: VisualEffectSettings;
  splitPosition: number; // 0 to 1 (0.5 is half/half)
  splitMode: 'split' | 'side-by-side' | 'full-after' | 'full-before';
  currentTime: number;
  isPaused: boolean;
}

// Reusable offscreen buffers to avoid memory allocation every frame
let offscreenCanvas: HTMLCanvasElement | null = null;
let offscreenCtx: CanvasRenderingContext2D | null = null;
let effectCanvas: HTMLCanvasElement | null = null;
let effectCtx: CanvasRenderingContext2D | null = null;

function getOffscreen(width: number, height: number) {
  if (!offscreenCanvas) {
    offscreenCanvas = document.createElement('canvas');
    offscreenCtx = offscreenCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (offscreenCanvas.width !== width || offscreenCanvas.height !== height) {
    offscreenCanvas.width = width;
    offscreenCanvas.height = height;
  }
  return { canvas: offscreenCanvas, ctx: offscreenCtx! };
}

function getEffectOffscreen(width: number, height: number) {
  if (!effectCanvas) {
    effectCanvas = document.createElement('canvas');
    effectCtx = effectCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (effectCanvas.width !== width || effectCanvas.height !== height) {
    effectCanvas.width = width;
    effectCanvas.height = height;
  }
  return { canvas: effectCanvas, ctx: effectCtx! };
}

// RGB to HSL and back for Hue Shift
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hue2rgb(p: number, q: number, t: number): number {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  let r: number, g: number, b: number;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

// Core Image Color Grading Engine
export function applyColorGrade(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  settings: ColorGradeSettings,
  time: number
) {
  try {
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;
    const len = data.length;

    const tempFactor = settings.temperature / 100; // -0.5 to 0.5
    const tintFactor = settings.tint / 100; // -0.5 to 0.5
    const expMult = Math.pow(2, settings.exposure);
    const contrast = settings.contrast;
    const saturation = settings.saturation;
    const highlights = settings.highlights / 100;
    const shadows = settings.shadows / 100;
    const hueShiftNorm = settings.hueShift / 360;
    const grainAmount = settings.grain;

    // Pre-calculate temp/tint RGB offsets
    const rTemp = tempFactor > 0 ? 1 + tempFactor * 0.4 : 1 + tempFactor * 0.2;
    const bTemp = tempFactor < 0 ? 1 - tempFactor * 0.4 : 1 - tempFactor * 0.2;
    const gTint = tintFactor < 0 ? 1 - tintFactor * 0.3 : 1;
    const mTintR = tintFactor > 0 ? 1 + tintFactor * 0.25 : 1;
    const mTintB = tintFactor > 0 ? 1 + tintFactor * 0.25 : 1;

    for (let i = 0; i < len; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      // 1. Exposure
      r *= expMult;
      g *= expMult;
      b *= expMult;

      // 2. Temperature & Tint
      r *= rTemp * mTintR;
      g *= gTint;
      b *= bTemp * mTintB;

      // 3. Contrast (midpoint 128)
      r = (r - 128) * contrast + 128;
      g = (g - 128) * contrast + 128;
      b = (b - 128) * contrast + 128;

      // 4. Highlights & Shadows
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (lum < 128 && shadows !== 0) {
        const shadowFactor = 1 + shadows * (1 - lum / 128);
        r *= shadowFactor;
        g *= shadowFactor;
        b *= shadowFactor;
      } else if (lum >= 128 && highlights !== 0) {
        const highlightFactor = 1 + highlights * ((lum - 128) / 128);
        r *= highlightFactor;
        g *= highlightFactor;
        b *= highlightFactor;
      }

      // 5. Saturation
      if (saturation !== 1.0) {
        const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        r = gray + (r - gray) * saturation;
        g = gray + (g - gray) * saturation;
        b = gray + (b - gray) * saturation;
      }

      // 6. Hue Shift (if non-zero)
      if (hueShiftNorm !== 0) {
        const [h, s, l] = rgbToHsl(Math.min(255, Math.max(0, r)), Math.min(255, Math.max(0, g)), Math.min(255, Math.max(0, b)));
        let newH = h + hueShiftNorm;
        if (newH < 0) newH += 1;
        if (newH > 1) newH -= 1;
        const [nr, ng, nb] = hslToRgb(newH, s, l);
        r = nr;
        g = ng;
        b = nb;
      }

      // 7. Film Grain
      if (grainAmount > 0) {
        const noise = ((Math.random() - 0.5) * 60) * grainAmount;
        r += noise;
        g += noise;
        b += noise;
      }

      data[i] = Math.min(255, Math.max(0, r));
      data[i + 1] = Math.min(255, Math.max(0, g));
      data[i + 2] = Math.min(255, Math.max(0, b));
    }

    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Graceful fallback for cross-origin or hardware-accelerated filters
    ctx.save();
    const brightnessVal = Math.pow(2, settings.exposure) * 100;
    const contrastVal = settings.contrast * 100;
    const saturateVal = settings.saturation * 100;
    const hueVal = settings.hueShift;
    ctx.filter = `brightness(${brightnessVal}%) contrast(${contrastVal}%) saturate(${saturateVal}%) hue-rotate(${hueVal}deg)`;
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.restore();
  }

  // 8. Vignette
  if (settings.vignette > 0) {
    ctx.save();
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.sqrt(cx * cx + cy * cy);
    const grad = ctx.createRadialGradient(cx, cy, radius * (1 - settings.vignette * 0.7), cx, cy, radius);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, `rgba(0, 0, 0, ${settings.vignette * 0.85})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 9. Halation Bloom
  if (settings.bloom > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = settings.bloom * 0.4;
    ctx.filter = `blur(${Math.max(4, width * 0.02)}px)`;
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.restore();
  }
}

// Visual Effects Renderer
export function applyVisualEffect(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  effect: VisualEffectSettings,
  time: number
) {
  if (effect.type === 'none' || effect.intensity <= 0) {
    return;
  }

  const intensity = effect.intensity;
  const speed = effect.speed;
  const sec = effect.secondaryOption;
  const t = time * speed;

  switch (effect.type) {
    case 'cartoon': {
      try {
        // Cel-shading posterize + edge contours
        const imgData = ctx.getImageData(0, 0, width, height);
        const data = imgData.data;
        const levels = Math.max(3, Math.round(8 - intensity * 4));
        const step = 255 / levels;

        // Color posterization
        for (let i = 0; i < data.length; i += 4) {
          data[i] = Math.floor(data[i] / step) * step;
          data[i + 1] = Math.floor(data[i + 1] / step) * step;
          data[i + 2] = Math.floor(data[i + 2] / step) * step;
        }
        ctx.putImageData(imgData, 0, 0);

        // Black ink contours via Sobel edge detection overlay
        const edgeCanvas = document.createElement('canvas');
        edgeCanvas.width = width;
        edgeCanvas.height = height;
        const edgeCtx = edgeCanvas.getContext('2d')!;
        edgeCtx.drawImage(ctx.canvas, 0, 0);
        const edgeData = edgeCtx.getImageData(0, 0, width, height);
        const ed = edgeData.data;
        const outData = ctx.createImageData(width, height);
        const od = outData.data;

        const threshold = 40 * (1 - sec * 0.5);
        for (let y = 1; y < height - 1; y += 2) {
          for (let x = 1; x < width - 1; x += 2) {
            const idx = (y * width + x) * 4;
            const idxRight = (y * width + (x + 1)) * 4;
            const idxDown = ((y + 1) * width + x) * 4;

            const lum = ed[idx] * 0.3 + ed[idx + 1] * 0.59 + ed[idx + 2] * 0.11;
            const lumR = ed[idxRight] * 0.3 + ed[idxRight + 1] * 0.59 + ed[idxRight + 2] * 0.11;
            const lumD = ed[idxDown] * 0.3 + ed[idxDown + 1] * 0.59 + ed[idxDown + 2] * 0.11;

            const diff = Math.abs(lum - lumR) + Math.abs(lum - lumD);
            if (diff > threshold) {
              od[idx] = 0;
              od[idx + 1] = 0;
              od[idx + 2] = 0;
              od[idx + 3] = 255 * intensity;
              // thicken contour
              od[idxRight + 3] = 255 * intensity;
              od[idxDown + 3] = 255 * intensity;
            }
          }
        }
        edgeCtx.putImageData(outData, 0, 0);
        ctx.drawImage(edgeCanvas, 0, 0);
      } catch {
        ctx.save();
        ctx.filter = `contrast(${1.8 + intensity * 0.5}) saturate(${1.6})`;
        ctx.drawImage(ctx.canvas, 0, 0);
        ctx.restore();
      }
      break;
    }

    case 'cartoon3d': {
      // 3D Toon Shader with specular highlights and luminous plastic glow
      ctx.save();
      // Smooth rim light
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = intensity * 0.45;
      const rimGrad = ctx.createLinearGradient(0, 0, width, height);
      rimGrad.addColorStop(0, 'rgba(255, 180, 220, 0.8)');
      rimGrad.addColorStop(0.5, 'rgba(0, 200, 255, 0.3)');
      rimGrad.addColorStop(1, 'rgba(255, 230, 100, 0.7)');
      ctx.fillStyle = rimGrad;
      ctx.fillRect(0, 0, width, height);

      // Specular highlight boost
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = intensity * 0.6;
      ctx.filter = `contrast(${1.4 + sec * 0.4}) saturate(${1.3})`;
      ctx.drawImage(ctx.canvas, 0, 0);
      ctx.restore();
      break;
    }

    case 'anime': {
      // Anime aesthetic: vibrant sky gradient tint, manga edge shine, pastel bloom
      ctx.save();
      // Sky/Atmosphere pastel tint
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = intensity * 0.35;
      const animeGrad = ctx.createLinearGradient(0, 0, 0, height);
      animeGrad.addColorStop(0, 'rgba(96, 165, 250, 0.8)'); // anime cyan sky
      animeGrad.addColorStop(0.6, 'rgba(244, 114, 182, 0.4)'); // pastel pink horizon
      animeGrad.addColorStop(1, 'rgba(251, 191, 36, 0.5)'); // golden warmth
      ctx.fillStyle = animeGrad;
      ctx.fillRect(0, 0, width, height);

      // Dreamy bloom
      ctx.globalCompositeOperation = 'lighten';
      ctx.globalAlpha = intensity * 0.5;
      ctx.filter = `blur(${Math.max(6, width * 0.015)}px) brightness(1.2) contrast(1.1)`;
      ctx.drawImage(ctx.canvas, 0, 0);

      // Floating anime sparkles
      const numStars = Math.floor(12 * intensity);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#60a5fa';
      ctx.shadowBlur = 10;
      for (let i = 0; i < numStars; i++) {
        const x = (Math.sin(t * 0.8 + i * 2.3) * 0.45 + 0.5) * width;
        const y = ((t * 0.15 + i * 0.2) % 1) * height;
        const size = (Math.sin(t * 3 + i) * 0.5 + 0.8) * 3.5;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'comic': {
      // Pop-art Halftone dot pattern (Roy Lichtenstein style)
      ctx.save();
      const dotSize = Math.max(4, Math.round(8 * (1 - sec * 0.5)));
      const patternCanvas = document.createElement('canvas');
      patternCanvas.width = dotSize * 2;
      patternCanvas.height = dotSize * 2;
      const pCtx = patternCanvas.getContext('2d')!;
      pCtx.fillStyle = 'rgba(0, 0, 0, 0.15)';
      pCtx.beginPath();
      pCtx.arc(dotSize, dotSize, dotSize * 0.45 * intensity, 0, Math.PI * 2);
      pCtx.fill();

      const pattern = ctx.createPattern(patternCanvas, 'repeat');
      if (pattern) {
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, width, height);
      }

      // Comic ink contrast boost
      ctx.globalCompositeOperation = 'source-over';
      ctx.filter = `contrast(${1.4 + intensity * 0.5}) saturate(${1.5})`;
      ctx.drawImage(ctx.canvas, 0, 0);

      // Comic border panel frame
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 6 * intensity;
      ctx.strokeRect(0, 0, width, height);
      ctx.restore();
      break;
    }

    case 'glitch': {
      // RGB Chromatic Aberration Split + Horizontal Tearing
      const splitAmount = Math.round(18 * intensity * (1 + Math.sin(t * 8) * 0.5));
      const { canvas: tempCanvas, ctx: tempCtx } = getOffscreen(width, height);
      tempCtx.drawImage(ctx.canvas, 0, 0);

      // Red channel shift left
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = 'rgba(255, 0, 50, 0.7)';
      ctx.drawImage(tempCanvas, -splitAmount, 0);

      // Blue channel shift right
      ctx.fillStyle = 'rgba(0, 220, 255, 0.7)';
      ctx.drawImage(tempCanvas, splitAmount, 0);

      // Horizontal scanline tearing bars
      const numSlices = Math.floor(6 * intensity);
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < numSlices; i++) {
        const sliceY = (Math.sin(t * 4 + i * 1.7) * 0.5 + 0.5) * (height - 30);
        const sliceH = 8 + Math.random() * 20 * intensity;
        const sliceShift = (Math.random() - 0.5) * 45 * intensity;
        ctx.drawImage(tempCanvas, 0, sliceY, width, sliceH, sliceShift, sliceY, width, sliceH);
      }

      // Digital Noise lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      for (let y = 0; y < height; y += 4) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'blur': {
      // Cinematic Depth of field / Anamorphic Bokeh blur
      ctx.save();
      const blurRadius = Math.max(3, Math.round(16 * intensity * sec));
      ctx.globalAlpha = intensity * 0.7;
      ctx.filter = `blur(${blurRadius}px)`;
      ctx.drawImage(ctx.canvas, 0, 0);

      // Central sharp circle mask (focus ring)
      ctx.globalCompositeOperation = 'destination-out';
      const cx = width / 2;
      const cy = height / 2;
      const focusRad = Math.min(width, height) * 0.3;
      const maskGrad = ctx.createRadialGradient(cx, cy, focusRad * 0.3, cx, cy, focusRad);
      maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
      maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = maskGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, focusRad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'vhs': {
      // 1989 VCR Tape look: tracking lines, color bleed, scanlines, OSD timestamp
      ctx.save();
      // Scanlines
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      for (let y = 0; y < height; y += 3) {
        ctx.fillRect(0, y, width, 1);
      }

      // Tracking distortion band at bottom
      const trackingY = height - 40 - Math.sin(t * 3) * 20;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.fillRect(0, trackingY, width, 12);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.fillRect(0, trackingY + 12, width, 6);

      // VHS Color Noise
      const noiseGrad = ctx.createLinearGradient(0, 0, width, 0);
      noiseGrad.addColorStop(0, 'rgba(255,0,0,0.06)');
      noiseGrad.addColorStop(0.5, 'rgba(0,255,0,0.06)');
      noiseGrad.addColorStop(1, 'rgba(0,0,255,0.06)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = noiseGrad;
      ctx.fillRect(0, 0, width, height);

      // VHS On-Screen Display (OSD) Timestamp
      if (effect.showVhsTimestamp) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#00ff66';
        ctx.shadowBlur = 8;
        ctx.font = '700 20px "JetBrains Mono", monospace';
        const vhsText = effect.vhsText || 'PLAY ▶ 00:24:19';
        ctx.fillText(vhsText, 32, 54);

        // Date stamp
        const now = new Date();
        const dateStr = `OCT 14 1989 • SP 4:3`;
        ctx.font = '600 14px "JetBrains Mono", monospace';
        ctx.fillText(dateStr, 32, height - 32);

        // Battery icon
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(width - 70, 36, 36, 18);
        ctx.fillRect(width - 66, 40, 20, 10);
        ctx.fillRect(width - 34, 42, 4, 6);
      }
      ctx.restore();
      break;
    }

    case 'shake': {
      // Dynamic camera shake with rotational & translational jitter
      const shakeMag = 20 * intensity;
      const dx = (Math.sin(t * 14) * 0.7 + Math.cos(t * 22) * 0.3) * shakeMag;
      const dy = (Math.cos(t * 17) * 0.7 + Math.sin(t * 27) * 0.3) * shakeMag;
      const rot = Math.sin(t * 11) * 0.03 * intensity;

      const { canvas: tempCanvas, ctx: tempCtx } = getOffscreen(width, height);
      tempCtx.drawImage(ctx.canvas, 0, 0);

      ctx.save();
      ctx.clearRect(0, 0, width, height);
      ctx.translate(width / 2 + dx, height / 2 + dy);
      ctx.rotate(rot);
      ctx.drawImage(tempCanvas, -width / 2, -height / 2, width, height);
      ctx.restore();
      break;
    }

    case 'flash': {
      // Rhythmic strobe flash beat
      const flashPulse = Math.pow(Math.max(0, Math.sin(t * 6)), 8) * intensity;
      if (flashPulse > 0.05) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = `rgba(255, 250, 240, ${flashPulse * 0.85})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
      break;
    }

    case 'sparkle': {
      // Kirakira diamond sparkle stars tracking highlights
      ctx.save();
      const numSparkles = Math.floor(16 * intensity);
      for (let i = 0; i < numSparkles; i++) {
        const sx = ((Math.sin(t * 0.5 + i * 1.9) * 0.45 + 0.5) * width);
        const sy = ((Math.cos(t * 0.7 + i * 2.7) * 0.45 + 0.5) * height);
        const starSize = (Math.sin(t * 4 + i) * 0.5 + 0.5) * 14 * sec + 4;
        const starAngle = t * 2 + i;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(starAngle);
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#f472b6';
        ctx.shadowBlur = 12;

        // 4-point Diamond Star
        ctx.beginPath();
        ctx.moveTo(0, -starSize);
        ctx.quadraticCurveTo(0, 0, starSize, 0);
        ctx.quadraticCurveTo(0, 0, 0, starSize);
        ctx.quadraticCurveTo(0, 0, -starSize, 0);
        ctx.quadraticCurveTo(0, 0, 0, -starSize);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    case 'lightEffects': {
      // Anamorphic horizontal lens flare + warm golden light leak blobs
      ctx.save();
      // Horizontal Anamorphic Cyan Streak
      const flareY = height * 0.45 + Math.sin(t * 0.8) * 40;
      const flareGrad = ctx.createLinearGradient(0, flareY, width, flareY);
      flareGrad.addColorStop(0, 'rgba(0, 220, 255, 0)');
      flareGrad.addColorStop(0.3, 'rgba(0, 220, 255, 0.4)');
      flareGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.9)');
      flareGrad.addColorStop(0.7, 'rgba(0, 220, 255, 0.4)');
      flareGrad.addColorStop(1, 'rgba(0, 220, 255, 0)');

      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = flareGrad;
      ctx.fillRect(0, flareY - 3, width, 6);

      // Warm optical light leak at top-right
      const leakX = width * 0.8 + Math.cos(t * 0.5) * 60;
      const leakY = height * 0.2 + Math.sin(t * 0.6) * 40;
      const leakRad = Math.min(width, height) * 0.65;
      const leakGrad = ctx.createRadialGradient(leakX, leakY, 10, leakX, leakY, leakRad);
      leakGrad.addColorStop(0, `rgba(255, 140, 40, ${0.6 * intensity})`);
      leakGrad.addColorStop(0.5, `rgba(255, 80, 160, ${0.3 * intensity})`);
      leakGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = leakGrad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      break;
    }

    case 'aiEffects': {
      // Cyberpunk neural matrix aura, neon edge wireframe pulse
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      // Futuristic HUD Grid Overlay
      ctx.strokeStyle = `rgba(168, 85, 247, ${0.2 * intensity})`;
      ctx.lineWidth = 1;
      const gridSize = 40;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Pulsing AI target reticle
      const cx = width / 2;
      const cy = height / 2;
      const reticleRad = 80 + Math.sin(t * 3) * 15;
      ctx.strokeStyle = `rgba(6, 182, 212, ${0.75 * intensity})`;
      ctx.lineWidth = 2;
      ctx.shadowColor = '#06b6d4';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(cx, cy, reticleRad, t, t + Math.PI * 1.5);
      ctx.stroke();

      // Cyber scan beam
      const beamY = ((t * 0.4) % 1) * height;
      const beamGrad = ctx.createLinearGradient(0, beamY - 20, 0, beamY + 20);
      beamGrad.addColorStop(0, 'rgba(168, 85, 247, 0)');
      beamGrad.addColorStop(0.5, `rgba(168, 85, 247, ${0.7 * intensity})`);
      beamGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(0, beamY - 20, width, 40);

      // AI Badge
      ctx.fillStyle = '#06b6d4';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText(`AI NEURAL LOOK ENGINE v3.7 • SCANNING`, 24, height - 24);
      ctx.restore();
      break;
    }
  }
}

// Master Render Loop Dispatcher
export function renderMasterFrame(options: FXEngineRenderOptions) {
  const {
    video,
    sourceWidth,
    sourceHeight,
    destCanvas,
    colorSettings,
    effectSettings,
    splitPosition,
    splitMode,
    currentTime,
  } = options;

  if (destCanvas.width !== sourceWidth || destCanvas.height !== sourceHeight) {
    destCanvas.width = sourceWidth;
    destCanvas.height = sourceHeight;
  }

  const destCtx = destCanvas.getContext('2d', { willReadFrequently: true });
  if (!destCtx) return;

  const width = sourceWidth;
  const height = sourceHeight;

  if (splitMode === 'full-before') {
    // Pure original video without grading
    destCtx.drawImage(video, 0, 0, width, height);
    return;
  }

  // Draw source to effect offscreen canvas
  const { canvas: procCanvas, ctx: procCtx } = getEffectOffscreen(width, height);
  procCtx.drawImage(video, 0, 0, width, height);

  // Apply Color Grading
  applyColorGrade(procCtx, width, height, colorSettings, currentTime);

  // Apply Visual Effects
  applyVisualEffect(procCtx, width, height, effectSettings, currentTime);

  if (splitMode === 'full-after') {
    // Output full graded & effect frame
    destCtx.drawImage(procCanvas, 0, 0, width, height);
    return;
  }

  if (splitMode === 'side-by-side') {
    // Left half: Original, Right half: Graded
    destCtx.clearRect(0, 0, width, height);
    // Draw original scaled left
    destCtx.drawImage(video, 0, 0, width / 2, height);
    // Draw processed scaled right
    destCtx.drawImage(procCanvas, width / 2, 0, width / 2, height);
    // Divider
    destCtx.strokeStyle = '#ffffff';
    destCtx.lineWidth = 2;
    destCtx.beginPath();
    destCtx.moveTo(width / 2, 0);
    destCtx.lineTo(width / 2, height);
    destCtx.stroke();
    return;
  }

  // Split-slider mode (interactive swipe)
  const splitX = Math.round(width * splitPosition);

  // 1. Draw processed on full canvas
  destCtx.drawImage(procCanvas, 0, 0, width, height);

  // 2. Draw original video clipped on left side
  if (splitX > 0) {
    destCtx.save();
    destCtx.beginPath();
    destCtx.rect(0, 0, splitX, height);
    destCtx.clip();
    destCtx.drawImage(video, 0, 0, width, height);
    destCtx.restore();
  }

  // 3. Draw Split Line & Handle
  destCtx.save();
  destCtx.strokeStyle = '#ffffff';
  destCtx.lineWidth = 2;
  destCtx.shadowColor = 'rgba(0, 0, 0, 0.8)';
  destCtx.shadowBlur = 6;
  destCtx.beginPath();
  destCtx.moveTo(splitX, 0);
  destCtx.lineTo(splitX, height);
  destCtx.stroke();

  // Handle knob
  const knobY = height / 2;
  destCtx.fillStyle = '#ffffff';
  destCtx.beginPath();
  destCtx.arc(splitX, knobY, 14, 0, Math.PI * 2);
  destCtx.fill();
  destCtx.fillStyle = '#111827';
  destCtx.font = '800 10px sans-serif';
  destCtx.textAlign = 'center';
  destCtx.textBaseline = 'middle';
  destCtx.fillText('◀ ▶', splitX, knobY);

  // Labels
  destCtx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  destCtx.fillRect(16, 16, 90, 26);
  destCtx.fillRect(width - 120, 16, 104, 26);

  destCtx.fillStyle = '#ffffff';
  destCtx.font = '600 11px "JetBrains Mono", monospace';
  destCtx.textAlign = 'left';
  destCtx.fillText('ORIGINAL', 24, 33);
  destCtx.fillText('LOOK + FX', width - 110, 33);

  destCtx.restore();
}
