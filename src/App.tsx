import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, FileImage } from 'lucide-react';
import type {
  ImageAdjustments,
  RadiologyReportData,
  ReviewerVerification,
  SampleScanPreset,
  StudyContext,
  WorkflowStep,
} from './types/radiology';
import { SAMPLE_SCAN_PRESETS } from './data/sampleScans';
import {
  loadImageFromFile,
  loadImageFromUrl,
  processMedicalScanImage,
} from './utils/imageProcessor';
import { CaptureStep } from './components/CaptureStep';
import { AnalysisStep } from './components/AnalysisStep';
import { WorkstationStep } from './components/WorkstationStep';
import { PrintReportSheet } from './components/PrintReportSheet';

const DEFAULT_ADJUSTMENTS: ImageAdjustments = {
  grayscale: true,
  contrastBoost: false,
  invert: false,
};

const DEFAULT_CONTEXT: StudyContext = {
  modality: 'X-Ray',
  bodyPart: 'Chest',
  clinicalIndication: '',
};

const DEFAULT_VERIFICATION: ReviewerVerification = {
  confirmed: false,
  reviewerName: '',
  registrationNumber: '',
  verifiedAt: null,
};

export default function App() {
  const [step, setStep] = useState<WorkflowStep>('capture');
  const [rawImageUrl, setRawImageUrl] = useState<string | null>(null);
  const [processedImageUrl, setProcessedImageUrl] = useState<string | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string>('');
  const [imageDimensions, setImageDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [adjustments, setAdjustments] = useState<ImageAdjustments>(DEFAULT_ADJUSTMENTS);
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  const [studyContext, setStudyContext] = useState<StudyContext>(DEFAULT_CONTEXT);
  const [analysisStage, setAnalysisStage] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [report, setReport] = useState<RadiologyReportData | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string>('');
  const [verification, setVerification] =
    useState<ReviewerVerification>(DEFAULT_VERIFICATION);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Re-run pixel-level diagnostic processing whenever raw image or filter toggles change
  useEffect(() => {
    if (!rawImageUrl) {
      setProcessedImageUrl(null);
      return;
    }

    let cancelled = false;
    setIsProcessingImage(true);

    processMedicalScanImage(rawImageUrl, adjustments)
      .then((resultUrl) => {
        if (!cancelled) {
          setProcessedImageUrl(resultUrl);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setProcessedImageUrl(rawImageUrl);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsProcessingImage(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [rawImageUrl, adjustments]);

  const handleSelectFile = useCallback(async (file: File) => {
    setErrorMessage(null);
    try {
      const loaded = await loadImageFromFile(file);
      setRawImageUrl(loaded.dataUrl);
      setSourceLabel(loaded.sourceLabel);
      setImageDimensions({ width: loaded.width, height: loaded.height });
      setAdjustments({ grayscale: true, contrastBoost: true, invert: false });
      setReport(null);
      setVerification(DEFAULT_VERIFICATION);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to load the selected image file.'
      );
    }
  }, []);

  const handleSelectSamplePreset = useCallback(async (preset: SampleScanPreset) => {
    setErrorMessage(null);
    try {
      const loaded = await loadImageFromUrl(preset.imagePath, preset.title);
      setRawImageUrl(loaded.dataUrl);
      setSourceLabel(preset.title);
      setImageDimensions({ width: loaded.width, height: loaded.height });
      setAdjustments({ grayscale: true, contrastBoost: false, invert: false });
      setStudyContext({
        modality: preset.modality,
        bodyPart: preset.bodyPart,
        clinicalIndication: preset.clinicalIndication,
      });
      setReport(null);
      setVerification(DEFAULT_VERIFICATION);
      setStep('capture');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to load the sample scan image.'
      );
    }
  }, []);

  const handleClearSession = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setRawImageUrl(null);
    setProcessedImageUrl(null);
    setSourceLabel('');
    setImageDimensions(null);
    setAdjustments(DEFAULT_ADJUSTMENTS);
    setStudyContext(DEFAULT_CONTEXT);
    setReport(null);
    setVerification(DEFAULT_VERIFICATION);
    setGeneratedAt('');
    setErrorMessage(null);
    setStep('capture');
  }, []);

  const handleToggleAdjustment = useCallback((key: keyof ImageAdjustments) => {
    setAdjustments((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleResetAdjustments = useCallback(() => {
    setAdjustments({ grayscale: false, contrastBoost: false, invert: false });
  }, []);

  const handleUpdateStudyContext = useCallback((patch: Partial<StudyContext>) => {
    setStudyContext((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleGenerateReport = useCallback(async () => {
    if (!processedImageUrl) return;

    setErrorMessage(null);
    setStep('analyzing');
    setAnalysisStage(0);

    const stageTimer1 = window.setTimeout(() => setAnalysisStage(1), 900);
    const stageTimer2 = window.setTimeout(() => setAnalysisStage(2), 2400);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/analyze-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: processedImageUrl,
          mimeType: 'image/jpeg',
          modality: studyContext.modality,
          bodyPart: studyContext.bodyPart,
          clinicalIndication: studyContext.clinicalIndication,
          adjustments,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof payload.error === 'string'
            ? payload.error
            : `Analysis request failed with status ${response.status}.`
        );
      }

      if (!payload.report) {
        throw new Error('Structured radiology report was missing from the server response.');
      }

      setReport(payload.report as RadiologyReportData);
      setGeneratedAt(
        new Date().toLocaleString(undefined, {
          year: 'numeric',
          month: 'short',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        })
      );
      setVerification(DEFAULT_VERIFICATION);
      setStep('report');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setStep('capture');
        return;
      }
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Failed to generate preliminary radiology report.'
      );
      setStep('capture');
    } finally {
      window.clearTimeout(stageTimer1);
      window.clearTimeout(stageTimer2);
      abortControllerRef.current = null;
    }
  }, [processedImageUrl, studyContext, adjustments]);

  const handleCancelAnalysis = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStep('capture');
  }, []);

  const handleTriggerPrint = useCallback(() => {
    window.print();
  }, []);

  return (
    <div className="min-h-screen bg-[#070B12] text-slate-100">
      {/* Main Interactive Dark-Mode Workstation UI (Hidden during A4 Print) */}
      <div className="flex min-h-screen flex-col print:hidden">
        {/* Strict 3-Zone Top Bar Contract (56px compact sticky header) */}
        <header className="sticky top-0 z-30 h-14 border-b border-slate-800/90 bg-[#070B12]/95 backdrop-blur-md">
          <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
            {/* Zone 1: Single-line Brand Wordmark */}
            <button
              type="button"
              onClick={() => setStep('capture')}
              className="text-base font-bold tracking-tight text-slate-50 transition-colors hover:text-cyan-300 whitespace-nowrap shrink-0"
            >
              RadDraft AI
            </button>

            {/* Zone 2: Single-line 3-Step Workflow Navigation */}
            <nav
              aria-label="Workflow steps"
              className="flex items-center gap-4 text-xs font-medium sm:gap-6 sm:text-sm"
            >
              <button
                type="button"
                onClick={() => {
                  if (step === 'analyzing') handleCancelAnalysis();
                  else setStep('capture');
                }}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  step === 'capture'
                    ? 'border-b-2 border-cyan-400 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                1. Capture
              </button>
              <span
                className={`py-1 whitespace-nowrap shrink-0 ${
                  step === 'analyzing'
                    ? 'border-b-2 border-cyan-400 text-cyan-300'
                    : 'text-slate-500'
                }`}
              >
                2. Analysis
              </span>
              <button
                type="button"
                disabled={!report}
                onClick={() => report && setStep('report')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:text-slate-600 ${
                  step === 'report'
                    ? 'border-b-2 border-cyan-400 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                3. Report
              </button>
            </nav>

            {/* Zone 3: Single Primary Contextual Action */}
            <div className="flex items-center shrink-0">
              {rawImageUrl ? (
                <button
                  type="button"
                  onClick={handleClearSession}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#11192A] px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  New Study
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSelectSamplePreset(SAMPLE_SCAN_PRESETS[0])}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 whitespace-nowrap shrink-0"
                >
                  <FileImage className="h-3.5 w-3.5" />
                  Try Sample X-Ray
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Active Workflow Step Stage */}
        <main className="flex-1">
          {step === 'capture' && (
            <CaptureStep
              processedImageUrl={processedImageUrl}
              sourceLabel={sourceLabel}
              imageDimensions={imageDimensions}
              isProcessingImage={isProcessingImage}
              adjustments={adjustments}
              studyContext={studyContext}
              onToggleAdjustment={handleToggleAdjustment}
              onResetAdjustments={handleResetAdjustments}
              onSelectFile={handleSelectFile}
              onSelectSamplePreset={handleSelectSamplePreset}
              onClearImage={handleClearSession}
              onUpdateStudyContext={handleUpdateStudyContext}
              onGenerateReport={handleGenerateReport}
              errorMessage={errorMessage}
            />
          )}

          {step === 'analyzing' && (
            <AnalysisStep
              processedImageUrl={processedImageUrl}
              studyContext={studyContext}
              stageIndex={analysisStage}
              onCancel={handleCancelAnalysis}
            />
          )}

          {step === 'report' && report && processedImageUrl && (
            <WorkstationStep
              imageUrl={processedImageUrl}
              studyContext={studyContext}
              adjustments={adjustments}
              isProcessingImage={isProcessingImage}
              report={report}
              verification={verification}
              generatedAt={generatedAt}
              onToggleAdjustment={handleToggleAdjustment}
              onUpdateReport={setReport}
              onUpdateVerification={(patch) =>
                setVerification((prev) => ({ ...prev, ...patch }))
              }
              onBackToCapture={() => setStep('capture')}
              onTriggerPrint={handleTriggerPrint}
            />
          )}
        </main>

        {/* Quiet Clinical Footer */}
        <footer className="border-t border-slate-800/70 py-5">
          <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
            <span>RadDraft AI · Preliminary Radiology Documentation Prototype</span>
            <span>Clinical Decision Support &amp; Educational Use Only · Zero Browser PII Storage</span>
          </div>
        </footer>
      </div>

      {/* Dedicated Hospital Single-Page A4 Print Sheet (Visible strictly during window.print()) */}
      {report && processedImageUrl && (
        <div className="print-only-sheet hidden print:block">
          <PrintReportSheet
            imageUrl={processedImageUrl}
            studyContext={studyContext}
            adjustments={adjustments}
            report={report}
            verification={verification}
            generatedAt={generatedAt}
          />
        </div>
      )}
    </div>
  );
}
