/** Un mucchio di jelly bean da spingere con il puntatore. Con il naso tappato diventano grigie. */
import { BEAN_RADIUS, JellyBean } from '@three/characters/jelly-bean';
import { Stage } from '@three/Stage';

const FLAVOR_COLORS = [
  '#ff3f6e',
  '#ff8a1f',
  '#ffd21f',
  '#35c27a',
  '#2fa4ef',
  '#8b4fe0',
  '#ff7ac0',
  '#ffffff',
];
const FOV = 32;
const DISTANCE = 20;
const GRAVITY = 16;
const POINTER_REACH = 1.7;
const POINTER_PUSH = 50;
const COLLISION_PASSES = 3;
/** Passi simulati prima di mostrare la scena, così le caramelle sono già ferme sul fondo. */
const SETTLING_STEPS = 500;

interface Body {
  bean: JellyBean;
  radius: number;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  angle: number;
  spin: number;
}

export interface JellyBeans {
  setFlavor(hasFlavor: boolean): void;
}

export function startJellyBeans(canvas: HTMLCanvasElement): JellyBeans {
  const stage = new Stage(canvas, {
    distance: DISTANCE,
    fov: FOV,
    groundLight: '#ff9dbb',
    backLight: '#ffffff',
    alwaysDraw: true,
  });
  const count = innerWidth < 760 ? 20 : 32;
  const bodies = Array.from({ length: count }, (_, index) => createBody(index));
  bodies.forEach(({ bean }, index) => {
    bean.position.z = ((index % 3) - 1) * 0.35;
    stage.scene.add(bean);
  });

  let halfWidth = 8;
  let halfHeight = 6;
  let sizeFactor = 1;
  let hasFlavor = true;
  let pointerMoved = false;
  let settled = false;
  addEventListener('pointermove', () => (pointerMoved = true), { once: true });

  const radiusOf = (body: Body) => body.radius * sizeFactor;

  function pushAwayFromPointer(body: Body, delta: number) {
    if (!pointerMoved) return;
    const dx = body.x - stage.pointer.x * halfWidth;
    const dy = body.y - stage.pointer.y * halfHeight;
    const distance = Math.hypot(dx, dy);
    if (distance >= POINTER_REACH || distance < 0.01) return;
    body.speedX += (dx / distance) * POINTER_PUSH * delta;
    body.speedY += (dy / distance) * POINTER_PUSH * delta;
  }

  function move(body: Body, delta: number) {
    const radius = radiusOf(body);
    body.speedY -= GRAVITY * delta;
    pushAwayFromPointer(body, delta);
    body.x += body.speedX * delta;
    body.y += body.speedY * delta;
    body.angle += body.spin * delta;

    const floor = -halfHeight + radius;
    if (body.y < floor) {
      body.y = floor;
      body.speedY *= -0.3;
      body.speedX *= 0.94;
      body.spin = (-body.speedX / radius) * 0.6;
    }
    const wall = halfWidth - radius;
    if (Math.abs(body.x) > wall) {
      body.x = Math.sign(body.x) * wall;
      body.speedX *= -0.4;
    }
    body.speedX *= 0.996;
    body.spin *= 0.97;
  }

  /** Separa due caramelle sovrapposte e, al primo passaggio, le fa rimbalzare. */
  function collide(a: Body, b: Body, bounce: boolean) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distance = Math.hypot(dx, dy);
    const overlap = radiusOf(a) + radiusOf(b) - distance;
    if (overlap <= 0 || distance < 0.003) return;
    const normalX = dx / distance;
    const normalY = dy / distance;
    a.x -= (normalX * overlap) / 2;
    a.y -= (normalY * overlap) / 2;
    b.x += (normalX * overlap) / 2;
    b.y += (normalY * overlap) / 2;

    const approach = (b.speedX - a.speedX) * normalX + (b.speedY - a.speedY) * normalY;
    if (!bounce || approach >= 0) return;
    const impulse = approach * 0.6;
    a.speedX += normalX * impulse;
    a.speedY += normalY * impulse;
    b.speedX -= normalX * impulse;
    b.speedY -= normalY * impulse;
  }

  function step(delta: number) {
    for (const body of bodies) move(body, delta);
    for (let pass = 0; pass < COLLISION_PASSES; pass++) {
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) collide(bodies[i], bodies[j], pass === 0);
      }
    }
  }

  stage.onResize = () => {
    halfHeight = Math.tan(((FOV / 2) * Math.PI) / 180) * DISTANCE;
    halfWidth = (halfHeight * stage.width) / stage.height;
    sizeFactor = stage.isSmall ? 0.62 : 1;
  };
  stage.onFrame = (time, delta) => {
    if (!settled) for (let i = 0; i < SETTLING_STEPS; i++) step(0.016);
    settled = true;
    step(delta);
    for (const body of bodies) {
      body.bean.position.x = body.x;
      body.bean.position.y = body.y;
      body.bean.rotation.z = body.angle;
      body.bean.scale.setScalar(radiusOf(body) / BEAN_RADIUS);
      body.bean.update(time, delta, hasFlavor);
    }
  };
  stage.start();

  return {
    setFlavor(next) {
      const cameBack = next && !hasFlavor;
      hasFlavor = next;
      // Quando il sapore torna le caramelle saltano di gioia.
      if (cameBack) for (const body of bodies) jump(body);
    },
  };
}

function createBody(index: number): Body {
  return {
    bean: new JellyBean(FLAVOR_COLORS[index % FLAVOR_COLORS.length], index % 3 === 0),
    radius: 0.72 + (index % 4) * 0.05,
    x: (Math.random() - 0.5) * 12,
    y: 5 + index * 0.7,
    speedX: 0,
    speedY: 0,
    angle: Math.random() * 6,
    spin: 0,
  };
}

function jump(body: Body) {
  body.speedY += 5 + Math.random() * 7;
  body.speedX += (Math.random() - 0.5) * 7;
  body.spin += (Math.random() - 0.5) * 8;
}
