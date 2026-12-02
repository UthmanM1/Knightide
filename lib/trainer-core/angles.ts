import type { AngleSpec, Pose } from './types';

/** Frame aspect (width / height), or undefined if either size is unusable. */
export function frameAspect(width: number, height: number): number | undefined {
  return Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0
    ? width / height
    : undefined;
}

/**
 * Angle (in degrees, 0..180) at landmark `spec.at`, between the rays toward
 * `spec.from` and `spec.to`. Uses x/y only (z is depth and is noisy on
 * monocular camera input, so it is deliberately ignored here — perception
 * adapters may still use z for other purposes).
 *
 * Landmarks are normalized per axis (x/width, y/height), which stretches
 * angles by the frame's shape: a true 135deg knee reads ~119deg on a portrait
 * frame and ~151deg on landscape. Pass `aspect` (width/height) so x is scaled
 * back to real proportions. Omit it only for already-isotropic coordinates.
 * An invalid aspect (NaN, <= 0) returns null ("unknown") rather than a
 * plausible-looking wrong angle.
 */
export function jointAngleDeg(pose: Pose, spec: AngleSpec, aspect = 1): number | null {
  if (!Number.isFinite(aspect) || aspect <= 0) return null;
  const a = pose[spec.from];
  const b = pose[spec.at];
  const c = pose[spec.to];
  if (!a || !b || !c) return null;

  const v1x = (a.x - b.x) * aspect;
  const v1y = a.y - b.y;
  const v2x = (c.x - b.x) * aspect;
  const v2y = c.y - b.y;

  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 === 0 || mag2 === 0) return null;

  const dot = v1x * v2x + v1y * v2y;
  const cos = Math.min(1, Math.max(-1, dot / (mag1 * mag2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

/** Average visibility across a set of landmark indices; 0 if any is missing. */
export function averageVisibility(pose: Pose, joints: number[]): number {
  if (joints.length === 0) return 1;
  let sum = 0;
  for (const j of joints) {
    const lm = pose[j];
    if (!lm) return 0;
    sum += lm.visibility;
  }
  return sum / joints.length;
}
