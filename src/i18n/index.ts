/** Lingue, traduzioni e indirizzi delle pagine. */
export const LANGUAGES = ['en', 'it'] as const;
export type Lang = (typeof LANGUAGES)[number];
export const DEFAULT_LANG: Lang = 'en';
export const LANGUAGE_NAMES: Record<Lang, string> = { en: 'English', it: 'Italiano' };

/** Lo stesso oggetto, con ogni coppia `{ en, it }` ridotta a una sola lingua. */
export type Localized<T> = T extends { en: infer Text; it: unknown }
  ? Text
  : T extends readonly (infer Item)[]
    ? Localized<Item>[]
    : T extends object
      ? { [Key in keyof T]: Localized<T[Key]> }
      : T;

export function localize<T>(content: T, lang: Lang): Localized<T> {
  return pickLanguage(content, lang) as Localized<T>;
}

function pickLanguage(value: unknown, lang: Lang): unknown {
  if (Array.isArray(value)) return value.map((item) => pickLanguage(item, lang));
  if (value === null || typeof value !== 'object') return value;
  if ('en' in value && 'it' in value) return value[lang];
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, pickLanguage(item, lang)]));
}

/** Per `getStaticPaths`: l'inglese sta alla radice, le altre lingue nella loro cartella. */
export function languagePaths() {
  return LANGUAGES.map((lang) => ({ params: { lang: langFolder(lang) }, props: { lang } }));
}

export function langFolder(lang: Lang): string | undefined {
  return lang === DEFAULT_LANG ? undefined : lang;
}

export function otherLanguage(lang: Lang): Lang {
  return lang === 'en' ? 'it' : 'en';
}

/** Indirizzo di una pagina. `page` è il suo nome senza lingua: '' per la home, 'npc1', 'jelly-beans'. */
export function pageUrl(lang: Lang, page = '', section = ''): string {
  const path = [langFolder(lang), page].filter(Boolean).join('/');
  return publicUrl(path && `${path}/`) + (section && `#${section}`);
}

/** Indirizzo di un file della cartella `public`. */
export function publicUrl(path: string): string {
  return `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path}`;
}

export function formatNumber(value: number, lang: Lang): string {
  return value.toLocaleString(lang === 'it' ? 'it-IT' : 'en-US', {
    useGrouping: 'always',
  } as Intl.NumberFormatOptions);
}
