import { useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  SlidersHorizontal,
  Contrast,
  ArrowLeftRight,
  Move,
} from 'lucide-react';
import type { ImageAdjustments, StudyContext } from '../types/radiology';

interface DigitalFilmViewerProps {
  imageUrl: string;
  studyContext: StudyContext;
  adjustments: ImageAdjustments;
  isProcessingImage: boolean;
  onToggleAdjustment: (key: keyof ImageAdjustments) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;
const ZOOM_STEP = 0.25;

export function DigitalFilmViewer({
  imageUrl,
  studyContext,
  adjustments,
  isProcessingImage,
  onToggleAdjustment,
}: DigitalFilmViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const pinchStartRef = useRef<{ distance: number; initialZoom: number } | null>(null);

  const clampZoom = (val: number) =>
    Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(val * 100) / 100));

  const handleZoomIn = () => {
    setZoom((prev) => clampZoom(prev + ZOOM_STEP));
  };

  const handleZoomOut = () => {
    setZoom((prev) => {
      const next = clampZoom(prev - ZOOM_STEP);
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    setZoom((prev) => {
      const next = clampZoom(prev + delta);
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging || zoom <= 1) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  const getTouchDistance = (touches: React.TouchList) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      pinchStartRef.current = {
        distance: getTouchDistance(e.touches),
        initialZoom: zoom,
      };
    } else if (e.touches.length === 1 && zoom > 1) {
      setIsDragging(true);
      dragStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        panX: pan.x,
        panY: pan.y,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const currentDist = getTouchDistance(e.touches);
      const scaleRatio = currentDist / pinchStartRef.current.distance;
      const nextZoom = clampZoom(pinchStartRef.current.initialZoom * scaleRatio);
      setZoom(nextZoom);
      if (nextZoom <= 1) setPan({ x: 0, y: 0 });
    } else if (e.touches.length === 1 && isDragging && zoom > 1) {
      const dx = e.touches[0].clientX - dragStartRef.current.x;
      const dy = e.touches[0].clientY - dragStartRef.current.y;
      setPan({
        x: dragStartRef.current.panX + dx,
        y: dragStartRef.current.panY + dy,
      });
    }
  };

  const handleTouchEnd = () => {
    pinchStartRef.current = null;
    setIsDragging(false);
  };

  const filterSummary = [
    adjustments.grayscale ? 'Gray' : null,
    adjustments.contrastBoost ? 'CLAHE' : null,
    adjustments.invert ? 'Inv' : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#0E1522]">
      {/* Viewer Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5">
        <div className="text-xs font-semibold text-slate-200">
          Digital Film Viewer
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out film"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md border border-slate-800 bg-[#0A0F1A] text-slate-300 transition-colors hover:border-slate-700 hover:text-slate-100 disabled:opacity-35"
          >
            <ZoomOut className="h-4 w-4" />
          </button>

          <span className="min-w-[52px] text-center font-mono text-xs text-slate-300 tabular-nums">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in film"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md border border-slate-800 bg-[#0A0F1A] text-slate-300 transition-colors hover:border-slate-700 hover:text-slate-100 disabled:opacity-35"
          >
            <ZoomIn className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleResetView}
            disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
            aria-label="Reset film zoom and pan"
            className="ml-1 inline-flex min-h-[38px] items-center gap-1 rounded-md border border-slate-800 bg-[#0A0F1A] px-2.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-slate-100 disabled:opacity-35 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Interactive PACS Viewport */}
      <div
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`relative flex h-[360px] w-full select-none items-center justify-center overflow-hidden bg-[#020408] sm:h-[440px] lg:h-[520px] ${
          zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
        }`}
        style={{ touchAction: zoom > 1 ? 'none' : 'pan-y' }}
      >
        <img
          src={imageUrl}
          alt={`${studyContext.modality} scan of ${studyContext.bodyPart}`}
          referrerPolicy="no-referrer"
          draggable={false}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
          className={`max-h-full max-w-full object-contain transition-transform duration-75 ${
            isProcessingImage ? 'opacity-70' : 'opacity-100'
          }`}
        />

        {/* Embedded Radiographic Study Label Overlays */}
        <div className="pointer-events-none absolute top-3 left-3.5 font-mono text-[11px] leading-snug text-slate-200/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          <div>
            {studyContext.modality} · {studyContext.bodyPart}
          </div>
          <div className="text-slate-400">De-identified Study</div>
        </div>

        <div className="pointer-events-none absolute right-3.5 bottom-3 text-right font-mono text-[11px] leading-snug text-slate-300/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          <div>{filterSummary || 'Original'}</div>
          {zoom > 1 && (
            <div className="inline-flex items-center gap-1 text-cyan-300/90">
              <Move className="h-3 w-3" />
              Drag to pan
            </div>
          )}
        </div>
      </div>

      {/* Live Viewing Polarity & Contrast Toolbar */}
      <div className="grid grid-cols-3 gap-2 border-t border-slate-800 bg-[#0B111E] p-3">
        <button
          type="button"
          aria-pressed={adjustments.grayscale}
          onClick={() => onToggleAdjustment('grayscale')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            adjustments.grayscale
              ? 'border-cyan-500/80 bg-cyan-500/15 text-cyan-200'
              : 'border-slate-800 bg-[#11192A] text-slate-300 hover:border-slate-700 hover:text-slate-100'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
          Grayscale
        </button>

        <button
          type="button"
          aria-pressed={adjustments.contrastBoost}
          onClick={() => onToggleAdjustment('contrastBoost')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            adjustments.contrastBoost
              ? 'border-cyan-500/80 bg-cyan-500/15 text-cyan-200'
              : 'border-slate-800 bg-[#11192A] text-slate-300 hover:border-slate-700 hover:text-slate-100'
          }`}
        >
          <Contrast className="h-3.5 w-3.5 shrink-0" />
          CLAHE
        </button>

        <button
          type="button"
          aria-pressed={adjustments.invert}
          onClick={() => onToggleAdjustment('invert')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            adjustments.invert
              ? 'border-cyan-500/80 bg-cyan-500/15 text-cyan-200'
              : 'border-slate-800 bg-[#11192A] text-slate-300 hover:border-slate-700 hover:text-slate-100'
          }`}
        >
          <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
          Invert
        </button>
      </div>
    </div>
  );
}
