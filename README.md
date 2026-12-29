# Menù interattivo

La pagina iniziale mostra le categorie. **Panini** apre l'elenco dei prodotti definiti nei dati, attualmente **Il Classico** e **L'americano**. Ogni prodotto ha ID, oggetto e lista di strati indipendenti. Ogni dettaglio permette di scomporre il panino, selezionare un ingrediente e ricomporlo.

I collegamenti in alto riportano direttamente alle categorie o all'elenco. Sono supportati anche avanti/indietro del browser e i link diretti ai prodotti. Aprendo il dettaglio dall'elenco, la visualizzazione riparte dalla vista intera.

## Smartphone e scorrimento tra i panini

Nel dettaglio, trascinare orizzontalmente per scorrere tra i prodotti della stessa categoria. Il carosello contiene soltanto le rappresentazioni visive dei panini, sempre scomponibili. Lo scorrimento è nativo: le immagini seguono il dito e si agganciano al prodotto più vicino. Nome, descrizione e lista ingredienti rimangono in un pannello esterno al carosello. La pagina continua a scorrere normalmente in verticale. Su desktop è disponibile anche il trascinamento con il mouse.

Frecce e indicatori permettono di scegliere un altro panino; quando il carosello ha il focus funzionano anche i tasti freccia sinistra/destra. Il nome, il percorso e il link del prodotto si aggiornano a scorrimento concluso, senza ricaricare la vista. Gli swipe sostituiscono il prodotto nell'URL corrente e non aggiungono una voce di cronologia per ogni movimento.

Ogni panino mantiene il proprio stato di scomposizione e la propria selezione finché si resta nella galleria. Le immagini condivise vengono caricate una volta e riutilizzate. Le slide non attive vengono escluse dalla navigazione da tastiera e dagli annunci di accessibilità. La preferenza per ridurre le animazioni viene rispettata.

Su smartphone titoli e spazi sono più compatti, il comando di scomposizione è sotto il panino e i pulsanti hanno un'area adatta al tocco. Non occorre aggiornare la galleria quando si aggiunge un prodotto nei dati.

## Transizione a cascata

Quando inizia un cambio di panino, le lettere e le righe del pannello informativo cadono di pochi pixel, ruotando leggermente e dissolvendosi con ritardi differenti. Al termine dello scorrimento, il contenuto viene sostituito nello stesso frame della selezione del panino: le nuove lettere e righe arrivano dall'alto e si assestano.

Una transizione interrotta riparte dalle posizioni effettivamente visibili. Un contatore di revisione impedisce alle animazioni precedenti di modificare lo stato di una selezione più recente. C'è sempre un solo pannello di informazioni; durante le transizioni i suoi comandi sono temporaneamente disattivati. Un gesto annullato fa rientrare le informazioni del prodotto corrente. Navigando fuori dal dettaglio vengono annullati animazioni, timer e osservatori.

Per modificare durata, ampiezza della caduta, rotazione e ritardi, aggiornare `codice/animazioni/parametri.js`. L'effetto usa Web Animations API; con movimento ridotto o API non disponibile i contenuti vengono sostituiti senza la cascata. I testi vengono segmentati in lettere per la sola resa visiva: le tecnologie assistive continuano a leggere frasi intere.

## Struttura

```text
panino-demo/
├── index.html                     # Struttura comune della pagina
├── dati/
│   ├── categorie.json             # Categorie del menù
│   ├── panini.json                # Prodotti e rispettive composizioni
│   └── ingredienti.json           # Catalogo ingredienti, immagini e geometria
├── assets/ingredienti/            # PNG separati dal codice
├── codice/
│   ├── app.js                     # Caricamento e cambio vista
│   ├── navigazione.js             # Route basate su hash
│   ├── catalogo.js                # Validazione e risoluzione dei riferimenti
│   ├── stile.css
│   ├── componenti/
│   │   ├── dom.js                # Elementi comuni
│   │   ├── menu.js               # Categorie, schede prodotto e percorso
│   │   ├── visuale.js            # Stato e scomposizione del panino nel carosello
│   │   ├── informazioni.js       # Nome, descrizione e lista ingredienti esterni
│   │   ├── testo.js              # Testo accessibile con lettere animabili
│   │   ├── galleria.js           # Carosello e stato dei prodotti durante lo swipe
│   │   ├── scorrimento.js        # Calcolo dell'aggancio e soglie del trascinamento
│   │   ├── strati.js             # Immagini e strati per schede e dettaglio
│   │   └── geometria.js          # Posizionamento di un numero qualsiasi di strati
│   ├── animazioni/
│   │   ├── parametri.js          # Durate e variazioni delle traiettorie
│   │   ├── cascata.js            # Esecuzione e interruzione degli effetti
│   │   └── transizione.js        # Coordinamento e protezione dai cambi obsoleti
│   └── inspect_png.py            # Ispezione dei PNG, senza modificarli
├── test/                         # Test del catalogo, dei percorsi e dello swipe
└── documentazione/               # Prompt e verifiche precedenti
```

