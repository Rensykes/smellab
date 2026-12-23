import { Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three';
import { beadyEye } from '../face';
import { ball, mergeParts, paint, solid, taperedTube, vec } from '../geometry';
import { softMaterial } from '../materials';
import { createNose, FUR, PINK } from './mouse';

const PAWS = [
  { x: -0.42, z: 0.35, step: 0 },
  { x: 0.42, z: 0.35, step: Math.PI },
  { x: -0.48, z: -0.75, step: Math.PI },
  { x: 0.48, z: -0.75, step: 0 },
];

/** Il topolino del gioco, visto dall'alto con il muso verso +z. */
export class RunningMouse extends Group {
  private readonly nose = createNose(0.09);
  private readonly tail = new Group();
  private readonly paws: Mesh[];

  constructor() {
    super();
    const parts = [
      ball(0.62, { at: vec(0, 0.55, -0.35), scale: [0.95, 0.85, 1.3], segments: 30 }),
      ball(0.44, { at: vec(0, 0.62, 0.55), scale: [1, 0.92, 1.1] }),
      taperedTube([vec(0, 0.58, 0.75), vec(0, 0.52, 1), vec(0, 0.5, 1.2)], (t) => 0.32 - 0.2 * t, 10, 16),
    ];
    for (const side of [-1, 1]) {
      parts.push(
        ball(0.27, { at: vec(side * 0.4, 1.02, 0.38), scale: [1, 1, 0.28], segments: 20 }),
        paint(ball(0.2, { at: vec(side * 0.4, 1.02, 0.44), scale: [1, 1, 0.25], segments: 18 }), PINK),
      );
      this.add(...beadyEye(0.085, vec(side * 0.24, 0.8, 0.88), vec(side * 0.24 + 0.02, 0.86, 0.93)));
    }

    const skin = new MeshStandardMaterial({ color: PINK, roughness: 0.6 });
    this.paws = PAWS.map(({ x, z }) => {
      const paw = new Mesh(new SphereGeometry(0.15, 14, 10), skin);
      paw.scale.set(0.8, 0.55, 1.3);
      paw.position.set(x, 0.1, z);
      return paw;
    });
    const tailPath = [vec(), vec(0.25, -0.1, -0.6), vec(-0.15, -0.15, -1.2), vec(0.1, -0.05, -1.7)];
    this.tail.add(
      new Mesh(
        taperedTube(tailPath, (t) => 0.09 - 0.06 * t, 24, 8),
        skin,
      ),
    );
    this.tail.position.set(0, 0.4, -1.1);
    this.nose.position.set(0, 0.54, 1.24);

    const fur = new Mesh(mergeParts(parts, solid(FUR)), softMaterial({ roughness: 0.75, clearcoat: 0 }));
    this.add(fur, this.nose, this.tail, ...this.paws);
  }

  /** `effort` va da 0, fermo, a 1, in corsa. `time` è in secondi. */
  animate(time: number, effort: number, digging: boolean) {
    this.paws.forEach((paw, index) => {
      const { z, step } = PAWS[index];
      paw.position.z = z + Math.sin(time * 20 + step) * 0.16 * (digging ? 1 : effort);
    });
    this.tail.rotation.y = Math.sin(time * (effort > 0 ? 9 : 2.5)) * 0.35;
    this.nose.scale.setScalar(1 + Math.max(0, Math.sin(time * 16)) * 0.25);
    this.position.y = digging ? Math.abs(Math.sin(time * 22)) * 0.07 : 0;
    this.rotation.x = digging ? 0.22 : 0;
  }
}
