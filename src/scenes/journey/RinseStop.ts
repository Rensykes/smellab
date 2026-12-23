import { Mesh } from 'three';
import { isCalm } from '@scripts/motion';
import { createAstrocyte } from '@three/characters/astrocyte';
import { createWaste } from '@three/characters/waste';
import { createWaterDrop } from '@three/characters/water-drop';
import { mergeParts, solid, taperedTube, vec } from '@three/geometry';
import { softMaterial } from '@three/materials';
import type { Stage } from '@three/Stage';
import { every, growAndShrink, JourneyStop } from './JourneyStop';

const DROPS = 26;
/** Una goccia ogni tante è più grande e ha la faccina. */
const SMILING_EVERY = 6;
const WASTE_COLORS = ['#7b5a86', '#8d6a63', '#5f5f8f', '#7b5a86', '#8d6a63'];
const AQP4_FEET = '#5fe0ff';

/** Quarta tappa: l'acqua scorre lungo un vaso sanguigno e porta via gli scarti. */
export class RinseStop extends JourneyStop {
  readonly background = '#0d5f8f';
  private readonly drops = Array.from({ length: DROPS }, (_, i) =>
    createWaterDrop({ smiling: i % SMILING_EVERY === 0 }),
  );
  private readonly waste = WASTE_COLORS.map(createWaste);

  constructor(stage: Stage) {
    super(stage);
    const vesselPath = [
      vec(-22, -3.4, -1),
      vec(-9, -2.6, -1),
      vec(0, -3.3, -1),
      vec(9, -2.5, -1),
      vec(22, -3.2, -1),
    ];
    const vessel = mergeParts([taperedTube(vesselPath, () => 1.5, 80, 26)], solid('#ff6f7f'));
    this.add(new Mesh(vessel, softMaterial({ rim: 0.6 })), ...this.drops, ...this.waste);

    this.placeAstrocyte(
      createAstrocyte({ color: '#ffb14d', tipColor: '#ffe6b0', seed: 4, arms: 9, feetColor: AQP4_FEET }),
      [1, 1.2, 0.6],
      1.12,
    );
    this.placeAstrocyte(
      createAstrocyte({ color: '#b498ff', tipColor: '#eee5ff', seed: 6, feetColor: AQP4_FEET }),
      [-2, 4.4, -6],
      0.9,
    );
    this.placeAstrocyte(
      createAstrocyte({ color: '#ff90ae', tipColor: '#ffe0e9', seed: 9, feetColor: AQP4_FEET }),
      [7, 1.6, -3.4],
    );
  }

  override update(time: number, delta: number) {
    super.update(time, delta);
    this.drops.forEach((drop, index) => {
      const isSmiling = index % SMILING_EVERY === 0;
      const progress = (time * (0.05 + 0.012 * (index % 3)) + index / DROPS) % 1;
      drop.position.set(
        -4 + progress * 17,
        -1.1 + Math.sin(progress * 12 + index) * 0.35 + (index % 4) * 0.35,
        1.4 + (index % 3) * 0.4,
      );
      drop.scale.setScalar((isSmiling ? 0.42 : 0.2) * growAndShrink(progress, 8));
      // Le gocce piccole sono sdraiate nella corrente, quelle con la faccina restano in piedi.
      drop.rotation.z = isSmiling
        ? Math.sin(time + index) * 0.2
        : -Math.PI / 2 + Math.sin(progress * 12 + index) * 0.25;
    });
    this.waste.forEach((waste, index) => {
      const progress = (time * 0.045 + index / this.waste.length) % 1;
      waste.position.set(-4 + progress * 17, -0.6 + Math.sin(progress * 10 + index * 2) * 0.5, 2);
      waste.scale.setScalar(0.42 * growAndShrink(progress, 8));
      waste.rotation.z = Math.sin(time * 1.4 + index) * 0.4;
    });
    if (!isCalm && every(5, time, delta)) for (const astrocyte of this.characters) astrocyte.fire();
  }
}
