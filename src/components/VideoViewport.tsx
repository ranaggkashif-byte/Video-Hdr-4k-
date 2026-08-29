import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Sliders,
  Columns,
  Square,
  Repeat,
  Sparkles,
  Zap,
  Gauge
} from 'lucide-react';
import { ColorGradeSettings, VisualEffectSettings } from '../types';
import { renderMasterFrame } from '../utils/fxEngine';
import { drawSyntheticFrame } from '../utils/sampleVideos';

interface VideoViewportProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  currentSource: 'sample' | 'upload' | 'camera' | 'synthetic';
  colorSettings: ColorGradeSettings;
  effectSettings: VisualEffectSettings;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  currentTime: number;
  duration: number;
  playbackRate: number;
  onChangePlaybackRate: (rate: number) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  volume: number;
  onChangeVolume: (vol: number) => void;
  isLooping: boolean;
  onToggleLoop: () => void;
  activeLookName: string;
  activeEffectName: string;
}

export const VideoViewport: React.FC<VideoViewportProps> = ({
  videoRef,
  canvasRef,
  currentSource,
  colorSettings,
  effectSettings,
  isPlaying,
  onTogglePlay,
  onSeek,
  currentTime,
  duration,
  playbackRate,
  onChangePlaybackRate,
  isMuted,
  onToggleMute,
  volume,
  onChangeVolume,
  isLooping,
  onToggleLoop,
  activeLookName,
  activeEffectName,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const syntheticCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [splitPosition, setSplitPosition] = useState<number>(0.5);
  const [splitMode, setSplitMode] = useState<'split' | 'side-by-side' | 'full-after' | 'full-before'>('split');
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [fps, setFps] = useState<number>(60);
  const [videoResolution, setVideoResolution] = useState<{ width: number; height: number }>({ width: 1280, height: 720 });

  // FPS calculation & Render loop animation frame
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());
  const frameCountRef = useRef<number>(0);
  const fpsTimerRef = useRef<number>(performance.now());

  // Handle Split Slider Dragging
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (splitMode !== 'split') return;
    setIsDraggingSplit(true);
    updateSplitFromPointer(e);
  };

  const updateSplitFromPointer = useCallback((e: React.PointerEvent | PointerEvent | MouseEvent) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    setSplitPosition(x / rect.width);
  }, [canvasRef]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (isDraggingSplit) {
        updateSplitFromPointer(e);
      }
    };
    const handlePointerUp = () => {
      if (isDraggingSplit) {
        setIsDraggingSplit(false);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDraggingSplit, updateSplitFromPointer]);

  // Master 60FPS Render Loop
  useEffect(() => {
    let active = true;

    const render = () => {
      if (!active) return;

      const now = performance.now();
      frameCountRef.current++;
      if (now - fpsTimerRef.current >= 1000) {
        setFps(Math.round((frameCountRef.current * 1000) / (now - fpsTimerRef.current)));
        frameCountRef.current = 0;
        fpsTimerRef.current = now;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        if (currentSource === 'synthetic') {
          // Render procedural animated canvas
          if (!syntheticCanvasRef.current) {
            syntheticCanvasRef.current = document.createElement('canvas');
            syntheticCanvasRef.current.width = 1280;
            syntheticCanvasRef.current.height = 720;
          }
          const synCanvas = syntheticCanvasRef.current;
          const synCtx = synCanvas.getContext('2d')!;
          const synthTime = now / 1000;
          drawSyntheticFrame(synCtx, synCanvas.width, synCanvas.height, synthTime);

          renderMasterFrame({
            video: synCanvas,
            sourceWidth: synCanvas.width,
            sourceHeight: synCanvas.height,
            destCanvas: canvas,
            colorSettings,
            effectSettings,
            splitPosition,
            splitMode,
            currentTime: synthTime,
            isPaused: !isPlaying,
          });
        } else {
          // Render from HTMLVideoElement (uploaded, sample, or camera)
          const video = videoRef.current;
          if (video && video.readyState >= 2) {
            const w = video.videoWidth || 1280;
            const h = video.videoHeight || 720;

            if (videoResolution.width !== w || videoResolution.height !== h) {
              setVideoResolution({ width: w, height: h });
            }

            renderMasterFrame({
              video,
              sourceWidth: w,
              sourceHeight: h,
              destCanvas: canvas,
              colorSettings,
              effectSettings,
              splitPosition,
              splitMode,
              currentTime: video.currentTime,
              isPaused: video.paused,
            });
          }
        }
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      active = false;
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [
    videoRef,
    canvasRef,
    currentSource,
    colorSettings,
    effectSettings,
    splitPosition,
    splitMode,
    isPlaying,
    videoResolution,
  ]);

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '00:00.0';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 10);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms}`;
  };

  return (
    <div
      ref={containerRef}
      className="bg-neutral-950 rounded-2xl border border-neutral-800 overflow-hidden flex flex-col shadow-2xl relative"
    >
      {/* Top Overlay Bar inside Viewport */}
      <div className="flex items-center justify-between px-4 py-2 bg-neutral-900/80 backdrop-blur-md border-b border-neutral-800/80 z-20 text-xs">
        {/* Left indicators */}
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 font-mono text-neutral-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            {fps} FPS
          </span>
          <span className="text-neutral-600">•</span>
          <span className="text-neutral-400 font-mono">
            {videoResolution.width}x{videoResolution.height}
          </span>
          <span className="text-neutral-600 hidden sm:inline">•</span>
          <span className="hidden sm:inline-flex items-center gap-1 text-cyan-400 font-medium bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40">
            <Sparkles className="w-3 h-3" />
            {activeLookName} + {activeEffectName}
          </span>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 bg-neutral-950 p-0.5 rounded-lg border border-neutral-800">
          <button
            onClick={() => setSplitMode('split')}
            title="Split Comparison Slider (Swipe)"
            className={`px-2 py-1 rounded text-[11px] font-medium flex items-center gap-1 transition-colors ${
              splitMode === 'split' ? 'bg-cyan-600 text-white' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Sliders className="w-3 h-3" />
            <span className="hidden md:inline">Split Slider</span>
          </button>
          <button
            onClick={() => setSplitMode('side-by-side')}
            title="Side-by-Side View"
            className={`px-2 py-1 rounded text-[11px] font-medium flex items-center gap-1 transition-colors ${
              splitMode === 'side-by-side' ? 'bg-cyan-600 text-white' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Columns className="w-3 h-3" />
            <span className="hidden md:inline">Side-by-Side</span>
          </button>
          <button
            onClick={() => setSplitMode('full-after')}
            title="Full Graded + Effect Look"
            className={`px-2 py-1 rounded text-[11px] font-medium flex items-center gap-1 transition-colors ${
              splitMode === 'full-after' ? 'bg-cyan-600 text-white' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Square className="w-3 h-3 fill-current" />
            <span className="hidden md:inline">Graded Look</span>
          </button>
          <button
            onClick={() => setSplitMode('full-before')}
            title="Original Raw Video"
            className={`px-2 py-1 rounded text-[11px] font-medium flex items-center gap-1 transition-colors ${
              splitMode === 'full-before' ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Square className="w-3 h-3" />
            <span className="hidden md:inline">Original</span>
          </button>
        </div>
      </div>

      {/* Main Canvas Viewport Area */}
      <div className="relative w-full aspect-video bg-black flex items-center justify-center overflow-hidden cursor-crosshair select-none group">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          className="max-w-full max-h-full object-contain touch-none"
        />

        {/* Floating Quick Hint for Slider */}
        {splitMode === 'split' && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-neutral-950/75 backdrop-blur-md text-neutral-300 text-[11px] px-3 py-1 rounded-full border border-neutral-700 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
            Drag across screen to compare Before & After
          </div>
        )}
      </div>

      {/* Playback Controls & Timeline Bar */}
      <div className="p-3 bg-neutral-950 border-t border-neutral-800/80 flex flex-col gap-2 z-20">
        {/* Timeline Seekbar */}
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-neutral-300 w-16 text-right">
            {formatTime(currentTime)}
          </span>
          <div className="flex-1 relative flex items-center group/scrub">
            <input
              type="range"
              min="0"
              max={duration || 100}
              step="0.01"
              value={currentTime}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 group-hover/scrub:h-2 transition-all"
            />
          </div>
          <span className="font-mono text-xs text-neutral-500 w-16">
            {formatTime(duration)}
          </span>
        </div>

        {/* Playback Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Left: Play, Pause, Loop */}
          <div className="flex items-center gap-2">
            <button
              onClick={onTogglePlay}
              className="p-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-bold transition-all hover:scale-105 active:scale-95 shadow-md shadow-cyan-500/20"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>

            <button
              onClick={() => onSeek(0)}
              title="Restart Video"
              className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white transition-colors border border-neutral-800"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {/* Loop button */}
            <button
              onClick={onToggleLoop}
              title={isLooping ? 'Loop is On' : 'Loop is Off'}
              className={`p-2 rounded-xl border transition-colors ${
                isLooping
                  ? 'bg-cyan-950/80 text-cyan-400 border-cyan-800'
                  : 'bg-neutral-900 text-neutral-400 hover:text-neutral-200 border-neutral-800'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
            </button>

            {/* Volume Control */}
            <div className="flex items-center gap-1.5 bg-neutral-900/80 px-2 py-1 rounded-xl border border-neutral-800">
              <button
                onClick={onToggleMute}
                className="text-neutral-400 hover:text-white transition-colors"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-cyan-400" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
                className="w-16 h-1 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>
          </div>

          {/* Right: Playback Speed, Fullscreen */}
          <div className="flex items-center gap-2">
            {/* Speed Selector */}
            <div className="flex items-center gap-1 bg-neutral-900 px-2 py-1 rounded-xl border border-neutral-800 text-neutral-300">
              <Gauge className="w-3.5 h-3.5 text-neutral-400" />
              <select
                value={playbackRate}
                onChange={(e) => onChangePlaybackRate(parseFloat(e.target.value))}
                className="bg-transparent text-xs font-mono text-cyan-400 outline-none cursor-pointer"
              >
                <option value="0.5" className="bg-neutral-900">0.5x</option>
                <option value="0.75" className="bg-neutral-900">0.75x</option>
                <option value="1" className="bg-neutral-900">1.0x (Normal)</option>
                <option value="1.25" className="bg-neutral-900">1.25x</option>
                <option value="1.5" className="bg-neutral-900">1.5x</option>
                <option value="2" className="bg-neutral-900">2.0x (Fast)</option>
              </select>
            </div>

            {/* Fullscreen Button */}
            <button
              onClick={toggleFullscreen}
              title="Toggle Fullscreen"
              className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white transition-colors border border-neutral-800"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
