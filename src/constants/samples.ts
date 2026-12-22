import type {
  BodyPartOption,
  ModalityOption,
  SampleScanPreset,
} from '../types/radiology';

export const MODALITY_OPTIONS: ModalityOption[] = [
  'X-Ray',
  'CT Slice',
  'MRI Slice',
  'Ultrasound',
];

export const BODY_PART_OPTIONS: BodyPartOption[] = [
  'Chest',
  'Musculoskeletal',
  'Spine',
  'Abdomen',
  'Brain',
];

export const SAMPLE_SCAN_PRESETS: SampleScanPreset[] = [
  {
    id: 'sample-normal-chest-xray',
    title: 'Sample Normal Chest X-Ray',
    subtitle: 'PA projection · Chest · Screening',
    imagePath: `${import.meta.env.BASE_URL}src/assets/images/sample_chest_xray_1795600146037.jpg`,
    modality: 'X-Ray',
    bodyPart: 'Chest',
    clinicalIndication: 'Routine pre-operative cardiopulmonary screening; evaluate lung fields and cardiomediastinal silhouette.',
  },
  {
    id: 'sample-wrist-xray',
    title: 'Sample Wrist X-Ray',
    subtitle: 'AP view · Musculoskeletal · Trauma',
    imagePath: `${import.meta.env.BASE_URL}src/assets/images/sample_wrist_xray_1795600147306.jpg`,
    modality: 'X-Ray',
    bodyPart: 'Musculoskeletal',
    clinicalIndication: 'Fall on outstretched hand; evaluate distal radius, ulna, and carpal alignment for acute fracture.',
  },
  {
    id: 'sample-brain-mri',
    title: 'Sample Brain MRI',
    subtitle: 'Axial T2 · Brain · Neuro',
    imagePath: `${import.meta.env.BASE_URL}src/assets/images/sample_brain_mri_1795600147211.jpg`,
    modality: 'MRI Slice',
    bodyPart: 'Brain',
    clinicalIndication: 'Persistent episodic headache; assess cerebral parenchyma, ventricular symmetry, and midline structures.',
  },
];

export const ALIGNMENT_GUIDE_TEXT =
  'Align X-ray film within frame; ensure camera flash is OFF to avoid viewbox glare';

export const MANDATORY_DISCLAIMER_WATERMARK =
  'AI-Assisted Preliminary Draft — For Clinical Decision Support & Educational Use Only. Must be verified by a qualified radiologist.';
