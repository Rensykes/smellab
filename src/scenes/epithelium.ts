/** L'epitelio olfattivo: cosa cambia fra un naso sano e uno alterato. */
import { BoxGeometry, Fog, Group, Mesh, MeshStandardMaterial, type Vector3 } from 'three';
import { isCalm } from '@scripts/motion';
import { createBasalCell } from '@three/characters/basal-cell';
import type { Character } from '@three/characters/Character';
import { createMacrophage } from '@three/characters/macrophage';
import { createNeuron } from '@three/characters/neuron';
import { createOdor } from '@three/characters/odor-molecule';
import { SupportingCell } from '@three/characters/supporting-cell';
import { clamp01, vec } from '@three/geometry';
import { Stage } from '@three/Stage';

export type Nose = 'healthy' | 'no-aqp4ex' | 'no-aqp4-clusters' | 'npc1';
export type CellKind = 'neuron' | 'supporting' | 'stem' | 'reserve' | 'macrophage';

export interface Epithelium {
  setNose(nose: Nose): void;
  highlight(kind: CellKind): void;
  sendOdor(): void;
}

interface EpitheliumOptions {
  /** Etichetta che segue la cellula scelta. */
  tag: HTMLElement;
  onCellClick: (kind: CellKind) => void;
}

interface NoseChanges {
  /** Le cellule che spariscono, indicate con la loro posizione nella fila. */
  missing: Partial<Record<CellKind, number[]>>;
  /** Gli anelli di acquaporina-4 che restano su ogni cellula di sostegno. */
  hasChannel: (channel: number) => boolean;
  macrophagesClimb?: boolean;
}

/**
 * Per le due varianti di AQP4 le proporzioni seguono i conteggi dell'articolo (content/data/aqp4-cell-counts.json).
 * Per NPC1 il numero di neuroni è indicativo.
 */
const NOSES: Record<Nose, NoseChanges> = {
  healthy: { missing: {}, hasChannel: () => true },
  'no-aqp4ex': {
    missing: { neuron: [1, 4, 7, 9], supporting: [2, 6, 9], stem: [1, 3, 6, 8] },
    hasChannel: (channel) => channel < 4,
  },
  'no-aqp4-clusters': {
    missing: { neuron: [2, 5, 7, 8, 10], supporting: [1, 8], stem: [2, 5, 8] },
    hasChannel: (channel) => channel === 2,
  },
  npc1: { missing: { neuron: [1, 3, 8, 11] }, hasChannel: () => true, macrophagesClimb: true },
};

const COLUMN = 2.3;
const FRONT_ROW = 11;
const BACK_ROW = 12;
const STEM_CELLS = 10;
const RESERVE_CELLS = 6;
/** Dove salgono i macrofagi con la mutazione NPC1: ce n'è uno per ogni posizione. */
const CLIMBED = [vec(-5.75, -1.5, 2), vec(-1.15, 0.3, 2), vec(3.45, -1.1, 2), vec(8.05, 0.1, 2)];
const TAG_HEIGHT: Record<CellKind, number> = {
  neuron: 3.6,
  supporting: 2.95,
  stem: 0.75,
  reserve: 0.6,
  macrophage: 0.95,
};
const MOLECULES = 8;

/** Una cellula al suo posto nel tessuto. Cresce o si rimpicciolisce fino a sparire quando cambia il naso. */
interface Resident {
  kind: CellKind;
  cell: Character;
  size: number;
  home: Vector3;
  present: boolean;
  /** Dimensione attuale, che insegue quella giusta. */
  scale: number;
}

