import React, { useState } from 'react';
import {
  Palette,
  Sliders,
  Sun,
  Moon,
  Sparkles,
  Flame,
  RotateCcw,
  Shuffle,
  Layers,
  CircleDot
} from 'lucide-react';
import { ColorGradeSettings, ColorPresetType } from '../types';
import { COLOR_PRESETS } from '../utils/presets';

interface ColorLooksPanelProps {
  settings: ColorGradeSettings;
  onChangeSettings: (newSettings: ColorGradeSettings) => void;
  onSelectPreset: (presetId: ColorPresetType) => void;
}

export const ColorLooksPanel: React.FC<ColorLooksPanelProps> = ({
  settings,
  onChangeSettings,
  onSelectPreset,
}) => {
  const [activeTab, setActiveTab] = useState<'presets' | 'sliders' | 'tonal'>('presets');

  const updateSetting = <K extends keyof ColorGradeSettings>(key: K, value: ColorGradeSettings[K]) => {
    onChangeSettings({
      ...settings,
      preset: 'custom',
      [key]: value,
    });
  };

  const handleResetColors = () => {
    onSelectPreset('custom');
  };

  const handleRandomize = () => {
    const presetsList: ColorPresetType[] = [
      'cinematic',
      'retro',
      'vintage',
      'warm',
      'cool',
      'bw',
      'hdr',
      'film',
      'nature',
      'food',
      'portrait',
    ];
    const rand = presetsList[Math.floor(Math.random() * presetsList.length)];
    onSelectPreset(rand);
  };

  return (
    <div className="bg-neutral-950 rounded-2xl border border-neutral-800 p-4 flex flex-col gap-4 shadow-xl">
      {/* Header & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-cyan-950/80 border border-cyan-800/50 text-cyan-400">
            <Palette className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white tracking-tight">
              Color Looks & Grading
            </h2>
            <p className="text-[11px] text-neutral-400">
              Transform full video color palette & mood
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleRandomize}
            title="Randomize Color Preset"
            className="px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 text-xs font-medium flex items-center gap-1 transition-colors"
          >
            <Shuffle className="w-3 h-3 text-cyan-400" />
            <span className="hidden sm:inline">Shuffle</span>
          </button>
          <button
            onClick={handleResetColors}
            title="Reset Colors to Default"
            className="p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Mode Sub-Tabs */}
      <div className="grid grid-cols-3 gap-1 bg-neutral-900 p-1 rounded-xl border border-neutral-800 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('presets')}
          className={`py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
            activeTab === 'presets'
              ? 'bg-cyan-600 text-white shadow-sm'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Looks ({Object.keys(COLOR_PRESETS).length})</span>
        </button>
        <button
          onClick={() => setActiveTab('sliders')}
          className={`py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
            activeTab === 'sliders'
              ? 'bg-cyan-600 text-white shadow-sm'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Pro Sliders</span>
        </button>
        <button
          onClick={() => setActiveTab('tonal')}
          className={`py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
            activeTab === 'tonal'
              ? 'bg-cyan-600 text-white shadow-sm'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Sun className="w-3.5 h-3.5" />
          <span>Tones & Grain</span>
        </button>
      </div>

      {/* Tab 1: Presets Grid */}
      {activeTab === 'presets' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-[380px] overflow-y-auto pr-1 custom-scrollbar">
          {(Object.keys(COLOR_PRESETS) as ColorPresetType[]).map((presetKey) => {
            const p = COLOR_PRESETS[presetKey];
            const isSelected = settings.preset === presetKey;

            return (
              <button
                key={p.id}
                onClick={() => onSelectPreset(p.id)}
                className={`relative flex flex-col p-2.5 rounded-xl border text-left transition-all group overflow-hidden ${
                  isSelected
                    ? 'border-cyan-400 bg-neutral-900/90 shadow-md shadow-cyan-500/10 ring-1 ring-cyan-400'
                    : 'border-neutral-800/80 bg-neutral-900/40 hover:bg-neutral-900/80 hover:border-neutral-700'
                }`}
              >
                {/* Visual Gradient Swatch */}
                <div
                  className={`w-full h-12 rounded-lg bg-gradient-to-tr ${p.previewGradient} mb-2 relative overflow-hidden flex items-end p-1.5 shadow-inner`}
                >
                  <span className="text-[10px] font-bold text-white drop-shadow-md px-1.5 py-0.5 rounded bg-black/40 backdrop-blur-sm">
                    {p.badge}
                  </span>
                  {isSelected && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400 ring-2 ring-neutral-900 animate-pulse" />
                  )}
                </div>

                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-xs font-bold ${
                      isSelected ? 'text-cyan-400' : 'text-neutral-200 group-hover:text-white'
                    }`}
                  >
                    {p.name}
                  </span>
                </div>

                <p className="text-[10px] text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                  {p.tagline}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Tab 2: Pro Color Sliders */}
      {activeTab === 'sliders' && (
        <div className="flex flex-col gap-3.5 max-h-[380px] overflow-y-auto pr-1 custom-scrollbar">
          {/* Temperature */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Temperature (Warm/Cool)
              </span>
              <span className="font-mono text-cyan-400">
                {settings.temperature > 0 ? `+${settings.temperature}` : settings.temperature}
              </span>
            </div>
            <div className="relative flex items-center">
              <input
                type="range"
                min="-50"
                max="50"
                value={settings.temperature}
                onChange={(e) => updateSetting('temperature', parseInt(e.target.value))}
                className="w-full h-1.5 bg-gradient-to-r from-sky-500 via-neutral-600 to-amber-500 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>
          </div>

          {/* Tint */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Tint (Green/Magenta)
              </span>
              <span className="font-mono text-cyan-400">
                {settings.tint > 0 ? `+${settings.tint}` : settings.tint}
              </span>
            </div>
            <input
              type="range"
              min="-50"
              max="50"
              value={settings.tint}
              onChange={(e) => updateSetting('tint', parseInt(e.target.value))}
              className="w-full h-1.5 bg-gradient-to-r from-emerald-500 via-neutral-600 to-fuchsia-500 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          {/* Exposure */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-yellow-400" />
                Exposure
              </span>
              <span className="font-mono text-cyan-400">
                {settings.exposure > 0 ? `+${settings.exposure.toFixed(2)}` : settings.exposure.toFixed(2)} EV
              </span>
            </div>
            <input
              type="range"
              min="-1.0"
              max="1.0"
              step="0.02"
              value={settings.exposure}
              onChange={(e) => updateSetting('exposure', parseFloat(e.target.value))}
              className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          {/* Contrast */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium flex items-center gap-1.5">
                <CircleDot className="w-3.5 h-3.5 text-neutral-300" />
                Contrast
              </span>
              <span className="font-mono text-cyan-400">
                {settings.contrast.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.02"
              value={settings.contrast}
              onChange={(e) => updateSetting('contrast', parseFloat(e.target.value))}
              className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          {/* Saturation */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-pink-400" />
                Saturation
              </span>
              <span className="font-mono text-cyan-400">
                {Math.round(settings.saturation * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.0"
              max="2.5"
              step="0.05"
              value={settings.saturation}
              onChange={(e) => updateSetting('saturation', parseFloat(e.target.value))}
              className="w-full h-1.5 bg-gradient-to-r from-neutral-600 via-neutral-400 to-rose-500 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          {/* Hue Shift */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                Hue Rotation
              </span>
              <span className="font-mono text-cyan-400">{settings.hueShift}°</span>
            </div>
            <input
              type="range"
              min="-180"
              max="180"
              value={settings.hueShift}
              onChange={(e) => updateSetting('hueShift', parseInt(e.target.value))}
              className="w-full h-1.5 bg-gradient-to-r from-red-500 via-green-500 via-blue-500 to-red-500 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>
        </div>
      )}

      {/* Tab 3: Tonal & Film Grain */}
      {activeTab === 'tonal' && (
        <div className="flex flex-col gap-3.5 max-h-[380px] overflow-y-auto pr-1 custom-scrollbar">
          {/* Highlights */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium">Highlights Recovery/Boost</span>
              <span className="font-mono text-cyan-400">
                {settings.highlights > 0 ? `+${settings.highlights}` : settings.highlights}
              </span>
            </div>
            <input
              type="range"
              min="-50"
              max="50"
              value={settings.highlights}
              onChange={(e) => updateSetting('highlights', parseInt(e.target.value))}
              className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          {/* Shadows */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium">Shadows Lift/Deepen</span>
              <span className="font-mono text-cyan-400">
                {settings.shadows > 0 ? `+${settings.shadows}` : settings.shadows}
              </span>
            </div>
            <input
              type="range"
              min="-50"
              max="50"
              value={settings.shadows}
              onChange={(e) => updateSetting('shadows', parseInt(e.target.value))}
              className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          {/* Vignette */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium">Vignette Falloff</span>
              <span className="font-mono text-cyan-400">{Math.round(settings.vignette * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.vignette}
              onChange={(e) => updateSetting('vignette', parseFloat(e.target.value))}
              className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          {/* Film Grain */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium">Organic Film Grain</span>
              <span className="font-mono text-cyan-400">{Math.round(settings.grain * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.grain}
              onChange={(e) => updateSetting('grain', parseFloat(e.target.value))}
              className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          {/* Halation Bloom */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium">Halation / Optical Bloom</span>
              <span className="font-mono text-cyan-400">{Math.round(settings.bloom * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.bloom}
              onChange={(e) => updateSetting('bloom', parseFloat(e.target.value))}
              className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>
        </div>
      )}
    </div>
  );
};
