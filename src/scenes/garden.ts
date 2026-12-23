/** Apertura della home: un giardino di astrociti che si passano un'onda di calcio. */
import type { Mesh } from 'three';
import { isCalm } from '@scripts/motion';
import { createAstrocyte } from '@three/characters/astrocyte';
import type { Character } from '@three/characters/Character';
import { createOdorMolecule } from '@three/characters/odor-molecule';
import { vec } from '@three/geometry';
import { Stage } from '@three/Stage';

/** Il primo è il protagonista: da lui parte l'onda che si ripete da sola. */
const ASTROCYTES = [
  {
    look: { color: '#ff8a3d', tipColor: '#ffd9a0', arms: 9, seed: 4, reach: 2.9 },
    at: vec(0, -0.1, 0),
    size: 1.12,
  },
  { look: { color: '#a383f2', tipColor: '#eadfff', seed: 2 }, at: vec(4.9, 2.7, -3), size: 0.95 },
  { look: { color: '#ff7f9f', tipColor: '#ffd3de', seed: 7, arms: 7 }, at: vec(-4.3, 3.3, -5), size: 0.8 },
  { look: { color: '#4dbfae', tipColor: '#c9f3ea', seed: 5 }, at: vec(4.6, -3.4, -1.5), size: 0.72 },
  {
    look: { color: '#ffc24a', tipColor: '#fff0c4', seed: 9, arms: 7 },
    at: vec(-3.4, -3.7, -2.5),
    size: 0.62,
  },
  // Nell'angolo in basso: sugli schermi stretti finirebbe dietro al titolo.
  {
    look: { color: '#c4a9ff', tipColor: '#ffffff', seed: 12 },
    at: vec(-11.5, -7.4, -9),
    size: 1.1,
    wideScreenOnly: true,
  },
];
const WIDE_SCREEN = 900;
const MOLECULE_COLORS = [
  '#ff6f91',
  '#7a54d6',
  '#2fa997',
  '#f29a1f',
  '#3fa7e0',
  '#ff8a3d',
  '#7a54d6',
  '#ff6f91',
];
const FIRST_WAVE = 2.5;
const WAVE_EVERY = 7;
/** Secondi che l'onda impiega a percorrere un'unità di distanza. */
const WAVE_DELAY = 0.13;

export function startGarden(canvas: HTMLCanvasElement) {
  const stage = new Stage(canvas, { distance: 17, offset: [0.19, 0], smallScreenOffset: [0, 0] });

  const astrocytes = ASTROCYTES.map(({ look, at, size }) => {
    const astrocyte = createAstrocyte(look);
    astrocyte.position.copy(at);
    astrocyte.scale.setScalar(size);
    stage.scene.add(astrocyte);
    return astrocyte;
  });
  const molecules = MOLECULE_COLORS.map((color, index) => {
    const molecule = createOdorMolecule({ color, seed: index + 1, tail: 1 + (index % 3) });
    stage.scene.add(molecule);
    return molecule;
  });

  let elapsed = 0;
  let nextWave = FIRST_WAVE;
  let waiting: { astrocyte: Character; at: number }[] = [];

  /** Accende un astrocita, poi gli altri: prima i vicini, dopo i lontani. */
  function sendWave(from: Character) {
    from.fire();
    stage.drawFor(4);
    for (const astrocyte of astrocytes) {
      if (astrocyte === from) continue;
      waiting.push({ astrocyte, at: elapsed + from.position.distanceTo(astrocyte.position) * WAVE_DELAY });
    }
  }

  canvas.addEventListener('click', () => {
    const clicked = stage.pick(astrocytes);
    if (clicked) sendWave(clicked);
  });

  stage.onResize = () => {
    stage.camera.position.z = stage.isSmall ? 20 : 17;
    astrocytes.forEach((astrocyte, index) => {
      astrocyte.visible = !ASTROCYTES[index].wideScreenOnly || stage.width > WIDE_SCREEN;
    });
  };

  stage.onFrame = (time, delta) => {
    elapsed += delta;
    astrocytes.forEach((astrocyte, index) => {
      const { at } = ASTROCYTES[index];
      astrocyte.position.x = at.x + Math.sin(time * 0.35 + index) * 0.2;
      astrocyte.position.y = at.y + Math.sin(time * 0.6 + index * 1.7) * 0.22;
      astrocyte.rotation.z = Math.sin(time * 0.25 + index * 2) * 0.12;
      stage.lookAtPointer(astrocyte, delta, 0.55);
      astrocyte.update(time, delta);
    });
    molecules.forEach((molecule, index) => drift(molecule, index, time, delta));

    for (const { astrocyte } of waiting.filter(({ at }) => at <= elapsed)) astrocyte.fire();
    waiting = waiting.filter(({ at }) => at > elapsed);
    if (isCalm) return;
    if (time > nextWave) {
      nextWave = time + WAVE_EVERY;
      sendWave(astrocytes[0]);
    }
    canvas.style.cursor = Math.abs(stage.pointer.y) < 1 && stage.pick(astrocytes) ? 'pointer' : '';
  };
  stage.start();
}

/** Le molecole attraversano la scena da sinistra a destra, poi ricominciano. */
function drift(molecule: Mesh, index: number, time: number, delta: number) {
  const progress = (index / MOLECULE_COLORS.length + time * 0.014) % 1;
  molecule.position.set(
    -3.4 + progress * 17,
    Math.sin(progress * 9 + index * 2) * 2.2 + ((index % 4) - 1.5) * 2.1,
    2 - (index % 3) * 2,
  );
  molecule.scale.setScalar((0.17 + 0.05 * (index % 3)) * Math.min(1, progress * 9) + 0.001);
  molecule.rotation.x += delta * 0.3;
  molecule.rotation.y += delta * 0.4;
}
