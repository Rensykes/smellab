import mdx from '@astrojs/mdx';
import { defineConfig } from 'astro/config';

// Indirizzo e sottocartella arrivano dal workflow di deploy, che li chiede a GitHub Pages:
// così lo stesso codice funziona su utente.github.io/smellab e su un dominio proprio.
const base = process.env.SITE_BASE || '/';
const pageAt = (path) => base.replace(/\/$/, '') + path;

export default defineConfig({
  site: process.env.SITE_ORIGIN || 'http://localhost:4321',
  base,
  trailingSlash: 'always',
  // Conserva gli spazi fra testo e link quando nel sorgente stanno su righe diverse.
  compressHTML: true,
  i18n: { locales: ['en', 'it'], defaultLocale: 'en' },
  // Indirizzi cambiati: chi ha salvato il vecchio link arriva alla pagina giusta.
  redirects: {
    '/jelly-beans/': pageAt('/experiments/jelly-beans/'),
    '/it/jelly-beans/': pageAt('/it/experiments/jelly-beans/'),
  },
  integrations: [mdx()],
});
