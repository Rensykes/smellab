/** Animazioni accese o spente. La scelta iniziale la fa lo script in BaseLayout.astro. */
const STORAGE_KEY = 'smellab-motion';

/** Vero quando le animazioni sono spente. */
export const isCalm = document.documentElement.classList.contains('calm');

/** Salva la scelta opposta e ricarica, così ogni scena riparte nel modo giusto. */
export function toggleMotion() {
  try {
    localStorage.setItem(STORAGE_KEY, isCalm ? 'on' : 'off');
  } catch {
    // Senza memoria del browser la scelta non si può salvare.
  }
  location.reload();
}
