import common from './texts/common.json';

export interface NavigationItem {
  label: keyof typeof common.navigation;
  /** Nome della pagina, vuoto per la home. */
  page?: string;
  /** Sezione della pagina a cui saltare. */
  section?: string;
}

/** Le voci del menu, nell'ordine in cui compaiono. */
export const navigation: NavigationItem[] = [
  { label: 'research', section: 'journey' },
  { label: 'nose', section: 'nose' },
  { label: 'game', section: 'game' },
  { label: 'jellyBeans', page: 'jelly-beans' },
  { label: 'papers', section: 'papers' },
  { label: 'npc1', page: 'npc1' },
  { label: 'team', section: 'team' },
  { label: 'tabulaRasa', section: 'tabula-rasa' },
];
