/** Trova un elemento che deve esserci: se manca, l'errore dice quale. */
export function find<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Elemento non trovato: ${selector}`);
  return element;
}

export function findAll<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T[] {
  return [...root.querySelectorAll<T>(selector)];
}

/** Segna come premuto un solo pulsante del gruppo. */
export function pressOnly(buttons: HTMLElement[], pressed: HTMLElement) {
  for (const button of buttons) button.setAttribute('aria-pressed', String(button === pressed));
}
