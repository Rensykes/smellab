import { Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, SphereGeometry } from 'three';
import { beadyEye } from '../face';
import { ball, mergeParts, paint, solid, taperedTube, vec } from '../geometry';
import { softMaterial } from '../materials';

export const FUR = '#fff6ee';
export const PINK = '#ff9fb2';
const NOSE = '#ff6f8f';

/** Il topo seduto, visto di fronte. */
export class Mouse extends Group {
  private readonly nose = createNose(0.2);

  constructor() {
    super();
    const parts = [
      ball(1.75, { at: vec(0, -2.5, -1.2), scale: [1, 1.05, 1.05], segments: 34 }),
      ball(1.15, { scale: [1.06, 0.95, 1], segments: 36 }),
      // Muso.
      taperedTube(
        [vec(0, -0.12, 0.5), vec(0, -0.2, 1.15), vec(0, -0.22, 1.62)],
        (t) => 0.82 - 0.55 * t ** 0.9,
        18,
        24,
      ),
      ball(0.27, { at: vec(0, -0.22, 1.6), segments: 18 }),
      // Coda.
      paint(
        taperedTube(
          [vec(0, -3.6, -2.6), vec(1.8, -4, -3), vec(3, -3.1, -2.4), vec(3.7, -1.9, -2.2)],
          (t) => 0.17 - 0.11 * t,
          30,
        ),
        PINK,
      ),
    ];
    for (const side of [-1, 1]) {
      parts.push(
        // Orecchio, con l'interno rosa.
        ball(0.72, { at: vec(side * 1.02, 0.98, -0.25), scale: [1, 1, 0.22] }),
        paint(ball(0.54, { at: vec(side * 1.02, 0.97, -0.1), scale: [1, 1, 0.16], segments: 24 }), PINK),
        // Zampe.
        paint(ball(0.3, { at: vec(side * 0.62, -1.75, 0.45), scale: [1, 0.8, 1.2], segments: 16 }), PINK),
        paint(ball(0.42, { at: vec(side * 0.95, -4.1, 0.1), scale: [1, 0.5, 1.7], segments: 16 }), PINK),
      );
      this.add(...beadyEye(0.18, vec(side * 0.56, 0.2, 0.93), vec(side * 0.56 + 0.05, 0.29, 1.08)));
      this.addWhiskers(side);
    }
    this.nose.position.set(0, -0.13, 1.84);
    this.add(
      new Mesh(mergeParts(parts, solid(FUR)), softMaterial({ roughness: 0.75, clearcoat: 0 })),
      this.nose,
    );
    this.sniff(0);
  }

  /** Il naso si alza un po' quando annusa: `amount` va da 0 a 1. */
  sniff(amount: number) {
    this.nose.position.y = -0.13 + amount * 0.05;
    this.nose.scale.set(1.2 + amount * 0.12, 0.9, 0.8);
  }

  private addWhiskers(side: number) {
    const material = new MeshBasicMaterial({ color: '#b79ab0' });
    for (let i = 0; i < 3; i++) {
      const path = [
        vec(side * 0.2, -0.25, 1.5),
        vec(side * 0.85, -0.34 + i * 0.14, 1.6),
        vec(side * 1.5, -0.45 + i * 0.3, 1.45),
      ];
      this.add(
        new Mesh(
          taperedTube(path, () => 0.013, 10, 5),
          material,
        ),
      );
    }
  }
}

export function createNose(radius: number) {
  return new Mesh(
    new SphereGeometry(radius, 20, 16),
    new MeshPhysicalMaterial({ color: NOSE, roughness: 0.2, clearcoat: 1 }),
  );
}
