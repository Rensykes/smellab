import { Color, Group, Mesh, MeshPhysicalMaterial } from 'three';
import { Face } from '../face';
import { ball, cachedGeometry, mergeParts, solid, taperedTube, vec } from '../geometry';

/** Colore di una caramella senza sapore. */
const FLAVORLESS = new Color('#b9b3bf');
/** Raggio della caramella prima di essere scalata. */
export const BEAN_RADIUS = 0.92;

/** Jelly bean lucida. Senza olfatto perde il colore. */
export class JellyBean extends Group {
  private readonly body: Mesh<ReturnType<typeof beanGeometry>, MeshPhysicalMaterial>;
  private readonly flavor: Color;
  private readonly face?: Face;
  private readonly blinkOffset = Math.random() * 4;

  constructor(color: string, withFace: boolean) {
    super();
    this.flavor = new Color(color);
    this.body = new Mesh(
      beanGeometry(),
      new MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12 }),
    );
    this.add(this.body);
    if (withFace) {
      this.face = new Face(0.5, { at: vec(0, 0.05), size: 0.52 });
      this.add(this.face);
    }
  }

  update(time: number, delta: number, hasFlavor: boolean) {
    const speed = hasFlavor ? 9 : 5;
    this.body.material.color.lerp(hasFlavor ? this.flavor : FLAVORLESS, 1 - Math.exp(-delta * speed));
    this.face?.blink(time + this.blinkOffset);
  }
}

function beanGeometry() {
  return cachedGeometry('jelly-bean', () =>
    mergeParts(
      [
        taperedTube([vec(-0.55, -0.1), vec(0, 0.09), vec(0.55, -0.1)], () => 0.5, 30, 24),
        ball(0.5, { at: vec(-0.55, -0.1), segments: 24 }),
        ball(0.5, { at: vec(0.55, -0.1), segments: 24 }),
      ],
      solid('#fff'),
    ),
  );
}
