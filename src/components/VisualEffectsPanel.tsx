import React from 'react';
import {
  Sparkles,
  Palette,
  Layers,
  BookOpen,
  Zap,
  EyeOff,
  Film,
  Activity,
  Sun,
  Stars,
  Flame,
  Cpu,
  Ban,
  Shuffle,
  RotateCcw,
  Sliders
} from 'lucide-react';
import { VisualEffectSettings, VisualEffectType } from '../types';
import { VISUAL_EFFECTS } from '../utils/presets';

interface VisualEffectsPanelProps {
  settings: VisualEffectSettings;
  onChangeSettings: (newSettings: VisualEffectSettings) => void;
  onSelectEffect: (type: VisualEffectType) => void;
}

export const VisualEffectsPanel: React.FC<VisualEffectsPanelProps> = ({
  settings,
  onChangeSettings,
  onSelectEffect,
}) => {
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Palette': return <Palette className="w-4 h-4" />;
      case 'Layers': return <Layers className="w-4 h-4" />;
      case 'Sparkles': return <Sparkles className="w-4 h-4" />;
      case 'BookOpen': return <BookOpen className="w-4 h-4" />;
      case 'Zap': return <Zap className="w-4 h-4" />;
      case 'EyeOff': return <EyeOff className="w-4 h-4" />;
      case 'Film': return <Film className="w-4 h-4" />;
      case 'Activity': return <Activity className="w-4 h-4" />;
      case 'Sun': return <Sun className="w-4 h-4" />;
      case 'Stars': return <Stars className="w-4 h-4" />;
      case 'Flame': return <Flame className="w-4 h-4" />;
      case 'Cpu': return <Cpu className="w-4 h-4" />;
      default: return <Ban className="w-4 h-4" />;
    }
  };

  const handleRandomize = () => {
    const effectsList: VisualEffectType[] = [
      'cartoon',
      'cartoon3d',
      'anime',
      'comic',
      'glitch',
      'blur',
      'vhs',
      'shake',
      'flash',
      'sparkle',
      'lightEffects',
      'aiEffects',
    ];
    const rand = effectsList[Math.floor(Math.random() * effectsList.length)];
    onSelectEffect(rand);
  };

  const currentEffectInfo = VISUAL_EFFECTS[settings.type];

  const getSecondaryLabel = (type: VisualEffectType) => {
    switch (type) {
      case 'cartoon': return 'Edge Contour Thickness';
      case 'cartoon3d': return 'Specular Plastic Shine';
      case 'anime': return 'Dream Bloom Radiance';
      case 'comic': return 'Halftone Dot Matrix Size';
      case 'glitch': return 'Datamosh Slice Frequency';
      case 'blur': return 'Anamorphic Blur Radius';
      case 'vhs': return 'Tape Tracking Jitter';
      case 'shake': return 'Earthquake Frequency';
      case 'flash': return 'Flash Decay Rate';
      case 'sparkle': return 'Diamond Star Density';
      case 'lightEffects': return 'Anamorphic Flare Width';
      case 'aiEffects': return 'Neural Aura Pulse';
      default: return 'Effect Variation';
    }
  };

  return (
    <div className="bg-neutral-950 rounded-2xl border border-neutral-800 p-4 flex flex-col gap-4 shadow-xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-fuchsia-950/80 border border-fuchsia-800/50 text-fuchsia-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white tracking-tight">
              ✨ Video Visual Effects
            </h2>
            <p className="text-[11px] text-neutral-400">
              Apply stylized shaders, anim, glitch, VHS & AI FX
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleRandomize}
            title="Randomize Visual Effect"
            className="px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 text-xs font-medium flex items-center gap-1 transition-colors"
          >
            <Shuffle className="w-3 h-3 text-fuchsia-400" />
            <span className="hidden sm:inline">Shuffle</span>
          </button>
          <button
            onClick={() => onSelectEffect('none')}
            title="Remove Visual Effect"
            className="p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Effects Grid Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
        {(Object.keys(VISUAL_EFFECTS) as VisualEffectType[]).map((effKey) => {
          const eff = VISUAL_EFFECTS[effKey];
          const isSelected = settings.type === effKey;

          return (
            <button
              key={eff.id}
              onClick={() => onSelectEffect(eff.id)}
              className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col gap-1.5 ${
                isSelected
                  ? 'border-fuchsia-500 bg-neutral-900/90 shadow-md shadow-fuchsia-500/10 ring-1 ring-fuchsia-500'
                  : 'border-neutral-800/80 bg-neutral-900/40 hover:bg-neutral-900/80 hover:border-neutral-700'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <div
                  className={`p-1.5 rounded-lg bg-neutral-800 ${eff.accentColor}`}
                >
                  {getIcon(eff.iconName)}
                </div>
                {isSelected && (
                  <span className="w-2 h-2 rounded-full bg-fuchsia-400 animate-pulse" />
                )}
              </div>

              <div className="mt-0.5">
                <div
                  className={`text-xs font-bold ${
                    isSelected ? 'text-fuchsia-400' : 'text-neutral-200'
                  }`}
                >
                  {eff.name}
                </div>
                <div className="text-[10px] text-neutral-400 line-clamp-1">
                  {eff.badge}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Real-time Fine Tuning Controls for Selected Effect */}
      {settings.type !== 'none' && (
        <div className="bg-neutral-900/90 rounded-xl p-3.5 border border-neutral-800 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-200 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-fuchsia-400" />
              <span>{currentEffectInfo.name} Parameters</span>
            </span>
            <span className="text-[10px] text-neutral-400 bg-neutral-800 px-2 py-0.5 rounded">
              Active FX
            </span>
          </div>

          {/* Intensity Slider */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium">Effect Intensity</span>
              <span className="font-mono text-fuchsia-400">
                {Math.round(settings.intensity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={settings.intensity}
              onChange={(e) =>
                onChangeSettings({
                  ...settings,
                  intensity: parseFloat(e.target.value),
                })
              }
              className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-fuchsia-400"
            />
          </div>

          {/* Speed / Frequency Slider */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium">Animation Speed</span>
              <span className="font-mono text-fuchsia-400">
                {settings.speed.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min="0.2"
              max="3.0"
              step="0.1"
              value={settings.speed}
              onChange={(e) =>
                onChangeSettings({
                  ...settings,
                  speed: parseFloat(e.target.value),
                })
              }
              className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-fuchsia-400"
            />
          </div>

          {/* Secondary Parameter */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium">
                {getSecondaryLabel(settings.type)}
              </span>
              <span className="font-mono text-fuchsia-400">
                {Math.round(settings.secondaryOption * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.secondaryOption}
              onChange={(e) =>
                onChangeSettings({
                  ...settings,
                  secondaryOption: parseFloat(e.target.value),
                })
              }
              className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-fuchsia-400"
            />
          </div>

          {/* VHS Specific Controls */}
          {settings.type === 'vhs' && (
            <div className="flex flex-col gap-2 pt-1 border-t border-neutral-800">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-300 font-medium">Show VHS OSD Timestamp</span>
                <input
                  type="checkbox"
                  checked={settings.showVhsTimestamp}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      showVhsTimestamp: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded bg-neutral-800 border-neutral-700 accent-fuchsia-500 cursor-pointer"
                />
              </div>
              {settings.showVhsTimestamp && (
                <input
                  type="text"
                  value={settings.vhsText}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      vhsText: e.target.value,
                    })
                  }
                  placeholder="e.g. PLAY ▶ 00:24:19"
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-2.5 py-1 text-xs font-mono text-cyan-300 outline-none focus:border-cyan-500"
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
