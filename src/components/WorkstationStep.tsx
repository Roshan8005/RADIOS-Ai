import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  Printer,
  Eye,
  ArrowLeft,
  X,
  ShieldAlert,
} from 'lucide-react';
import type {
  ImageAdjustments,
  RadiologyReportData,
  ReviewerVerification,
  StudyContext,
} from '../types/radiology';
import { FilmViewer } from './FilmViewer';
import { PrintReportSheet } from './PrintReportSheet';

interface WorkstationStepProps {
  imageUrl: string;
  studyContext: StudyContext;
  adjustments: ImageAdjustments;
  isProcessingImage: boolean;
  report: RadiologyReportData;
  verification: ReviewerVerification;
  generatedAt: string;
  onToggleAdjustment: (key: keyof ImageAdjustments) => void;
  onUpdateReport: (next: RadiologyReportData) => void;
  onUpdateVerification: (patch: Partial<ReviewerVerification>) => void;
  onBackToCapture: () => void;
  onTriggerPrint: () => void;
}

export function WorkstationStep({
  imageUrl,
  studyContext,
  adjustments,
  isProcessingImage,
  report,
  verification,
  generatedAt,
  onToggleAdjustment,
  onUpdateReport,
  onUpdateVerification,
  onBackToCapture,
  onTriggerPrint,
}: WorkstationStepProps) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const isExportReady =
    verification.confirmed &&
    verification.reviewerName.trim().length >= 2 &&
    verification.registrationNumber.trim().length >= 2;

  const updateObservation = (index: number, value: string) => {
    const next = [...report.anatomical_observations];
    next[index] = value;
    onUpdateReport({ ...report, anatomical_observations: next });
  };

  const addObservation = () => {
    onUpdateReport({
      ...report,
      anatomical_observations: [...report.anatomical_observations, ''],
    });
  };

  const removeObservation = (index: number) => {
    const next = report.anatomical_observations.filter((_, idx) => idx !== index);
    onUpdateReport({ ...report, anatomical_observations: next });
  };

  const updateImpression = (index: number, value: string) => {
    const next = [...report.impression];
    next[index] = value;
    onUpdateReport({ ...report, impression: next });
  };

  const addImpression = () => {
    onUpdateReport({
      ...report,
      impression: [...report.impression, ''],
    });
  };

  const removeImpression = (index: number) => {
    const next = report.impression.filter((_, idx) => idx !== index);
    onUpdateReport({ ...report, impression: next });
  };

  const handleToggleConfirm = (checked: boolean) => {
    onUpdateVerification({
      confirmed: checked,
      verifiedAt: checked
        ? new Date().toLocaleString(undefined, {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          })
        : null,
    });
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Workstation Sub-header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToCapture}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-cyan-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Capture &amp; Context
          </button>
          <h1 className="text-xl font-semibold tracking-tight text-slate-50 sm:text-2xl">
            Preliminary Report Workstation
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>{studyContext.modality}</span>
            <span aria-hidden="true">·</span>
            <span>{studyContext.bodyPart}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Drafted {generatedAt}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-700 bg-[#131C2E] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 whitespace-nowrap"
          >
            <Eye className="h-4 w-4 text-cyan-400" />
            Preview A4 Sheet
          </button>
          <button
            type="button"
            disabled={!isExportReady}
            onClick={onTriggerPrint}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Print / Export Report with Film
          </button>
        </div>
      </div>

      {/* Split-Screen Desktop / Stacked Mobile Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
        {/* Top/Left Panel: Sticky Digital Film Viewer (5 columns on desktop) */}
        <div className="lg:sticky lg:top-20 lg:col-span-5">
          <FilmViewer
            imageUrl={imageUrl}
            studyContext={studyContext}
            adjustments={adjustments}
            isProcessingImage={isProcessingImage}
            onToggleAdjustment={onToggleAdjustment}
          />
        </div>

        {/* Bottom/Right Panel: Editable Structured Report & Sign-off (7 columns on desktop) */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          {/* Critical Alert Section (Explicit Icon + Label — Never Hue-Only) */}
          <section
            aria-label="Critical finding alert status"
            className={`rounded-xl border p-4 sm:p-5 ${
              report.critical_alert.flagged
                ? 'border-amber-500/60 bg-amber-950/30'
                : 'border-slate-800 bg-[#0E1522]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {report.critical_alert.flagged ? (
                  <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                )}
                <span
                  className={`text-sm font-semibold ${
                    report.critical_alert.flagged ? 'text-amber-200' : 'text-slate-100'
                  }`}
                >
                  {report.critical_alert.flagged
                    ? 'Critical Finding Alert Flagged'
                    : 'No Acute Critical Finding Flagged'}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  onUpdateReport({
                    ...report,
                    critical_alert: {
                      ...report.critical_alert,
                      flagged: !report.critical_alert.flagged,
                    },
                  })
                }
                className="min-h-[36px] rounded-md border border-slate-700 px-3 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100 whitespace-nowrap"
              >
                {report.critical_alert.flagged ? 'Clear Alert Flag' : 'Flag Urgent Alert'}
              </button>
            </div>

            <input
              type="text"
              aria-label="Critical alert clinical note"
              value={report.critical_alert.note}
              onChange={(e) =>
                onUpdateReport({
                  ...report,
                  critical_alert: {
                    ...report.critical_alert,
                    note: e.target.value,
                  },
                })
              }
              className="mt-3 min-h-[42px] w-full rounded-lg border border-slate-800 bg-[#090E18] px-3 py-2 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
            />
          </section>

          {/* Editable Structured Report Form */}
          <div className="divide-y divide-slate-800/90 rounded-xl border border-slate-800 bg-[#0E1522]">
            {/* 1. Technique & Image Quality */}
            <section className="p-5 sm:p-6">
              <h2 className="text-sm font-semibold text-slate-100">
                1. Technique &amp; Image Quality
              </h2>

              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="report-technique"
                    className="mb-1.5 block text-xs font-medium text-slate-400"
                  >
                    Study Technique
                  </label>
                  <textarea
                    id="report-technique"
                    rows={2}
                    value={report.study_technique}
                    onChange={(e) =>
                      onUpdateReport({ ...report, study_technique: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#090E18] px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="report-quality"
                    className="mb-1.5 block text-xs font-medium text-slate-400"
                  >
                    Image Quality &amp; Limitations
                  </label>
                  <textarea
                    id="report-quality"
                    rows={2}
                    value={report.image_quality}
                    onChange={(e) =>
                      onUpdateReport({ ...report, image_quality: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#090E18] px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* 2. Systematic Observations */}
            <section className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-slate-100">
                  2. Systematic Observations
                </h2>
                <button
                  type="button"
                  onClick={addObservation}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2.5 text-xs font-medium text-cyan-400 transition-colors hover:bg-slate-800 hover:text-cyan-300 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Observation
                </button>
              </div>

              <div className="mt-4 space-y-2.5">
                {report.anatomical_observations.map((obs, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-3 font-mono text-xs text-slate-500"
                    >
                      •
                    </span>
                    <textarea
                      rows={2}
                      aria-label={`Observation ${idx + 1}`}
                      value={obs}
                      onChange={(e) => updateObservation(idx, e.target.value)}
                      className="flex-1 rounded-lg border border-slate-800 bg-[#090E18] px-3 py-2 text-sm leading-relaxed text-slate-100 focus:border-cyan-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeObservation(idx)}
                      aria-label={`Remove observation ${idx + 1}`}
                      className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-800 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                {report.anatomical_observations.length === 0 && (
                  <p className="text-xs text-slate-500">
                    No observations listed. Click &ldquo;Add Observation&rdquo; to insert one.
                  </p>
                )}
              </div>
            </section>

            {/* 3. Detailed Findings */}
            <section className="p-5 sm:p-6">
              <label
                htmlFor="report-detailed-findings"
                className="block text-sm font-semibold text-slate-100"
              >
                3. Detailed Findings
              </label>
              <textarea
                id="report-detailed-findings"
                rows={5}
                value={report.detailed_findings}
                onChange={(e) =>
                  onUpdateReport({ ...report, detailed_findings: e.target.value })
                }
                className="mt-3.5 w-full rounded-lg border border-slate-800 bg-[#090E18] px-3.5 py-3 text-sm leading-relaxed text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </section>

            {/* 4. Impression */}
            <section className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-slate-100">
                  4. Impression
                </h2>
                <button
                  type="button"
                  onClick={addImpression}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2.5 text-xs font-medium text-cyan-400 transition-colors hover:bg-slate-800 hover:text-cyan-300 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Summary Point
                </button>
              </div>

              <div className="mt-4 space-y-2.5">
                {report.impression.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="mt-2.5 w-5 shrink-0 text-right font-mono text-xs text-cyan-400 tabular-nums">
                      {idx + 1}.
                    </span>
                    <textarea
                      rows={2}
                      aria-label={`Impression point ${idx + 1}`}
                      value={item}
                      onChange={(e) => updateImpression(idx, e.target.value)}
                      className="flex-1 rounded-lg border border-slate-800 bg-[#090E18] px-3 py-2 text-sm font-medium leading-relaxed text-slate-50 focus:border-cyan-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeImpression(idx)}
                      aria-label={`Remove impression point ${idx + 1}`}
                      className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-800 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Mandatory Human-in-the-Loop Verification Gate */}
          <section
            aria-label="Mandatory radiologist verification"
            className="rounded-xl border border-slate-700/80 bg-[#0E1522] p-5 sm:p-6"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Mandatory Radiologist Sign-Off Gate
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Clinical verification is required before printing or exporting this preliminary draft with film.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reviewer-name"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Reviewer Name <span className="text-rose-400">*</span>
                </label>
                <input
                  id="reviewer-name"
                  type="text"
                  autoComplete="off"
                  value={verification.reviewerName}
                  onChange={(e) =>
                    onUpdateVerification({ reviewerName: e.target.value })
                  }
                  placeholder="e.g., Dr. Elena Vance, MD"
                  className="min-h-[44px] w-full rounded-lg border border-slate-700 bg-[#090E18] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reviewer-reg"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Registration Number <span className="text-rose-400">*</span>
                </label>
                <input
                  id="reviewer-reg"
                  type="text"
                  autoComplete="off"
                  value={verification.registrationNumber}
                  onChange={(e) =>
                    onUpdateVerification({ registrationNumber: e.target.value })
                  }
                  placeholder="e.g., GMC-7482910 / NPI-1497..."
                  className="min-h-[44px] w-full rounded-lg border border-slate-700 bg-[#090E18] px-3.5 py-2 font-mono text-sm text-slate-100 placeholder:font-sans placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Required Confirmation Checkbox (Large touch hitbox) */}
            <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-lg border border-slate-800 bg-[#090E18] p-3.5 transition-colors hover:border-slate-700">
              <input
                type="checkbox"
                checked={verification.confirmed}
                onChange={(e) => handleToggleConfirm(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-slate-600 bg-slate-900 accent-cyan-500"
              />
              <span className="text-xs leading-relaxed font-medium text-slate-200 sm:text-sm">
                I confirm this AI-generated preliminary draft has been reviewed and verified by a registered radiologist
              </span>
            </label>

            {/* Primary Export Action Row */}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-400">
                {isExportReady
                  ? `Verified by ${verification.reviewerName.trim()} (${verification.registrationNumber.trim()})`
                  : 'Enter Reviewer Name, Registration Number, and check confirmation to unlock PDF/Print export.'}
              </p>

              <button
                type="button"
                disabled={!isExportReady}
                onClick={onTriggerPrint}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 whitespace-nowrap"
              >
                <Printer className="h-4 w-4 shrink-0" />
                Print / Export Report with Film
              </button>
            </div>
          </section>

          {/* Mandatory Clinical Disclaimer */}
          <p className="text-center text-xs leading-relaxed text-slate-500">
            AI-Assisted Preliminary Draft — For Clinical Decision Support &amp; Educational Use Only. Must be verified by a qualified radiologist.
          </p>
        </div>
      </div>

      {/* In-App A4 Print Preview Modal */}
      {isPreviewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="a4-preview-title"
        >
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-[#0E1522]">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
              <div>
                <h2 id="a4-preview-title" className="text-sm font-semibold text-slate-100">
                  A4 Hospital Print / PDF Preview
                </h2>
                <p className="text-xs text-slate-400">
                  Single-page formatted clinical sheet with embedded processed film
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!isExportReady}
                  onClick={() => {
                    setIsPreviewOpen(false);
                    setTimeout(onTriggerPrint, 120);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 whitespace-nowrap"
                >
                  <Printer className="h-4 w-4" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setIsPreviewOpen(false)}
                  aria-label="Close A4 preview"
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto bg-slate-900/90 p-4 sm:p-8">
              <div className="mx-auto max-w-[794px] rounded bg-white p-6 shadow-2xl sm:p-8">
                <PrintReportSheet
                  imageUrl={imageUrl}
                  studyContext={studyContext}
                  adjustments={adjustments}
                  report={report}
                  verification={verification}
                  generatedAt={generatedAt}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
