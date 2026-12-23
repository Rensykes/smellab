import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three';

const CHIPS = 9;

/** Biscotto con gocce di cioccolato. */
export function createCookie(): Group {
  const dough = new Mesh(
    new CylinderGeometry(0.52, 0.56, 0.22, 30),
    new MeshStandardMaterial({ color: '#c9823f', roughness: 0.9 }),
  );
  const chipGeometry = new SphereGeometry(0.075, 10, 8);
  const chocolate = new MeshStandardMaterial({ color: '#4a2412', roughness: 0.6 });
  const chips = Array.from({ length: CHIPS }, (_, index) => {
    const angle = index * 2.4;
    const radius = 0.42 * Math.sqrt(index / CHIPS);
    const chip = new Mesh(chipGeometry, chocolate);
    chip.position.set(Math.cos(angle) * radius, 0.12, Math.sin(angle) * radius);
    return chip;
  });
  return new Group().add(dough, ...chips);
}
