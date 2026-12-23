/** Il viaggio di un odore: lo scorrimento della pagina porta la camera da una tappa all'altra. */
import { Color, Fog } from 'three';
import { isCalm } from '@scripts/motion';
import { clamp01 } from '@three/geometry';
import { Stage } from '@three/Stage';
import { BulbStop } from './BulbStop';
import { AirStop, ChoiceStop } from './mouse-stops';
import { NoseStop } from './NoseStop';
import { RinseStop } from './RinseStop';

interface JourneyOptions {
  /** I riquadri di testo, uno per tappa: la loro posizione decide a che punto siamo. */
  panels: HTMLElement[];
  onStopChange: (stop: number) => void;
}

/** Dentro il naso del topo si passa attraverso il rosa. */
const NOSTRIL_COLOR = new Color('#ff8fa8');

export function startJourney(canvas: HTMLCanvasElement, { panels, onStopChange }: JourneyOptions) {
  const stage = new Stage(canvas, {
    distance: 15,
    fov: 38,
    offset: [0.2, 0],
    smallScreenOffset: [0, 0.2],
    groundLight: '#a873c9',
    alwaysDraw: true,
  });
  const stops = [
    new AirStop(stage),
    new NoseStop(stage),
    new BulbStop(stage),
    new RinseStop(stage),
    new ChoiceStop(stage),
  ];
  stage.scene.add(...stops);
  const colors = stops.map((stop) => new Color(stop.background));
  const background = new Color(stops[0].background);
  const fog = new Fog(background, 16, 42);
  stage.scene.background = background;
  stage.scene.fog = fog;

  let distance = 15;
  stage.onResize = () => (distance = stage.isSmall ? 21 : 15);

  /** Punto del viaggio: 0 è la prima tappa, 1.5 è a metà fra la seconda e la terza. */
  let position = 0;
  let current = -1;

  stage.onFrame = (time, delta) => {
    position += (scrollPosition(panels) - position) * (isCalm ? 1 : 1 - Math.exp(-delta * 6));
    const from = Math.min(stops.length - 2, Math.floor(position));
    const transition = transitionAmount(position - from);
    const nearest = transition < 0.5 ? from : from + 1;
    if (nearest !== current) {
      current = nearest;
      onStopChange(current);
      stops.forEach((stop, index) => (stop.visible = index === current));
    }

    // Nella prima metà la camera entra nella tappa, nella seconda esce in quella dopo.
    const entering = transition < 0.5 ? transition * 2 : 0;
    const leaving = transition >= 0.5 ? (1 - transition) * 2 : 0;
    const { camera, pointer } = stage;
    const sway = isCalm ? 0 : 1 - entering;
    camera.position.x = pointer.x * 0.6 * sway;
    camera.position.y = pointer.y * 0.4 * sway + (current === 0 ? 0.85 * entering : 0);
    camera.position.z =
      distance - (distance - stops[current].closestDistance) * entering ** 1.5 + leaving ** 2 * 16;

    // A metà del passaggio la nebbia copre tutto, così il cambio di scena non si vede.
    const mist = 1 - Math.abs(transition * 2 - 1);
    background.copy(colors[from]).lerp(colors[from + 1], transition);
    if (from === 0) background.lerp(NOSTRIL_COLOR, mist ** 3);
    fog.color.copy(background);
    fog.near = distance + 3 - mist * 9;
    fog.far = distance + 24 - mist * 17;

    stops[current].update(time, delta);
  };

  canvas.addEventListener('click', () => stage.pick(stops[current].characters)?.fire());
  stage.start();
}

function scrollPosition(panels: HTMLElement[]) {
  let position = 0;
  panels.forEach((panel, index) => {
    const { top, height } = panel.getBoundingClientRect();
    if (top <= 0) position = index + Math.min(1, -top / height);
  });
  return Math.min(panels.length - 1, position);
}

/** Ogni tappa resta ferma per un tratto prima di passare alla successiva. */
function transitionAmount(progress: number) {
  if (isCalm) return progress < 0.5 ? 0 : 1;
  const amount = clamp01((progress - 0.18) / 0.6);
  return amount * amount * (3 - 2 * amount);
}
