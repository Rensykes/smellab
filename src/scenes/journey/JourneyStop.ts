import { Group, type Object3D } from 'three';
import type { Character } from '@three/characters/Character';
import type { Stage } from '@three/Stage';

type Position = [x: number, y: number, z: number];

/** Una tappa del viaggio: ha un colore di sfondo, i suoi personaggi e il loro movimento. */
export abstract class JourneyStop extends Group {
  abstract readonly background: string;
  /** Quanto la camera si avvicina quando si lascia la tappa. */
  readonly closestDistance: number = 3.4;
  readonly characters: Character[] = [];
  private readonly astrocytes: Character[] = [];

  constructor(protected readonly stage: Stage) {
    super();
  }

  protected place<T extends Object3D>(object: T, position: Position, scale = 1): T {
    object.position.set(...position);
    object.scale.setScalar(scale);
    this.add(object);
    return object;
  }

  protected placeCharacter<T extends Character>(character: T, position: Position, scale = 1): T {
    this.characters.push(character);
    return this.place(character, position, scale);
  }

  /** Gli astrociti, oltre a muoversi, seguono il puntatore. */
  protected placeAstrocyte(astrocyte: Character, position: Position, scale = 1): Character {
    this.astrocytes.push(astrocyte);
    return this.placeCharacter(astrocyte, position, scale);
  }

  update(time: number, delta: number) {
    for (const character of this.characters) character.update(time, delta);
    for (const astrocyte of this.astrocytes) {
      this.stage.lookAtPointer(astrocyte, delta, 0.4);
      astrocyte.rotation.z = Math.sin(time * 0.3 + astrocyte.position.x) * 0.1;
    }
  }
}

/** Dimensione di un oggetto che nasce e sparisce durante il percorso: `progress` va da 0 a 1. */
export function growAndShrink(progress: number, growSpeed: number, shrinkSpeed = Infinity) {
  const shrink = shrinkSpeed === Infinity ? 1 : (1 - progress) * shrinkSpeed;
  return Math.min(1, progress * growSpeed, shrink) + 0.001;
}

/** Vero una volta ogni `seconds` secondi. */
export function every(seconds: number, time: number, delta: number, shift = 0) {
  return (time + shift) % seconds < delta;
}
