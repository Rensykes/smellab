import { createRandom } from '@scripts/random';
import { Face } from '../face';
import { ball, cachedGeometry, gradient, mergeParts, taperedTube, vec } from '../geometry';
import { softMaterial } from '../materials';
import { Character } from './Character';

const CILIA = 9;

interface NeuronOptions {
  color?: string;
  tipColor?: string;
  axonLength?: number;
  seed?: number;
}

/** Neurone olfattivo: ciglia in alto per catturare gli odori, assone in basso verso il cervello. */
export function createNeuron({
  color = '#9a7bea',
  tipColor = '#e2d3ff',
  axonLength = 3.4,
  seed = 1,
}: NeuronOptions = {}): Character {
  const geometry = cachedGeometry(`neuron ${color} ${tipColor} ${axonLength} ${seed}`, () => {
    const random = createRandom(seed * 31 + 3);
    const lean = (amount: number) => (random() - 0.5) * amount;
    const parts = [
      ball(0.78, { scale: [1, 1.18, 0.95], segments: 34 }),
      // Dendrite, con il bottone da cui escono le ciglia.
      taperedTube([vec(0, 0.5), vec(lean(0.2), 1.5), vec(0, 2.5)], (t) => 0.13 + 0.34 * (1 - t) ** 2.4),
      ball(0.25, { at: vec(0, 2.55), scale: [1.1, 0.85, 1.1], segments: 18 }),
      // Assone.
      taperedTube(
        [vec(0, -0.6), vec(lean(0.3), -1.6), vec(lean(0.5), -0.7 - axonLength)],
        (t) => 0.06 + 0.3 * (1 - t) ** 3.4,
      ),
    ];
    for (let i = 0; i < CILIA; i++) {
      const angle = (i / CILIA) * Math.PI * 2;
      const x = Math.cos(angle);
      const z = Math.sin(angle) * 0.7;
      const length = 1 + random() * 0.6;
      const path = [
        vec(x * 0.1, 2.65, z * 0.1),
        vec(x * 0.5 * length, 3.05 + random() * 0.35, z * 0.5 * length),
        vec(x * 1.15 * length, 3 + random() * 0.5, z * length),
      ];
      parts.push(taperedTube(path, (t) => 0.055 - 0.025 * t, 14, 7));
    }
    return mergeParts(
      parts,
      gradient(color, tipColor, (vertex) => (Math.abs(vertex.y) - 0.8) / 2.2),
    );
  });
  return new Character(
    geometry,
    softMaterial({ sway: 0.09, swayFrom: 1.4, phase: seed }),
    new Face(0.78, { size: 0.88 }),
  );
}