export function startEpithelium(
  canvas: HTMLCanvasElement,
  { tag, onCellClick }: EpitheliumOptions,
): Epithelium {
  const stage = new Stage(canvas, { distance: 17, fov: 38, groundLight: '#a873c9' });
  stage.scene.fog = new Fog('#4a2796', 19, 32);
  const tissue = new Group();
  stage.scene.add(tissue);

  const residents = populate();
  tissue.add(...residents.map(({ cell }) => cell), createFloor());
  const cells = residents.map(({ cell }) => cell);
  const ofKind = (kind: CellKind) => residents.filter((resident) => resident.kind === kind);

  const odor = createOdor(MOLECULES).map((mesh) => ({
    mesh,
    progress: Infinity,
    target: residents[0],
    caught: true,
  }));
  for (const { mesh } of odor) {
    mesh.scale.setScalar(0.26);
    mesh.visible = false;
    stage.scene.add(mesh);
  }

  let nose: Nose = 'healthy';
  let selected: Resident | undefined;

  function select(resident: Resident | undefined) {
    selected = resident;
    selected?.cell.fire();
    stage.drawFor(3);
  }

  /** La cellula presente più vicina al centro, di preferenza in prima fila. */
  function mostCentral(kind: CellKind) {
    const score = ({ x, z }: Vector3) => Math.abs(x) + (z < -1 ? 9 : 0);
    return ofKind(kind)
      .filter(({ present }) => present)
      .sort((a, b) => score(a.home) - score(b.home))[0];
  }

  function setNose(next: Nose) {
    nose = next;
    const { missing, hasChannel } = NOSES[nose];
    for (const kind of Object.keys(TAG_HEIGHT) as CellKind[]) {
      ofKind(kind).forEach((resident, index) => (resident.present = !missing[kind]?.includes(index)));
    }
    for (const { cell } of ofKind('supporting')) {
      (cell as SupportingCell).channels.forEach((channel, index) => (channel.visible = hasChannel(index)));
    }
    if (selected && !selected.present) select(mostCentral(selected.kind));
    stage.drawFor(3);
  }

  function sendOdor() {
    const edge = stage.isSmall ? 5 : 11;
    const neurons = ofKind('neuron').filter(({ present, home }) => present && Math.abs(home.x) < edge);
    odor.forEach((molecule, index) => {
      molecule.target = neurons[Math.floor((index * neurons.length) / odor.length)];
      molecule.progress = -index * 0.07;
      molecule.caught = false;
    });
    stage.drawFor(5);
  }

  canvas.addEventListener('click', () => {
    const clicked = stage.pick(cells);
    const resident = residents.find(({ cell }) => cell === clicked);
    if (!resident?.present) return;
    onCellClick(resident.kind);
    select(resident);
  });

  function updateResident(resident: Resident, index: number, time: number, delta: number) {
    const { cell, kind, home, size, present } = resident;
    const target = present ? size * (resident === selected ? 1.1 : 1) : 0;
    resident.scale += (target - resident.scale) * (isCalm ? 1 : 1 - Math.exp(-delta * 6));
    cell.visible = resident.scale > 0.02;
    cell.scale.setScalar(Math.max(0.001, resident.scale));
    if (kind === 'neuron') cell.rotation.z = Math.sin(time * 0.8 + home.x) * 0.035;
    if (kind === 'macrophage') {
      const climbed = CLIMBED[index % CLIMBED.length];
      cell.position.lerp(NOSES[nose].macrophagesClimb ? climbed : home, clamp01(delta * 1.6));
      cell.rotation.z = Math.sin(time * 0.9 + home.x) * 0.2;
    }
    if (cell.visible) cell.update(time, delta);
  }

  function updateOdor(delta: number) {
    odor.forEach((molecule, index) => {
      const { mesh, target } = molecule;
      molecule.progress += delta * 0.75;
      const { progress } = molecule;
      mesh.visible = progress >= 0 && progress < 1;
      if (progress >= 0.97 && !molecule.caught) {
        molecule.caught = true;
        target.cell.fire();
      }
      if (!mesh.visible) return;
      const left = 1 - progress;
      const { x, y, z } = target.home;
      mesh.position.set(x + Math.sin(progress * 6 + index) * left * 1.4, y + 2.9 + left ** 1.4 * 5, z + 0.3);
      mesh.rotation.y += delta * 2;
    });
  }

  const tagPoint = vec();
  function updateTag() {
    tag.hidden = !selected;
    if (!selected) return;
    selected.cell.getWorldPosition(tagPoint);
    tagPoint.y += TAG_HEIGHT[selected.kind];
    tagPoint.project(stage.camera);
    const left = (tagPoint.x * 0.5 + 0.5) * stage.width - tag.offsetWidth / 2;
    const top = (0.5 - tagPoint.y * 0.5) * stage.height - 34;
    const rightmost = stage.width - tag.offsetWidth - 8;
    tag.style.transform = `translate(${Math.max(8, Math.min(rightmost, left))}px, ${Math.max(2, top)}px)`;
  }

  stage.onResize = () => stage.camera.position.set(0, -0.35, stage.width / stage.height < 1.25 ? 19.5 : 17);
  stage.onFrame = (time, delta) => {
    if (!isCalm) {
      tissue.rotation.y += (stage.pointer.x * 0.09 - tissue.rotation.y) * Math.min(1, delta * 3);
      // Sul telefono il tessuto è più largo dello schermo: segue il dito.
      const shift = stage.isSmall ? -stage.pointer.x * 3 : 0;
      tissue.position.x += (shift - tissue.position.x) * Math.min(1, delta * 2);
    }
    const macrophages = ofKind('macrophage');
    for (const resident of residents) updateResident(resident, macrophages.indexOf(resident), time, delta);
    updateOdor(delta);
    updateTag();
  };
  stage.start();

  return { setNose, highlight: (kind) => select(mostCentral(kind)), sendOdor };
}

