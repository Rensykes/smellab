import { Group, Mesh } from 'three';
import { Face } from '../face';
import { ball, mergeParts, solid, taperedTube, vec } from '../geometry';
import { softMaterial } from '../materials';

const SPIKES = 16;

/** Uno scarto del cervello, come la beta-amiloide: spinoso e un po' triste. */
export function createWaste(color: string): Group {
  const parts = [ball(0.75, { segments: 20 })];
  for (let i = 0; i < SPIKES; i++) {
    const y = 1 - (2 * (i + 0.5)) / SPIKES;
    const radius = Math.sqrt(1 - y * y);
    const direction = vec(Math.cos(i * 2.4) * radius, y, Math.sin(i * 2.4) * radius);
    const path = [0.6, 0.9, 1.15].map((distance) => direction.clone().multiplyScalar(distance));
    parts.push(taperedTube(path, (t) => 0.2 * (1 - t * 0.6), 4, 8));
  }
  const face = new Face(0.85, { size: 0.85, mood: 'sad', cheekColor: '#a67c9a' });
  return new Group().add(new Mesh(mergeParts(parts, solid(color)), softMaterial()), face);
}
