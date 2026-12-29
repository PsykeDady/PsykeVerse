# PsykeVerse

Il piccolo universo digitale di **PsykeDady**: progetti personali, pillole tech, curiosità, battute e pensieri sparsi. Sito statico in Angular, con interfaccia italiana e inglese, responsive per mobile e desktop.

> [!NOTE]
> **Questo sito è 90% Vibecoded e 100% PsykeDady** Idee e direzione sono umane; gran parte del codice nasce con il supporto di strumenti AI.

## Avvio

Serve Node.js compatibile con Angular 21; la versione del progetto è **22.23.2** (`.nvmrc`). Node 14 non è supportato.

```sh
nvm use
npm install
npm start
```

Apri `http://localhost:4200`. Se è già presente `package-lock.json`, usa `npm ci` per un’installazione riproducibile.

```sh
npm test            # verifica JSON remoti, modalità e traduzioni
npm run check       # controlla contenuti, configurazione e temi
npm run build       # genera blog + build Angular di produzione
npm run test:e2e    # test browser (richiede Chromium Playwright)
```

Per installare il browser di test: `npx playwright install chromium`. Se già disponibile, puoi indicare un browser Chromium tramite `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.

## Le sezioni

| Codice sezione | Contenuto |
| --- | --- |
| `tech` | `NHexCafe/techPills.json` → `techPills` |
| `others` | `NHexCafe/otherPills.json` → `facts` |
| `battute` | `Battute.json/battute.json` → `jokes` |
| `proverbi` | `Battute.json/battute.json` → `itProverbs` |
| `food` | `Battute.json/funnyLaws.json` → `foodLaws` |
| `github` | I dodici progetti GitHub configurati |
| `blog` | Blog integrato, con il primo articolo Hello world |
| `hobby` | Gaming, Anime, Serie TV, Cocktail&Friends e Coding (`/hobby`) |
| `portfolio` | <https://psykefolio.surge.sh> |
| `linuxhub` | <https://linuxhub.it> |

La home presenta tutte le card. Il pulsante **Esplora** compare solo nelle sezioni e apre il menu laterale “Esplora il Psyke Verse”, con i controlli del tema. Nella home il menu è assente: le card gestiscono la navigazione e un controllo **Tema** dedicato mantiene accessibili le palette.

Per pillole, others, battute, proverbi, leggi culinarie, I miei progetti e il blog, il click sulla card apre direttamente la **Lista**; resta un solo pulsante **Random** per un contenuto alla volta, senza ripetizioni immediate quando ci sono alternative. Le liste delle raccolte offrono ricerca, tag e paginazione; quella dei progetti cerca per nome e descrizione. Entrando dal menu o da un URL senza modalità, scegli prima di caricare la raccolta. I link conservano la modalità: `/raccolte/tech?mode=random` oppure `?mode=list`. Le liste di blog e progetti hanno una pagina propria: `/blog/list` e `/github/list`. Nelle pagine interne non compare il selettore Random/Lista in alto. I collegamenti esterni aprono una nuova scheda.

## Testi e traduzioni: due JSON a runtime

Modifica soltanto i valori nei cataloghi della lingua interessata:

- **`public/i18n/it_IT.json`** — italiano.
- **`public/i18n/en_GB.json`** — inglese britannico. Il codice standard usa **GB**, non UK; HTML e formati data usano `it-IT` e `en-GB`.

Per esempio, la chiave `section.blog.title` vale `"Cosa ne penso"` nel primo JSON e `"What I think"` nel secondo. La stessa chiave alimenta card, menu, intestazione della pagina, breadcrumb e titolo della scheda. Non serve modificare i componenti o `sections.ts`: quest’ultimo conserva solo codici, icone, percorsi e impostazioni. Nomi e URL delle sezioni sono indipendenti.

L’app esegue **fetch di entrambi i JSON prima del bootstrap Angular**, li valida e li conserva in memoria. I testi non sono importati nel bundle JavaScript. Il pulsante **EN / IT** cambia lingua immediatamente usando i cataloghi caricati, senza perdere tema, filtri o modalità e senza ripetere le fetch. La scelta resta in `localStorage` (`psykeverse-language`) con locale `it_IT` oppure `en_GB`; le precedenti preferenze `it`/`en` vengono riconosciute automaticamente. Alla prima visita si segue il browser (inglese per `en-*`, italiano come fallback).

Sono localizzati controlli, errori, etichette accessibili, conteggi, temi, date, metadati e attributo HTML `lang`. Usa segnaposto come `{count}` o `{tag}`, uguali nelle due lingue, e valori stringa non vuoti. Non inserire HTML nelle traduzioni. Il loader verifica chiavi e segnaposto; se un file manca, contiene JSON non valido o ha chiavi incompatibili, l’app mostra un errore bilingue e il pulsante **Ricarica**, senza avviarsi con etichette incomplete. Le richieste hanno timeout di 10 secondi.

I codici TypeScript sono generati automaticamente da `it_IT.json` in `src/app/i18n/translation-keys.ts` durante start/build: non modificarli manualmente. Se aggiungi/rinomini una chiave, aggiornala nei due JSON e rigenera con `node --experimental-strip-types scripts/build-content.mjs`; il compilatore rileva riferimenti UI non aggiornati.

Per modificare soltanto i valori durante lo sviluppo, ricarica la pagina per rileggere i JSON. Anche dopo il deploy i file possono essere aggiornati senza ricompilare JavaScript, rispettando le chiavi usate dalla build e la cache dell’hosting. Metadati statici e messaggi prima del bootstrap/senza JavaScript vengono invece generati dagli stessi JSON tramite `src/index.template.html` durante start/build: per aggiornare anche questi rigenera e pubblica l’output.

I testi dei JSON GitHub, i tag e gli articoli Markdown/HTML sono contenuti originali, indipendenti dalla lingua dell’interfaccia: non vengono tradotti automaticamente. I tuoi testi italiani personalizzati sono conservati in `it_IT.json`.

## JSON da GitHub: fetch a runtime

**Nessun JSON di NHexCafe o Battute.json viene importato, copiato o incluso nella build.** L’app esegue `fetch` direttamente su `raw.githubusercontent.com` quando apri una raccolta. Gli URL e le chiavi si configurano in `src/app/data/sources.ts`:

```text
https://raw.githubusercontent.com/PsykeDady/NHexCafe/refs/heads/main/techPills.json
https://raw.githubusercontent.com/PsykeDady/NHexCafe/refs/heads/main/otherPills.json
https://raw.githubusercontent.com/PsykeDady/Battute.json/refs/heads/main/battute.json
https://raw.githubusercontent.com/PsykeDady/Battute.json/refs/heads/main/funnyLaws.json
```

Lettura senza token o backend, con timeout di 15 secondi, validazione della struttura, cancellazione delle richieste quando cambi pagina, messaggio di errore e pulsante **Riprova**. La fetch parte solo dopo aver scelto Random o Lista per le cinque raccolte predisposte. Le raccolte caricate restano in memoria fino al reload; la cache HTTP di GitHub può influenzare quando un aggiornamento è visibile. Non esiste fallback su copie locali. I dati remoti vengono visualizzati come testo, senza eseguirne HTML o comandi.

I progetti sorgente esterni al workspace rimangono intatti. Licenze e attribuzione dei contenuti restano quelle dei rispettivi repository; il collegamento al JSON originale compare nella raccolta.

## Progetti GitHub: aggiungere solo i nomi

Modifica `public/data/projects.json`:

```json
{
  "baseUrl": "https://github.com/PsykeDady",
  "names": ["NHexCafe", "Battute.json", "TLOM"]
}
```

Aggiungi un nome all’array: il sito costruisce il collegamento dalla base comune. Non servono URL individuali, API GitHub o token. La configurazione iniziale include tutti i dodici nomi richiesti. L’elenco non dipende dalla disponibilità dell’API GitHub e non inventa stelle o stato dei repository.

Anche **I miei progetti** offre Random e Lista: nella home il click sulla card apre la lista e il pulsante Random mostra un progetto casuale; dal menu o da `/github` scegli prima di caricare l’elenco. Gli URL sono `/github?mode=random` e `/github/list`; il vecchio `/github?mode=list` porta alla lista. Random mostra un solo progetto e il pulsante “Un altro progetto”, senza ripetizioni immediate; Lista cerca per nome e descrizione. Cambiare modalità riusa l’elenco caricato.

Le descrizioni si aprono **al click su tutta la card**; aprirne una chiude le altre. Lo stesso controllo funziona con Invio/Spazio da tastiera e comunica lo stato espanso. Il collegamento GitHub resta indipendente, separato da una linea e accompagnato dall’icona GitHub. I testi sono centralizzati nei due cataloghi `public/i18n/{it_IT,en_GB}.json`, con chiavi `projects.description.NomeRepository`. Per aggiungere un progetto basta ancora il nome nell’array: senza descrizione specifica compare il testo `projects.descriptionFallback`.

Le dodici descrizioni iniziali derivano dai README locali indicati dall’utente. Per BaradWatchU Client e Server sono riportate esclusivamente le rispettive frasi in stile Signore degli Anelli, nelle versioni IT/EN dei loro README.

## Scrivere nel blog

Anche il blog offre **Random/Lista**: click sulla card home → `/blog/list` (nella lingua scelta; `/blog/list/it` e `/blog/list/en` la fissano; il vecchio `/blog?mode=list` porta alla lista); pulsante Random → `/blog?mode=random`. Dal menu o da `/blog` senza modalità compare la scelta prima della fetch. Random mostra un articolo pubblicato per intero, con “Un altro articolo” senza ripetizioni immediate e un link permanente `/blog/:slug`. Con un solo articolo il pulsante successivo è disabilitato; senza articoli compare lo stato vuoto. Lista resta ordinata dal più recente; gli articoli usciti da meno di 72 ore mostrano il badge **Nuovo** e l’ultimo articolo visibile nella lingua selezionata mostra **Ultima uscita** (in inglese **New** / **Last**), con sfondo tinto dal colore del badge e testo ad alto contrasto (chiaro nei temi scuri, scuro in quelli chiari), impilati verticalmente nell’angolo in basso a destra della card, accanto a “Leggi l’articolo”, senza aggiungere righe sopra il contenuto. Gli URL diretti degli articoli continuano a funzionare.

Dalla pagina di un articolo (link permanente o Random) il pulsante con l’icona del libro, accanto al breadcrumb, apre la **Modalità lettura** stile ebook, disponibile solo nel blog: una finestra a tutto schermo con pagine fisse, testo semplice in serif e navigazione precedente/successiva (anche con frecce da tastiera e Pagina su/giù). Si torna all’articolo con il pulsante indietro o con Esc. I controlli in alto permettono di scegliere tra **Tema** (i colori del tema attivo di PsykeVerse) e **Pagine naturali** (modalità senza tema, palette calda simile a un filtro notturno/Redshift per ridurre la luce blu), e di ridurre o aumentare la dimensione del testo. Il pulsante **Temi** accanto a “Torna indietro” apre lo stesso selettore del sito con tutte le palette (chiare e scure), switch scuro/chiaro e tema di sistema; si chiude cliccando fuori, con Esc o ripremendo il pulsante, e cambiare palette aggiorna anche la modalità lettura in Tema. Il menu burger accanto a “Torna indietro” apre la sezione **Concentrazione Avanzata**, che offre tre interruttori indipendenti (si chiude cliccando fuori, con Esc o ripremendo il burger, e mostra un puntino quando almeno uno è attivo): **Lettura con grassetto / Bionic Reading** (in grassetto il primo 20% delle lettere di ogni parola, arrotondato all’intero più vicino con minimo una lettera e punteggiatura esclusa dal conteggio), **Maiuscole Iniziali / Upcase Reading** (prima lettera di ogni parola in maiuscolo, le successive restano invariate) e **Neutralizza formattazione / Neutralize formatting** (disattivato di default; elimina grassetto, corsivo, sottolineature e barrature editoriali, mantenendo struttura dell’articolo e link riconoscibili). La neutralizzazione viene applicata prima di Bionic e Upcase, quindi i loro effetti restano attivi anche sul testo neutralizzato. Le trasformazioni sono solo visive, non modificano il contenuto originale ed escludono codice, codice inline e formule matematiche; cambiando impostazioni o dimensione del testo la posizione di lettura viene mantenuta. Le preferenze restano nel browser (`psykeverse-reader-appearance`, `psykeverse-reader-font`, `psykeverse-reader-bionic`, `psykeverse-reader-upcase`, `psykeverse-reader-neutralize`). Gli stili dedicati sono in `src/reader.css`.

Gli articoli si scrivono in **Markdown con HTML incorporabile**, senza editare JSON. Ogni articolo può avere una cartella propria; anni e sottocartelle servono soltanto a tenere ordinati i sorgenti:

```text
content/blog/
  articles/it_IT/2026/hello-world/index.md
  articles/it_IT/2026/una-nuova-idea/index.md
  articles/en_GB/2026/hello-world-en/index.md
  draft/una-nuova-idea.md
  trash/
