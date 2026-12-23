import { type BufferGeometry, Group, Mesh } from 'three';
import { isCalm } from '@scripts/motion';
import type { Face } from '../face';
import { type SoftMaterial, WAVE_OFF } from '../materials';

const WAVE_SPEED = 2.6;
/** Oltre questa distanza l'onda ha attraversato tutto il personaggio. */
const WAVE_END = 7;
/** Un nuovo impulso può partire solo quando il precedente si è allontanato dal corpo. */
const WAVE_CLEAR = 1.6;

/** Una cellula con la faccia: respira, sbatte le palpebre e, se stimolata, si accende. */
export class Character extends Group {
  readonly body: Mesh<BufferGeometry, SoftMaterial>;
  readonly face: Face;
  private readonly offset = Math.random() * 5;
  private wave = WAVE_OFF;
  private squash = 0;

  constructor(geometry: BufferGeometry, material: SoftMaterial, face: Face) {
    super();
    this.body = new Mesh(geometry, material);
    this.face = face;
    this.add(this.body, face);
  }

  /** Fa partire un'onda luminosa dal centro. */
  fire() {
    const busy = this.wave !== WAVE_OFF && this.wave <= WAVE_CLEAR;
    if (busy) return;
    this.wave = 0;
    this.squash = 1;
  }

  update(time: number, delta: number) {
    if (this.wave !== WAVE_OFF) {
      this.wave += delta * WAVE_SPEED;
      if (this.wave > WAVE_END) this.wave = WAVE_OFF;
    }
    this.body.material.wave.value = this.wave;

    this.squash *= Math.exp(-delta * 3.2);
    const wobble = isCalm ? 0 : Math.sin(this.squash * 14) * this.squash * 0.14;
    const breath = isCalm ? 0 : Math.sin(time * 1.8 + this.offset) * 0.015;
    this.body.scale.set(1 + wobble + breath, 1 - wobble - breath, 1 + wobble);
    this.face.scale.copy(this.body.scale);
    this.face.blink(time + this.offset);
  }
}
