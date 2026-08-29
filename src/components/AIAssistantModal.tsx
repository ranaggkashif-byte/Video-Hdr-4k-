import React, { useState } from 'react';
import {
  Bot,
  Sparkles,
  X,
  Send,
  Camera,
  Layers,
  Wand2,
  Check,
  AlertCircle,
  Cpu
} from 'lucide-react';
import { ColorGradeSettings, VisualEffectSettings, AIAnalysisResult, ColorPresetType, VisualEffectType } from '../types';
import { COLOR_PRESETS, VISUAL_EFFECTS } from '../utils/presets';

interface AIAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyAILook: (
    colorSettings: Partial<ColorGradeSettings>,
    effectSettings: Partial<VisualEffectSettings>,
    lookName: string
  ) => void;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  currentColorSettings: ColorGradeSettings;
}

const INSPIRATION_PROMPTS = [
  'Blade Runner 2049 Neon Cyberpunk',
  'Wes Anderson Pastel Symmetry',
  '1970s Super 8 Kodak Film Nostalgia',
  'Dreamy Anime Golden Sunset Bloom',
  'Dramatic Monochrome Noir Thriller',
  'Euphoria Glitz & Kirakira Sparkle',
  'Retro VHS 80s Synthwave Tape',
  'Gourmet Sizzle Warm Golden Pop',
];

export const AIAssistantModal: React.FC<AIAssistantModalProps> = ({
  isOpen,
  onClose,
  onApplyAILook,
  canvasRef,
  currentColorSettings,
}) => {
  const [prompt, setPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lastResult, setLastResult] = useState<AIAnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGenerateFromPrompt = async (textPrompt: string) => {
    if (!textPrompt.trim()) return;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/ai/suggest-look', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: textPrompt,
          currentLook: currentColorSettings,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to reach AI Look Studio endpoint');
      }

      const data = await res.json();
      const look: AIAnalysisResult = data.look;
      setLastResult(look);

      // Auto apply to canvas
      applyLook(look);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'AI generation error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyzeFrame = async () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      setErrorMsg('No video frame available to analyze');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      // Capture 720p frame as JPEG for Gemini Vision safely
      let dataUrl = '';
      try {
        dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      } catch (canvasErr) {
        console.warn('Canvas frame capture fallback due to cross-origin isolation:', canvasErr);
      }

      const res = await fetch('/api/ai/analyze-frame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl || '' }),
      });

      if (!res.ok) {
        throw new Error('Failed to analyze video frame');
      }

      const data = await res.json();
      const look: AIAnalysisResult = data.look;
      setLastResult(look);

      // Auto apply
      applyLook(look);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'AI Frame analysis error');
    } finally {
      setIsLoading(false);
    }
  };

  const applyLook = (look: AIAnalysisResult) => {
    const colorPreset = (look.colorPreset in COLOR_PRESETS ? look.colorPreset : 'custom') as ColorPresetType;
    const effectType = (look.effectType in VISUAL_EFFECTS ? look.effectType : 'none') as VisualEffectType;

    const baseEffect = VISUAL_EFFECTS[effectType]?.defaultSettings || {
      type: effectType,
      intensity: 0.7,
      speed: 1,
      secondaryOption: 0.5,
      overlayBlend: 'screen',
      showVhsTimestamp: false,
      vhsText: 'PLAY ▶ 00:24:19',
    };

    onApplyAILook(
      {
        preset: colorPreset,
        temperature: look.temperature,
        tint: look.tint,
        exposure: look.exposure,
        contrast: look.contrast,
        saturation: look.saturation,
        highlights: look.highlights,
        shadows: look.shadows,
        vignette: look.vignette,
        grain: look.grain,
      },
      {
        ...baseEffect,
        intensity: look.effectIntensity ?? 0.7,
      },
      look.name || 'AI Custom Grade'
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-950 border border-neutral-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-800 bg-neutral-900/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white shadow-md shadow-cyan-500/20">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                AI Look & FX Studio
                <span className="text-[10px] uppercase font-semibold tracking-wider bg-cyan-950 text-cyan-300 border border-cyan-800/60 px-2 py-0.5 rounded-full">
                  Gemini Powered
                </span>
              </h3>
              <p className="text-xs text-neutral-400">
                Generate custom color grades & visual effects with natural language or vision
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors border border-neutral-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 flex flex-col gap-4 max-h-[80vh] overflow-y-auto custom-scrollbar">
          {/* Dual Action: Prompt Input & Vision Analyze */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-neutral-300">
              Describe your desired visual aesthetic:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleGenerateFromPrompt(prompt)}
                placeholder="e.g. Cyberpunk Tokyo night with neon cyan reflections & film grain..."
                className="flex-1 bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-cyan-500 transition-colors"
              />
              <button
                onClick={() => handleGenerateFromPrompt(prompt)}
                disabled={isLoading || !prompt.trim()}
                className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-neutral-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-cyan-500/20"
              >
                {isLoading ? <Sparkles className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Generate</span>
              </button>
            </div>
          </div>

          {/* Quick Idea Chips */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
              Quick Inspiration
            </span>
            <div className="flex flex-wrap gap-1.5">
              {INSPIRATION_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setPrompt(p);
                    handleGenerateFromPrompt(p);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-cyan-300 border border-neutral-800 text-xs transition-colors text-left"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-neutral-800"></div>
            <span className="flex-shrink mx-3 text-xs text-neutral-500 font-mono">OR</span>
            <div className="flex-grow border-t border-neutral-800"></div>
          </div>

          {/* Vision Frame Analyzer */}
          <div className="bg-neutral-900/60 rounded-xl p-3.5 border border-neutral-800/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-950/80 border border-indigo-800/60 text-indigo-400">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">
                  AI Frame Scene Analyzer
                </h4>
                <p className="text-[11px] text-neutral-400">
                  Inspects lighting, subjects & background to prescribe the optimal look
                </p>
              </div>
            </div>
            <button
              onClick={handleAnalyzeFrame}
              disabled={isLoading}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
            >
              {isLoading ? <Sparkles className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              <span>Analyze Frame</span>
            </button>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* AI Result Card */}
          {lastResult && (
            <div className="bg-neutral-900 border border-cyan-500/40 rounded-xl p-4 flex flex-col gap-2.5 shadow-lg shadow-cyan-500/5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-400" />
                  Applied: {lastResult.name}
                </span>
                {lastResult.detectedScene && (
                  <span className="text-[10px] bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded border border-neutral-700">
                    Scene: {lastResult.detectedScene}
                  </span>
                )}
              </div>

              <p className="text-xs text-neutral-300 leading-relaxed italic">
                "{lastResult.aiDescription}"
              </p>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2 border-t border-neutral-800 text-[10px] font-mono text-neutral-400">
                <div>Temp: <strong className="text-neutral-200">{lastResult.temperature}</strong></div>
                <div>Tint: <strong className="text-neutral-200">{lastResult.tint}</strong></div>
                <div>Contrast: <strong className="text-neutral-200">{lastResult.contrast.toFixed(2)}</strong></div>
                <div>Sat: <strong className="text-neutral-200">{Math.round(lastResult.saturation * 100)}%</strong></div>
                <div>Preset: <strong className="text-cyan-300 uppercase">{lastResult.colorPreset}</strong></div>
                <div>FX: <strong className="text-fuchsia-300 uppercase">{lastResult.effectType}</strong></div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-neutral-800 bg-neutral-900/30 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
