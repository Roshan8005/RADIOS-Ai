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

interface FilmViewerProps {
  imageUrl: string;
  studyContext: StudyContext;
  adjustments: ImageAdjustments;
  isProcessingImage: boolean;
  onToggleAdjustment: (key: keyof ImageAdjustments) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;
const ZOOM_STEP = 0.25;

export function FilmViewer({
  imageUrl,
  studyContext,
  adjustments,
  isProcessingImage,
  onToggleAdjustment,
}: FilmViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragOriginRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const pinchStartDistanceRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);

  const clampZoom = (next: number) =>
    Math.round(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next)) * 100) / 100;

  const handleZoomIn = () => setZoom((z) => clampZoom(z + ZOOM_STEP));

  const handleZoomOut = () => {
    setZoom((z) => {
      const next = clampZoom(z - ZOOM_STEP);
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey && zoom === 1 && e.deltaY > 0) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    setZoom((z) => {
      const next = clampZoom(z + delta);
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragOriginRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || zoom <= 1) return;
    const dx = e.clientX - dragOriginRef.current.x;
    const dy = e.clientY - dragOriginRef.current.y;
    const limit = 260 * (zoom - 1);
    setPan({
      x: Math.max(-limit, Math.min(limit, dragOriginRef.current.panX + dx)),
      y: Math.max(-limit, Math.min(limit, dragOriginRef.current.panY + dy)),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const getTouchDistance = (touches: React.TouchList) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      pinchStartDistanceRef.current = getTouchDistance(e.touches);
      pinchStartZoomRef.current = zoom;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistanceRef.current) {
      const currentDistance = getTouchDistance(e.touches);
      const scale = currentDistance / pinchStartDistanceRef.current;
      const nextZoom = clampZoom(pinchStartZoomRef.current * scale);
      setZoom(nextZoom);
      if (nextZoom === 1) setPan({ x: 0, y: 0 });
    }
  };

  const handleTouchEnd = () => {
    pinchStartDistanceRef.current = null;
  };

  const activeModes: string[] = [];
  if (adjustments.grayscale) activeModes.push('GRAY');
  if (adjustments.contrastBoost) activeModes.push('CLAHE');
  if (adjustments.invert) activeModes.push('INV');

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#0E1522]">
      {/* Viewer Header Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span className="font-semibold text-slate-100">Digital Film Viewer</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="font-mono text-slate-400 tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100 disabled:opacity-35"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100 disabled:opacity-35"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
            aria-label="Reset zoom and pan"
            className="flex min-h-[40px] items-center gap-1 rounded-md px-2.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100 disabled:opacity-35 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Diagnostic PACS Film Stage */}
      <div
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`relative flex aspect-[4/4.3] w-full items-center justify-center overflow-hidden bg-[#020408] select-none touch-none ${
          zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-crosshair'
        }`}
      >
        <img
          src={imageUrl}
          alt="Diagnostic processed scan film"
          referrerPolicy="no-referrer"
          draggable={false}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
          className={`max-h-full max-w-full object-contain transition-transform duration-100 ease-out ${
            isProcessingImage ? 'opacity-70' : 'opacity-100'
          }`}
        />

        {/* Embedded Study Label Overlay (Top-Left) */}
        <div className="pointer-events-none absolute top-3 left-3.5 font-mono text-[11px] leading-snug text-slate-200/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          <div>{studyContext.modality} · {studyContext.bodyPart}</div>
          <div className="text-slate-400">
            {activeModes.length > 0 ? activeModes.join(' / ') : 'NATIVE'}
          </div>
        </div>

        {/* Embedded De-Identification Overlay (Bottom-Left) */}
        <div className="pointer-events-none absolute bottom-3 left-3.5 font-mono text-[10px] text-slate-400 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          DE-IDENTIFIED DRAFT · FOR CLINICAL REVIEW
        </div>

        {zoom > 1 && (
          <div className="pointer-events-none absolute right-3 bottom-3 flex items-center gap-1 font-mono text-[10px] text-cyan-300/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
            <Move className="h-3 w-3" />
            Drag to pan
          </div>
        )}
      </div>

      {/* Live PACS Filter Toggles */}
      <div className="grid grid-cols-3 gap-2 border-t border-slate-800 bg-[#0B111E] p-3">
        <button
          type="button"
          aria-pressed={adjustments.grayscale}
          onClick={() => onToggleAdjustment('grayscale')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-colors whitespace-nowrap ${
            adjustments.grayscale
              ? 'border-cyan-500/80 bg-cyan-500/15 text-cyan-200'
              : 'border-slate-800 bg-[#11192A] text-slate-300 hover:border-slate-700'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
          Grayscale
        </button>
        <button
          type="button"
          aria-pressed={adjustments.contrastBoost}
          onClick={() => onToggleAdjustment('contrastBoost')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-colors whitespace-nowrap ${
            adjustments.contrastBoost
              ? 'border-cyan-500/80 bg-cyan-500/15 text-cyan-200'
              : 'border-slate-800 bg-[#11192A] text-slate-300 hover:border-slate-700'
          }`}
        >
          <Contrast className="h-3.5 w-3.5 shrink-0" />
          CLAHE
        </button>
        <button
          type="button"
          aria-pressed={adjustments.invert}
          onClick={() => onToggleAdjustment('invert')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-colors whitespace-nowrap ${
            adjustments.invert
              ? 'border-cyan-500/80 bg-cyan-500/15 text-cyan-200'
              : 'border-slate-800 bg-[#11192A] text-slate-300 hover:border-slate-700'
          }`}
        >
          <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
          Invert
        </button>
      </div>
    </div>
  );
}
