import {
  DirectionalLight,
  HemisphereLight,
  type Object3D,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { isCalm } from '@scripts/motion';
import { clock, MAX_FRAME_SECONDS } from './clock';

const SMALL_SCREEN = 760;
/** Sotto i 30 fotogrammi al secondo, dopo questi fotogrammi lenti, si riduce la risoluzione. */
const SLOW_FRAME_SECONDS = 0.034;
const SLOW_FRAMES_LIMIT = 45;

type Offset = [x: number, y: number];

interface StageOptions {
  fov?: number;
  distance?: number;
  /** Sposta la scena di una frazione dello schermo, per lasciare posto ai testi. */
  offset?: Offset;
  smallScreenOffset?: Offset;
  /** Colore della luce che arriva dal basso. */
  groundLight?: string;
  backLight?: string;
  /** Disegna anche con le animazioni spente: serve al gioco e alle scene guidate dallo scorrimento. */
  alwaysDraw?: boolean;
}

/** Un canvas con scena, luci, camera e ciclo di disegno. Lavora solo quando è visibile. */
export class Stage {
  readonly scene = new Scene();
  readonly camera: PerspectiveCamera;
  /** Posizione del puntatore nel canvas, da -1 a 1. */
  readonly pointer = new Vector2();
  width = 1;
  height = 1;
  /** Vero sugli schermi da telefono. */
  isSmall = false;

  onFrame: (time: number, delta: number) => void = () => {};
  onResize: () => void = () => {};

  private readonly renderer: WebGLRenderer;
  private readonly raycaster = new Raycaster();
  private readonly projected = new Vector3();
  private visible = true;
  private pixelRatio = Math.min(devicePixelRatio, innerWidth < SMALL_SCREEN ? 1.75 : 2);
  private slowFrames = 0;
  private lastFrame = performance.now();
  private drawSecondsLeft = 0;

  /** Lancia un errore se il browser non ha WebGL. */
  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly options: StageOptions = {},
  ) {
    const { fov = 35, distance = 14, groundLight = '#d9a7c7', backLight = '#b79bff' } = options;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(this.pixelRatio);
    this.camera = new PerspectiveCamera(fov, 1, 0.1, 200);
    this.camera.position.z = distance;

    const key = new DirectionalLight('#fff4e2', 2.1);
    key.position.set(-4, 7, 8);
    const back = new DirectionalLight(backLight, 1.6);
    back.position.set(6, -2, -6);
    this.scene.add(new HemisphereLight('#ffffff', groundLight, 1.9), key, back);
  }

  /** Da chiamare quando la scena è pronta. */
  start() {
    addEventListener('pointermove', (event) => this.trackPointer(event), { passive: true });
    new ResizeObserver(() => this.resize()).observe(this.canvas);
    new IntersectionObserver(([entry]) => (this.visible = entry.isIntersecting)).observe(this.canvas);
    this.resize();
    requestAnimationFrame((now) => this.loop(now));
  }

  /** Con le animazioni spente, disegna per qualche secondo: serve a mostrare il risultato di un clic. */
  drawFor(seconds: number) {
    this.drawSecondsLeft = Math.max(this.drawSecondsLeft, seconds);
  }

  /** Il primo oggetto di `candidates` sotto il puntatore. */
  pick<T extends Object3D>(candidates: T[]): T | undefined {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    let hit: Object3D | null = this.raycaster.intersectObjects(candidates, true)[0]?.object ?? null;
    while (hit && !candidates.includes(hit as T)) hit = hit.parent;
    return (hit as T) ?? undefined;
  }

  /** Gira un oggetto verso il puntatore, con dolcezza. */
  lookAtPointer(object: Object3D, delta: number, strength = 0.45) {
    if (isCalm) return;
    const { x, y } = this.projected.setFromMatrixPosition(object.matrixWorld).project(this.camera);
    if (!Number.isFinite(x + y) || Math.abs(x) > 9) return;
    const ease = 1 - Math.exp(-delta * 5);
    object.rotation.y += ((this.pointer.x - x) * strength - object.rotation.y) * ease;
    object.rotation.x += ((y - this.pointer.y) * strength * 0.8 - object.rotation.x) * ease;
  }

  private trackPointer({ clientX, clientY }: PointerEvent) {
    const { left, top, width, height } = this.canvas.getBoundingClientRect();
    this.pointer.set(((clientX - left) / width) * 2 - 1, 1 - ((clientY - top) / height) * 2);
  }

  private resize() {
    const width = this.canvas.clientWidth || 1;
    const height = this.canvas.clientHeight || 1;
    this.width = width;
    this.height = height;
    this.isSmall = width < SMALL_SCREEN;
    this.renderer.setSize(width, height, false);

    const { offset = [0, 0], smallScreenOffset = offset } = this.options;
    const [x, y] = this.isSmall ? smallScreenOffset : offset;
    this.camera.aspect = width / height;
    this.camera.setViewOffset(width, height, -width * x, height * y, width, height);
    this.camera.updateProjectionMatrix();
    this.onResize();
    this.draw(0);
  }

  private loop(now: number) {
    requestAnimationFrame((next) => this.loop(next));
    const delta = Math.min(MAX_FRAME_SECONDS, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    if (!this.visible || document.hidden) return;
    this.adaptResolution(delta);
    if (isCalm && !this.options.alwaysDraw && this.drawSecondsLeft <= 0) return;
    this.drawSecondsLeft = Math.max(0, this.drawSecondsLeft - delta);
    this.draw(delta);
  }

  private draw(delta: number) {
    this.onFrame(clock.value, delta);
    this.renderer.render(this.scene, this.camera);
  }

  /** Sui dispositivi lenti abbassa la risoluzione finché l'animazione torna fluida. */
  private adaptResolution(delta: number) {
    if (delta <= SLOW_FRAME_SECONDS || this.pixelRatio <= 1) {
      this.slowFrames = Math.max(0, this.slowFrames - 1);
      return;
    }
    if (++this.slowFrames <= SLOW_FRAMES_LIMIT) return;
    this.slowFrames = 0;
    this.pixelRatio = Math.max(1, this.pixelRatio - 0.35);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.resize();
  }
}
