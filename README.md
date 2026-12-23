# Panino dimostrativo — Il Classico

Sei ingredienti fotorealistici separati e una demo che permette di scomporre il panino e selezionare ogni strato.

## Cartelle

```text
panino-demo/
├── index.html
├── assets/
│   └── ingredienti/
│       ├── 01-pane-superiore.png
│       ├── 02-lattuga.png
│       ├── 03-pomodoro.png
│       ├── 04-cheddar.png
│       ├── 05-manzo.png
│       ├── 06-pane-inferiore.png
│       └── manifest.json
├── codice/
│   ├── stile.css
│   ├── panino.js
│   └── inspect_png.py
└── documentazione/
    ├── generazione.json
    └── verifica-trasparenza.json
```

## Immagini

I sei file sono PNG RGBA da 1536 × 1024 pixel con sfondo trasparente, generati con lo strumento integrato ImageGen. Sono immagini dimostrative generate con AI; non raffigurano un prodotto reale della paninoteca.

Gli originali selezionati sono copiati senza ricompressione o modifica dei pixel. `manifest.json` descrive dimensioni e ingombro visibile di ciascun ingrediente. La demo allinea le immagini usando questi valori: il margine trasparente della sorgente non modifica la posizione dello strato.

Prospettiva e luce sono state avvicinate con una rifinitura degli ingredienti. La generazione di immagini separate non garantisce una corrispondenza geometrica perfetta: la composizione è un test visivo da valutare prima di estenderlo a un menu completo.

I prompt iniziali e quelli di rifinitura sono salvati per esteso in `documentazione/generazione.json`.

## Aprire la demo

Dal terminale, nella cartella `panino-demo`:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Aprire `http://127.0.0.1:8765/` nel browser. Servire tutta la cartella `panino-demo`, che contiene `index.html`, `codice` e `assets`.

Non occorrono pacchetti, installazioni o compilazione. La demo carica il manifest tramite HTTP e quindi richiede il server locale; l'apertura diretta con `file://` non è supportata.

## Percorsi e pubblicazione

La cartella pubblicata deve contenere `index.html`, `codice/` e `assets/` allo stesso livello, mantenendo nomi e maiuscole esatti. Caricare tutti questi file nel repository.

L'HTML carica `./codice/stile.css` e `./codice/panino.js`. Lo script risolve manifest e immagini relativamente alla propria posizione: `../assets/ingredienti/`. Questo permette di caricarli anche quando il sito è servito sotto un prefisso come `/nome-repository/`.

Se il repository contiene direttamente il contenuto di `panino-demo`, l'homepage è alla radice del sito. Se invece contiene la cartella `panino-demo` intera, l'homepage si trova sotto `/panino-demo/`, a meno di pubblicare quella cartella come radice tramite il workflow di deploy.

## Interazione

- **Scomponi il panino** separa i sei ingredienti.
- Selezionare un ingrediente nell'elenco o nell'immagine lo evidenzia e ne mostra la descrizione.
- **Ricomponi il panino** riporta alla vista intera.
- I controlli sono utilizzabili da tastiera; la preferenza di sistema per ridurre le animazioni viene rispettata.

## Controllare le immagini

`codice/inspect_png.py` legge dimensioni, limiti del canale alpha e percentuale di pixel completamente trasparenti usando solo la libreria standard Python. Non modifica le immagini. Il risultato della verifica iniziale è in `documentazione/verifica-trasparenza.json`.

I PNG mantengono la risoluzione di generazione. Prima della pubblicazione si possono preparare copie WebP o AVIF ottimizzate, conservando i PNG come sorgenti.
# pub