/** Mette ogni cellula al suo posto, dalla superficie al fondo. */
function populate(): Resident[] {
  const residents: Resident[] = [];
  const add = (kind: CellKind, cell: Character, home: Vector3, size = 1) => {
    cell.position.copy(home);
    residents.push({ kind, cell, size, home, present: true, scale: size });
  };
  const column = (index: number, count: number, spacing = COLUMN) => (index - (count - 1) / 2) * spacing;

  // Nelle due file si alternano neuroni e cellule di sostegno.
  for (let i = 0; i < FRONT_ROW; i++) {
    const x = column(i, FRONT_ROW);
    if (i % 2) add('supporting', new SupportingCell({ seed: 1 + (i % 3) }), vec(x, -0.2, 0));
    else {
      const neuron = createNeuron({
        seed: 1 + (i % 4),
        axonLength: 2.1,
        color: '#a98bff',
        tipColor: '#efe6ff',
      });
      add('neuron', neuron, vec(x, -0.25, 0.5), 0.92);
    }
  }
  for (let i = 0; i < BACK_ROW; i++) {
    const x = column(i, BACK_ROW);
    if (i % 2) {
      const cell = new SupportingCell({ seed: 1 + (i % 3), color: '#f0964a', tipColor: '#ffd39c' });
      add('supporting', cell, vec(x, 0.5, -3.1));
    } else {
      const neuron = createNeuron({
        seed: 1 + (i % 4),
        axonLength: 2.1,
        color: '#8161e0',
        tipColor: '#cbb6ff',
      });
      add('neuron', neuron, vec(x, 0.5, -2.9), 0.92);
    }
  }
  for (let i = 0; i < STEM_CELLS; i++) {
    add('stem', createBasalCell({ color: '#ff9cba' }), vec(column(i, STEM_CELLS), -2.72, 1.15), 0.85);
  }
  for (let i = 0; i < RESERVE_CELLS; i++) {
    const cell = createBasalCell({ color: '#ff7a5c', flat: true });
    add('reserve', cell, vec(column(i, RESERVE_CELLS, 4.1) + 0.5, -3.42, 1.75), 0.8);
  }
  for (let i = 0; i < CLIMBED.length; i++) {
    add('macrophage', createMacrophage({ seed: i + 1 }), vec(-8.4 + i * 5.6, -4.72, 2.5), 0.72);
  }
  return residents;
}

function createFloor() {
  const floor = new Mesh(
    new BoxGeometry(60, 4, 12),
    new MeshStandardMaterial({ color: '#7d2a68', roughness: 1 }),
  );
  floor.position.set(0, -5.8, -3.6);
  return floor;
}
