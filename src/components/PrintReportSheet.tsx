import type {
  ImageAdjustments,
  RadiologyReportData,
  ReviewerVerification,
  StudyContext,
} from '../types/radiology';

interface PrintReportSheetProps {
  imageUrl: string | null;
  studyContext: StudyContext;
  adjustments: ImageAdjustments;
  report: RadiologyReportData;
  verification: ReviewerVerification;
  generatedAt: string;
}

export function PrintReportSheet({
  imageUrl,
  studyContext,
  adjustments,
  report,
  verification,
  generatedAt,
}: PrintReportSheetProps) {
  const filters: string[] = [];
  if (adjustments.grayscale) filters.push('Grayscale');
  if (adjustments.contrastBoost) filters.push('CLAHE Contrast');
  if (adjustments.invert) filters.push('Inverted');

  return (
    <article className="bg-white text-slate-900">
      {/* Hospital Report Header */}
      <header className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
        <div>
          <div className="text-lg font-bold tracking-tight text-slate-950">
            RadDraft AI · Preliminary Radiology Report
          </div>
          <div className="mt-0.5 text-[11px] text-slate-600">
            Structured Diagnostic Film Documentation &amp; Clinical Review Sheet
          </div>
        </div>
        <div className="text-right font-mono text-[10px] leading-relaxed text-slate-700 tabular-nums">
          <div>Document Status: {verification.confirmed ? 'Radiologist Verified' : 'Preliminary Draft'}</div>
          <div>Generated: {generatedAt}</div>
          <div>Patient ID: De-identified Session</div>
        </div>
      </header>

      {/* Top Row: Processed Scan Film (Left) + Study Metadata & Technique (Right) */}
      <div className="mt-3.5 grid grid-cols-12 gap-4 border-b border-slate-300 pb-3.5">
        <div className="col-span-5 flex flex-col">
          <div className="relative flex h-[235px] w-full items-center justify-center overflow-hidden border border-slate-900 bg-black p-1.5">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt="Processed radiology scan film"
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <span className="text-xs text-slate-400">No film attached</span>
            )}
            <div className="absolute bottom-1 left-1.5 font-mono text-[8px] text-slate-300">
              {studyContext.modality} · {studyContext.bodyPart}
            </div>
          </div>
          <div className="mt-1 font-mono text-[9px] text-slate-600">
            Film Processing: {filters.length > 0 ? filters.join(', ') : 'Original Capture'}
          </div>
        </div>

        <div className="col-span-7 flex flex-col justify-between text-[11px] leading-snug">
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-b border-slate-200 pb-2.5">
            <div>
              <div className="text-[9px] font-semibold text-slate-500">Modality</div>
              <div className="font-semibold text-slate-950">{studyContext.modality}</div>
            </div>
            <div>
              <div className="text-[9px] font-semibold text-slate-500">Anatomical Region</div>
              <div className="font-semibold text-slate-950">{studyContext.bodyPart}</div>
            </div>
            <div className="col-span-2">
              <div className="text-[9px] font-semibold text-slate-500">Clinical Indication</div>
              <div className="text-slate-900">
                {studyContext.clinicalIndication.trim() || 'Not provided'}
              </div>
            </div>
          </div>

          <div className="mt-2.5 space-y-2">
            <div>
              <h2 className="text-[10px] font-bold tracking-wide text-slate-900">
                1. Technique
              </h2>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-800">
                {report.study_technique}
              </p>
            </div>
            <div>
              <h2 className="text-[10px] font-bold tracking-wide text-slate-900">
                Image Quality Assessment
              </h2>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-800">
                {report.image_quality}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Critical Finding Alert (when flagged) */}
      {report.critical_alert.flagged && (
        <div className="mt-3 rounded border border-red-800 bg-red-50 px-3 py-2 text-[11px] text-red-950">
          <span className="font-bold">CRITICAL FINDING ALERT: </span>
          <span>{report.critical_alert.note}</span>
        </div>
      )}

      {/* Structured Report Body */}
      <div className="mt-3 space-y-3 text-[11px] leading-snug">
        <section>
          <h2 className="border-b border-slate-200 pb-0.5 text-[11px] font-bold text-slate-950">
            2. Systematic Anatomical Observations
          </h2>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-800">
            {report.anatomical_observations.map((obs, idx) => (
              <li key={idx}>{obs}</li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="border-b border-slate-200 pb-0.5 text-[11px] font-bold text-slate-950">
            3. Detailed Findings
          </h2>
          <p className="mt-1.5 whitespace-pre-line text-slate-800">
            {report.detailed_findings}
          </p>
        </section>

        <section>
          <h2 className="border-b border-slate-200 pb-0.5 text-[11px] font-bold text-slate-950">
            4. Impression
          </h2>
          <ol className="mt-1.5 list-decimal space-y-1 pl-4 font-medium text-slate-950">
            {report.impression.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ol>
        </section>
      </div>

      {/* Reviewer Verification & Signature Block */}
      <section className="mt-4 rounded border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-[10.5px]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
          <span className="font-bold text-slate-950">
            Radiologist Review &amp; Verification Block
          </span>
          <span className="font-mono text-[10px] text-slate-700 tabular-nums">
            {verification.verifiedAt ? `Verified: ${verification.verifiedAt}` : 'Pending Verification'}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-4">
          <div>
            <div className="text-[9px] text-slate-500">Reviewing Radiologist</div>
            <div className="mt-0.5 font-semibold text-slate-950">
              {verification.reviewerName.trim() || '__________________________'}
            </div>
          </div>
          <div>
            <div className="text-[9px] text-slate-500">Medical Registration / License No.</div>
            <div className="mt-0.5 font-mono font-semibold text-slate-950 tabular-nums">
              {verification.registrationNumber.trim() || '__________________________'}
            </div>
          </div>
        </div>
        <div className="mt-2 text-[10px] text-slate-700">
          {verification.confirmed
            ? '[✓] Confirmed: This AI-generated preliminary draft has been reviewed and verified by a registered radiologist.'
            : '[ ] Pending confirmation by a registered radiologist.'}
        </div>
      </section>

      {/* Mandatory Footer Watermark */}
      <footer className="mt-4 border-t border-slate-400 pt-2 text-center text-[9.5px] font-medium text-slate-600">
        AI-Assisted Preliminary Draft — For Clinical Decision Support &amp; Educational Use Only. Must be verified by a qualified radiologist.
      </footer>
    </article>
  );
}
