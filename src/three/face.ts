import {
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Object3D,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { vec } from './geometry';

export const EYE_COLOR = '#2a1436';
const BLUSH = '#ff8fa3';
const BLINK_EVERY = 4.3;
const BLINK_SECONDS = 0.13;

const darkMaterial = new MeshPhysicalMaterial({ color: EYE_COLOR, roughness: 0.15, clearcoat: 1 });
const shineMaterial = new MeshBasicMaterial({ color: '#fff' });

interface FaceOptions {
  at?: Vector3;
  size?: number;
  mood?: 'smile' | 'sad';
  cheekColor?: string;
}

/** Occhi, guance e bocca appoggiati su una sfera di raggio `radius`. */
export class Face extends Group {
  readonly eyes: Group[];

  constructor(
    radius: number,
    { at = vec(), size = 1, mood = 'smile', cheekColor = BLUSH }: FaceOptions = {},
  ) {
    super();
    /** Posa un pezzo sulla sfera, rivolto verso l'esterno. */
    const place = (part: Object3D, x: number, y: number, lift = 0) => {
      const z = Math.sqrt(Math.max(0.05, radius * radius - x * x - y * y)) + lift;
      part.position.set(x, y, z);
      part.lookAt(x * 2, y * 2, z * 2);
      this.add(part);
    };

    this.eyes = [-1, 1].map((side) => {
      const eye = createEye();
      eye.scale.setScalar(size);
      place(eye, side * 0.33 * size, 0.08 * size);
      return eye;
    });

    const cheekMaterial = new MeshStandardMaterial({ color: cheekColor, roughness: 0.9 });
    for (const side of [-1, 1]) {
      const cheek = sphere(0.11, cheekMaterial);
      cheek.scale.set(1.15 * size, 0.75 * size, 0.2);
      place(cheek, side * 0.57 * size, -0.14 * size, -0.005);
    }

    const mouth = new Mesh(new TorusGeometry(0.095 * size, 0.026 * size, 8, 18, Math.PI), darkMaterial);
    place(mouth, 0, (mood === 'smile' ? -0.1 : -0.22) * size, 0.01);
    if (mood === 'smile') mouth.rotateZ(Math.PI);

    this.position.copy(at);
  }

  /** Chiude gli occhi per un attimo ogni pochi secondi. */
  blink(time: number) {
    const closed = time % BLINK_EVERY < BLINK_SECONDS;
    for (const eye of this.eyes) eye.scale.y = eye.scale.x * (closed ? 0.1 : 1);
  }
}

function createEye() {
  const pupil = sphere(0.15, darkMaterial, 20);
  pupil.scale.set(1, 1.28, 0.5);
  const bigShine = sphere(0.052, shineMaterial, 10);
  bigShine.position.set(0.045, 0.075, 0.07);
  const smallShine = sphere(0.025, shineMaterial, 8);
  smallShine.position.set(-0.05, -0.06, 0.07);
  return new Group().add(pupil, bigShine, smallShine);
}

/** Occhio tondo e lucido degli animali. */
export function beadyEye(radius: number, at: Vector3, shineAt: Vector3) {
  const eye = sphere(radius, darkMaterial, 20);
  eye.position.copy(at);
  const shine = sphere(radius / 3, shineMaterial, 10);
  shine.position.copy(shineAt);
  return [eye, shine];
}

function sphere(radius: number, material: Material, segments = 16) {
  return new Mesh(new SphereGeometry(radius, segments, Math.round(segments * 0.8)), material);
}
