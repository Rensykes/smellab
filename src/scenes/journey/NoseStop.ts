import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three';
import { isCalm } from '@scripts/motion';
import { createBasalCell } from '@three/characters/basal-cell';
import type { Character } from '@three/characters/Character';
import { createNeuron } from '@three/characters/neuron';
import { createOdor } from '@three/characters/odor-molecule';
import { SupportingCell } from '@three/characters/supporting-cell';
import { createWaterDrop } from '@three/characters/water-drop';
import type { Stage } from '@three/Stage';
import { growAndShrink, JourneyStop } from './JourneyStop';

const FRONT_ROW_X = [-3.2, -1, 1.2, 3.4, 5.6, 7.8, 10];
const BACK_ROW_X = [-2.2, 0, 2.2, 4.4, 6.6, 8.8, 11];
const STEM_CELLS_X = [-2.1, 0.1, 2.3, 4.5, 6.7, 8.9];
const DROPS = 9;

/** Seconda tappa: i neuroni catturano gli odori, le cellule di sostegno fanno passare l'acqua. */
export class NoseStop extends JourneyStop {
  readonly background = '#b23a6b';
  private readonly neurons: Character[] = [];
  private readonly supportingCells: Character[] = [];
  private readonly odor = createOdor(6);
  private readonly drops = Array.from({ length: DROPS }, () => createWaterDrop({ color: '#7fe0ff' }));

  constructor(stage: Stage) {
    super(stage);
    // In tutte e due le file si alternano cellule di sostegno e neuroni.
    FRONT_ROW_X.forEach((x, index) => {
      if (index % 2) {
        const neuron = createNeuron({ seed: 1 + (index % 3), axonLength: 2.2, color: '#9d7bff' });
        this.neurons.push(this.placeCharacter(neuron, [x, -0.3, 0.5], 0.95));
      } else {
        const cell = new SupportingCell({ seed: 1 + (index % 2) });
        this.supportingCells.push(this.placeCharacter(cell, [x, -0.2, 0]));
      }
    });
    BACK_ROW_X.forEach((x, index) => {
      const cell =
        index % 2
          ? new SupportingCell({ seed: 21, color: '#e8863f', tipColor: '#ffc98d', withChannels: false })
          : createNeuron({ seed: 20 + (index % 3), color: '#6f4bd1', tipColor: '#b49cf5' });
      this.placeCharacter(cell, [x, 0.6, -3.6]);
    });
    for (const x of STEM_CELLS_X) this.placeCharacter(createBasalCell({ color: '#ff9cba' }), [x, -3.1, 0.9]);

    const floor = new Mesh(
      new BoxGeometry(40, 3, 10),
      new MeshStandardMaterial({ color: '#7d2350', roughness: 1 }),
    );
    this.place(floor, [0, -5.1, -1]);
    this.add(...this.odor, ...this.drops);
    this.scale.setScalar(0.88);
  }

  override update(time: number, delta: number) {
    super.update(time, delta);
    this.position.x = this.stage.isSmall ? -0.9 : 0;

    this.odor.forEach((molecule, index) => {
      const neuron = this.neurons[index % this.neurons.length];
      const progress = (time * 0.16 + index / this.odor.length) % 1;
      const left = 1 - progress;
      molecule.position.set(
        neuron.position.x + Math.sin(progress * 7 + index) * left * 1.6,
        3 + left * 4.5,
        0.8,
      );
      molecule.scale.setScalar(0.25 * Math.min(1, left * 8) + 0.001);
      if (isCalm) return;
      molecule.rotation.y += delta;
      if (progress > 0.95) neuron.fire();
    });

    this.drops.forEach((drop, index) => {
      const cell = this.supportingCells[index % this.supportingCells.length];
      const progress = (time * 0.13 + index / DROPS) % 1;
      drop.position.set(cell.position.x + Math.sin(progress * 5 + index) * 0.35, -2.4 + progress * 6.2, 1.15);
      drop.scale.setScalar(0.2 * growAndShrink(progress, 7, 7));
    });
  }
}
