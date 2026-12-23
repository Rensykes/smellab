import { createRandom } from '@scripts/random';
import { Face } from '../face';
import { ball, gradient, mergeParts, taperedTube, vec } from '../geometry';
import { softMaterial } from '../materials';
import { Character } from './Character';

const LEGS = 9;

/** Macrofago: corpo tondo con zampette corte. */
export function createMacrophage({ color = '#43c6b4', tipColor = '#c9fff4', seed = 1 } = {}): Character {
  const random = createRandom(seed * 19 + 2);
  const parts = [ball(0.62, { scale: [1.1, 0.95, 0.95] })];
  for (let i = 0; i < LEGS; i++) {
    const angle = ((i + random() * 0.5) / LEGS) * Math.PI * 2;
    const direction = vec(Math.cos(angle), Math.sin(angle), (random() - 0.5) * 0.7).normalize();
    const length = 0.85 + random() * 0.3;
    const along = (distance: number) => direction.clone().multiplyScalar(distance);
    parts.push(
      taperedTube([along(0.4), along(length * 0.8), along(length)], (t) => 0.24 - 0.1 * t, 8, 9),
      ball(0.15, { at: along(length), segments: 12 }),
    );
  }
  return new Character(
    mergeParts(
      parts,
      gradient(color, tipColor, (vertex) => (vertex.length() - 0.6) / 0.6),
    ),
    softMaterial({ sway: 0.05, swayFrom: 0.5, phase: seed }),
    new Face(0.64, { size: 0.7 }),
  );
}
