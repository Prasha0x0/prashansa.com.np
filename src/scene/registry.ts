// Scene motifs. Shared by the head script, the picker, the poster script and the scene loader.

export interface SceneInfo {
  id: string;
  label: string;
  /**
   * Shown in the landscape picker. A motif joins the picker only after it passes the visual review
   * (calm area, contrast, no banding, light and dark, 390 and 1440 px). Until then it stays
   * reachable with ?scene=<id> only.
   */
  inPicker: boolean;
}

export const SCENES: SceneInfo[] = [
  { id: 'dawn', label: 'Dawn', inPicker: true },
  { id: 'meadow', label: 'Meadow', inPicker: true },
  { id: 'clouds', label: 'Clouds', inPicker: true },
  { id: 'water', label: 'Water', inPicker: true },
];

export const DEFAULT_SCENE = 'meadow';
// The tall compositions have room to crop sky on nearly square tablets.
export const PORTRAIT_ART = '(max-aspect-ratio: 7/6)';
