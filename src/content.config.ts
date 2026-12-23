import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';

/** Pagine di solo testo: un file per lingua, `pages/<lingua>/<nome>.mdx`, diventa una pagina del sito. */
const pages = defineCollection({
  loader: glob({ base: './src/content/pages', pattern: '{en,it}/*.mdx' }),
  schema: z.object({
    title: z.string(),
    pageTitle: z.string(),
    description: z.string(),
    lead: z.string(),
    /** Voce del menu sotto cui sta la pagina. */
    section: z.enum(['research']).optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { pages };
