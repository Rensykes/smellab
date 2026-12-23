import { CatmullRomCurve3 } from 'three';
import { createRandom } from '@scripts/random';
import { Face } from '../face';
import { ball, gradient, mergeParts, paint, taperedTube, vec } from '../geometry';
import { softMaterial } from '../materials';
import { Character } from './Character';

interface AstrocyteOptions {
  color?: string;
  tipColor?: string;
  arms?: number;
  /** Lunghezza dei prolungamenti. */
  reach?: number;
  /** Colore dei piedini, dove sta l'acquaporina-4. */
  feetColor?: string;
  seed?: number;
}

/** Cellula a stella, con prolungamenti che finiscono in piccoli piedini. */
export function createAstrocyte({
  color = '#ff9a56',
  tipColor = '#ffd29a',
  arms = 8,
  reach = 2.7,
  feetColor,
  seed = 1,
}: AstrocyteOptions = {}): Character {
  const random = createRandom(seed * 77 + 5);
  const bend = () => (random() - 0.5) * 0.7;
  const parts = [ball(1, { scale: [1.04, 0.98, 0.95], segments: 40 })];
  const addFoot = (radius: number, at = vec(), segments = 14) => {
    const foot = ball(radius, { at, segments });
    parts.push(feetColor ? paint(foot, feetColor) : foot);
  };

  for (let arm = 0; arm < arms; arm++) {
    const angle = ((arm + (random() - 0.5) * 0.45) / arms) * Math.PI * 2 + 0.3;
    const direction = vec(Math.cos(angle), Math.sin(angle), (random() - 0.6) * 0.8).normalize();
    const sideways = vec()
      .crossVectors(direction, vec(0, 0, 1))
      .normalize();
    const length = reach * (0.8 + random() * 0.35);
    const along = (distance: number, side = 0) =>
      direction.clone().multiplyScalar(distance).addScaledVector(sideways, side);

    const path = [
      along(0.55),
      along(1.25, bend() * 0.4),
      along(length * 0.72, bend()),
      along(length, bend() * 1.3),
    ];
    parts.push(taperedTube(path, (t) => 0.085 + 0.36 * (1 - t) ** 2.3));
    addFoot(0.17, path[3]);

    // Due rametti per ogni prolungamento, uno per lato.
    for (const [position, side] of [
      [0.52, 1],
      [0.72, -1],
    ]) {
      const start = new CatmullRomCurve3(path).getPointAt(position);
      const twigDirection = along(0.75, side * (0.65 + random() * 0.4)).normalize();
      const twigLength = 0.55 + random() * 0.45;
      const middle = start.clone().addScaledVector(twigDirection, twigLength * 0.5);
      const end = start.clone().addScaledVector(twigDirection, twigLength).addScaledVector(direction, 0.15);
      parts.push(taperedTube([start, middle, end], (t) => 0.05 + 0.08 * (1 - t), 10, 8));
      addFoot(0.095, end, 10);
    }
  }

  const colors = gradient(color, tipColor, (vertex) => (vertex.length() - 0.9) / (reach * 0.8));
  return new Character(
    mergeParts(parts, colors),
    softMaterial({ sway: 0.16, phase: seed * 1.7 }),
    new Face(1, { at: vec(0, 0, -0.02), size: 1.15 }),
  );
}
