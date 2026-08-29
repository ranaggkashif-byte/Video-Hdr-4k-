import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));

// Lazy Gemini API Client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', hasGeminiKey: !!process.env.GEMINI_API_KEY });
});

// Video Streaming Proxy to prevent Cross-Origin / Canvas Tainting errors
app.get('/api/video-proxy', async (req, res) => {
  const videoUrl = req.query.url as string;
  if (!videoUrl) {
    return res.status(400).send('Missing url query parameter');
  }

  try {
    const range = req.headers.range;
    const fetchHeaders: HeadersInit = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    };
    if (range) {
      fetchHeaders['Range'] = range;
    }

    const upstreamResponse = await fetch(videoUrl, { headers: fetchHeaders });

    // Set permissive CORS headers to allow clean canvas drawing & WebGL processing
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Accept-Ranges, Content-Length, Content-Type');

    if (upstreamResponse.status === 206) {
      res.status(206);
    } else {
      res.status(upstreamResponse.status);
    }

    const contentType = upstreamResponse.headers.get('content-type') || 'video/mp4';
    const contentLength = upstreamResponse.headers.get('content-length');
    const contentRange = upstreamResponse.headers.get('content-range');
    const acceptRanges = upstreamResponse.headers.get('accept-ranges') || 'bytes';

    res.setHeader('Content-Type', contentType);
    if (contentLength) res.setHeader('Content-Length', contentLength);
    if (contentRange) res.setHeader('Content-Range', contentRange);
    res.setHeader('Accept-Ranges', acceptRanges);

    if (!upstreamResponse.body) {
      return res.end();
    }

    // Stream the body to client
    const reader = upstreamResponse.body.getReader();
    const streamToClient = async () => {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
      }
      res.end();
    };

    req.on('close', () => {
      reader.cancel().catch(() => {});
    });

    await streamToClient();
  } catch (error: any) {
    console.error('Error proxying video:', error);
    if (!res.headersSent) {
      res.status(502).send('Error fetching upstream video');
    }
  }
});

// Helper for heuristic smart look generator
function getSmartFallbackLook(promptOrScene?: string) {
  const p = (promptOrScene || '').toLowerCase();
  if (p.includes('neon') || p.includes('cyberpunk') || p.includes('night') || p.includes('city') || p.includes('blade runner')) {
    return {
      name: 'Cyberpunk Neon Nights',
      detectedScene: 'City / Night Neon',
      colorPreset: 'cinematic',
      effectType: 'glitch',
      temperature: -25,
      tint: 30,
      exposure: 0.15,
      contrast: 1.45,
      saturation: 1.6,
      highlights: 25,
      shadows: -15,
      vignette: 0.45,
      grain: 0.2,
      effectIntensity: 0.55,
      aiDescription: 'High-contrast cyan-magenta nocturnal grade with electric saturation, deep shadows, and subtle chromatic glitch accents.'
    };
  } else if (p.includes('vintage') || p.includes('retro') || p.includes('vhs') || p.includes('80s') || p.includes('70s')) {
    return {
      name: '1980s Retro VHS Analog',
      detectedScene: 'Retro / Nostalgia',
      colorPreset: 'retro',
      effectType: 'vhs',
      temperature: 28,
      tint: -12,
      exposure: 0.08,
      contrast: 1.18,
      saturation: 1.25,
      highlights: -18,
      shadows: 16,
      vignette: 0.35,
      grain: 0.4,
      effectIntensity: 0.65,
      aiDescription: 'Analog CRT tape aesthetic with lifted shadow pedestal, warm amber nostalgia, and authentic phosphor scanline jitter.'
    };
  } else if (p.includes('anime') || p.includes('cartoon') || p.includes('comic') || p.includes('art')) {
    return {
      name: 'Dreamy Anime Radiant Sunset',
      detectedScene: 'Animation / Stylized',
      colorPreset: 'warm',
      effectType: 'anime',
      temperature: 22,
      tint: 15,
      exposure: 0.2,
      contrast: 1.3,
      saturation: 1.45,
      highlights: 20,
      shadows: 10,
      vignette: 0.25,
      grain: 0.05,
      effectIntensity: 0.7,
      aiDescription: 'Pastel dream palette with golden hour bloom radiance, vibrant hues, and delicate edge contours.'
    };
  } else if (p.includes('portrait') || p.includes('people') || p.includes('person') || p.includes('face') || p.includes('model')) {
    return {
      name: 'Studio Master Portrait Glow',
      detectedScene: 'Portrait / Subject',
      colorPreset: 'portrait',
      effectType: 'sparkle',
      temperature: 12,
      tint: 4,
      exposure: 0.1,
      contrast: 1.12,
      saturation: 1.15,
      highlights: -12,
      shadows: 8,
      vignette: 0.3,
      grain: 0.08,
      effectIntensity: 0.4,
      aiDescription: 'Flattering skin tone smoothing with soft highlight rolloff, luminous eye highlights, and gentle diamond sparkle.'
    };
  } else if (p.includes('nature') || p.includes('forest') || p.includes('landscape') || p.includes('outdoor')) {
    return {
      name: 'Vibrant Emerald Alpine HDR',
      detectedScene: 'Nature / Landscape',
      colorPreset: 'nature',
      effectType: 'lightEffects',
      temperature: 6,
      tint: -15,
      exposure: 0.12,
      contrast: 1.35,
      saturation: 1.4,
      highlights: -15,
      shadows: 18,
      vignette: 0.2,
      grain: 0.05,
      effectIntensity: 0.35,
      aiDescription: 'Rich emerald foliage boost, lifted mountain shadow dynamic range, and warm morning anamorphic light leaks.'
    };
  }

  // Default Cinematic HDR Master Look
  return {
    name: 'Hollywood Teal & Orange HDR',
    detectedScene: 'Cinematic Dynamic',
    colorPreset: 'cinematic',
    effectType: 'lightEffects',
    temperature: 15,
    tint: -8,
    exposure: 0.1,
    contrast: 1.3,
    saturation: 1.25,
    highlights: -12,
    shadows: 12,
    vignette: 0.35,
    grain: 0.15,
    effectIntensity: 0.45,
    aiDescription: 'Blockbuster color harmony balancing warm golden actor skin tones with deep teal shadow accents and optical flare clarity.'
  };
}

