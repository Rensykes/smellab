import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { vec } from '@three/geometry';
import type { Stage } from '@three/Stage';

const KEYS: Record<string, [x: number, z: number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  a: [-1, 0],
  d: [1, 0],
  w: [0, -1],
  s: [0, 1],
};
/** Più vicino di così il topolino è arrivato. */
const ARRIVED = 0.35;
/** Da questa distanza comincia a rallentare. */
const SLOW_DOWN = 1.2;

export interface Steering {
  /** Direzione di lunghezza 1, oppure zero se il topolino deve stare fermo. */
  direction: Vector3;
  /** Da 0 a 1. */
  speed: number;
}

/** Guida il topolino con puntatore, dito o tastiera. Gli eventi contano solo mentre `isPlaying`. */
export function createSteering(canvas: HTMLCanvasElement, stage: Stage, isPlaying: () => boolean) {
  const ground = new Plane(vec(0, 1, 0), 0);
  const raycaster = new Raycaster();
  const pressed = new Set<string>();
  let goal: Vector3 | undefined;

  function aim({ clientX, clientY }: PointerEvent) {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    const point = new Vector2(((clientX - left) / width) * 2 - 1, 1 - ((clientY - top) / height) * 2);
    raycaster.setFromCamera(point, stage.camera);
    goal = raycaster.ray.intersectPlane(ground, vec()) ?? goal;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (!isPlaying()) return;
    aim(event);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (isPlaying()) aim(event);
  });
  canvas.addEventListener('keydown', (event) => {
    if (!isPlaying() || !(event.key in KEYS)) return;
    pressed.add(event.key);
    goal = undefined;
    event.preventDefault();
  });
  canvas.addEventListener('keyup', (event) => pressed.delete(event.key));
  canvas.addEventListener('blur', () => pressed.clear());

  return {
    reset() {
      goal = undefined;
      pressed.clear();
    },
    steer(from: Vector3): Steering {
      const direction = vec();
      if (pressed.size) {
        for (const key of pressed) direction.add(vec(KEYS[key][0], 0, KEYS[key][1]));
        return { direction: direction.normalize(), speed: direction.lengthSq() ? 1 : 0 };
      }
      if (!goal) return { direction, speed: 0 };
      direction.copy(goal).sub(from).setY(0);
      const distance = direction.length();
      if (distance < ARRIVED) return { direction: direction.set(0, 0, 0), speed: 0 };
      return { direction: direction.normalize(), speed: Math.min(1, distance / SLOW_DOWN) };
    },
  };
}
