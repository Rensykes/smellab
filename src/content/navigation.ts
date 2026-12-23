import common from './texts/common.json';

export interface NavigationItem {
  label: keyof typeof common.navigation;
  /** Nome della pagina, cioè il suo indirizzo senza lingua. */
  page: string;
}

/** Le voci del menu, nell'ordine in cui compaiono. */
export const navigation: NavigationItem[] = [
  { label: 'research', page: 'research' },
  { label: 'experiments', page: 'experiments' },
  { label: 'team', page: 'team' },
  { label: 'tabulaRasa', page: 'tabula-rasa' },
];
