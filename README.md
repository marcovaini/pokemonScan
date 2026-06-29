# PokemonScan

Webapp responsiva per:

- scansionare carte Pokemon dalla fotocamera del browser
- salvare immagini e informazioni complete in IndexedDB locale
- recuperare dati e quotazioni con PokeWallet come provider primario
- usare Pokemon TCG API come fallback opzionale
- calcolare un mazzo consigliato sulla base delle carte archiviate

## Stack attuale

- Web app vanilla HTML/CSS/JavaScript in `web/`
- Backend Node/TypeScript in `backend/`
- OCR via Tesseract.js esposto da `POST /ocr`
- Ricerca carte via `GET /cards/search?name=...`
- PokeWallet API primaria, Pokemon TCG API fallback
- Archivio locale browser con IndexedDB

Le vecchie cartelle `mobile/` e `PokemonScanNative/` restano come prototipi precedenti, ma la strada principale ora e la webapp.

## Avvio

```powershell
cd C:\Sviluppo\WORKSPACE_AI\CODEX_APP\_PERSONAL_\PokemonScan\backend
npm.cmd run dev
```

Apri poi:

```text
http://localhost:8787
```

`localhost` consente l'uso della fotocamera nel browser senza HTTPS.

## Configurazione

Nella schermata `Impostazioni`:

- `Backend OCR`: lascia `http://localhost:8787` se usi il browser sullo stesso PC
- `Chiave PokeWallet API`: provider primario per dati, immagini e prezzi
- `Chiave Pokemon TCG API fallback`: opzionale
- `Dimensione mazzo`: 40-60 carte

In alternativa puoi avviare il backend con la variabile ambiente `POKEWALLET_API_KEY`, senza salvare la chiave nel browser.

## Verifica rapida

1. Avvia il backend.
2. Apri `http://localhost:8787`.
3. Vai in `Impostazioni` e inserisci la chiave PokeWallet.
4. Vai su `Scansione` e concedi permesso fotocamera.
5. Scatta una carta.
6. Controlla che appaia in `Archivio`.
7. Apri il dettaglio carta.
8. Vai in `Mazzi` e salva il mazzo consigliato.