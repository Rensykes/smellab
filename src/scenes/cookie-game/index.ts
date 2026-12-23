/**
 * Il gioco del biscotto nascosto, come il test fatto in laboratorio. Tre prove: naso sano, naso debole e naso debole
 * con il biscotto in vista, che serve a mostrare che il problema è l'olfatto e non le zampe.
 */
import { Vector3 } from 'three';
import { isCalm } from '@scripts/motion';
import { createCookie } from '@three/characters/cookie';
import { createOdor } from '@three/characters/odor-molecule';
import { RunningMouse } from '@three/characters/running-mouse';
import { clamp01, vec } from '@three/geometry';
import { Stage } from '@three/Stage';
import { Cage } from './Cage';
import { createCards, type GameTexts } from './cards';
import { createSniffTrace } from './sniff-trace';
import { createSteering } from './steering';

interface CookieGameOptions {
  cage: HTMLElement;
  card: HTMLElement;
  status: HTMLElement;
  clock: HTMLElement;
  sniffs: HTMLCanvasElement;
  texts: GameTexts;
}

interface Round {
  /** Da quanto lontano si sente il biscotto. */
  smellRadius: number;
  /** Intensità massima del segnale. */
  smellStrength: number;
  /** Quanto devono essere vicine le molecole perché si vedano. */
  odorSight: number;
  cookieBuried: boolean;
}

const HEALTHY_RADIUS = 6.2;
const ROUNDS: Round[] = [
  { smellRadius: HEALTHY_RADIUS, smellStrength: 1, odorSight: 3.4, cookieBuried: true },
  { smellRadius: 2.1, smellStrength: 0.5, odorSight: 1.7, cookieBuried: true },
  { smellRadius: 2.1, smellStrength: 0.5, odorSight: 1.7, cookieBuried: false },
];
const TIME_LIMIT = 45;
const MOUSE_SPEED = 4.6;
/** Distanza dal corpo del topolino al naso. */
const NOSE_REACH = 0.9;
/** A questa distanza dal biscotto il topolino comincia a scavare. */
const DIG_DISTANCE = 0.72;
const DIG_SECONDS = 0.8;
/** Attesa prima della scheda, per vedere il biscotto trovato. */
const CARD_DELAY = 1300;
const ODOR_MOLECULES = 26;
const ODOR_COLORS = ['#ff6f91', '#7a54d6', '#2fa997', '#e8742a'];

type Phase = 'card' | 'playing' | 'finished';

