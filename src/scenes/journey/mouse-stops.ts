/** Prima e ultima tappa: il topo annusa l'aria, poi decide se l'odore gli piace. */
import { isCalm } from '@scripts/motion';
import { createAstrocyte } from '@three/characters/astrocyte';
import { Mouse } from '@three/characters/mouse';
import { createOdor } from '@three/characters/odor-molecule';
import type { Stage } from '@three/Stage';
import { growAndShrink, JourneyStop } from './JourneyStop';

const MOLECULE_SIZE = 0.27;

abstract class MouseStop extends JourneyStop {
  private readonly mouse = new Mouse();
  private readonly odor;

  constructor(stage: Stage, moleculeCount: number, mouseSize: number) {
    super(stage);
    this.place(this.mouse, [0, 1, 0], mouseSize);
    this.odor = createOdor(moleculeCount);
    this.add(...this.odor);
  }

  override update(time: number, delta: number) {
    super.update(time, delta);
    this.stage.lookAtPointer(this.mouse, delta, 0.35);
    const isSniffing = Math.sin(time * 1.3) > 0;
    this.mouse.sniff(isSniffing ? Math.max(0, Math.sin(time * 9)) : 0);

    // Le molecole arrivano a spirale verso il naso.
    this.odor.forEach((molecule, index) => {
      const progress = (time * 0.07 + index / this.odor.length) % 1;
      const angle = Math.sin(index * 2.4) * 1.7 + progress * 0.8;
      const radius = (1 - progress) * 7.5 + 0.3;
      molecule.position.set(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius * 0.75 + 0.1,
        2.6 + Math.sin(index) * (1 - progress) * 2,
      );
      molecule.scale.setScalar(MOLECULE_SIZE * growAndShrink(progress, 8, 3));
      if (isCalm) return;
      molecule.rotation.x += delta * 0.5;
      molecule.rotation.y += delta * 0.7;
    });
  }
}

export class AirStop extends MouseStop {
  readonly background = '#3a1f78';
  override readonly closestDistance = 4.2;

  constructor(stage: Stage) {
    super(stage, 9, 1.15);
  }
}

export class ChoiceStop extends MouseStop {
  readonly background = '#ffc38a';

  constructor(stage: Stage) {
    super(stage, 6, 1.12);
    this.placeAstrocyte(
      createAstrocyte({ color: '#ff7f9f', tipColor: '#ffd3de', seed: 7, arms: 7 }),
      [5.6, 3.2, -4],
      0.8,
    );
    this.placeAstrocyte(
      createAstrocyte({ color: '#a383f2', tipColor: '#eadfff', seed: 2 }),
      [-2.8, 4.4, -7],
      0.9,
    );
    this.placeAstrocyte(
      createAstrocyte({ color: '#3fb8a5', tipColor: '#c9f3ea', seed: 5 }),
      [6, -3.4, -3],
      0.7,
    );
  }
}