```

Scrivi file **`.md`**, anche direttamente in `articles/`. I sorgenti `.html` esistenti restano compatibili, ma passano anch’essi dal motore Markdown. Il primo articolo è [Hello world](content/blog/articles/it_IT/2026/hello-world/index.md); la guida e un modello sono in [content/blog/README.md](content/blog/README.md). Front matter YAML obbligatorio:

```markdown
---
title: Una nuova idea
summary: Un breve invito alla lettura.
date: 2026-12-11T10:30:00+01:00
published: true
---

## Il primo pensiero

Qui puoi scrivere in **Markdown**, con *corsivo*, `codice inline` e tag HTML.
```

`published: false` nasconde l'articolo. `draft/` e `trash/` sono sempre esclusi: per pubblicare sposta il sorgente in `articles/` e imposta `published: true`. Gli articoli con date future vengono inclusi nella build e restano nascosti nell’interfaccia fino all’orario indicato: compaiono anche in una scheda già aperta, senza nuovo deploy. Giorno e ora vengono mostrati in fuso **Europe/Rome**, localizzati IT/EN. Usa sempre il fuso nei metadati (`+01:00` in inverno, `+02:00` in estate, oppure `Z`).

### Editor locale: `/blog/editor`

Con `npm start` la pagina `http://127.0.0.1:4200/blog/editor` ha lo stesso layout della lista del blog, nella lingua scelta e in ordine di data, ma mostra **tutti** gli articoli. Le bozze (`draft/` oppure `published: false`) hanno una matita gialla e l’etichetta **Draft**, quelli in `trash/` un cestino rosso e l’etichetta **Trash**. I programmati (`published: true` con data futura) hanno un orologio blu e l’etichetta **Scheduled**. Ogni articolo si apre con lo stesso aspetto del blog e la pagina si aggiorna al salvataggio. Se i metadati sono incompleti il testo si vede comunque, con l’indicazione di cosa manca.

