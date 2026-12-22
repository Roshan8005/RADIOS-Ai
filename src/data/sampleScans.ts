import type { BodyPartOption, ModalityOption, SampleScanPreset } from '../types/radiology';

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
    id: 'chest-xray',
    title: 'Sample Normal Chest X-Ray',
    subtitle: 'PA Upright · Chest · X-Ray',
    imagePath: `${import.meta.env.BASE_URL}src/assets/images/sample_chest_xray_1795600146037.jpg`,
    modality: 'X-Ray',
    bodyPart: 'Chest',
    clinicalIndication: 'Routine pre-operative cardiopulmonary screening; evaluate lung fields and cardiac silhouette.',
  },
  {
    id: 'wrist-xray',
    title: 'Sample Wrist X-Ray',
    subtitle: 'AP Projection · Musculoskeletal · X-Ray',
    imagePath: `${import.meta.env.BASE_URL}src/assets/images/sample_wrist_xray_1795600147306.jpg`,
    modality: 'X-Ray',
    bodyPart: 'Musculoskeletal',
    clinicalIndication: 'Post-fall wrist tenderness; evaluate distal radius, ulna, and carpal alignment.',
  },
  {
    id: 'brain-mri',
    title: 'Sample Brain MRI Slice',
    subtitle: 'Axial T2-Weighted · Brain · MRI Slice',
    imagePath: `${import.meta.env.BASE_URL}src/assets/images/sample_brain_mri_1795600147211.jpg`,
    modality: 'MRI Slice',
    bodyPart: 'Brain',
    clinicalIndication: 'Persistent tension-type headache; evaluate ventricular symmetry and cerebral parenchyma.',
  },
];
