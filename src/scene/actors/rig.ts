// All positions and displacements are in pixels of the original painting.
// Angles are relative to the parent joint. Pauses are part of each gesture.
export type Pose = [time: number, degrees: number, dx?: number, dy?: number];
export interface Joint {
  name: string;
  pivot: [x: number, y: number];
  outline: number[];
  seconds: number;
  poses: Pose[];
  children?: Joint[];
  margin?: number;
  phase?: number;
}

export type Box = { x: number; y: number; width: number; height: number };

export const percent = (value: number, extent: number) => (100 * value) / extent + '%';

export const breath = (lift: number): Pose[] => [
  [0, 0], [0.2, 0.23, 0, -lift], [0.48, 0], [0.67, -0.18, 0, -lift * 0.78], [0.93, 0], [1, 0],
];

export const glance = (angle: number): Pose[] => [
  [0, 0], [0.065, angle], [0.105, angle * 0.91], [0.22, angle * 0.91],
  [0.30, 0], [0.67, 0], [0.735, -angle * 0.34], [0.81, 0], [1, 0],
];

export const wag = (angle: number): Pose[] => [
  [0, 0], [0.05, -angle], [0.11, angle], [0.17, -angle * 0.86], [0.23, angle * 0.67],
  [0.29, -angle * 0.25], [0.36, 0], [0.71, 0], [0.8, -angle * 0.45], [0.94, 0], [1, 0],
];

export const graze = (lift: number): Pose[] => [
  [0, 0], [0.15, lift * 0.32], [0.23, 0], [0.31, lift * 0.17], [0.4, 0],
  [0.59, lift], [0.74, lift * 0.96], [0.91, 0], [1, 0],
];