Il precedente `assets/ingredienti/manifest.json` è stato trasferito e arricchito in `dati/ingredienti.json`: dimensioni e ritagli hanno un'unica fonte. Il precedente `codice/panino.js` è stato sostituito dai moduli sopra elencati.

## Aggiungere o modificare un panino

Modificare soltanto `dati/panini.json`. Ogni oggetto contiene:

- `id`: identificativo univoco e stabile, con lettere minuscole, numeri e trattini.
- `categoryId`: riferimento a una categoria esistente.
- `name` e `description`: testi mostrati nell'elenco e nel dettaglio.
- `ingredients`: lista ordinata degli strati, dall'alto verso il basso.

Esempio di un nuovo prodotto con ingredienti già disponibili:

```json
{
  "id": "il-semplice",
  "categoryId": "panini",
  "name": "Il Semplice",
  "description": "Brioche al sesamo e manzo alla griglia.",
  "ingredients": [
    { "id": "calotta", "ingredientId": "pane-superiore" },
    { "id": "hamburger", "ingredientId": "manzo" },
    { "id": "base", "ingredientId": "pane-inferiore" }
  ]
}
```

Inserendo questo oggetto nella lista, appare automaticamente una nuova scheda selezionabile con il proprio dettaglio. Rimuovere, riordinare o aggiungere voci nella lista di un prodotto cambia solo quel prodotto.

L'`id` dello strato deve essere univoco **all'interno del panino**. È distinto da `ingredientId`: per inserire due fette di cheddar, usare due strati con ID diversi e lo stesso `ingredientId: "cheddar"`. Se serve regolare soltanto uno specifico panino, uno strato può anche dichiarare `displayWidth` e `stackAdvance` come valori personalizzati.

## Catalogo degli ingredienti

`dati/ingredienti.json` contiene, per ogni ingrediente:

- `id`, `name`, `description`;
- `filename`, relativo alla cartella `assets/ingredienti/`;
- `width` e `height`, dimensioni del PNG;
- `bounds`, il rettangolo visibile `[sinistra, alto, destra, basso]` con coordinate finali incluse;
- `displayWidth`, larghezza nello spazio di composizione da 400 unità;
- `stackAdvance`, distanza verticale dal suo inizio all'inizio dello strato successivo, nella vista intera.

La vista scomposta ricava automaticamente altezza e distanza tra gli strati dalle immagini. Il numero di ingredienti non è fissato nel codice.

Per un nuovo ingrediente, salvare la sua immagine in `assets/ingredienti/`, aggiungere il relativo oggetto al catalogo e referenziarlo nel panino desiderato. Bacon e uovo all’occhio di bue sono già disponibili con gli ID `bacon` e `uovo-occhio-di-bue` e possono essere inseriti direttamente nelle composizioni dei panini.

Le definizioni nel catalogo sono comuni a tutti i prodotti che le referenziano: cambiare il nome o l'immagine del cheddar nel catalogo aggiorna tutte le sue occorrenze. Per una variante esclusiva, aggiungere un nuovo ingrediente con un altro ID. Le composizioni dei singoli panini sono invece sempre indipendenti. Il caricatore rende i dati originali immutabili e fornisce a ogni componente una copia della composizione risolta.

## Avvio locale

Dalla cartella `panino-demo`:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Aprire `http://127.0.0.1:8765/`. Non sono necessarie dipendenze o compilazione. Occorre un server HTTP per caricare i moduli e i JSON; `file://` non è supportato.

## Pubblicazione su GitHub Pages

Pubblicare insieme `index.html`, `codice/`, `dati/` e `assets/`, mantenendo la struttura. I percorsi si risolvono relativamente ai moduli e funzionano anche sotto `/nome-repository/`.

Le route non richiedono riscritture sul server:

```text
#/categorie
#/categorie/panini
#/panini/il-classico
#/panini/americano
```

Se il repository contiene direttamente il contenuto di `panino-demo`, l'homepage è alla radice del sito. Se contiene la cartella intera, l'homepage si trova sotto `/panino-demo/`, salvo configurare quella cartella come radice di pubblicazione.

## Verifiche

Con Node.js 22 o successivo, senza installare pacchetti:

```sh
npm test
```

I test verificano indipendenza delle composizioni, aggiunta di prodotti e ingredienti, strati ripetuti, composizioni di lunghezza variabile, validazione dei riferimenti, percorsi compatibili con GitHub Pages, soglie dello swipe, transizioni interrotte, cambi consecutivi e movimento ridotto.

I controlli dell'interfaccia usano pulsanti e collegamenti nativi. La navigazione porta il focus sul titolo della vista, le selezioni vengono annunciate e la preferenza di sistema per ridurre le animazioni viene rispettata. I componenti disconnettono gli osservatori quando si cambia vista e ignorano caricamenti immagini terminati dopo la loro rimozione.

## Immagini

Le immagini sono dimostrative, generate con ImageGen, e non raffigurano un prodotto reale della paninoteca. I PNG originali restano separati dal codice. Prompt e verifiche di trasparenza delle precedenti generazioni sono conservati in `documentazione/`.
