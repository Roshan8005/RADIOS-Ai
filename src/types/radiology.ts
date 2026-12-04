export type ModalityOption = 'X-Ray' | 'CT Slice' | 'MRI Slice' | 'Ultrasound';

export type BodyPartOption =
  | 'Chest'
  | 'Musculoskeletal'
  | 'Spine'
  | 'Abdomen'
  | 'Brain';

export interface ImageAdjustments {
  grayscale: boolean;
  contrastBoost: boolean;
  invert: boolean;
}

export interface StudyContext {
  modality: ModalityOption;
  bodyPart: BodyPartOption;
  clinicalIndication: string;
}

export interface CriticalAlert {
  flagged: boolean;
  note: string;
}

export interface RadiologyReportData {
  study_technique: string;
  image_quality: string;
  anatomical_observations: string[];
  detailed_findings: string;
  impression: string[];
  critical_alert: CriticalAlert;
}

export interface ReviewerVerification {
  confirmed: boolean;
  reviewerName: string;
  registrationNumber: string;
  verifiedAt: string | null;
}

export type WorkflowStep = 'capture' | 'analyzing' | 'report';

export interface SampleScanPreset {
  id: string;
  title: string;
  subtitle: string;
  imagePath: string;
  modality: ModalityOption;
  bodyPart: BodyPartOption;
  clinicalIndication: string;
}