La pagina **non esiste nel sito pubblicato**: solo la configurazione `development` di `angular.json` aggiunge la route e legge `.blog-editor/`, cartella generata, ignorata da Git ed esterna a `public/`. `npm run build` si interrompe se trova tracce dell’editor nell’output. Lo slug `editor` è riservato.

La programmazione usa l’orologio del dispositivo del lettore, con ricontrollo al ritorno sulla scheda. Lista, Random e link diretti rispettano la data; il link diretto mostra un’attesa fino alla pubblicazione. **Gli asset degli articoli futuri sono già pubblici e recuperabili**: è visibilità nell’interfaccia, non protezione dei contenuti. Per escludere davvero un testo dal deploy usa `published: false` o `draft/`.

La lista e Random seguono la lingua selezionata nell’header: **IT e EN sono cataloghi indipendenti**, senza traduzioni obbligatorie o abbinamenti. Usa `language: it_IT` / `language: en_GB` nel front matter, oppure organizza i sorgenti sotto `articles/it_IT/…` e `articles/en_GB/…`. Un campo esplicito prevale sulla cartella; per compatibilità, i vecchi articoli senza campo/cartella restano italiani. Gli slug sono unici fra entrambe le lingue (ad esempio `hello-world` e `hello-world-en`). Il link diretto resta nella lingua originale dell’articolo. Hello world è disponibile anche nella [versione inglese](content/blog/articles/en_GB/2026/hello-world-en/index.md).

