# Componenti e risorse di terze parti

PsykeVerse usa i seguenti progetti. Le licenze originali dei pacchetti distribuiti e dei rispettivi repository restano applicabili; questo elenco non le sostituisce.

| Progetto | Uso | Licenza / riferimento |
| --- | --- | --- |
| [Angular](https://github.com/angular/angular) e [Angular CLI](https://github.com/angular/angular-cli) | Framework, routing e build | MIT |
| [RxJS](https://github.com/ReactiveX/rxjs) | Eventi di navigazione e flussi reattivi | Apache-2.0 |
| [Tabler Icons](https://tabler.io/icons) · [`@tabler/icons-webfont`](https://github.com/tabler/tabler-icons/tree/main/packages/icons-webfont) | Icone outline in menu, card e controlli Random/Lista | [MIT](https://github.com/tabler/tabler-icons/blob/main/LICENSE) |
| [KaTeX](https://katex.org/) | Rendering LaTeX delle Leggi culinarie, con CSS e font locali | MIT |
| [Marked](https://github.com/markedjs/marked) | Generazione HTML dagli articoli Markdown durante la build e rendering runtime dei testi NHexCafe | MIT |
| [Highlight.js](https://github.com/highlightjs/highlight.js) | Evidenziazione dei blocchi Markdown per linguaggio, solo durante la build | BSD-3-Clause |
| [yaml](https://github.com/eemeli/yaml) | Parsing e validazione del front matter degli articoli, solo build | ISC |
| [TypeScript](https://github.com/microsoft/TypeScript) | Compilazione e controllo tipi | Apache-2.0 |
| [tslib](https://github.com/microsoft/tslib) | Helper runtime TypeScript | 0BSD |
| [Wrangler](https://github.com/cloudflare/workers-sdk) | Pubblicazione su Cloudflare Pages tramite GitHub Actions, solo CI | MIT OR Apache-2.0 |
| [actions/checkout](https://github.com/actions/checkout), [actions/setup-node](https://github.com/actions/setup-node) | Checkout e ambiente Node per la workflow CI | MIT |
| [Playwright](https://github.com/microsoft/playwright) | Test browser desktop/mobile | Apache-2.0 |
| [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped) | Definizioni TypeScript per Node.js | MIT |
| [Nord](https://www.nordtheme.com/) | Palette di riferimento Polar Night e Snow Storm, adattate all’interfaccia | [Progetto originale](https://github.com/nordtheme/nord) |
| [Solarized](https://ethanschoonover.com/solarized/) | Palette light predefinita, adattata all’interfaccia | [Progetto originale](https://github.com/altercation/solarized) |
| [Dracula](https://draculatheme.com/spec) | Palette scura alternativa, adattata all’interfaccia | [Progetto originale](https://github.com/dracula/dracula-theme) |

## Icone Tabler

Il pacchetto npm `@tabler/icons-webfont` è una dipendenza del progetto. Il CSS viene importato in `src/styles.css`; Angular include gli asset del font nella build. Non viene usato un CDN per caricare le icone a runtime. Le icone decorative hanno `aria-hidden="true"` e sono accompagnate da testo.

| Destinazione | Classe |
| --- | --- |
| `dashboard` | `ti ti-dashboard` |
| `tech` | `ti ti-pill` |
| `others` | `ti ti-cloud-question` |
| `battute` | `ti ti-mood-xd` |
| `proverbi` | `ti ti-server-2` |
| `food` | `ti ti-apple` |
| `github` | `ti ti-mist` |
| `blog` | `ti ti-sketching` |
| `portfolio` | `ti ti-file-cv` |
| `hobby`, Gaming | `ti ti-device-gamepad` |
| Anime | `ti ti-torii` |
| Serie TV | `ti ti-movie` |
| Cocktail&Friends | `ti ti-glass-cocktail` |
| Coding | `ti ti-code` |
| Steam Deck / Nintendo Switch / PC | `ti ti-brand-steam`, `ti ti-device-nintendo`, `ti ti-device-desktop` |
| Apertura categoria hobby | `ti ti-arrow-right` |
| `linuxhub` | `ti ti-brand-qq` |
| Collegamento progetti GitHub | `ti ti-brand-github` |
| Espansione card progetto | `ti ti-chevron-down` |
| Ricerca raccolte/progetti | `ti ti-search` |
| Modalità Random | `ti ti-arrows-shuffle` |
| Modalità Lista | `ti ti-list` |
| Apertura modalità lettura | `ti ti-book` |
| Ritorno indietro nella modalità lettura | `ti ti-arrow-left` |
| Riduzione/aumento testo nella modalità lettura | `ti ti-minus`, `ti ti-plus` |
| Pagina precedente/successiva nella modalità lettura | `ti ti-chevron-left`, `ti ti-chevron-right` |
| Menu Concentrazione Avanzata nella modalità lettura | `ti ti-menu-2` |
| Tempo di lettura | `ti ti-coffee` |
| Chiusura dell’avviso privacy | `ti ti-x` |
| Bozze, cestino e programmati nell’editor locale | `ti ti-pencil`, `ti ti-trash`, `ti ti-clock` |

## Contenuti e siti collegati

I JSON delle raccolte provengono dai repository [NHexCafe](https://github.com/PsykeDady/NHexCafe) e [Battute.json](https://github.com/PsykeDady/Battute.json), letti a runtime da GitHub Raw. Le relative licenze e attribuzioni restano quelle dei repository originali. GitHub, [Psykefolio](https://psykefolio.surge.sh) e [LinuxHub](https://linuxhub.it) sono destinazioni esterne; i loro contenuti non sono incorporati nel progetto.

L’interfaccia IT/EN usa due cataloghi JSON (`it_IT`, `en_GB`) caricati via fetch e un servizio Angular locale, senza ulteriori dipendenze di traduzione.

Gli heading del blog sono ispirati alla struttura del tema Typora `purple.css` usato in locale dall’autore. CSS riscritto per PsykeVerse: nessuna distribuzione del tema originale, dei suoi font o della sua palette.
