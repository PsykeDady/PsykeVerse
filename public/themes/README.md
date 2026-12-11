# Temi CSS

Ogni file usa `:root[data-theme="id"]` e definisce tutti i token:

| Token | Utilizzo |
| --- | --- |
| `--bg` | Sfondo pagina |
| `--surface` | Card, controlli |
| `--surface-hover` | Superfici attive |
| `--border` | Bordi e separatori |
| `--text` | Testo principale |
| `--muted` | Testo secondario |
| `--accent` | Link, focus, accenti cyan |
| `--purple`, `--yellow`, `--green`, `--orange` | Accenti delle card |
| `--inset` | Codice e sfondi interni |
| `color-scheme` | Controlli nativi light/dark |

Per personalizzare una palette esistente basta modificare il suo CSS.
Per aggiungerne una:

1. Copia la struttura di un tema, usa un ID nuovo e compila tutti i token.
2. Importa il CSS in `themes.css`.
3. Aggiungi ID, codice del nome (`nameKey`) e gruppo (`light`/`dark`) al catalogo `THEMES` in `src/app/theme.service.ts`; definisci il testo del nuovo codice nei due cataloghi `public/i18n/it_IT.json` e `public/i18n/en_GB.json`.
4. Aggiungi l’ID anche a `public/theme-init.js`, nell’array dei primi quattro light oppure in coda ai dark (aggiorna la soglia se aggiungi un light). Questo evita lampeggi al caricamento con la nuova palette.
5. Esegui `npm run check`, `npm run build` e verifica leggibilità, focus e contrasto.

Fonti: https://www.nordtheme.com/ · https://ethanschoonover.com/solarized/ · https://draculatheme.com/spec
I colori delle palette originali sono adattati ai ruoli dell’interfaccia. Il termine richiesto “NORTH” si riferisce qui a **Nord**; la variante scura scelta è **Dracula**.
