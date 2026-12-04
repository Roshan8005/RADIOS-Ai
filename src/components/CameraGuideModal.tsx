import { useEffect, useRef, useState } from 'react';
import { Camera, Upload, X, AlertCircle } from 'lucide-react';

interface CameraGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCaptureBlob: (file: File) => void;
  onFallbackNativeCamera: () => void;
}

export function CameraGuideModal({
  isOpen,
  onClose,
  onCaptureBlob,
  onFallbackNativeCamera,
}: CameraGuideModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setCameraError(null);
    setIsReady(false);

    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Live viewfinder is unavailable in this browser. Use the device camera trigger below.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setIsReady(true);
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            'Camera permission was declined or no rear camera was detected. You can still launch the native device camera.'
          );
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSnapFrame = () => {
    const video = videoRef.current;
    if (!video || !isReady) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 960;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const capturedFile = new File([blob], 'captured-film.jpg', {
          type: 'image/jpeg',
        });
        onCaptureBlob(capturedFile);
        onClose();
      },
      'image/jpeg',
      0.93
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-guide-title"
    >
      <div className="relative flex w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#0B111E]">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 id="camera-guide-title" className="text-base font-semibold text-slate-100">
              Film Alignment Viewfinder
            </h2>
            <p className="text-xs text-slate-400">
              Align X-ray film within frame; ensure camera flash is OFF to avoid viewbox glare
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close viewfinder"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#020408]">
          {cameraError ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
              <AlertCircle className="h-9 w-9 text-amber-400" />
              <p className="max-w-md text-sm leading-relaxed text-slate-300">{cameraError}</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFallbackNativeCamera();
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400 focus-visible:outline-2 focus-visible:outline-cyan-300 whitespace-nowrap"
              >
                <Camera className="h-4 w-4" />
                Open Native Device Camera
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              {/* Precision Film Alignment Frame Overlay */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 sm:p-10">
                <div className="relative h-full w-full border border-cyan-400/50">
                  <div className="absolute -top-0.5 -left-0.5 h-6 w-6 border-t-2 border-l-2 border-cyan-400" />
                  <div className="absolute -top-0.5 -right-0.5 h-6 w-6 border-t-2 border-r-2 border-cyan-400" />
                  <div className="absolute -bottom-0.5 -left-0.5 h-6 w-6 border-b-2 border-l-2 border-cyan-400" />
                  <div className="absolute -bottom-0.5 -right-0.5 h-6 w-6 border-b-2 border-r-2 border-cyan-400" />
                </div>
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 py-3 text-center">
                <p className="text-xs font-medium text-slate-100">
                  Align X-ray film within frame; ensure camera flash is OFF to avoid viewbox glare
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-[#0E1522] px-5 py-3.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onFallbackNativeCamera();
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:bg-slate-800 hover:text-slate-100 whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            Use Native Camera Input
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg px-4 py-2 text-xs font-medium text-slate-400 transition-colors hover:text-slate-200 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!isReady || Boolean(cameraError)}
              onClick={handleSnapFrame}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
            >
              <Camera className="h-4 w-4" />
              Capture Film
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
