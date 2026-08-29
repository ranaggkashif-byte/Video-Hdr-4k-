import React, { useState, useRef } from 'react';
import {
  Download,
  X,
  Camera,
  Video,
  Check,
  Sparkles,
  AlertCircle,
  Loader2
} from 'lucide-react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  lookName: string;
  effectName: string;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  canvasRef,
  lookName,
  effectName,
}) => {
  const [durationSecs, setDurationSecs] = useState<number>(5);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordProgress, setRecordProgress] = useState<number>(0);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  if (!isOpen) return null;

  const handleStartRecording = () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      setErrorMsg('Canvas not ready for recording');
      return;
    }

    try {
      setErrorMsg(null);
      setDownloadUrl(null);
      setRecordProgress(0);
      setIsRecording(true);
      recordedChunksRef.current = [];

      const stream = canvas.captureStream(60); // 60 FPS stream
      let mimeType = 'video/webm;codecs=vp9';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'video/webm';
      }

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setDownloadUrl(url);
        setIsRecording(false);
      };

      recorder.start(100);

      // Countdown Timer
      const startTime = performance.now();
      const interval = setInterval(() => {
        const elapsed = (performance.now() - startTime) / 1000;
        const progress = Math.min(100, Math.round((elapsed / durationSecs) * 100));
        setRecordProgress(progress);

        if (elapsed >= durationSecs) {
          clearInterval(interval);
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        }
      }, 50);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Media recording not supported on this browser');
      setIsRecording(false);
    }
  };

  const handleDownloadSnapshot = (format: 'png' | 'jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const dataUrl = canvas.toDataURL(mime, 0.95);
      const link = document.createElement('a');
      link.download = `StudioLook_${lookName.replace(/\s+/g, '_')}_${Date.now()}.${format}`;
      link.href = dataUrl;
      link.click();
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Failed to capture snapshot image from canvas.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-950 border border-neutral-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-800 bg-neutral-900/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-950 border border-cyan-800/60 text-cyan-400">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Export & Download</h3>
              <p className="text-xs text-neutral-400">
                Record processed video clip or save high-res snapshot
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

        {/* Content */}
        <div className="p-5 flex flex-col gap-5">
          {/* Section 1: Record Video Clip */}
          <div className="bg-neutral-900/80 rounded-xl p-4 border border-neutral-800 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-2">
                <Video className="w-4 h-4 text-cyan-400" />
                <span>Record Processed Video Clip</span>
              </span>
              <span className="text-[10px] text-neutral-400 bg-neutral-800 px-2 py-0.5 rounded">
                60 FPS WebM/MP4
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="text-neutral-400">Clip Length:</span>
              <div className="flex gap-1.5">
                {[3, 5, 10, 15].map((s) => (
                  <button
                    key={s}
                    disabled={isRecording}
                    onClick={() => setDurationSecs(s)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                      durationSecs === s
                        ? 'bg-cyan-600 text-white'
                        : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                    }`}
                  >
                    {s}s
                  </button>
                ))}
              </div>
            </div>

            {/* Recording status / trigger */}
            {isRecording ? (
              <div className="flex flex-col gap-2 pt-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-rose-400 font-semibold flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                    Recording at 60 FPS...
                  </span>
                  <span className="font-mono text-neutral-300">{recordProgress}%</span>
                </div>
                <div className="w-full h-2 bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-rose-500 transition-all duration-75"
                    style={{ width: `${recordProgress}%` }}
                  />
                </div>
              </div>
            ) : downloadUrl ? (
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
                  <Check className="w-4 h-4" /> Ready for download!
                </span>
                <a
                  href={downloadUrl}
                  download={`StudioVideo_${lookName.replace(/\s+/g, '_')}_${Date.now()}.webm`}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Video File</span>
                </a>
              </div>
            ) : (
              <button
                onClick={handleStartRecording}
                className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-cyan-500/20"
              >
                <Video className="w-4 h-4" />
                <span>Start {durationSecs}s Recording</span>
              </button>
            )}
          </div>

          {/* Section 2: Snapshot High-Res Still */}
          <div className="bg-neutral-900/80 rounded-xl p-4 border border-neutral-800 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-2">
                <Camera className="w-4 h-4 text-fuchsia-400" />
                <span>Capture Graded Still Frame</span>
              </span>
              <span className="text-[10px] text-neutral-400 bg-neutral-800 px-2 py-0.5 rounded">
                Full Resolution
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => handleDownloadSnapshot('png')}
                className="py-2.5 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-neutral-700"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>Save PNG Frame</span>
              </button>
              <button
                onClick={() => handleDownloadSnapshot('jpeg')}
                className="py-2.5 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-neutral-700"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" />
                <span>Save JPEG Frame</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-neutral-800 bg-neutral-900/30 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
