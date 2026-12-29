# Scrivere un articolo

1. Scrivi in `draft/nome-articolo.md`, oppure copia il modello `draft/una-nuova-idea.md`.
2. Per l’inglese usa `articles/en_GB/ANNO/nome-articolo-en/index.md`. Per pubblicare in italiano, sposta il file in `articles/it_IT/ANNO/nome-articolo/index.md` (o `articles/it_IT/ANNO/nome-articolo.md`).
3. Imposta `published: true` e data/ora con fuso. Durante `npm start`, salva il `.md`: la rigenerazione è automatica. Per una build statica esegui `npm run build`.
4. Per ritirarlo imposta `published: false` o spostalo in `draft/` / `trash/`, rigenera e distribuisci l'output aggiornato senza i vecchi artefatti.

`draft/` e `trash/` non vengono mai copiati negli asset pubblici. Non sono un controllo d'accesso sul repository Git: se pubblichi il repository, i sorgenti contenuti nel repository sono leggibili.

## Metadati YAML

```yaml
---
title: "Il titolo: anche con i due punti"
summary: Un breve riassunto.
date: 2026-12-11T10:30:00+01:00
published: false
slug: nome-articolo
---
```

`title`, `summary`, `date` e `published` sono obbligatori. `slug` è facoltativo; se assente deriva dal file o dalla cartella di index.md/index.html. Sono disponibili stringhe YAML con virgolette o multilinea (`summary: >`). La data richiede ora e fuso ISO 8601. Una data futura programma la visibilità lato browser: fai build e deploy in anticipo, poi l’articolo comparirà all’orario indicato senza altri deploy. Il corpo futuro è già presente negli asset pubblici, anche se nascosto nell’interfaccia. I metadati restano nella lingua originale dell'articolo.

### Metadati facoltativi per i dati strutturati

```yaml
dateModified: 2026-12-12T10:00:00+01:00
image: media/blog/nome.webp
```

- `dateModified`: data/ora con fuso ISO 8601, come `date`; se assente il JSON-LD omette il campo.
- `image`: URL assoluto `https://...` oppure percorso pubblico come `media/blog/nome.webp` (viene reso assoluto con il dominio del sito). Se assente il JSON-LD non inventa un’immagine e non usa `coverLabel`/`coverCaption`.
- Entrambi sono facoltativi e vengono usati solo nel `BlogPosting`; non cambiare `coverLabel`/`coverCaption` per rappresentarli.

## Lingua e illustrazione della card

```yaml
language: it_IT
coverLabel: "hello,\nworld_"
coverCaption: Un nuovo inizio
```

- `language`: `it_IT` oppure `en_GB`; in alternativa una cartella con quel nome in `articles/` imposta la lingua. Articoli legacy senza lingua = IT. Il campo esplicito prevale.
- IT e EN sono indipendenti: puoi pubblicare contenuti diversi, senza una traduzione corrispondente. La lingua scelta nell’header filtra sia Lista sia Random.
- Slug unici fra lingue: per una traduzione usa per esempio `hello-world-en` come cartella o `slug`.
- `coverLabel`: testo grande sull’illustrazione puntinata, con `\n` per andare a capo e usare l’accento dalla seconda riga.
- `coverCaption`: piccolo testo sotto l’illustrazione, ad esempio “Un nuovo inizio”. Se omesso non appare nulla. Etichetta assente = iniziale del titolo.
- I testi della copertina sono contenuti dell’articolo, non vengono tradotti dal selettore UI.

Per la programmazione: `published: true` + data futura include il testo nel deploy e lo nasconde fino alla data del browser; `published: false` o `draft/` lo escludono completamente. La visibilità si aggiorna automaticamente, anche se la pagina era già aperta; non è una misura per tenere segreto il testo prima della data.

## Corpo Markdown e HTML

**Il motore principale è Markdown.** Scrivi i contenuti nei `.md` sotto `articles/`, per esempio `articles/it_IT/2026/hello-world/index.md`. `**CIAO**` diventa **CIAO** e `*corsivo*` diventa *corsivo*. Non scrivere nel corrispondente file `.html` di `public/blog/content/`: è un artefatto generato e il browser non lo interpreta come Markdown.

Il titolo principale viene dai metadati: inizia il corpo da `##` per evitare due H1.

````markdown
## Un heading

**Grassetto**, *corsivo* e `codice inline` hanno tre accenti diversi.

```typescript
const messaggio = 'Ciao, universo!';
console.log(messaggio);
```

<details>
<summary>Approfondisci</summary>
<p>HTML dentro Markdown.</p>
</details>
````

Gli HTML block seguono le regole Markdown: dentro un blocco HTML usa HTML; separa con righe vuote il Markdown circostante. I sorgenti `.html` legacy supportano gli stessi metadati e passano anch’essi da Markdown; per nuovi articoli usa `.md`. Per la colorazione usa blocchi fenced nei file Markdown. Angular sanitizza l'HTML visualizzato: niente script, event handler o stili inline arbitrari. Immagini in `public/media/blog/`, riferite come `media/blog/nome.webp`; i file accanto al Markdown non vengono copiati automaticamente.

Mentre scrivi, con `npm start` apri `/blog/editor`: mostra anche bozze, non pubblicati, programmati e cestino. Questa pagina esiste solo in locale.

`npm start` osserva ricorsivamente i sorgenti, comprese bozze e cestino, e rigenera al salvataggio, anche se aggiungi o sposti articoli. Errori temporanei nei metadati vengono segnalati nel terminale senza interrompere il watcher; al salvataggio corretto la generazione riprende. Dopo aver aggiornato il comando start, riavvia una volta il dev server.

`npm run content` rigenera manualmente HTML e indice tecnico; mai scrivere gli articoli in `public/blog/content/` o `public/blog/index.json`. Per cambiarne l'aspetto modifica `src/blog.css` usando i token dei temi.