export function startCookieGame(canvas: HTMLCanvasElement, options: CookieGameOptions) {
  const { cage: cageElement, card, status, clock, sniffs, texts } = options;
  const stage = new Stage(canvas, {
    fov: 38,
    groundLight: '#e0b98c',
    backLight: '#ffd9a8',
    alwaysDraw: true,
  });
  const cage = new Cage();
  const mouse = new RunningMouse();
  const cookie = createCookie();
  const odor = createOdor(ODOR_MOLECULES, ODOR_COLORS);
  stage.scene.add(cage, mouse, cookie, ...odor);

  const cards = createCards(card, texts, TIME_LIMIT);
  const trace = createSniffTrace(sniffs);
  const steering = createSteering(canvas, stage, () => phase === 'playing');

  let phase: Phase = 'card';
  let roundIndex = 0;
  let times: (number | null)[] = [];
  let elapsed = 0;
  let diggingFor = 0;
  let heading = 0.5;
  const round = () => ROUNDS[roundIndex];

  function placeMouse() {
    // Nella prima prova parte dal bordo, così all'inizio si vede sotto la scheda.
    mouse.position.set(0, 0, roundIndex === 0 ? cage.halfDepth * 0.45 : 0);
    heading = 0.5;
  }

  function hideCookie() {
    const minimumDistance = Math.min(cage.halfWidth, cage.halfDepth) * 1.05;
    const randomWithin = (half: number) => (Math.random() * 2 - 1) * (half - 1);
    for (let attempt = 0; attempt < 200; attempt++) {
      cookie.position.set(randomWithin(cage.halfWidth), 0, randomWithin(cage.halfDepth));
      if (cookie.position.distanceTo(mouse.position) > minimumDistance) break;
    }
    cookie.position.y = round().cookieBuried ? -0.6 : 0.2;
    cookie.visible = !round().cookieBuried;
  }

  function showIntro(takeFocus: boolean) {
    phase = 'card';
    cookie.visible = false;
    status.hidden = true;
    placeMouse();
    const { title, intro } = texts.rounds[roundIndex];
    cards.show({ title, paragraphs: [intro], button: texts.start, onContinue: startRound }, takeFocus);
  }

  function startRound() {
    placeMouse();
    hideCookie();
    steering.reset();
    trace.reset();
    elapsed = 0;
    diggingFor = 0;
    phase = 'playing';
    cards.hide();
    status.hidden = false;
    cageElement.classList.add('playing');
    canvas.focus({ preventScroll: true });
  }

  function finishRound(found: boolean) {
    phase = 'finished';
    cookie.visible = true;
    times[roundIndex] = found ? elapsed : null;
    cageElement.classList.remove('playing');
    setTimeout(() => showResult(found), CARD_DELAY);
  }

  function showResult(found: boolean) {
    phase = 'card';
    const isLast = roundIndex === ROUNDS.length - 1;
    const { afterFound, afterLost } = texts.rounds[roundIndex];
    const comment = found ? afterFound : afterLost;
    cards.show(
      {
        title: found ? texts.found.replace('{s}', cards.formatSeconds(elapsed)) : texts.lost,
        paragraphs: isLast ? [comment, texts.conclusion] : [comment],
        times: isLast ? times : undefined,
        button: isLast ? texts.again : texts.next,
        onContinue: () => {
          roundIndex = isLast ? 0 : roundIndex + 1;
          if (isLast) times = [];
          showIntro(true);
        },
      },
      true,
    );
  }

  /** Muove il topolino e restituisce la sua velocità, da 0 a 1. */
  function moveMouse(delta: number) {
    const { direction, speed } = steering.steer(mouse.position);
    if (speed === 0) return 0;
    const { position } = mouse;
    position.addScaledVector(direction, MOUSE_SPEED * speed * delta);
    position.x = clampTo(position.x, cage.halfWidth - 0.7);
    position.z = clampTo(position.z, cage.halfDepth - 0.8);
    heading += shortestTurn(heading, Math.atan2(direction.x, direction.z)) * Math.min(1, delta * 10);
    return speed;
  }

  function nosePosition() {
    const { x, z } = mouse.position;
    return vec(x + Math.sin(heading) * NOSE_REACH, 0, z + Math.cos(heading) * NOSE_REACH);
  }

  function play(delta: number) {
    elapsed += delta;
    clock.textContent = `${Math.floor(elapsed)} ${texts.seconds}`;
    const speed = diggingFor > 0 ? 0 : moveMouse(delta);

    const distance = Math.min(groundDistance(nosePosition(), cookie), groundDistance(mouse.position, cookie));
    const { smellRadius, smellStrength, cookieBuried } = round();
    trace.update(delta, clamp01(1 - distance / smellRadius) ** 1.4 * smellStrength);

    if (diggingFor > 0 || distance < DIG_DISTANCE) {
      diggingFor += delta;
      if (cookieBuried && Math.random() < delta * 30) cage.throwChip(cookie.position.x, cookie.position.z);
      if (diggingFor > DIG_SECONDS) finishRound(true);
    } else if (elapsed > TIME_LIMIT) {
      finishRound(false);
    }
    return speed;
  }

  /** L'odore gira intorno al biscotto, ma si vede solo dove il naso arriva a sentirlo. */
  function updateOdor(delta: number, time: number) {
    const nose = nosePosition();
    odor.forEach((molecule, index) => {
      const progress = (index / ODOR_MOLECULES + time * 0.17) % 1;
      const angle = index * 2.399 + progress * 0.9;
      const radius = 0.3 + progress * HEALTHY_RADIUS * 0.95;
      molecule.position.set(
        cookie.position.x + Math.cos(angle) * radius,
        0.5 + Math.sin(progress * Math.PI) * 0.7,
        cookie.position.z + Math.sin(angle) * radius * 0.8,
      );
      const sight = clamp01(1 - groundDistance(nose, molecule) / round().odorSight);
      molecule.visible =
        phase === 'playing' && sight > 0 && cage.contains(molecule.position.x, molecule.position.z);
      molecule.scale.setScalar(0.21 * Math.min(1, sight * 2.2, (1 - progress) * 4, progress * 6) + 0.001);
      molecule.rotation.y += delta * 2;
    });
  }

  stage.onResize = () => {
    const aspect = stage.width / stage.height;
    // Sugli schermi alti la gabbia si allunga in profondità.
    const isTall = aspect < 1.05;
    if (isTall) cage.resize(4.6, 7.4);
    else cage.resize(Math.min(9.6, 4.6 * aspect * 0.98), 4.5);
    const distance = isTall ? 28 * Math.max(1, 0.58 / aspect) : 15;
    stage.camera.position.set(0, distance * 0.86, distance * 0.54);
    stage.camera.lookAt(0, 0, isTall ? 0.1 : 0.15);
  };

  stage.onFrame = (_, delta) => {
    // Il gioco segue l'orologio vero: deve funzionare anche con le animazioni spente.
    const time = performance.now() / 1000;
    const speed = phase === 'playing' ? play(delta) : 0;
    mouse.rotation.y = heading;
    mouse.animate(time, Math.min(1, speed * 1.5), phase !== 'card' && diggingFor > 0);
    if (cookie.visible) {
      cookie.position.y += (0.34 - cookie.position.y) * Math.min(1, delta * 5);
      if (!isCalm) cookie.rotation.y += delta * 0.8;
    }
    cage.update(delta);
    updateOdor(delta, time);
  };

  stage.start();
  showIntro(false);
}

const clampTo = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

function shortestTurn(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/** Distanza vista dall'alto, senza contare l'altezza. */
function groundDistance(from: Vector3, { position }: { position: Vector3 }) {
  return Math.hypot(from.x - position.x, from.z - position.z);
}
