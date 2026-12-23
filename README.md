# Smellab

Sito del laboratorio Smellab: come neuroni, cellule di sostegno e astrociti trasformano gli odori in segnali. In italiano e in inglese, con scene 3D in [Three.js](https://threejs.org) e pagine generate da [Astro](https://astro.build).

## Lavorarci

Serve Node 24.

```bash
npm install
npm run dev      # http://localhost:4321, si aggiorna mentre scrivi
npm run format   # sistema l'impaginazione del codice
npm run check    # tipi e formato
npm run build && npm run check:links   # genera il sito in dist/ e controlla i link
```

## Le pagine

| Pagina      | Indirizzo       | Che cosa contiene                                         |
| ----------- | --------------- | --------------------------------------------------------- |
| Home        | `/`             | Apertura, viaggio dell'odore, assaggio delle altre pagine |
| Ricerca     | `/research/`    | Temi del laboratorio e una pagina per articolo            |
| Esperimenti | `/experiments/` | Dentro il naso, biscotto nascosto, jelly bean             |
| Gruppo      | `/team/`        | Persone e come unirsi                                     |
| Tabula Rasa | `/tabula-rasa/` | Eventi per il pubblico                                    |
| NPC1        | `/npc1/`        | Approfondimento per pazienti e famiglie                   |

In italiano gli indirizzi sono gli stessi, con `/it/` davanti.

## Cambiare i contenuti

Tutto ciò che si legge sul sito sta in `src/content/`, separato dal codice.

| Che cosa                | Dove                                                          |
| ----------------------- | ------------------------------------------------------------- |
| Testi di una sezione    | `texts/<sezione>.json`, con `en` e `it` uno accanto all'altro |
| Persone, eventi, misure | `data/`                                                       |
| Voci del menu           | `navigation.ts`                                               |
| Link esterni ed email   | `links.ts`                                                    |
| Pagine di solo testo    | `pages/en/` e `pages/it/`                                     |

### Aggiungere una pagina di testo

Crea lo stesso file nelle due lingue, per esempio `pages/en/smell-tests.mdx` e `pages/it/smell-tests.mdx`, copiando l'inizio di `npc1.mdx`. La pagina compare da sola a `/smell-tests/` e `/it/smell-tests/`. Con `section: research` sta sotto la voce Ricerca del menu. Per darle una voce sua aggiungila in `navigation.ts`, con il nome in `texts/common.json`.

Con `draft: true` la pagina mostra la scritta "Bozza" e chiede ai motori di ricerca di non indicizzarla. **La pagina NPC1 è ancora in bozza**: togli la riga quando il gruppo ha riletto i testi.

### Aggiungere un articolo

1. Aggiungi l'articolo a `papers.ts` e i suoi testi, con lo stesso `id`, a `texts/papers.json`.
2. Crea `src/pages/[...lang]/research/<nome>.astro` con `PaperLayout`: titolo e tre risposte arrivano da soli, tu metti le figure. L'esempio più breve è `rare-disease.astro`.

La scheda compare da sola nella home e nella pagina Ricerca.

### Aggiungere un esperimento

1. Crea la pagina in `src/pages/[...lang]/experiments/`, prendendo come esempio `hidden-cookie.astro`.
2. Aggiungi la sua scheda a `texts/experiments.json` e il disegno a `ExperimentDrawing.astro`.

### Aggiungere un'altra pagina

Crea `src/pages/[...lang]/<nome>.astro` prendendo come esempio `team.astro`: una pagina è un elenco di sezioni, ognuna un componente.

## Com'è organizzato il codice

```
src/
  pages/        una pagina per file; [...lang] la crea in tutte le lingue
  layouts/      struttura comune, pagine di solo testo e pagine degli articoli
  components/   sezioni delle pagine, una cartella per argomento, più i pezzi comuni in ui/
  content/      testi e dati
  scenes/       le scene 3D, una per sezione: decidono che cosa succede
  three/        i mattoni delle scene: palco, materiali, geometrie e un file per personaggio
  scripts/      codice del browser senza 3D
  i18n/         lingue, traduzioni e indirizzi
```

Tre regole tengono in piedi il resto:

- **I testi stanno nella pagina, non nel 3D.** Senza WebGL si perdono le scene e il gioco, non le informazioni.
- **Le scene si caricano solo quando servono**, con `mountScene`. Una pagina senza 3D non scarica Three.js.
- **Le animazioni si possono spegnere**, dal pulsante in fondo alla pagina o dalle impostazioni del dispositivo. Il codice lo sa da `isCalm`.

Per i link interni usa sempre `pageUrl()`: aggiunge lingua e sottocartella giuste.

## Pubblicazione

Ogni push su `main` controlla il codice, genera il sito e lo pubblica su GitHub Pages (`.github/workflows/deploy.yml`). Le pull request vengono solo controllate.

Il sito è su <https://smellab.bytebakehouseinc.xyz>. Per cambiare dominio:

1. Dal gestore del dominio crea un record `CNAME` dal sottodominio a `rensykes.github.io`. Su Cloudflare lascialo in modalità "DNS only", almeno finché GitHub non ha creato il certificato.
2. Scrivi il dominio in **Settings → Pages → Custom domain**. Fallo dopo il punto 1: da quel momento l'indirizzo `github.io` rimanda al dominio.
3. Quando il certificato è pronto attiva **Enforce HTTPS**.
4. Rilancia il workflow da **Actions → Controlla e pubblica → Run workflow**: gli indirizzi si adattano da soli.

## Fonti e licenze

- Lobraico et al., _Glia_ 2025, [10.1002/glia.70024](https://doi.org/10.1002/glia.70024). La foto del tessuto è la Figura 1 dell'articolo, licenza [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), ridimensionata.
- Fioriello et al., _iScience_ 2026, [10.1016/j.isci.2026.116945](https://doi.org/10.1016/j.isci.2026.116945).
- Mainland et al., _Nature Neuroscience_ 2014, [10.1038/nn.3598](https://doi.org/10.1038/nn.3598).
- Three.js (MIT), Fraunces e Nunito (SIL OFL 1.1): testi in `public/licenses/`.
