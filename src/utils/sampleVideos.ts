import { VideoSourceOption } from '../types';

export function getProxiedVideoUrl(rawUrl: string): string {
  if (rawUrl.startsWith('data:') || rawUrl.startsWith('blob:') || rawUrl.startsWith('/')) {
    return rawUrl;
  }
  return `/api/video-proxy?url=${encodeURIComponent(rawUrl)}`;
}

export const SAMPLE_VIDEOS: VideoSourceOption[] = [
  {
    id: 'city-night',
    name: 'Cinematic Tokyo Night',
    category: 'Cinematic',
    url: getProxiedVideoUrl('https://assets.mixkit.co/videos/preview/mixkit-top-view-of-cars-on-a-highway-at-night-41315-large.mp4'),
    posterUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=600&auto=format&fit=crop&q=60',
    description: 'Neon-lit city traffic with deep shadows and vibrant light trails, perfect for Cinematic & Glitch.',
  },
  {
    id: 'nature-forest',
    name: 'Misty Alpine Forest',
    category: 'Nature',
    url: getProxiedVideoUrl('https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-a-foggy-forest-42240-large.mp4'),
    posterUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=600&auto=format&fit=crop&q=60',
    description: 'Lush greenery, flowing fog, and pristine outdoor landscape for Nature and HDR grading.',
  },
  {
    id: 'portrait-fashion',
    name: 'Studio Portrait Glow',
    category: 'Portrait',
    url: getProxiedVideoUrl('https://assets.mixkit.co/videos/preview/mixkit-young-woman-smiling-with-sunglasses-41215-large.mp4'),
    posterUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=60',
    description: 'Close-up model with smooth skin tones, perfect for Portrait, Vintage & Sparkle effects.',
  },
  {
    id: 'food-culinary',
    name: 'Gourmet Sizzle',
    category: 'Food',
    url: getProxiedVideoUrl('https://assets.mixkit.co/videos/preview/mixkit-chef-cooking-in-a-pan-with-flames-42524-large.mp4'),
    posterUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&auto=format&fit=crop&q=60',
    description: 'Dynamic cooking flames and rich culinary textures designed for Food and Warm looks.',
  },
  {
    id: 'retro-skate',
    name: 'Vintage Sunset Skate',
    category: 'Retro',
    url: getProxiedVideoUrl('https://assets.mixkit.co/videos/preview/mixkit-skater-performing-tricks-at-sunset-41484-large.mp4'),
    posterUrl: 'https://images.unsplash.com/photo-1520045892732-304bc3ac5d8e?w=600&auto=format&fit=crop&q=60',
    description: 'Golden hour skate park motion, ideal for VHS, 70s Vintage, Flash & Shake effects.',
  },
];

// Generates procedural moving animation canvas if a user chooses "Synthetic Generator" or if network video fails
export function drawSyntheticFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number
) {
  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  const hue1 = (time * 20) % 360;
  const hue2 = (hue1 + 140) % 360;
  grad.addColorStop(0, `hsl(${hue1}, 70%, 15%)`);
  grad.addColorStop(0.5, `hsl(${hue2}, 60%, 25%)`);
  grad.addColorStop(1, `hsl(${(hue1 + 220) % 360}, 80%, 10%)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Animated perspective grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.lineWidth = 1.5;
  const horizon = height * 0.6;
  const numLines = 16;
  for (let i = -numLines; i <= numLines; i++) {
    const xBottom = width / 2 + (i * width) / 10;
    ctx.beginPath();
    ctx.moveTo(width / 2, horizon);
    ctx.lineTo(xBottom, height);
    ctx.stroke();
  }
  const gridOffset = (time * 60) % 30;
  for (let y = horizon; y < height; y += (y - horizon + 15) * 0.35 + gridOffset) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Glowing Sun / Sphere
  const sunX = width / 2 + Math.sin(time * 0.8) * 80;
  const sunY = horizon - 40;
  const sunRadius = 70;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, sunRadius);
  sunGrad.addColorStop(0, '#ffffff');
  sunGrad.addColorStop(0.3, '#ffcc00');
  sunGrad.addColorStop(0.7, '#ff3366');
  sunGrad.addColorStop(1, 'rgba(255, 51, 102, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
  ctx.fill();

  // Floating geometric 3D shapes
  for (let i = 0; i < 5; i++) {
    const angle = time * 1.2 + (i * Math.PI * 2) / 5;
    const radius = 130 + Math.sin(time * 2 + i) * 30;
    const x = sunX + Math.cos(angle) * radius;
    const y = sunY + Math.sin(angle) * (radius * 0.45);
    const size = 20 + Math.sin(time * 3 + i) * 8;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 2 + i);
    ctx.fillStyle = `hsl(${(hue1 + i * 50) % 360}, 85%, 65%)`;
    ctx.shadowColor = `hsl(${(hue1 + i * 50) % 360}, 90%, 60%)`;
    ctx.shadowBlur = 15;
    ctx.fillRect(-size / 2, -size / 2, size, size);
    ctx.restore();
  }

  // Live timestamp & watermark
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText(`SYNTHETIC ENGINE 60FPS • T: ${time.toFixed(2)}s`, 24, 36);
}
