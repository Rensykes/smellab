import {
  type BufferGeometry,
  CatmullRomCurve3,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  TorusGeometry,
  Vector2,
} from 'three';
import { createRandom } from '@scripts/random';
import { Face } from '../face';
import { ball, cachedGeometry, gradient, mergeParts, taperedTube, vec } from '../geometry';
import { softMaterial } from '../materials';
import { Character } from './Character';

/** Profilo della cellula, dal piede alla cima: distanza dall'asse e altezza. */
const PROFILE: [radius: number, height: number][] = [
  [0, -3.3],
  [0.3, -3.2],
  [0.22, -2.6],
  [0.24, -1.7],
  [0.42, -1],
  [0.72, -0.3],
  [0.86, 0.5],
  [0.9, 1.3],
  [0.92, 1.9],
  [0.72, 2.2],
  [0, 2.3],
];
const MICROVILLI = 15;
/** Punti della superficie con un canale: posizione e raggio della cellula a quell'altezza. */
const CHANNELS = [
  { x: -0.55, y: -0.25, cellRadius: 0.78 },
  { x: 0.52, y: -0.1, cellRadius: 0.78 },
  { x: -0.05, y: -0.55, cellRadius: 0.62 },
  { x: -0.62, y: 1.75, cellRadius: 0.92 },
  { x: 0.64, y: 1.7, cellRadius: 0.92 },
];
const CHANNEL_COLOR = '#33b6e8';

interface SupportingCellOptions {
  color?: string;
  tipColor?: string;
  seed?: number;
  withChannels?: boolean;
}

/** Cellula di sostegno. Gli anelli blu sono i canali per l'acqua, l'acquaporina-4. */
export class SupportingCell extends Character {
  readonly channels: Mesh[] = [];

  constructor({
    color = '#ffb84d',
    tipColor = '#fff0c2',
    seed = 1,
    withChannels = true,
  }: SupportingCellOptions = {}) {
    super(
      cachedGeometry(`supporting ${color} ${tipColor} ${seed}`, () => buildGeometry(color, tipColor, seed)),
      softMaterial({ sway: 0.03, swayFrom: 1.6, phase: seed }),
      new Face(0.9, { at: vec(0, 0.95), size: 0.85 }),
    );
    if (withChannels) this.addChannels();
  }

  private addChannels() {
    const geometry = new TorusGeometry(0.115, 0.05, 10, 20);
    const material = new MeshPhysicalMaterial({ color: CHANNEL_COLOR, roughness: 0.2, clearcoat: 1 });
    for (const { x, y, cellRadius } of CHANNELS) {
      const channel = new Mesh(geometry, material);
      const z = Math.sqrt(cellRadius * cellRadius - x * x);
      channel.position.set(x, y, z);
      channel.lookAt(x * 3, y, z * 3);
      this.body.add(channel);
      this.channels.push(channel);
    }
  }
}

function buildGeometry(color: string, tipColor: string, seed: number) {
  const random = createRandom(seed * 13 + 9);
  const outline = new CatmullRomCurve3(PROFILE.map(([radius, height]) => vec(radius, height)))
    .getPoints(50)
    .map(({ x, y }) => new Vector2(Math.max(0, x), y));
  const parts: BufferGeometry[] = [new LatheGeometry(outline, 34)];
  for (let i = 0; i < MICROVILLI; i++) {
    const angle = i * 2.4;
    const radius = Math.sqrt(i / MICROVILLI) * 0.68;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const path = [
      vec(x, 2.05, z),
      vec(x * 1.1, 2.4, z * 1.1),
      vec(x * 1.25, 2.65 + random() * 0.15, z * 1.2),
    ];
    parts.push(
      taperedTube(path, () => 0.055, 5, 7),
      ball(0.06, { at: vec(x * 1.25, 2.7 + random() * 0.1, z * 1.2), segments: 8 }),
    );
  }
  return mergeParts(
    parts,
    gradient(color, tipColor, (vertex) => (vertex.y + 0.5) / 3),
  );
}
