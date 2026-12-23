import type { Mesh } from 'three';
import { isCalm } from '@scripts/motion';
import { createAstrocyte } from '@three/characters/astrocyte';
import { createGlomerulus } from '@three/characters/glomerulus';
import type { Stage } from '@three/Stage';
import { every, JourneyStop } from './JourneyStop';

const PULSE_EVERY = 4;

/** Terza tappa: nel bulbo olfattivo gli astrociti abbracciano i glomeruli e si passano il segnale. */
export class BulbStop extends JourneyStop {
  readonly background = '#4a2fa8';
  private readonly glomeruli: Mesh[];

  constructor(stage: Stage) {
    super(stage);
    this.glomeruli = [
      this.place(createGlomerulus('#ff8f5a', 3), [-1.3, 2.3, -1.5], 1.2),
      this.place(createGlomerulus('#ff6f9f', 8), [4.9, -2, -2.5], 1.3),
      this.place(createGlomerulus('#ffcf5c', 5), [2, 5.6, -7], 1.4),
    ];
    this.placeAstrocyte(
      createAstrocyte({ color: '#38c3b0', tipColor: '#c8fff3', seed: 4, arms: 9 }),
      [1.6, -1.2, 1],
    );
    this.placeAstrocyte(
      createAstrocyte({ color: '#ffab4d', tipColor: '#ffe9bd', seed: 2 }),
      [4.7, 3, -2],
      0.85,
    );
    this.placeAstrocyte(
      createAstrocyte({ color: '#ff8fb0', tipColor: '#ffdbe6', seed: 7 }),
      [-2.1, -3.1, -1],
      0.7,
    );
    this.placeAstrocyte(createAstrocyte({ color: '#7fc8ff', tipColor: '#e2f4ff', seed: 11 }), [9.5, 1.2, -7]);
  }

  override update(time: number, delta: number) {
    super.update(time, delta);
    if (isCalm) return;
    this.glomeruli.forEach((glomerulus, index) =>
      glomerulus.rotation.set(time * 0.07, time * 0.12 + index, 0),
    );
    // Il primo astrocita si accende, un secondo dopo rispondono gli altri.
    const [first, ...others] = this.characters;
    if (every(PULSE_EVERY, time, delta)) first.fire();
    if (every(PULSE_EVERY, time, delta, PULSE_EVERY - 1)) for (const astrocyte of others) astrocyte.fire();
  }
}
