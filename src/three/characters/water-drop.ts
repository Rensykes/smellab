import { Group, LatheGeometry, Mesh, Vector2 } from 'three';
import { Face } from '../face';
import { mergeParts, solid, vec } from '../geometry';
import { softMaterial } from '../materials';

const OUTLINE_POINTS = 24;

/** Goccia d'acqua, con la faccina se `smiling`. */
export function createWaterDrop({ color = '#4cc3f2', smiling = false } = {}): Group {
  const outline = Array.from({ length: OUTLINE_POINTS + 1 }, (_, index) => {
    const angle = (1 - index / OUTLINE_POINTS) * Math.PI;
    return new Vector2(Math.sin(angle) * Math.sin(angle / 2) ** 1.4, Math.cos(angle) * 1.15);
  });
  const water = new Mesh(
    mergeParts([new LatheGeometry(outline, 22)], solid(color)),
    softMaterial({ roughness: 0.12, rim: 0.7 }),
  );
  const drop = new Group().add(water);
  if (smiling) drop.add(new Face(0.86, { at: vec(0, -0.32), size: 0.85 }));
  return drop;
}
