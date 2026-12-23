import { links } from './links';

/** Gli articoli raccontati sul sito. I testi stanno in texts/papers.json, sotto lo stesso `id`. */
export const papers = [
  {
    id: 'aqp4',
    page: 'research/water-channels',
    citation: 'Lobraico et al., Glia 2025',
    href: links.papers.aqp4,
    color: '#ffd9a8',
  },
  {
    id: 'npc1',
    page: 'research/rare-disease',
    citation: 'Fioriello et al., iScience 2026',
    href: links.papers.npc1,
    color: '#e0d0ff',
  },
] as const;

export type PaperId = (typeof papers)[number]['id'];