L’illustrazione della card conserva sfondo puntinato e accento del tema. Si personalizza per articolo nel front matter:

```yaml
language: it_IT
coverLabel: "hello,\nworld_"
coverCaption: Un nuovo inizio
```

`coverLabel` accetta righe separate da `\n` in una stringa YAML fra virgolette doppie; le righe successive usano l’accento del tema. `coverCaption` è il piccolo sottotitolo. Se omessi, appare l’iniziale del titolo e nessuna didascalia: non esiste più una scritta fissa uguale per tutti.

Gli articoli sono ordinati dal più recente, considerando anche ora e fuso. Lo slug viene dal nome del file o dalla cartella per `index.md`; puoi impostare `slug: nome-stabile` per mantenerne l'URL quando riorganizzi i file. Gli slug devono essere unici, minuscoli con trattini.

`npm start` e `npm run build` generano gli HTML in `public/blog/content/` e l’indice JSON tecnico automatico in `public/blog/index.json`. **Non modificare questi artefatti**: vengono rigenerati dai sorgenti. **Durante `npm start` i file Markdown vengono osservati e rigenerati automaticamente al salvataggio**, anche in sottocartelle o con salvataggi atomici dell’editor. Il dev server rileva gli asset aggiornati; puoi sempre ricaricare la pagina. Se era già in esecuzione prima di questa modifica, riavvia `npm start` una volta. `npm run content` resta disponibile per rigenerare manualmente. La generazione rimuove anche i precedenti artefatti degli articoli nascosti/spostati in draft/trash. Sul server pubblica l'output aggiornato rimuovendo i vecchi file, altrimenti i precedenti URL potrebbero restare accessibili.

