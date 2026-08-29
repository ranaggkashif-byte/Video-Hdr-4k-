/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { VideoViewport } from './components/VideoViewport';
import { ColorLooksPanel } from './components/ColorLooksPanel';
import { VisualEffectsPanel } from './components/VisualEffectsPanel';
import { AIAssistantModal } from './components/AIAssistantModal';
import { ExportModal } from './components/ExportModal';
import { ColorGradeSettings, VisualEffectSettings, VideoSourceOption, ColorPresetType, VisualEffectType } from './types';
import { COLOR_PRESETS, VISUAL_EFFECTS } from './utils/presets';
import { SAMPLE_VIDEOS } from './utils/sampleVideos';
import { Sparkles, Check, Info } from 'lucide-react';

export default function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Video Source state
  const [currentSource, setCurrentSource] = useState<'sample' | 'upload' | 'camera' | 'synthetic'>('sample');
  const [selectedSample, setSelectedSample] = useState<VideoSourceOption>(SAMPLE_VIDEOS[0]);
  const [videoSrc, setVideoSrc] = useState<string>(SAMPLE_VIDEOS[0].url);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  // Color & Effect Settings
  const [colorSettings, setColorSettings] = useState<ColorGradeSettings>(COLOR_PRESETS.cinematic.settings);
  const [effectSettings, setEffectSettings] = useState<VisualEffectSettings>(VISUAL_EFFECTS.none.defaultSettings);
  const [customLookTitle, setCustomLookTitle] = useState<string>('Cinematic');

  // Playback Controls State
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [isMuted, setIsMuted] = useState<boolean>(true); // default muted for autoplay compatibility
  const [volume, setVolume] = useState<number>(0.8);
  const [isLooping, setIsLooping] = useState<boolean>(true);

  // Modals & Notifications
  const [isAIOpen, setIsAIOpen] = useState<boolean>(false);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  // Stop camera helper
  const stopCameraStream = useCallback(() => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
  }, [cameraStream]);

  // Video Element event listeners & source setup
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (currentSource === 'camera') {
      if (cameraStream) {
        video.srcObject = cameraStream;
        video.play().catch(() => {});
        setIsPlaying(true);
      }
    } else if (currentSource === 'synthetic') {
      video.srcObject = null;
      video.src = '';
      setIsPlaying(true);
    } else {
      video.srcObject = null;
      video.src = videoSrc;
      video.load();
      video.play().then(() => setIsPlaying(true)).catch(() => {
        // Autoplay may need muted
        video.muted = true;
        setIsMuted(true);
        video.play().then(() => setIsPlaying(true)).catch(() => {});
      });
    }

    const handleTimeUpdate = () => {
      if (currentSource !== 'synthetic') {
        setCurrentTime(video.currentTime);
      }
    };

    const handleLoadedMetadata = () => {
      setDuration(video.duration || 0);
    };

    const handleEnded = () => {
      if (!isLooping) {
        setIsPlaying(false);
      }
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('ended', handleEnded);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('ended', handleEnded);
    };
  }, [videoSrc, currentSource, cameraStream, isLooping]);

  // Handle Playback Rate & Volume updates
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = playbackRate;
    video.volume = volume;
    video.muted = isMuted;
    video.loop = isLooping;
  }, [playbackRate, volume, isMuted, isLooping]);

  // Source selection handlers
  const handleSelectSample = (sample: VideoSourceOption) => {
    stopCameraStream();
    setSelectedSample(sample);
    setVideoSrc(sample.url);
    setCurrentSource('sample');
    showToast(`Loaded "${sample.name}"`);
  };

  const handleUploadFile = (file: File) => {
    stopCameraStream();
    const url = URL.createObjectURL(file);
    setVideoSrc(url);
    setCurrentSource('upload');
    showToast(`Loaded user video: ${file.name}`);
  };

  const handleSelectCamera = async () => {
    try {
      stopCameraStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: false,
      });
      setCameraStream(stream);
      setCurrentSource('camera');
      showToast('Live Camera Feed Active');
    } catch (err: any) {
      console.error(err);
      showToast('Could not access camera. Please allow camera permission.');
    }
  };

  const handleSelectSynthetic = () => {
    stopCameraStream();
    setCurrentSource('synthetic');
    showToast('Synthetic 60FPS Generator Active');
  };

  // Preset Selection
  const handleSelectColorPreset = (presetId: ColorPresetType) => {
    const preset = COLOR_PRESETS[presetId];
    if (preset) {
      setColorSettings(preset.settings);
      setCustomLookTitle(preset.name);
      showToast(`Applied Look: ${preset.name}`);
    }
  };

  const handleSelectEffect = (type: VisualEffectType) => {
    const eff = VISUAL_EFFECTS[type];
    if (eff) {
      setEffectSettings(eff.defaultSettings);
      showToast(`Visual Effect: ${eff.name}`);
    }
  };

  // AI Look Applied handler
  const handleApplyAILook = (
    newColor: Partial<ColorGradeSettings>,
    newEffect: Partial<VisualEffectSettings>,
    lookName: string
  ) => {
    setColorSettings((prev) => ({ ...prev, ...newColor }));
    setEffectSettings((prev) => ({ ...prev, ...newEffect }));
    setCustomLookTitle(lookName);
    showToast(`✨ AI Look applied: ${lookName}`);
  };

  const handleResetAll = () => {
    setColorSettings(COLOR_PRESETS.cinematic.settings);
    setEffectSettings(VISUAL_EFFECTS.none.defaultSettings);
    setCustomLookTitle('Cinematic');
    showToast('Reset all looks and effects to default');
  };

  const handleTakeSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `Snapshot_${customLookTitle.replace(/\s+/g, '_')}_${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    showToast('📸 Snapshot saved to downloads');
  };

  const handleTogglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const handleSeek = (time: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = time;
    setCurrentTime(time);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger when typing in input
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'm' || e.key === 'M') {
        setIsMuted((prev) => !prev);
      } else if (e.key === 's' || e.key === 'S') {
        handleTakeSnapshot();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const activeEffectName = VISUAL_EFFECTS[effectSettings.type]?.name || 'None';

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-black">
      {/* Hidden Video Source for Canvas rendering pipeline */}
      <video
        ref={videoRef}
        playsInline
        crossOrigin="anonymous"
        className="hidden"
      />

      {/* App Header */}
      <Header
        currentSource={currentSource}
        selectedSampleId={selectedSample.id}
        onSelectSample={handleSelectSample}
        onUploadFile={handleUploadFile}
        onSelectCamera={handleSelectCamera}
        onSelectSynthetic={handleSelectSynthetic}
        onResetAll={handleResetAll}
        onOpenAIAssistant={() => setIsAIOpen(true)}
        onOpenExport={() => setIsExportOpen(true)}
        onTakeSnapshot={handleTakeSnapshot}
        activeLookName={customLookTitle}
        activeEffectName={activeEffectName}
      />

      {/* Main Studio Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-6 flex flex-col gap-6">
        {/* Top Section: High Resolution Video Viewport */}
        <section>
          <VideoViewport
            videoRef={videoRef}
            canvasRef={canvasRef}
            currentSource={currentSource}
            colorSettings={colorSettings}
            effectSettings={effectSettings}
            isPlaying={isPlaying}
            onTogglePlay={handleTogglePlay}
            onSeek={handleSeek}
            currentTime={currentTime}
            duration={duration}
            playbackRate={playbackRate}
            onChangePlaybackRate={setPlaybackRate}
            isMuted={isMuted}
            onToggleMute={() => setIsMuted(!isMuted)}
            volume={volume}
            onChangeVolume={setVolume}
            isLooping={isLooping}
            onToggleLoop={() => setIsLooping(!isLooping)}
            activeLookName={customLookTitle}
            activeEffectName={activeEffectName}
          />
        </section>

        {/* Bottom Section: Dual Panels (Color Looks & Visual Effects) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Panel 1: Color Looks & Grading */}
          <ColorLooksPanel
            settings={colorSettings}
            onChangeSettings={setColorSettings}
            onSelectPreset={handleSelectColorPreset}
          />

          {/* Panel 2: Visual Effects (Cartoon, 3D Toon, Anime, Comic, Glitch, Blur, VHS, Shake, Flash, Sparkle, Light FX, AI FX) */}
          <VisualEffectsPanel
            settings={effectSettings}
            onChangeSettings={setEffectSettings}
            onSelectEffect={handleSelectEffect}
          />
        </section>

        {/* Feature Highlights / Shortcut Guide Footer */}
        <footer className="border-t border-neutral-900 pt-4 pb-6 flex flex-wrap items-center justify-between gap-4 text-xs text-neutral-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span>Video Color & FX Studio v2.0 • Hardware-Accelerated 60FPS Canvas Pipeline</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-neutral-400">
            <span><kbd className="px-1.5 py-0.5 bg-neutral-900 border border-neutral-800 rounded text-[10px] text-neutral-300">Space</kbd> Play/Pause</span>
            <span><kbd className="px-1.5 py-0.5 bg-neutral-900 border border-neutral-800 rounded text-[10px] text-neutral-300">M</kbd> Mute</span>
            <span><kbd className="px-1.5 py-0.5 bg-neutral-900 border border-neutral-800 rounded text-[10px] text-neutral-300">S</kbd> Snapshot</span>
            <span><kbd className="px-1.5 py-0.5 bg-neutral-900 border border-neutral-800 rounded text-[10px] text-neutral-300">Drag</kbd> Split Slider</span>
          </div>
        </footer>
      </main>

      {/* AI Assistant Modal */}
      <AIAssistantModal
        isOpen={isAIOpen}
        onClose={() => setIsAIOpen(false)}
        onApplyAILook={handleApplyAILook}
        canvasRef={canvasRef}
        currentColorSettings={colorSettings}
      />

      {/* Export & Video Recorder Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        canvasRef={canvasRef}
        videoRef={videoRef}
        lookName={customLookTitle}
        effectName={activeEffectName}
      />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-neutral-900/95 border border-cyan-500/40 text-cyan-300 px-4 py-2.5 rounded-xl shadow-2xl backdrop-blur-md text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
