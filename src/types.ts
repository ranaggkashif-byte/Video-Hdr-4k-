export type ColorPresetType =
  | 'cinematic'
  | 'retro'
  | 'vintage'
  | 'warm'
  | 'cool'
  | 'bw'
  | 'hdr'
  | 'film'
  | 'nature'
  | 'food'
  | 'portrait'
  | 'custom';

export type VisualEffectType =
  | 'none'
  | 'cartoon'
  | 'cartoon3d'
  | 'anime'
  | 'comic'
  | 'glitch'
  | 'blur'
  | 'vhs'
  | 'shake'
  | 'flash'
  | 'sparkle'
  | 'lightEffects'
  | 'aiEffects';

export interface ColorGradeSettings {
  preset: ColorPresetType;
  temperature: number; // -50 to 50
  tint: number; // -50 to 50
  exposure: number; // -1 to 1
  contrast: number; // 0.5 to 2.0
  saturation: number; // 0 to 2.5
  highlights: number; // -50 to 50
  shadows: number; // -50 to 50
  hueShift: number; // -180 to 180
  vignette: number; // 0 to 1
  grain: number; // 0 to 1
  bloom: number; // 0 to 1
}

export interface VisualEffectSettings {
  type: VisualEffectType;
  intensity: number; // 0 to 1
  speed: number; // 0.1 to 3
  secondaryOption: number; // 0 to 1 (e.g. glitch frequency, comic dot size, blur radius, sparkle size)
  overlayBlend: 'source-over' | 'screen' | 'overlay' | 'multiply' | 'hard-light';
  showVhsTimestamp: boolean;
  vhsText: string;
}

export interface VideoSourceOption {
  id: string;
  name: string;
  category: string;
  url: string;
  posterUrl?: string;
  description: string;
}

export interface AIAnalysisResult {
  name: string;
  detectedScene?: string;
  colorPreset: ColorPresetType;
  effectType: VisualEffectType;
  temperature: number;
  tint: number;
  exposure: number;
  contrast: number;
  saturation: number;
  highlights: number;
  shadows: number;
  vignette: number;
  grain: number;
  effectIntensity: number;
  aiDescription: string;
}
