import { Face } from '../face';
import { ball, cachedGeometry, mergeParts, solid, vec } from '../geometry';
import { softMaterial } from '../materials';
import { Character } from './Character';

interface BasalCellOptions {
  color?: string;
  /** Le staminali di riserva sono piatte contro il pavimento del tessuto. */
  flat?: boolean;
}

/** Cellula staminale sul fondo dell'epitelio. */
export function createBasalCell({ color = '#ff8fb0', flat = false }: BasalCellOptions = {}): Character {
  const geometry = cachedGeometry(`basal ${color} ${flat}`, () =>
    mergeParts([ball(0.55, { scale: flat ? [1.75, 0.55, 1] : [1.1, 0.95, 1], segments: 26 })], solid(color)),
  );
  const face = new Face(0.55, { at: vec(0, flat ? 0.02 : -0.02, 0.02), size: flat ? 0.5 : 0.62 });
  return new Character(geometry, softMaterial(), face);
}
