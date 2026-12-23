/** Le schede del gioco: istruzioni, risultato di ogni prova e confronto finale dei tempi. */
import type cookieGame from '@content/texts/cookie-game.json';
import type { Localized } from '@i18n';

export type GameTexts = Localized<typeof cookieGame>;

export interface Card {
  title: string;
  paragraphs: string[];
  /** Tempo di ogni prova, `null` se il biscotto non è stato trovato. Solo nella scheda finale. */
  times?: (number | null)[];
  button: string;
  onContinue: () => void;
}

export function createCards(container: HTMLElement, texts: GameTexts, timeLimit: number) {
  const formatSeconds = (seconds: number) =>
    seconds.toLocaleString(document.documentElement.lang, { maximumFractionDigits: 1 });

  function timesList(times: (number | null)[]) {
    const longest = Math.max(1, ...times.map((time) => time ?? timeLimit));
    const list = document.createElement('dl');
    times.forEach((time, index) => {
      const row = document.createElement('div');
      row.style.setProperty('--percent', `${((time ?? timeLimit) / longest) * 100}%`);
      row.append(
        element('dt', texts.rounds[index].label),
        element('dd', time === null ? texts.notFound : `${formatSeconds(time)} ${texts.seconds}`),
      );
      list.append(row);
    });
    return [element('h4', texts.yourTimes), list];
  }

  return {
    formatSeconds,
    show({ title, paragraphs, times, button: label, onContinue }: Card, takeFocus: boolean) {
      const button = element('button', label);
      button.addEventListener('click', onContinue);
      const [first, ...others] = paragraphs.map((text) => element('p', text));
      container.replaceChildren(
        element('h3', title),
        first,
        ...(times ? timesList(times) : []),
        ...others,
        button,
      );
      container.hidden = false;
      if (takeFocus) button.focus({ preventScroll: true });
    },
    hide() {
      container.hidden = true;
    },
  };
}

function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  text: string,
): HTMLElementTagNameMap[Tag] {
  return Object.assign(document.createElement(tag), { textContent: text });
}
