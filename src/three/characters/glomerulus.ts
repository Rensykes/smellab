import { Color, Mesh } from 'three';
import { ball, mergeParts, paint, solid, taperedTube, vec } from '../geometry';
import { softMaterial } from '../materials';

const THREAD_POINTS = 300;

/** Glomerulo del bulbo olfattivo: un gomitolo di fibre nervose. */
export function createGlomerulus(color: string, seed: number): Mesh {
  const thread = Array.from({ length: THREAD_POINTS + 1 }, (_, index) => {
    const angle = (index / THREAD_POINTS) * Math.PI * 2;
    const latitude = 1.4 * Math.sin(angle * 9 + seed);
    const longitude = angle * (10 + (seed % 2));
    return vec(
      Math.cos(latitude) * Math.cos(longitude),
      Math.sin(latitude),
      Math.cos(latitude) * Math.sin(longitude),
    ).multiplyScalar(1.28 + 0.07 * Math.sin(angle * 31));
  });
  const core = paint(ball(1.24), new Color(color).multiplyScalar(0.55));
  return new Mesh(mergeParts([taperedTube(thread, () => 0.12, 900, 7), core], solid(color)), softMaterial());
}
