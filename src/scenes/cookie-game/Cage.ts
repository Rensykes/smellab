import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
} from 'three';
import { createRandom } from '@scripts/random';

const CHIP_COUNT = 1500;
const CHIP_COLORS = ['#ffe9c4', '#f6cf93', '#e8b574', '#fff4dd', '#deaa6b'];
const FLYING_CHIPS = 26;
const GRAVITY = 12;

/** La gabbia: lettiera, pareti trasparenti e i trucioli che volano quando si scava. */
export class Cage extends Group {
  /** Metà larghezza e metà profondità. */
  halfWidth = 8.4;
  halfDepth = 4.5;

  private readonly floor: Mesh;
  private readonly chips: InstancedMesh;
  private readonly chipPlaces: { x: number; z: number; turn: number; tilt: number }[];
  private readonly walls: Mesh[];
  private readonly flying = Array.from({ length: FLYING_CHIPS }, (_, index) => createFlyingChip(index));

  constructor() {
    super();
    this.floor = new Mesh(
      new PlaneGeometry(1, 1),
      new MeshStandardMaterial({ color: '#f2d3a0', roughness: 1 }),
    );
    this.floor.rotation.x = -Math.PI / 2;

    const random = createRandom(7);
    this.chips = new InstancedMesh(
      new BoxGeometry(0.34, 0.07, 0.15),
      new MeshStandardMaterial({ roughness: 1 }),
      CHIP_COUNT,
    );
    this.chips.frustumCulled = false;
    this.chipPlaces = Array.from({ length: CHIP_COUNT }, (_, index) => {
      this.chips.setColorAt(index, new Color(CHIP_COLORS[index % CHIP_COLORS.length]));
      return { x: random() * 2 - 1, z: random() * 2 - 1, turn: random() * Math.PI * 2, tilt: random() };
    });

    const glass = new MeshPhysicalMaterial({
      color: '#fff',
      roughness: 0.15,
      transparent: true,
      opacity: 0.34,
    });
    this.walls = Array.from({ length: 4 }, () => new Mesh(new BoxGeometry(1, 1, 1), glass));
    this.add(this.floor, this.chips, ...this.walls, ...this.flying.map(({ mesh }) => mesh));
  }

  resize(halfWidth: number, halfDepth: number) {
    this.halfWidth = halfWidth;
    this.halfDepth = halfDepth;
    this.floor.scale.set(2 * halfWidth + 0.5, 2 * halfDepth + 0.5, 1);

    const chip = new Object3D();
    this.chipPlaces.forEach(({ x, z, turn, tilt }, index) => {
      chip.position.set(x * (halfWidth + 0.1), 0.03 + tilt * 0.05, z * (halfDepth + 0.1));
      chip.rotation.set((tilt - 0.5) * 0.5, turn, (tilt - 0.5) * 0.4);
      chip.updateMatrix();
      this.chips.setMatrixAt(index, chip.matrix);
    });
    this.chips.instanceMatrix.needsUpdate = true;

    const [back, front, left, right] = this.walls;
    back.position.set(0, 0.55, -halfDepth - 0.2);
    back.scale.set(2 * halfWidth + 0.6, 1.1, 0.16);
    // La parete davanti è bassa per non coprire il topolino.
    front.position.set(0, 0.2, halfDepth + 0.2);
    front.scale.set(2 * halfWidth + 0.6, 0.4, 0.16);
    for (const [wall, side] of [
      [left, -1],
      [right, 1],
    ] as const) {
      wall.position.set(side * (halfWidth + 0.2), 0.55, 0);
      wall.scale.set(0.16, 1.1, 2 * halfDepth + 0.4);
    }
  }

  contains(x: number, z: number) {
    return Math.abs(x) < this.halfWidth && Math.abs(z) < this.halfDepth;
  }

  /** Fa schizzare un truciolo dal punto in cui si scava. */
  throwChip(x: number, z: number) {
    const chip = this.flying.find(({ mesh }) => !mesh.visible);
    if (!chip) return;
    chip.mesh.visible = true;
    chip.mesh.position.set(x, 0.15, z);
    chip.speed = { x: (Math.random() - 0.5) * 4, y: 3 + Math.random() * 2.5, z: (Math.random() - 0.5) * 4 };
  }

  update(delta: number) {
    for (const { mesh, speed } of this.flying) {
      if (!mesh.visible) continue;
      speed.y -= GRAVITY * delta;
      mesh.position.x += speed.x * delta;
      mesh.position.y += speed.y * delta;
      mesh.position.z += speed.z * delta;
      mesh.rotation.x += delta * 9;
      mesh.rotation.z += delta * 7;
      if (mesh.position.y < 0) mesh.visible = false;
    }
  }
}

function createFlyingChip(index: number) {
  const material = new MeshStandardMaterial({ color: index % 2 ? '#f0c283' : '#fff4dd', roughness: 1 });
  const mesh = new Mesh(new BoxGeometry(0.3, 0.07, 0.14), material);
  mesh.visible = false;
  return { mesh, speed: { x: 0, y: 0, z: 0 } };
}
