import { find } from './dom';
import { isCalm } from './motion';

const BASELINE_Y = 24;
const ODOR_START_X = 60;
const DEPTH = 148;
const POINTS = 60;

/** Forma semplificata di un elettro-olfattogramma: scende in fretta e risale piano. */
function responsePath(strength: number): string {
  let path = `M0 ${BASELINE_Y}H${ODOR_START_X}`;
  for (let i = 0; i <= POINTS; i++) {
    const time = i / POINTS;
    const signal = (1 - Math.exp(-time * 22)) * Math.exp(-time * 3.6);
    path += `L${ODOR_START_X + time * 260} ${(BASELINE_Y + DEPTH * strength * signal).toFixed(1)}`;
  }
  return path;
}

/** Il grafico della risposta elettrica a un odore, con il naso sano tratteggiato per confronto. */
export function createOdorTrace(svg: SVGSVGElement) {
  const healthy = find<SVGPathElement>('.healthy', svg);
  const current = find<SVGPathElement>('.current', svg);
  healthy.setAttribute('d', responsePath(1));

  return {
    /** `strength` va da 0 a 1, dove 1 è il naso sano. */
    draw(strength: number) {
      current.setAttribute('d', responsePath(strength));
      healthy.style.opacity = strength < 1 ? '1' : '0';
      if (isCalm) return;
      const length = current.getTotalLength();
      const strokeDasharray = `${length} ${length}`;
      current.animate(
        [
          { strokeDasharray, strokeDashoffset: length },
          { strokeDasharray, strokeDashoffset: 0 },
        ],
        { duration: 1500, easing: 'ease-out' },
      );
    },
  };
}
