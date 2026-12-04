import { Check, Loader2, ArrowLeft } from 'lucide-react';
import type { StudyContext } from '../types/radiology';

interface AnalysisStepProps {
  processedImageUrl: string | null;
  studyContext: StudyContext;
  stageIndex: number;
  onCancel: () => void;
}

const ANALYSIS_STAGES = [
  {
    title: 'Optimizing film contrast...',
    detail: 'Encoding diagnostic luminance profile and checking capture clarity',
  },
  {
    title: 'Analyzing anatomical landmarks...',
    detail: 'Evaluating regional structures, alignment, density, and margins',
  },
  {
    title: 'Structuring clinical findings...',
    detail: 'Drafting hospital-grade observations, findings, and impression',
  },
];

export function AnalysisStep({
  processedImageUrl,
  studyContext,
  stageIndex,
  onCancel,
}: AnalysisStepProps) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col items-center px-4 py-8 sm:px-6 lg:py-12">
      <div className="w-full overflow-hidden rounded-xl border border-slate-800 bg-[#0E1522]">
        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Film Scan Preview Stage */}
          <div className="relative flex min-h-[260px] items-center justify-center overflow-hidden border-b border-slate-800 bg-[#020408] p-5 md:col-span-5 md:border-r md:border-b-0">
            {processedImageUrl && (
              <img
                src={processedImageUrl}
                alt="Medical scan under analysis"
                referrerPolicy="no-referrer"
                className="max-h-[320px] w-auto max-w-full object-contain opacity-90"
              />
            )}
            {/* Subtle Diagnostic Scan Sweep */}
            <div
              aria-hidden="true"
              className="animate-rad-scan pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-cyan-400/20 to-cyan-400/40"
            />
            <div className="pointer-events-none absolute bottom-3 left-3.5 font-mono text-[11px] text-slate-300">
              {studyContext.modality} · {studyContext.bodyPart}
            </div>
          </div>

          {/* Step-by-Step Clinical Progress Timeline */}
          <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-7">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-50">
                Drafting Preliminary Radiology Report
              </h1>
              <p className="mt-1.5 text-sm text-slate-400">
                Reviewing visual landmarks and composing structured clinical documentation.
              </p>

              <ol className="mt-7 space-y-5" aria-live="polite">
                {ANALYSIS_STAGES.map((stage, idx) => {
                  const isCompleted = idx < stageIndex;
                  const isActive = idx === stageIndex;

                  return (
                    <li key={stage.title} className="flex items-start gap-3.5">
                      <div
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isCompleted
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                            : isActive
                              ? 'border-cyan-400 bg-cyan-500/10 text-cyan-300'
                              : 'border-slate-700 bg-slate-900 text-slate-500'
                        }`}
                      >
                        {isCompleted ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : isActive ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <span className="font-mono text-[11px] tabular-nums">{idx + 1}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium ${
                            isCompleted || isActive ? 'text-slate-100' : 'text-slate-500'
                          }`}
                        >
                          {stage.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {stage.detail}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-slate-800 pt-5">
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                Stage {Math.min(stageIndex + 1, ANALYSIS_STAGES.length)} of {ANALYSIS_STAGES.length}
              </span>
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:bg-slate-800 hover:text-slate-100 whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