I blocchi fenced con linguaggio (`typescript`, `bash`, `python`, ecc.) sono colorati da [Highlight.js](https://highlightjs.org/) durante la build; nessuna libreria aggiuntiva nel browser. Linguaggi sconosciuti o omessi restano testo semplice. Il corpo passa sempre da Markdown: `**CIAO**` diventa grassetto. HTML è un’estensione facoltativa, poi sanitizzata da Angular, senza script. I tag HTML inline possono accompagnare il Markdown; separa con righe vuote i blocchi HTML e il Markdown circostante. Per immagini usa percorsi di asset pubblici, per esempio `![Descrizione](media/blog/foto.webp)` con il file in `public/media/blog/`.

Gli heading riprendono la struttura del tema Typora locale `purple.css`, senza copiarne palette o font. Tipografia e token del codice in `src/blog.css`; codice inline, grassetto e corsivo usano tre accenti distinti del tema attivo.

## Hobby: configurazione

Modifica **`public/data/hobbies.json`** per ordinare le categorie e i loro contenuti. La pagina principale è `/hobby`; le categorie con `items` aprono `/hobby/{id}`. Senza `items` la scheda è statica (Cocktail&Friends e Coding). Un array `items: []` crea una pagina vuota navigabile.

Ogni categoria ha `id`, `titleKey`, `descriptionKey`, `icon` (nome Tabler senza `ti-`), `accent` (`cyan`, `purple`, `yellow`, `green`, `orange`) e facoltativamente `items`. Titoli/descrizioni delle categorie e testi UI si modificano nei due JSON delle traduzioni; i nomi di giochi, piattaforme e preferiti restano contenuto originale nel JSON hobby.

```json
{
  "id": "zelda-oot",
  "kind": "game",
  "title": "The Legend of Zelda: Ocarina of Time",
  "platforms": ["Nintendo 64"]
}
```

Tipi di scheda interna: `platform` (piattaforma), `game` (gioco, richiede `platforms` non vuoto), `favourite` (preferito, senza piattaforme). Anime e Serie TV usano **pillole compatte non cliccabili**, con soli titoli, senza icone o etichette ripetute. Gaming mantiene **card complete non cliccabili**, con icone, piattaforme dei giochi e distinzione visiva tra piattaforme e giochi. Le icone restano sulle cinque categorie di primo livello e nelle card Gaming; qui `icon` degli elementi è facoltativa e usa l’icona della categoria come fallback. Anime e Serie TV non mostrano icone. L’ordine nel JSON è l’ordine visibile: Gaming inizia con Steam Deck, Nintendo Switch e PC gaming, poi i sette giochi.

I titoli Zelda iniziali riportano le piattaforme originali della [cronologia ufficiale Nintendo](https://www.nintendo.com/us/explore/characters/zelda/history/), senza implicare remake o edizioni HD. “Expedition” è interpretato come [Clair Obscur: Expedition 33 su Steam](https://store.steampowered.com/app/1903340/). Anime contiene quattro preferiti; Serie TV sei, entrambi senza piattaforme.

JSON validato sia a runtime sia da `npm run check`: ID unici e sicuri, chiavi tradotte esistenti, icone Tabler verificate, distinzione dei tipi e piattaforme dei giochi. Per modificare titoli/ordine basta salvare il JSON e ricaricare; nuove chiavi di traduzione richiedono anche rigenerazione/build.

## Temi

Alla prima visita il sito segue `prefers-color-scheme`, anche se cambia mentre è aperto:

- **Dark predefinito:** [Nord · Polar Night](https://www.nordtheme.com/).
- **Light predefinito:** [Solarized](https://ethanschoonover.com/solarized/).

Nei controlli **Tema** della home o nel menu laterale delle sezioni, lo switch passa fra i due default. Subito sotto, il menu a tendina raggruppa le palette:

| Light | Dark |
| --- | --- |
| Solarized | Nord · Polar Night |
| Nord · Snow Storm | [Dracula](https://draculatheme.com/spec) |
| Simple light | Simple dark |
| High contrast | High darkstrast |

La scelta manuale è conservata in `localStorage`; **Usa il tema del sistema** riattiva l’automatismo. Se lo storage non è disponibile, il sito funziona comunque per la sessione corrente. Uno script iniziale applica il tema prima del rendering.

Le palette sono adattamenti UI dei colori originali. Ogni tema è un file CSS indipendente in `public/themes/`, basato su variabili; leggi `public/themes/README.md` per crearne uno. Il layout non contiene colori di palette, salvo il fallback iniziale e le illustrazioni del marchio. Non servono Sass né dipendenze per cambiare i colori.

## Struttura

```text
src/
  main.ts                    bootstrap Angular nel browser
  main.server.ts             bootstrap per il prerendering in build
  index.template.html        shell con codici dei metadati
  index.html                 shell generata durante start/build
  styles.css                 layout responsive, componenti, accessibilità
  app/
    app.component.*          shell, menu dialog, impostazioni tema
    app.config*.ts           provider condivisi e del prerendering
    routes.ts                pagine lazy e fallback 404
    app.routes.server.ts     elenco delle pagine da prerenderizzare
    theme.service.ts         catalogo, auto dark/light, persistenza
    theme-settings.component.ts controlli condivisi home/menu
    i18n/
      translations.ts        solo tipi e tag dei locale
      translation-keys.ts    codici generati, nessun testo
      catalog-loader.ts      fetch e validazione JSON
      translate.ts           traduzione, segnaposto e lingua iniziale
      i18n.service.ts        lingua reattiva, persistenza, title/meta/date
      translate.pipe.ts      pipe Angular t
    data/
      sections.ts            card e navigazione (unica definizione)
      sources.ts             URL GitHub raw e chiavi JSON
      content.service.ts     fetch, timeout, cache memoria
      normalize.ts           adattamento e validazione dei formati remoti
      reading-mode.ts        modalità e selezione casuale
      structured-data.ts     identità autore/sito e JSON-LD Schema.org
    pages/                   home, raccolte, GitHub, blog, 404
    editor/                  /blog/editor, solo con npm start
content/blog/                articles/ ricorsivo, draft/, trash/ e guida editoriale
public/
  i18n/it_IT.json             testi italiani (fonte da modificare)
  i18n/en_GB.json             testi inglesi (fonte da modificare)
  data/projects.json         base GitHub + elenco nomi
  blog/                      output generato (content/ HTML articoli, index.json)
  themes/                    otto temi CSS, indice importazioni, guida
  theme-init.js              applicazione iniziale del tema
scripts/                     generazione e verifica contenuti
e2e/                        test browser con risposte remote simulate
```

`AGENTS.md` impone le regole agli assistenti; `MEMORY.md` conserva il contesto operativo sintetico; `PROMPTS.md` contiene lo storico dei prompt utente.

## Hosting statico

L’output di `npm run build` è **`dist/psykeverse/browser/`**. Pubblica il suo contenuto su Cloudflare Pages. La navigazione usa percorsi reali (`/raccolte/tech`, `/blog/hello-world`): ogni pagina ha il proprio file HTML e per tutti gli altri percorsi Cloudflare Pages risponde con `404.html` e stato 404. I vecchi link con hash (`/#/...`) vengono convertiti lato client nel corrispondente percorso.

### Prerendering

`npm run build` usa Angular SSR (`outputMode: static`) per generare l’HTML completo di ogni route: home, sezioni, categorie Hobby navigabili e tutti gli articoli del blog. Le route parametriche sono ricavate dai dati in `src/app/app.routes.server.ts`, quindi un nuovo articolo ottiene la sua pagina senza configurazione. Il browser riusa quell’HTML (idratazione) e non serve alcun server Node.

Dopo `ng build`, `scripts/prerender.mjs`:

- trasforma `percorso/index.html` in `percorso.html`, così Cloudflare Pages conserva gli URL senza slash finale;
- imposta il canonical di ogni pagina e i metadati degli articoli;
- rinomina la shell vuota in `404.html`;
- interrompe la build se un URL della sitemap non ha la sua pagina.

Le pagine statiche sono in italiano; gli articoli usano la propria lingua. Tema e lingua del visitatore vengono applicati nel browser. `/blog/list`, `/blog/list/it`, `/blog/list/en` e `/github/list` (definite in `src/app/data/list-paths.ts`) contengono già titoli, descrizioni e link, leggibili senza JavaScript. `/blog/list/{lang}` apre il sito in quella lingua; cambiandola l’indirizzo torna `/blog/list`. L’HTML di `/blog/list` è in italiano, quindi ha canonical `/blog/list/it` e resta fuori dalla sitemap. In fondo a ogni lista un link visibile porta agli articoli nell’altra lingua, se ce ne sono, e l’`<head>` dichiara le due versioni con `hreflang`: così le trovano anche i crawler che non leggono la sitemap. Lo slug `list` è riservato. Con `?mode=random`, e con `?mode=list` nelle raccolte GitHub, l’HTML iniziale mostra la scelta della modalità, poi il browser carica i contenuti. Le raccolte GitHub restano lette solo a runtime.

Il prerendering è attivo solo nella build di produzione: `npm start` continua a lavorare interamente nel browser.

Se pubblichi sotto una sottocartella, indica un percorso assoluto come base (e configura il fallback del server anche per quella sottocartella):

```sh
npm run build -- --base-href /sottocartella/
```

Il sito non richiede backend o variabili segrete. La lettura delle raccolte richiede accesso del browser a GitHub Raw; se imposti una CSP, consenti `'self'` per i cataloghi locali e `https://raw.githubusercontent.com` in `connect-src` e lo script locale `theme-init.js`.

### robots.txt e sitemap.xml

`npm start` e `npm run build` generano in `public/` i file `robots.txt` e `sitemap.xml`, poi copiati nell’output. Il dominio pubblico è `SITE_URL` in `src/app/data/structured-data.ts` (`https://psykeverse.pages.dev`): se cambi hosting aggiornalo e rigenera con `npm run content` oppure `npm run build`. La sitemap elenca home, sezioni interne, categorie Hobby navigabili le liste di blog e progetti e tutti gli articoli del blog già usciti, con la data dell’articolo come `lastmod`; `robots.txt` dichiara la sitemap. I collegamenti esterni (portfolio, linuxhub) restano fuori.

> [!NOTE]
> Il sito usa URL a percorso (`/raccolte/tech`, `/blog/hello-world`): la sitemap elenca le pagine senza frammenti `#`, che i motori di ricerca non indicizzano. Ogni URL della sitemap corrisponde a una pagina prerenderizzata.

### Informativa privacy

La pagina `/privacy` è collegata dal footer e dall’avviso in home, che resta visibile in basso senza bloccare la pagina. Lo stato è in `localStorage`, chiave `privacy_informative`: **assente** = l’avviso compare e il valore diventa subito `true`, quindi alla visita successiva non c’è più; **`true`** = nascosto; **`false`** = sempre visibile finché non si preme la X, che imposta sempre `true`. Per provarlo, dalla console: `localStorage.setItem('privacy_informative', 'false')` e ricarica. È un promemoria, non un consenso; testi nelle chiavi `privacy.*` dei due cataloghi, sezioni e link in `src/app/pages/privacy.component.ts`. Il sito non chiede consensi perché non usa cookie né profilazione. **Aggiorna l’informativa se aggiungi o togli un servizio esterno**: spegnendo Cloudflare Web Analytics elimina la sezione `analytics` e la relativa frase in `privacy.summary`.

### Terze parti e licenze

`THIRD_PARTY.md` è l’unica fonte: `scripts/third-party.mjs` lo converte nella pagina `/third-party` e raccoglie in `legal/licenses.txt` le licenze dei pacchetti in `dependencies`. L’output in `public/legal/` è generato e ignorato da Git. Con `npm start` già avviato, dopo una modifica al file esegui `npm run content`.

### Dati strutturati JSON-LD

L’identità dell’autore (`Person`) e del sito (`WebSite`) è centralizzata in `src/app/data/structured-data.ts`, insieme a `SITE_URL`, agli `@id` stabili (`https://psykeverse.pages.dev/#person` e `https://psykeverse.pages.dev/#website`) e ai builder Schema.org. `scripts/seo.mjs` riusa lo stesso `SITE_URL`, quindi sitemap, canonical e JSON-LD restano coerenti; per un nuovo dominio basta cambiare il valore in `structured-data.ts` e rigenerare con `npm run build`.

- **Homepage**: `scripts/build-content.mjs` inserisce in `src/index.html`, tramite i segnaposto di `src/index.template.html`, il `<link rel="canonical">` e un blocco JSON-LD `Person` + `WebSite`. La descrizione del `WebSite` arriva dal catalogo `meta.description` italiano, lo stesso usato dal meta tag statico della shell.
- **Articoli**: dopo `ng build`, `scripts/prerender.mjs` completa la pagina prerenderizzata `dist/psykeverse/browser/blog/{slug}.html` di ogni articolo presente in `public/blog/index.json` con `title`, `meta description`, canonical `/blog/{slug}` e JSON-LD `Person` + `WebSite` + `BlogPosting`. Cloudflare Pages serve questi file alla route pulita `/blog/{slug}` senza modificare il routing Angular. Bozze, `draft/`, `trash/` e `published: false` non entrano nell’indice e quindi non ricevono pagina né JSON-LD; gli articoli con `published: true` e data futura ricevono una pagina di avviso senza titolo né riassunto e restano fuori da sitemap e liste statiche. All’orario previsto compaiono nel browser; per aggiornare HTML e sitemap serve la build successiva. I loro dati restano leggibili in `blog/index.json`.
- Nel `BlogPosting` confluiscono solo i metadati esistenti (`headline`, `description`, `datePublished`, `inLanguage` da `it_IT`/`en_GB` a `it-IT`/`en-GB`, `url`, `mainEntityOfPage`, `author` e `isPartOf` come riferimenti `@id`). `dateModified` e `image` sono emessi solo se presenti nel front matter dell’articolo; non vengono inventati né ricavati da `coverLabel`/`coverCaption`.
- **`sameAs` autore**: sono inclusi GitHub, PsykeFolio, LinkedIn e la pagina autore HTML.it; per aggiungere la pagina autore LinuxHub inserisci l’URL pubblico definitivo nell’array `AUTHOR_IDENTITY.sameAs` in `structured-data.ts` e rigenera con `npm run build` (non usare la home `https://linuxhub.it` al posto della pagina autore).

Per verificare localmente: `npm test` controlla struttura, riferimenti, URL assoluti, escape e coerenza con la sitemap; `npm run build` genera homepage e pagine degli articoli; `npm run check` valida anche gli eventuali campi opzionali dell’indice blog.

## Deploy automatico su Cloudflare Pages

La workflow [Deploy su Cloudflare Pages](.github/workflows/deploy-cloudflare.yml) parte ad ogni push su **`main`** oppure manualmente da **Actions → Deploy su Cloudflare Pages → Run workflow** (seleziona `main`). Usa la versione Node in `.nvmrc`, esegue `npm ci`, build, test e controlli, poi pubblica soltanto **`dist/psykeverse/browser/`** sul progetto Cloudflare Pages **`psykeverse`** (`https://psykeverse.pages.dev`). Gli upload vengono serializzati; un errore nei controlli interrompe il deploy. Nessuna pubblicazione da altri branch o pull request.

Configurazione iniziale, una sola volta:

1. Nel dashboard Cloudflare crea un progetto Pages chiamato **`psykeverse`** con **Direct Upload** (senza collegare il repository, così build e test restano nella GitHub Action) e production branch **`main`**; il dominio pubblico sarà `https://psykeverse.pages.dev`. In alternativa da terminale: `npx wrangler@4.173.1 pages project create psykeverse --production-branch=main`.
2. Crea un **API Token** Cloudflare con permesso **Account → Cloudflare Pages → Edit** (dashboard → API Tokens → Create Token → Custom Token). Il valore dell’**Account ID** si trova nel dashboard (pagina Account Home o URL `https://dash.cloudflare.com/<ACCOUNT_ID>/...`).
3. Apri **[Settings → Secrets and variables → Actions](https://github.com/PsykeDady/PsykeVerse/settings/secrets/actions)** e crea due repository secret: **`CLOUDFLARE_API_TOKEN`** (il token API, senza prefisso `Bearer`) e **`CLOUDFLARE_ACCOUNT_ID`**.
4. Fai push su `main`. Dalla scheda Actions puoi controllare esito e log.

Token e Account ID non vanno scritti nei file del progetto né condivisi nello storico dei prompt. La verifica `GET https://api.cloudflare.com/client/v4/user/tokens/verify` controlla solo che il token sia valido, non indica l’account in cui pubblicare: Wrangler usa `CLOUDFLARE_ACCOUNT_ID` (o lo ricava dall’API se il token vede un solo account; la workflow richiede il secret per essere deterministica). Se manca un secret, la workflow termina con un messaggio esplicito prima dell’upload.

Wrangler è richiamato via `npx` con versione fissata nella workflow, senza aggiungere dipendenze al sito. Per cambiare progetto o destinazione modifica `CLOUDFLARE_PROJECT` nel file YAML e `SITE_URL` in `src/app/data/structured-data.ts`. Gli articoli futuri già inclusi nell’output continuano a diventare visibili all’orario impostato senza deploy periodici.

Equivalente manuale dalla radice del progetto, dopo aver creato il progetto e impostato le variabili `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`:

```sh
npm run build
npx --yes wrangler@4.173.1 pages deploy dist/psykeverse/browser --project-name=psykeverse --branch=main
```

La configurazione è predisposta localmente: il deploy effettivo richiede progetto Cloudflare, secret configurati e workflow presente su GitHub.

## Verifiche e stato iniziale

Dopo il caricamento dei cataloghi JSON IT/EN passano la build di produzione con Tabler, i quattordici test Node e i controlli di configurazione. Il controllo verifica anche che tutte le icone configurate esistano nel pacchetto Tabler installato. Nell’ambiente sandbox anteprima e Playwright restano limitati dal divieto di aprire socket locali (`listen EPERM`); la disponibilità live dei JSON GitHub non è stata verificata. Vedi `MEMORY.md` per i dettagli e i risultati dell’ultima verifica. I test browser simulano GitHub per verificare in modo ripetibile caricamento, ricerca, cambio raccolta, errore/riprova, temi, cambio lingua/persistenza e navigazione mobile; non sostituiscono una verifica della disponibilità live dei repository.

Nessun repository Git viene inizializzato automaticamente. Le proposte di stage e commit degli assistenti sono soltanto indicazioni da eseguire dopo l’inizializzazione manuale.

## Risorse di terze parti

Le icone sono [Tabler Icons](https://tabler.io/icons), integrate tramite la dipendenza npm `@tabler/icons-webfont` e le classi `ti ti-*`. CSS e font vengono inclusi nella build, senza CDN. Attribuzioni, licenze e corrispondenze delle icone sono in [THIRD_PARTY.md](THIRD_PARTY.md).

Tabler 3.56.0 è installato e incluso nella build verificata. Su un nuovo checkout usa `npm ci` per installare tutte le dipendenze dal lockfile.

Il monogramma **P/v** è un SVG originale: P gotica e /v geometrico monospace, senza font esterni. La geometria si modifica soltanto in `src/app/brand/monogram.ts`; header e home usano lo stesso componente, `npm start`/`npm run build` rigenerano `public/monogram.svg` e `public/favicon.svg`. Nel sito segue i colori del tema; gli asset standalone adattano la P al tema del sistema.

Le formule `latexFormula` delle Leggi culinarie sono renderizzate con [KaTeX](https://katex.org/docs/api), in Lista, Random e sorpresa, sempre nel riquadro apribile “Formula · LaTeX”, inizialmente chiuso. Titolo e descrizione sono mostrati anche nel Random; le descrizioni delle Leggi culinarie mantengono lo stile viola monospace in tutte le viste. Sono accettati TeX puro e delimitatori `$…$`, `$$…$$`, `\(…\)`, `\[…\]`. CSS e font sono inclusi nella build; le formule larghe scorrono orizzontalmente su mobile. Una formula non valida resta leggibile come sorgente senza bloccare la pagina.

I testi e le descrizioni NHexCafe (pillole tech e others) supportano Markdown con Marked anche in Random e sorpresa: codice tra backtick, grassetto, corsivo, link, elenchi e blocchi di codice. Angular sanitizza l’HTML renderizzato. I dati restano caricati via fetch da GitHub.

### Modificare gli stili

I CSS sorgente sono formattati con indentazione a due spazi, una proprietà per riga e sezioni commentate:

- `src/styles.css`: stili comuni, header, home, card, menu, raccolte, progetti, hobby, formule e Markdown NHexCafe. Cercare il titolo della sezione o la classe da modificare (per esempio `.card-middle-dot` per il pallino delle card).
- `src/blog.css`: titoli, tipografia, codice e card degli articoli, pulsante della modalità lettura.
- `src/reader.css`: modalità lettura a pagine fisse, tema e pagine naturali.
- `public/themes/*.css`: colori dei singoli temi; `themes.css` ne elenca le importazioni.

Gli adattamenti mobile e tablet si trovano nei blocchi `@media`, indentati come le altre regole. L’ordine delle regole influisce sulla cascata: verificare eventuali regole successive per la stessa classe. La build production comprime automaticamente i CSS, quindi mantenere leggibili i sorgenti non appesantisce il sito pubblicato.

Il blog calcola automaticamente parole e tempo di lettura dal corpo renderizzato (200 parole/minuto, arrotondato per eccesso, minimo un minuto; codice incluso). La stima compare sotto il sottotitolo dell’articolo, allineata a destra con una tazza di caffè; etichette IT/EN.

### Indice degli articoli

Ogni articolo genera automaticamente un indice dai titoli HTML h1–h6 del corpo, mantenendo ordine e rientri. Gli articoli senza titoli non mostrano il controllo. Nella vista normale, da 1280px l’indice rimane visibile nel margine sinistro libero, senza restringere il testo. Sotto questa larghezza, un pulsante fisso a sinistra con icona Tabler chevron-right, allineato al titolo H1 alla posizione iniziale della pagina, apre un dialog nativo sopra il resto della pagina, con focus confinato, chiusura tramite Escape, pulsante o sfondo e ritorno al titolo selezionato. Funziona anche sugli articoli Random.

Nel lettore, sotto il numero di pagina, il nome sottolineato del capitolo corrente apre l’indice verso l’alto; i capitoli corrispondono al livello principale dei titoli del corpo. Prima del primo capitolo viene mostrato il titolo dell’articolo. La selezione apre la pagina della sezione con la dimensione del testo e le opzioni di concentrazione correnti. Le etichette sono nei cataloghi i18n.

La modalità lettura mostra una barra di avanzamento di 3px sopra il footer: da 0% sulla prima pagina a 100% sull’ultima (100% per articoli di una pagina). Si aggiorna con navigazione e reimpaginazione; il riempimento ha una breve transizione, disattivata se è richiesta una riduzione del movimento.
