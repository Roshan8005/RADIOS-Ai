import { useRef, useState } from 'react';
import {
  Camera,
  Upload,
  SlidersHorizontal,
  Contrast,
  ArrowLeftRight,
  RotateCcw,
  FileImage,
  ArrowRight,
  ShieldCheck,
  ScanLine,
} from 'lucide-react';
import type {
  BodyPartOption,
  ImageAdjustments,
  ModalityOption,
  SampleScanPreset,
  StudyContext,
} from '../types/radiology';
import {
  BODY_PART_OPTIONS,
  MODALITY_OPTIONS,
  SAMPLE_SCAN_PRESETS,
} from '../data/sampleScans';
import { CameraGuideModal } from './CameraGuideModal';

interface CaptureStepProps {
  processedImageUrl: string | null;
  sourceLabel: string;
  imageDimensions: { width: number; height: number } | null;
  isProcessingImage: boolean;
  adjustments: ImageAdjustments;
  studyContext: StudyContext;
  onToggleAdjustment: (key: keyof ImageAdjustments) => void;
  onResetAdjustments: () => void;
  onSelectFile: (file: File) => void;
  onSelectSamplePreset: (preset: SampleScanPreset) => void;
  onClearImage: () => void;
  onUpdateStudyContext: (patch: Partial<StudyContext>) => void;
  onGenerateReport: () => void;
  errorMessage: string | null;
}