// AI Look Suggestion Endpoint
app.post('/api/ai/suggest-look', async (req, res) => {
  const { prompt, currentLook } = req.body;
  try {
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(200).json({
        fallback: true,
        look: getSmartFallbackLook(prompt)
      });
    }

    const systemInstruction = `You are a Hollywood colorist and visual effects director. The user wants a custom color grade look and visual effect for their video.
Map the user prompt into precise grading values and effects:
- colorPreset must be one of: 'cinematic', 'retro', 'vintage', 'warm', 'cool', 'bw', 'hdr', 'film', 'nature', 'food', 'portrait', 'custom'
- effectType must be one of: 'none', 'cartoon', 'cartoon3d', 'anime', 'comic', 'glitch', 'blur', 'vhs', 'shake', 'flash', 'sparkle', 'lightEffects', 'aiEffects'
- temperature: between -50 (cold/cyan) and 50 (warm/amber)
- tint: between -50 (greenish) and 50 (magenta)
- exposure: between -1.0 and 1.0 (0 is normal)
- contrast: between 0.5 and 2.0 (1.0 is normal)
- saturation: between 0.0 (B&W) and 2.5 (1.0 is normal)
- highlights: between -50 and 50
- shadows: between -50 and 50
- vignette: between 0.0 (none) and 1.0 (heavy)
- grain: between 0.0 (clean) and 1.0 (heavy film grain)
- effectIntensity: between 0.0 and 1.0
- aiDescription: 1-2 sentence compelling summary in natural, aesthetic language explaining the look.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Generate visual look for prompt: "${prompt || 'Cinematic retro mood'}". Current look: ${JSON.stringify(currentLook || {})}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            colorPreset: { type: Type.STRING },
            effectType: { type: Type.STRING },
            temperature: { type: Type.NUMBER },
            tint: { type: Type.NUMBER },
            exposure: { type: Type.NUMBER },
            contrast: { type: Type.NUMBER },
            saturation: { type: Type.NUMBER },
            highlights: { type: Type.NUMBER },
            shadows: { type: Type.NUMBER },
            vignette: { type: Type.NUMBER },
            grain: { type: Type.NUMBER },
            effectIntensity: { type: Type.NUMBER },
            aiDescription: { type: Type.STRING },
          },
          required: [
            'name',
            'colorPreset',
            'effectType',
            'temperature',
            'tint',
            'exposure',
            'contrast',
            'saturation',
            'highlights',
            'shadows',
            'vignette',
            'grain',
            'effectIntensity',
            'aiDescription'
          ]
        }
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json({ look: parsed });
  } catch (error: any) {
    console.warn('AI suggest-look fallback engaged (due to high model load or API status):', error?.message);
    // Graceful fallback prevents frontend crashes during upstream spikes (503 / 429)
    return res.status(200).json({
      fallback: true,
      look: getSmartFallbackLook(prompt)
    });
  }
});

// AI Video Frame Analyzer Endpoint (Vision)
app.post('/api/ai/analyze-frame', async (req, res) => {
  const { imageBase64 } = req.body;
  try {
    const ai = getGeminiClient();

    if (!ai || !imageBase64) {
      return res.status(200).json({
        fallback: true,
        look: getSmartFallbackLook('nature')
      });
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              data: cleanBase64,
              mimeType: 'image/jpeg',
            },
          },
          {
            text: `Analyze this video frame. Identify whether it is a portrait, landscape/nature, food, street/city, action, or anime/retro scene.
Recommend the optimal color grading profile and artistic visual effect to maximize aesthetic impact.
Valid color presets: 'cinematic', 'retro', 'vintage', 'warm', 'cool', 'bw', 'hdr', 'film', 'nature', 'food', 'portrait'.
Valid effects: 'none', 'cartoon', 'cartoon3d', 'anime', 'comic', 'glitch', 'blur', 'vhs', 'shake', 'flash', 'sparkle', 'lightEffects', 'aiEffects'.`
          }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            detectedScene: { type: Type.STRING },
            colorPreset: { type: Type.STRING },
            effectType: { type: Type.STRING },
            temperature: { type: Type.NUMBER },
            tint: { type: Type.NUMBER },
            exposure: { type: Type.NUMBER },
            contrast: { type: Type.NUMBER },
            saturation: { type: Type.NUMBER },
            highlights: { type: Type.NUMBER },
            shadows: { type: Type.NUMBER },
            vignette: { type: Type.NUMBER },
            grain: { type: Type.NUMBER },
            effectIntensity: { type: Type.NUMBER },
            aiDescription: { type: Type.STRING },
          },
          required: [
            'name',
            'detectedScene',
            'colorPreset',
            'effectType',
            'temperature',
            'tint',
            'exposure',
            'contrast',
            'saturation',
            'highlights',
            'shadows',
            'vignette',
            'grain',
            'effectIntensity',
            'aiDescription'
          ]
        }
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json({ look: parsed });
  } catch (error: any) {
    console.warn('AI analyze-frame fallback engaged (due to high model load or API status):', error?.message);
    // Graceful fallback ensures user never gets a 500 or broken dialog
    return res.status(200).json({
      fallback: true,
      look: getSmartFallbackLook('cinematic')
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Video Color & FX Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
