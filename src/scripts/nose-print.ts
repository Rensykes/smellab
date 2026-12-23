/** Impronta del naso: anelli deformati da quanto si sente ogni odore. La usano sia la pagina sia il browser. */
const RINGS = 11;
const POINTS = 72;
const COLORS = ['#ffd34d', '#ff9dbb', '#a5ecd0', '#9fdcff'];

export interface Ring {
  path: string;
  color: string;
}

/** `levels` ha un valore per odore: 0 non lo sento, 1 lo sento, 2 lo adoro. */
export function nosePrintRings(levels: number[]): Ring[] {
  return Array.from({ length: RINGS }, (_, ring) => ({
    path: ringPath(levels, ring),
    color: COLORS[(ring + levels[ring % levels.length]) % COLORS.length],
  }));
}

function ringPath(levels: number[], ring: number): string {
  const baseRadius = 14 + ring * 12.5;
  const points = Array.from({ length: POINTS + 1 }, (_, index) => {
    const angle = (index / POINTS) * Math.PI * 2;
    // Ogni odore aggiunge un'onda con un numero diverso di petali.
    const wave = levels.reduce(
      (sum, level, scent) =>
        sum + (level - 1) * Math.cos(angle * (scent + 2) + scent * 1.3 + ring * 0.16) * (2.2 + ring * 0.42),
      0,
    );
    const radius = baseRadius + wave * (ring / RINGS + 0.25);
    const x = Math.cos(angle) * radius * (0.72 + 0.22 * Math.sin(angle));
    const y = Math.sin(angle) * radius * 0.98;
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return `M${points.join('L')}Z`;
}
