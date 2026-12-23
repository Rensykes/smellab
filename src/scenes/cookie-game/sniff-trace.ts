const SNIFF_SECONDS = 0.55;
const POINTS = 220;
const LINE_COLOR = '#4a2796';

/** Il segnale del naso mentre si gioca: un'onda per ogni annusata, più profonda vicino al biscotto. */
export function createSniffTrace(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')!;
  let signal: number[] = [];
  let elapsed = 0;

  return {
    reset() {
      signal = [];
    },
    /** `strength` va da 0, nessun odore, a 1. */
    update(delta: number, strength: number) {
      elapsed += delta;
      const phase = (elapsed % SNIFF_SECONDS) / SNIFF_SECONDS;
      signal.push(strength * (1 - Math.exp(-phase * 16)) * Math.exp(-phase * 4.2) * 1.45);
      if (signal.length > POINTS) signal.shift();

      context.clearRect(0, 0, canvas.width, canvas.height);
      context.lineWidth = 5;
      context.lineJoin = 'round';
      context.strokeStyle = LINE_COLOR;
      context.beginPath();
      signal.forEach((value, index) => context.lineTo(index * 2, 10 + value * 92));
      context.stroke();
    },
  };
}