export function CaptureStep({
  processedImageUrl,
  sourceLabel,
  imageDimensions,
  isProcessingImage,
  adjustments,
  studyContext,
  onToggleAdjustment,
  onResetAdjustments,
  onSelectFile,
  onSelectSamplePreset,
  onClearImage,
  onUpdateStudyContext,
  onGenerateReport,
  errorMessage,
}: CaptureStepProps) {
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const fileUploadInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [failedPresetIds, setFailedPresetIds] = useState<Record<string, boolean>>({});

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onSelectFile(file);
    }
  };

  const activeFiltersList: string[] = [];
  if (adjustments.grayscale) activeFiltersList.push('Grayscale');
  if (adjustments.contrastBoost) activeFiltersList.push('CLAHE');
  if (adjustments.invert) activeFiltersList.push('Inverted');

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Hidden native inputs for direct mobile capture & storage attachment */}
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        capture="environment"
        onChange={handleFileInputChange}
        className="hidden"
        aria-label="Capture scan with rear camera"
      />
      <input
        ref={fileUploadInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileInputChange}
        className="hidden"
        aria-label="Upload scan image file"
      />

      {/* Step Intro */}
      <div className="mb-6 flex flex-col gap-2 lg:mb-8">
        <h1 className="max-w-2xl text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl [text-wrap:balance]">
          Capture or load a diagnostic scan film
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
          Photograph a backlit radiograph with flash disabled or attach a digital slice. Optimize monitor contrast before generating a structured preliminary draft.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-lg border border-rose-500/40 bg-rose-950/35 px-4 py-3 text-sm text-rose-200"
        >
          <span className="font-semibold text-rose-300">Error:</span>
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main 12-Column Responsive Workstation Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
        {/* Left/Top 7 Columns: Acquisition & Live Diagnostic Film Stage */}
        <section className="flex flex-col gap-6 lg:col-span-7" aria-label="Film acquisition and diagnostic preview">
          {!processedImageUrl ? (
            <>
              {/* Film Acquisition & Alignment Frame */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-xl border transition-colors ${
                  isDragging
                    ? 'border-cyan-400 bg-cyan-950/20'
                    : 'border-slate-800 bg-[#0E1522]'
                } p-5 sm:p-7`}
              >
                {/* On-Screen Alignment Guide Frame */}
                <div className="relative mb-6 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-700 bg-[#070B12] px-5 py-8 text-center sm:py-10">
                  <div className="pointer-events-none absolute top-3 left-3 h-5 w-5 border-t-2 border-l-2 border-cyan-500/70" />
                  <div className="pointer-events-none absolute top-3 right-3 h-5 w-5 border-t-2 border-r-2 border-cyan-500/70" />
                  <div className="pointer-events-none absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-cyan-500/70" />
                  <div className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 border-b-2 border-r-2 border-cyan-500/70" />

                  <ScanLine className="mb-3 h-8 w-8 text-cyan-400" aria-hidden="true" />
                  <p className="max-w-md text-sm font-medium text-slate-100">
                    Align X-ray film within frame; ensure camera flash is OFF to avoid viewbox glare
                  </p>
                  <p className="mt-1.5 text-xs text-slate-400">
                    Supports JPEG, PNG, and WebP · Drag and drop a scan directly into this frame
                  </p>
                </div>

                {/* Primary Acquisition Actions (48px mobile touch targets) */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => nativeCameraInputRef.current?.click()}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-cyan-300 whitespace-nowrap"
                  >
                    <Camera className="h-4 w-4 shrink-0" />
                    Capture Film (Camera)
                  </button>

                  <button
                    type="button"
                    onClick={() => fileUploadInputRef.current?.click()}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-lg border border-slate-700 bg-[#131C2E] px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:border-slate-600 hover:bg-slate-800 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-cyan-400 whitespace-nowrap"
                  >
                    <Upload className="h-4 w-4 shrink-0 text-cyan-400" />
                    Attach Scan File
                  </button>
                </div>

                <div className="mt-3 flex justify-center sm:justify-start">
                  <button
                    type="button"
                    onClick={() => setIsCameraModalOpen(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-cyan-400 transition-colors hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-400"
                  >
                    Open live on-screen alignment viewfinder
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Instant Sample / Demo Scan Presets */}
              <div className="rounded-xl border border-slate-800 bg-[#0E1522] p-5 sm:p-6">
                <div className="mb-4 flex items-baseline justify-between gap-4">
                  <h2 className="text-sm font-semibold text-slate-100">
                    Test with Sample Clinical Scans
                  </h2>
                  <span className="text-xs text-slate-400">One-click demo workflow</span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {SAMPLE_SCAN_PRESETS.map((preset) => {
                    const imageFailed = failedPresetIds[preset.id];
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onSelectSamplePreset(preset)}
                        className="group flex flex-row items-center gap-3.5 rounded-lg border border-slate-800 bg-[#0A0F1A] p-3 text-left transition-colors hover:border-cyan-500/60 hover:bg-[#101829] focus-visible:outline-2 focus-visible:outline-cyan-400 sm:flex-col sm:items-stretch sm:gap-3"
                      >
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md border border-slate-800 bg-[#020408] sm:h-36 sm:w-full">
                          {imageFailed ? (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-slate-900 text-slate-400">
                              <FileImage className="h-5 w-5" />
                              <span className="text-[11px]">{preset.modality}</span>
                            </div>
                          ) : (
                            <img
                              src={preset.imagePath}
                              alt={preset.title}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedPresetIds((prev) => ({
                                  ...prev,
                                  [preset.id]: true,
                                }))
                              }
                              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-slate-100 group-hover:text-cyan-300">
                            {preset.title}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-400">
                            {preset.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* Loaded Digital Film Preview & Diagnostic Controls */
            <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0E1522]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-100">
                    {sourceLabel}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400 tabular-nums">
                    {imageDimensions && (
                      <span>
                        {imageDimensions.width} × {imageDimensions.height} px
                      </span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>
                      {activeFiltersList.length > 0
                        ? activeFiltersList.join(' / ')
                        : 'Original Film'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileUploadInputRef.current?.click()}
                    className="min-h-[40px] rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 whitespace-nowrap"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={onClearImage}
                    className="min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 whitespace-nowrap"
                  >
                    Remove
                  </button>
                </div>
              </div>

              {/* PACS Black Diagnostic Stage */}
              <div className="relative flex min-h-[320px] max-h-[540px] w-full items-center justify-center overflow-hidden bg-[#020408] p-4 sm:min-h-[420px]">
                <img
                  src={processedImageUrl}
                  alt="Processed medical scan film preview"
                  referrerPolicy="no-referrer"
                  className={`max-h-[490px] w-auto max-w-full object-contain transition-opacity duration-150 ${
                    isProcessingImage ? 'opacity-65' : 'opacity-100'
                  }`}
                />

                {/* Embedded Radiographic Overlay Text (Unboxed Monospace) */}
                <div className="pointer-events-none absolute top-3 left-3.5 font-mono text-[11px] leading-tight text-slate-300/85">
                  <div>{studyContext.modality} · {studyContext.bodyPart}</div>
                  <div className="text-slate-400">De-identified Session</div>
                </div>
              </div>

              {/* Diagnostic Image Adjustment Controls */}
              <div className="border-t border-slate-800 bg-[#0B111E] p-4 sm:px-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">
                    Diagnostic Film Processing
                  </span>
                  <button
                    type="button"
                    onClick={onResetAdjustments}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <button
                    type="button"
                    aria-pressed={adjustments.grayscale}
                    onClick={() => onToggleAdjustment('grayscale')}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      adjustments.grayscale
                        ? 'border-cyan-500/80 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-800 bg-[#11192A] text-slate-300 hover:border-slate-700 hover:text-slate-100'
                    }`}
                  >
                    <SlidersHorizontal className="h-4 w-4 shrink-0" />
                    Grayscale
                  </button>

                  <button
                    type="button"
                    aria-pressed={adjustments.contrastBoost}
                    onClick={() => onToggleAdjustment('contrastBoost')}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      adjustments.contrastBoost
                        ? 'border-cyan-500/80 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-800 bg-[#11192A] text-slate-300 hover:border-slate-700 hover:text-slate-100'
                    }`}
                  >
                    <Contrast className="h-4 w-4 shrink-0" />
                    Contrast Boost (CLAHE)
                  </button>

                  <button
                    type="button"
                    aria-pressed={adjustments.invert}
                    onClick={() => onToggleAdjustment('invert')}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      adjustments.invert
                        ? 'border-cyan-500/80 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-800 bg-[#11192A] text-slate-300 hover:border-slate-700 hover:text-slate-100'
                    }`}
                  >
                    <ArrowLeftRight className="h-4 w-4 shrink-0" />
                    Invert (Neg/Pos)
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Right/Bottom 5 Columns: Study Context & Primary Generation CTA */}
        <aside className="flex flex-col gap-5 lg:col-span-5" aria-label="Study context configuration">
          <div className="rounded-xl border border-slate-800 bg-[#0E1522] p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-100">
              Study Context
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Optional clinical metadata to guide anatomical focus and radiological terminology.
            </p>

            <div className="mt-5 space-y-5">
              {/* Modality Dropdown */}
              <div>
                <label
                  htmlFor="modality-select"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Imaging Modality
                </label>
                <select
                  id="modality-select"
                  value={studyContext.modality}
                  onChange={(e) =>
                    onUpdateStudyContext({
                      modality: e.target.value as ModalityOption,
                    })
                  }
                  className="min-h-[44px] w-full rounded-lg border border-slate-700 bg-[#090E18] px-3.5 py-2.5 text-sm text-slate-100 transition-colors focus:border-cyan-400 focus:outline-none"
                >
                  {MODALITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt} className="bg-[#0B111E] text-slate-100">
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Body Part Dropdown */}
              <div>
                <label
                  htmlFor="body-part-select"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Anatomical Region
                </label>
                <select
                  id="body-part-select"
                  value={studyContext.bodyPart}
                  onChange={(e) =>
                    onUpdateStudyContext({
                      bodyPart: e.target.value as BodyPartOption,
                    })
                  }
                  className="min-h-[44px] w-full rounded-lg border border-slate-700 bg-[#090E18] px-3.5 py-2.5 text-sm text-slate-100 transition-colors focus:border-cyan-400 focus:outline-none"
                >
                  {BODY_PART_OPTIONS.map((opt) => (
                    <option key={opt} value={opt} className="bg-[#0B111E] text-slate-100">
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Clinical Indication Field */}
              <div>
                <label
                  htmlFor="clinical-indication"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Clinical Indication <span className="text-slate-500">(Optional)</span>
                </label>
                <textarea
                  id="clinical-indication"
                  rows={3}
                  maxLength={350}
                  value={studyContext.clinicalIndication}
                  onChange={(e) =>
                    onUpdateStudyContext({ clinicalIndication: e.target.value })
                  }
                  placeholder="e.g., Persistent cough and fever; evaluate for pulmonary consolidation or pleural effusion."
                  className="w-full resize-none rounded-lg border border-slate-700 bg-[#090E18] px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 transition-colors focus:border-cyan-400 focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  Do not enter patient names, medical record numbers, or dates of birth.
                </p>
              </div>
            </div>

            {/* Primary CTA */}
            <div className="mt-6 border-t border-slate-800 pt-5">
              <button
                type="button"
                disabled={!processedImageUrl || isProcessingImage}
                onClick={onGenerateReport}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 focus-visible:outline-2 focus-visible:outline-cyan-300 whitespace-nowrap"
              >
                Generate Preliminary Report
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
              {!processedImageUrl && (
                <p className="mt-2.5 text-center text-xs text-slate-400">
                  Capture a film, upload a file, or select a sample scan to begin.
                </p>
              )}
            </div>
          </div>

          {/* Privacy & Clinical Safeguard Notice */}
          <div className="flex items-start gap-3 rounded-xl border border-slate-800/80 bg-[#0B111E] px-4 py-3.5 text-xs leading-relaxed text-slate-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
            <div>
              <span className="font-medium text-slate-200">Zero-Persistence Privacy:</span>{' '}
              Patient PII is never stored in browser local storage or cookies. Images and preliminary drafts stay strictly in active session memory and clear automatically when you start a new study or close this tab.
            </div>
          </div>
        </aside>
      </div>

      <CameraGuideModal
        isOpen={isCameraModalOpen}
        onClose={() => setIsCameraModalOpen(false)}
        onCaptureBlob={onSelectFile}
        onFallbackNativeCamera={() => nativeCameraInputRef.current?.click()}
      />
    </div>
  );
}
