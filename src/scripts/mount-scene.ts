/** Quanto prima di arrivare sullo schermo una scena comincia a caricarsi. */
const PRELOAD_DISTANCE = '700px';

/**
 * Avvia una scena 3D quando il suo canvas sta per comparire. `start` importa la scena, così Three.js si scarica
 * solo se serve. Se il 3D non funziona segna l'elemento [data-scene] più vicino, e il CSS mostra l'alternativa.
 */
export function mountScene(canvas: HTMLCanvasElement, start: (canvas: HTMLCanvasElement) => Promise<void>) {
  const observer = new IntersectionObserver(
    async (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      try {
        await start(canvas);
      } catch (error) {
        console.warn('Scena 3D non disponibile:', error);
        canvas.closest<HTMLElement>('[data-scene]')!.dataset.scene = 'failed';
      }
    },
    { rootMargin: PRELOAD_DISTANCE },
  );
  observer.observe(canvas);
}
