import React, { useRef } from 'react';
import {
  Sparkles,
  Camera,
  Upload,
  Video,
  RotateCcw,
  Download,
  Camera as SnapshotIcon,
  Bot,
  Sliders,
  Cpu
} from 'lucide-react';
import { SAMPLE_VIDEOS } from '../utils/sampleVideos';
import { VideoSourceOption } from '../types';

interface HeaderProps {
  currentSource: 'sample' | 'upload' | 'camera' | 'synthetic';
  selectedSampleId: string;
  onSelectSample: (sample: VideoSourceOption) => void;
  onUploadFile: (file: File) => void;
  onSelectCamera: () => void;
  onSelectSynthetic: () => void;
  onResetAll: () => void;
  onOpenAIAssistant: () => void;
  onOpenExport: () => void;
  onTakeSnapshot: () => void;
  activeLookName: string;
  activeEffectName: string;
}

export const Header: React.FC<HeaderProps> = ({
  currentSource,
  selectedSampleId,
  onSelectSample,
  onUploadFile,
  onSelectCamera,
  onSelectSynthetic,
  onResetAll,
  onOpenAIAssistant,
  onOpenExport,
  onTakeSnapshot,
  activeLookName,
  activeEffectName,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onUploadFile(e.target.files[0]);
    }
  };

  return (
    <header className="border-b border-neutral-800 bg-neutral-950/90 backdrop-blur-md sticky top-0 z-30 px-4 lg:px-6 py-3">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Brand & Active Look Badge */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-indigo-500 to-fuchsia-500 p-0.5 shadow-lg shadow-cyan-500/20 flex items-center justify-center">
            <div className="w-full h-full bg-neutral-950 rounded-[10px] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-cyan-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base lg:text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
                Video Color <span className="text-cyan-400">&</span> FX Studio
              </h1>
              <span className="hidden sm:inline-flex px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase bg-cyan-950/80 text-cyan-300 border border-cyan-800/60 rounded-full">
                60FPS Real-Time
              </span>
            </div>
            <p className="text-xs text-neutral-400 flex items-center gap-1.5">
              <span>Look: <strong className="text-neutral-200 font-medium">{activeLookName}</strong></span>
              <span className="text-neutral-600">•</span>
              <span>Effect: <strong className="text-cyan-300 font-medium">{activeEffectName}</strong></span>
            </p>
          </div>
        </div>

        {/* Video Source Switcher */}
        <div className="flex items-center gap-1.5 bg-neutral-900/90 p-1 rounded-xl border border-neutral-800 text-xs">
          {/* Sample Videos Dropdown */}
          <div className="relative group">
            <button
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors font-medium ${
                currentSource === 'sample'
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Video className="w-3.5 h-3.5 text-cyan-400" />
              <span>Sample Videos</span>
            </button>
            <div className="absolute left-0 mt-1 w-56 bg-neutral-900 border border-neutral-800 rounded-xl shadow-2xl py-1.5 hidden group-hover:block hover:block z-40">
              <div className="px-3 py-1 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                Select Stock Video
              </div>
              {SAMPLE_VIDEOS.map((sample) => (
                <button
                  key={sample.id}
                  onClick={() => onSelectSample(sample)}
                  className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between hover:bg-neutral-800 transition-colors ${
                    currentSource === 'sample' && selectedSampleId === sample.id
                      ? 'text-cyan-400 font-semibold bg-cyan-950/30'
                      : 'text-neutral-300'
                  }`}
                >
                  <span className="truncate">{sample.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400">
                    {sample.category}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Upload Video File */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors font-medium ${
              currentSource === 'upload'
                ? 'bg-neutral-800 text-white shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            <span>Upload Video</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={handleFileInputChange}
          />

          {/* Live Camera */}
          <button
            onClick={onSelectCamera}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors font-medium ${
              currentSource === 'camera'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Live Camera</span>
          </button>

          {/* Synthetic Generator */}
          <button
            onClick={onSelectSynthetic}
            title="Synthetic 60FPS moving canvas engine"
            className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors font-medium ${
              currentSource === 'synthetic'
                ? 'bg-neutral-800 text-white'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 text-purple-400" />
            <span>Synth</span>
          </button>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* AI Look Assistant */}
          <button
            onClick={onOpenAIAssistant}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-xs font-semibold shadow-md shadow-cyan-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Bot className="w-4 h-4 text-cyan-200" />
            <span>AI Look Studio</span>
          </button>

          {/* Snapshot Button */}
          <button
            onClick={onTakeSnapshot}
            title="Download crisp snapshot frame"
            className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 transition-colors"
          >
            <SnapshotIcon className="w-4 h-4" />
          </button>

          {/* Export Video */}
          <button
            onClick={onOpenExport}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white border border-neutral-700/80 text-xs font-semibold transition-colors"
          >
            <Download className="w-4 h-4 text-cyan-400" />
            <span>Export Clip</span>
          </button>

          {/* Reset All */}
          <button
            onClick={onResetAll}
            title="Reset look and effects to default"
            className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 border border-neutral-800 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
