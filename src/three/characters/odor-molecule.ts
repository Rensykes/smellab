import { type BufferGeometry, Color, Mesh, type Vector3 } from 'three';
import { ball, mergeParts, paint, solid, taperedTube, vec } from '../geometry';
import { softMaterial } from '../materials';

export const ODOR_COLORS = ['#ffd166', '#ff7fa5', '#6fe0cf', '#ffa04d', '#8fd2ff'];

/** Molecola odorosa: un anello di sei atomi con una piccola coda. */
export function createOdorMolecule({ color = '#ff6f91', tail = 2, seed = 1, size = 0.3 } = {}): Mesh {
  const light = new Color('#ffffff').lerp(new Color(color), 0.3);
  const parts: BufferGeometry[] = [];
  const addAtom = (at: Vector3, radius: number, atomColor: string | Color = color) =>
    parts.push(paint(ball(radius, { at, segments: 16 }), atomColor));
  const addBond = (from: Vector3, to: Vector3) =>
    parts.push(
      paint(
        taperedTube([from, from.clone().lerp(to, 0.5), to], () => 0.11, 3, 8),
        light,
      ),
    );

  const ring = Array.from({ length: 6 }, (_, i) => {
    const angle = (i * Math.PI) / 3;
    return vec(Math.cos(angle) * 0.9, Math.sin(angle) * 0.9);
  });
  ring.forEach((atom, index) => {
    addAtom(atom, 0.33);
    addBond(atom, ring[(index + 1) % ring.length]);
  });

  let last = ring[seed % ring.length].clone();
  const direction = last.clone().normalize();
  for (let i = 0; i < tail; i++) {
    const next = last.clone().addScaledVector(direction, 0.85);
    next.y += i % 2 ? -0.4 : 0.4;
    addBond(last, next);
    addAtom(next, 0.27, i % 2 ? color : light);
    last = next;
  }

  const molecule = new Mesh(mergeParts(parts, solid(color)), softMaterial());
  molecule.scale.setScalar(size);
  molecule.rotation.set(seed, seed * 2, seed);
  return molecule;
}

/** Un gruppo di molecole di colori e forme diversi. */
export function createOdor(count: number, colors = ODOR_COLORS): Mesh[] {
  return Array.from({ length: count }, (_, index) =>
    createOdorMolecule({ color: colors[index % colors.length], seed: index + 1, tail: 1 + (index % 3) }),
  );
}
