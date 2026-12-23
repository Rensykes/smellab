import { isCalm } from '@scripts/motion';

/** Più di così fra due fotogrammi vuol dire che la pagina era ferma: il tempo non deve saltare. */
export const MAX_FRAME_SECONDS = 0.05;

/** Secondi trascorsi, condivisi da tutte le scene e dai materiali. Con le animazioni spente resta a zero. */
export const clock = { value: 0 };

if (!isCalm) {
  let last = performance.now();
  const tick = (now: number) => {
    clock.value += Math.min(MAX_FRAME_SECONDS, Math.max(0, (now - last) / 1000));
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
