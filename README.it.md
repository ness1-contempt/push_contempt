# push_contempt

🇬🇧 *[English version](README.md).*

Plugin WordPress/WooCommerce con una pagina di amministrazione a tab per
gestire scorte, prezzi in blocco, report vendite, salute del catalogo, SEO
e caricamento prodotti. Le operazioni "meccaniche" (tutto tranne
l'estrazione/scrittura di testi con l'AI) funzionano da sole, chiamando la
REST API nativa del plugin — niente server esterno, niente costo AI
lato negozio. Le due operazioni che richiedono davvero un assistente AI
(lettura di cartelle prodotto locali, scrittura testi SEO) passano dal
server MCP companion `push_contempt_mcp` (repo separato): l'utente collega
il proprio assistente AI (Claude Code, Cursor,
Windsurf o altro client MCP) con la propria sottoscrizione, il plugin non
paga né gestisce nessuna AI lato server.

## Requisiti

- WordPress 6.4+, PHP 8.0+
- WooCommerce attivo
- [Yoast SEO](https://wordpress.org/plugins/wordpress-seo/) attivo, se si
  vuole che i campi SEO letti/scritti dal tab "SEO" (titolo SEO, meta
  description, parola chiave focus) abbiano effetto reale in SERP — senza
  Yoast il plugin funziona comunque, solo quei campi restano inutilizzati

## Installazione

### Opzione A — da wp-admin, senza terminale (consigliata per un sito già in produzione)

Dalla pagina **Releases** di questo repo scarica lo zip dell'ultima
versione (`push_contempt-X.Y.Z.zip`, allegato automaticamente a ogni release —
già compilato, pronto all'uso). Poi wp-admin → Plugin → Aggiungi nuovo →
Carica plugin → seleziona lo zip → Installa → Attiva.

**Non funziona con il bottone "Code → Download ZIP"** della pagina
principale del repo: quello scarica il codice sorgente, che non contiene
`build/` (il JS compilato, ignorato da git) — il plugin si attiverebbe ma
la sua pagina di amministrazione resterebbe vuota. Va preso lo zip dalla
pagina Releases.

### Opzione B — da sorgente (per sviluppo, o se non ci sono ancora release)

```sh
cd wp-content/plugins
git clone https://github.com/ness1-contempt/push_contempt.git
cd push_contempt
npm install
npm run build   # genera build/, richiesto: senza non c'è UI admin
```

Poi attiva "Push Contempt" da wp-admin → Plugin. Compare una nuova voce di
menu "Push Contempt" (richiede la capability `manage_woocommerce`, quindi
visibile ad Admin e Store Manager).

`composer install` **non serve** per usare il plugin: le dipendenze in
`composer.json` sono tutte di sviluppo (phpcs, phpunit, wp-phpunit),
servono solo per lavorare sul codice (vedi Comandi).

### Aggiornamenti

Il plugin non si aggiorna da solo: per passare a una versione nuova si scarica
lo zip dalla pagina Releases e lo si carica da wp-admin come per
l'installazione (Plugin → Aggiungi nuovo → Carica plugin; WordPress propone di
sostituire la versione installata). Un controllo automatico delle release
GitHub è stato provato e tolto: su alcuni hosting (per esempio Altervista) il
server può contattare solo una lista di siti consentiti, e GitHub non c'è.

## Lingua

La lingua sorgente dell'interfaccia è l'inglese; l'italiano sta in `languages/` (`.po`, `.mo` per il PHP e un JSON
per l'app React) e WordPress lo usa sui siti in italiano. Dopo aver cambiato testi traducibili si rigenera tutto
con `bin/i18n.sh` (aggiorna `.pot` e `.po`, poi compila `.mo` e JSON): le stringhe nuove arrivano nel `.po` senza
traduzione, da completare. I criteri del punteggio dei concorrenti arrivano già scritti dal server MCP
(`PUSH_CONTEMPT_LANG` lì).

## Primo collegamento con l'assistente AI

Dal tab **Impostazioni** si genera con un click una Application Password
nativa di WordPress (non scade da sola). Copia i tre valori mostrati
(`WP_SITE_URL`/`WP_APP_USER`/`WP_APP_PASSWORD`) nel `.env` di
`push_contempt_mcp` sul computer dove gira il proprio assistente AI — da
lì in poi i tab "Carica prodotti" e "SEO" mostrano se il collegamento è
attivo e preparano il messaggio pronto da incollare in chat.

## Il tab Contenuti: descrizioni, ALT e link

Tre sezioni sui testi dei prodotti, tutte lette dalla REST API del plugin senza AI; quello che richiede di
scrivere testo si fa con l'assistente AI del cliente (`push_contempt_mcp`), e ogni sezione prepara il messaggio
da dargli.

- **Descrizioni**: lunghezza di descrizione e descrizione breve, e le versioni **base** (lo stato prima del primo
  intervento) e **precedente** (quella appena sostituita), con "Torna alla base", "Torna al precedente" e "Usa
  l'attuale come base", anche su più prodotti insieme. Stesso schema delle versioni SEO.
- **Immagini (ALT)**: per ogni prodotto quante immagini hanno l'ALT mancante o senza la parola chiave focus
  (due controlli di Yoast), e modifica a mano del testo ALT.
- **Link**: quanti link interni e in uscita ha la descrizione di ogni prodotto, e quali non hanno link in uscita.

Nelle tabelle SEO, Contenuti e Salute catalogo la colonna **Tipo e prezzo** mostra il tipo (semplice, variabile,
raggruppato, esterno) e il prezzo; per variabili e raggruppati è l'intervallo minimo–massimo, mai un numero solo.

## Il tab Blog: articoli scritti dall'assistente AI, sempre in bozza

Il plugin non scrive niente con l'AI: offre all'assistente del cliente (`push_contempt_mcp`) il materiale e un
posto dove lasciare gli articoli, che nascono **sempre in bozza** (li rivede e li pubblica una persona da wp-admin).
Non dipende dal settore del negozio: tutto parte dal brief.

- **Brief del blog**: argomento, pubblico, tono, lingua, lunghezza, quanti articoli per volta, categorie di
  prodotti da far comparire, note libere e l'opzione **Ottimizza per AEO e GEO** (attiva di base): salvato nel
  plugin, l'assistente lo legge da solo e il messaggio da incollare in chat resta corto. Con l'opzione attiva il
  server MCP gli consegna le regole di scrittura per motori di risposta e AI generative (le regole stanno nel
  server, non dipendono da file dell'utente).
- **Messaggio pronto** da copiare nella chat dell'assistente, con le regole che non devono saltare (piano
  approvato prima di scrivere, niente dati inventati, almeno una fonte, niente immagini generate, mai pubblicare).
- **Articoli in bozza**: titolo (con link alla modifica), parole, link interni ed esterni e prodotti collegati.

Un titolo già usato da un altro articolo blocca la creazione (niente doppioni se si rilancia la stessa serie), e da
qui si modificano solo le bozze: un articolo pubblicato si cambia da wp-admin.

## Il tab SEO: versioni e confronto con i concorrenti

Il tab ha due parti, entrambe con una guida a scomparsa nella pagina stessa.

### Le tre versioni dei campi SEO

Quando l'assistente AI scrive titolo SEO, meta description e parola chiave
focus di un prodotto, il plugin tiene tre versioni, così non si perde niente:

- **Base**: il punto di partenza, cioè com'era il prodotto prima del primo
  intervento (di norma quello che c'era in Yoast). Non cambia mentre si lavora.
  Solo l'utente può ridefinirla, con «Usa l'attuale come nuova base»: da quel
  momento la base non è più l'originale di Yoast e quello stato non si
  recupera più (la conferma lo dice, e il badge della base passa da blu
  «Originale» ad arancione «Impostata da te»).
- **Precedente**: la versione da cui si viene, cioè quella che c'era prima
  dell'ultima scrittura o dell'ultimo ripristino. Si prende dai valori vivi di
  Yoast, quindi comprende anche le correzioni fatte a mano.
- **Attuale**: quella in uso adesso in Yoast. Non è copiata: si legge dal vivo.
  L'origine mostrata è chi ha scritto per ultimo (es. «concorrente x.it»),
  oppure «modifica manuale» se qualcuno l'ha cambiata a mano da allora.

Dalla colonna «Versioni» → «Mostra versioni» si vedono le tre versioni
affiancate. «Torna alla base» e «Torna al precedente» rimettono quei testi in
Yoast; la versione lasciata diventa il «precedente», quindi si può sempre
tornare indietro. Per più prodotti si spunta «Seleziona» e si usa la barra
sopra la tabella; ogni azione chiede conferma. Le versioni riguardano solo i
tre campi SEO (non la descrizione) e un prodotto le ha solo dopo che il plugin
ha scritto i suoi campi SEO almeno una volta.

### Concorrenti e confronto

La sezione «Concorrenti e confronto» mostra i siti che l'utente ha fatto
analizzare al proprio assistente AI, con un punteggio da 0 a 9 per area
(titoli, meta description, intestazioni, dati strutturati, contenuto, aspetti
tecnici).

1. **Si chiede l'analisi** all'assistente, ad es. «Analizza il sito
   https://… e dimmi com'è messo con la SEO». Gira sul computer dell'utente
   (non sul sito WordPress) e richiede da qualche decina di secondi a un paio
   di minuti.
2. **Il risultato compare nella tabella.** Cliccando un sito si vedono le prove
   dietro ogni voto e i limiti che hanno abbassato un'area.
3. **Si fa analizzare anche il proprio sito**: compare per primo come «Il tuo
   sito» e gli altri mostrano la differenza area per area, (+2) = due punti
   meglio di te, (−1) = uno peggio.
4. **L'utente decide** se e per quali aree usare un concorrente come
   ispirazione, dal pannello «Riscrivi con ispirazione da un concorrente»: si
   spuntano i prodotti nella prima colonna della tabella, si sceglie il sito
   analizzato, le aree (titoli SEO e/o meta description: le due che
   corrispondono ai campi scritti dall'assistente) e, se si vuole, il livello
   massimo di somiglianza accettato (da 0, nessuna, a 9, copia). Il pannello
   non scrive niente: prepara un messaggio da incollare all'assistente, che
   scrive testi originali, li controlla con `controlla_somiglianza` prima di
   applicarli (se il livello non è stato fissato lo sceglie l'utente dopo aver
   visto i risultati) e li applica indicando il concorrente come origine. Le
   modifiche si annullano dalle versioni.

Il punteggio misura solo la struttura (non posizionamento, autorevolezza,
velocità né qualità dei testi) ed è solo un riferimento: un sito mediocre può
essere un buon modello per una sola area. Al plugin arrivano solo i punteggi e
le prove, mai i testi delle pagine analizzate.

## Comandi

| Cosa | Comando |
|---|---|
| Installare le dipendenze JS | `npm install` |
| Compilare l'admin React | `npm run build` |
| Admin React in watch mode | `npm run start` |
| Lint JS | `npm run lint:js` |
| Installare le dipendenze PHP di sviluppo | `docker exec -w <percorso-plugin-nel-container> <container> composer install` |
| Lint PHP (WPCS) | `bin/dev.sh phpcs` |
| Fix automatico lint PHP | `bin/dev.sh phpcbf` |
| Test PHP (logica pura) | `bin/dev.sh phpunit` |
| Test PHP di integrazione (controller REST) | vedi sotto |
| Test JS | `npm run test:unit` |
| Rigenerare le traduzioni | `bin/i18n.sh` |
| Test end-to-end delle tab SEO e Contenuti (Playwright) | vedi `e2e/README.md` |

`bin/dev.sh` esegue i comandi PHP dentro un container Docker che ha PHP
installato (pensato per l'ambiente di sviluppo `ols-docker-env`): se il tuo
host ha PHP nativamente, usa `composer`/`vendor/bin/phpcs`/`vendor/bin/phpunit`
direttamente invece di passare dallo script.

### Test di integrazione

I controller REST si provano su WordPress e WooCommerce veri (`tests/Integration/`,
`phpunit-integration.xml.dist`): richieste interne con `rest_do_request()`, permessi,
validazione, meta dei prodotti e opzioni, su un database di prova. Servono WordPress e
WooCommerce scaricati in una cartella a parte e un database vuoto **il cui nome contiene
"test"** (la configurazione rifiuta gli altri, perché a ogni esecuzione viene svuotato):

```bash
bin/install-wp-tests.sh /tmp/wp-core          # WordPress e WooCommerce alle versioni provate in CI
export WP_TESTS_WP_DIR=/tmp/wp-core WP_TESTS_DB_HOST=127.0.0.1 \
       WP_TESTS_DB_NAME=wordpress_test WP_TESTS_DB_USER=<utente> WP_TESTS_DB_PASSWORD=<password>
vendor/bin/phpunit -c phpunit-integration.xml.dist
```

Nell'ambiente `ols-docker-env` si esegue nel container `litespeed` (`bin/dev.sh php vendor/bin/phpunit -c
phpunit-integration.xml.dist` con le variabili passate da `docker exec -e`), con `WP_TESTS_DB_HOST=mysql`. Non usare
mai la cartella di WordPress del sito di sviluppo come `WP_TESTS_WP_DIR`: il suo `object-cache.php` punta alla
Redis vera. In CI è il job `integration`; le versioni di WordPress e WooCommerce sono fissate nel workflow.

## Struttura

- `push-contempt.php` — bootstrap: header plugin, registrazione delle rotte REST, registrazione della pagina admin
- `includes/Rest/` — un controller per endpoint REST (vedi sotto), sempre con `permission_callback` su `manage_woocommerce` e API native di WooCommerce/WordPress, mai SQL diretto salvo dove esplicitamente giustificato
- `includes/CatalogHealth.php` / `includes/PricingCalculator.php` — logica di calcolo pura, senza dipendenze da WordPress, testata con PHPUnit
- `includes/Admin/MenuPage.php` — registrazione menu e caricamento della app React
- `src/components/` — app React (`@wordpress/scripts`), una tab per ciascuna area
- `tests/` — PHPUnit sulle classi di logica pura; `tests/Integration/` — i controller REST su WordPress e WooCommerce veri; `e2e/` — le tab SEO e Contenuti in un browser (Playwright) su un sito usa-e-getta

## Endpoint REST (namespace `push-contempt/v1`)

| Rotta | Metodo | Cosa fa |
|---|---|---|
| `/scorte` | GET | prodotti esauriti o sotto soglia scorte, comprese le varianti dei variabili (`variante`, `variante_id`) |
| `/vendite` | GET | report vendite per prodotto in un periodo |
| `/ordini` | GET | elenco ordini per stato (nativi WooCommerce) e finestra temporale, senza dati personali |
| `/ordini/<id>` | GET | dettaglio di un ordine, con dati del cliente |
| `/salute-catalogo` | GET | prodotti pubblicati ma incompleti |
| `/catalogo/riepilogo` | GET | sola lettura: prodotti per stato, numero e peso totale delle immagini (per l'export del catalogo in locale del server MCP) |
| `/catalogo/esporta` | GET | sola lettura: tutti i prodotti (bozze e privati inclusi, cestino escluso) a pagine con cursore (`dopo_id`, `quanti` fino a 100, `max_px`, `solo_id`): categorie con percorso (la principale per prima), descrizioni, prezzi, scorte, SEO Yoast, attributi, varianti e immagini con URL e ALT |
| `/prezzi/calcola` | GET | anteprima aggiornamento prezzi per categoria |
| `/prezzi/applica` | POST | applica l'aggiornamento prezzi approvato |
| `/seo/stato` | GET | vista d'insieme SEO su tutto il catalogo |
| `/seo/prodotto` | GET/POST | lettura/scrittura campi Yoast di un prodotto (tiene base e precedente); in lettura anche tipo e prezzo (per i variabili l'intervallo `prezzo_min`/`prezzo_max`) |
| `/concorrenti` | GET/POST/DELETE | analisi SEO dei siti concorrenti inviate dal server MCP (punteggi per area), mostrate nella tab SEO |
| `/seo/varianti` | GET/POST | SEO delle varianti di un variabile: attributi, varianti (prezzo, SKU, immagine, descrizione) e problemi; in scrittura descrizione/SKU (`solo_anteprima` non salva; rifiuta varianti non del prodotto e SKU in uso) |
| `/seo/schema-varianti` | GET/POST | interruttore dei dati strutturati `ProductGroup` dei variabili (`attivo`) |
| `/seo/ripristina` | POST | `ids` + `versione` (`base` o `precedente`): rimette quella versione dei campi Yoast; la versione lasciata diventa il precedente |
| `/seo/base` | POST | `ids`: usa i valori attuali come nuova base (non è più l'originale di Yoast) |
| `/descrizione/prodotto` | GET/POST | lettura/scrittura di descrizione e descrizione breve (HTML filtrato con `wp_kses_post`); tiene base e precedente |
| `/descrizione/stato` | GET | vista d'insieme delle descrizioni: lunghezze, tipo e prezzo, parola chiave, versioni salvate |
| `/descrizione/base` | POST | `ids`: usa le descrizioni attuali come nuova base |
| `/descrizione/ripristina` | POST | `ids` + `versione` (`base` o `precedente`): rimette quella versione delle descrizioni; la versione lasciata diventa il precedente |
| `/alt/stato` | GET | tutti i prodotti con le loro immagini e quante hanno l'ALT mancante o senza la parola chiave |
| `/alt/prodotto` | GET/POST | testo ALT dell'immagine in evidenza, della galleria e (nei variabili) delle varianti; in scrittura rifiuta gli allegati che non sono del prodotto |
| `/prodotti` | GET | elenco del catalogo con ricerca per titolo: sku, scorte, tipo e prezzo (variabili e raggruppati con intervallo `prezzo_min`/`prezzo_max`) |
| `/blog/brief` | GET/POST | le indicazioni del negozio per il blog (argomento, pubblico, tono, lingua, lunghezza, articoli per volta, categorie di prodotti, note); POST cambia solo i campi mandati |
| `/blog/contesto` | GET | negozio, brief, categorie, prodotti più venduti (con indirizzo e immagine) e articoli già presenti: il materiale per scrivere articoli coerenti |
| `/blog/articoli` | GET/POST | GET: elenco per `stato` (`draft`, `publish`, `any`) e `ricerca`. POST: crea un articolo **in bozza** (titolo, contenuto HTML, categoria, tag, immagine, ALT, SEO Yoast, prodotti collegati); 409 se il titolo esiste già (salvo `consenti_duplicato`) |
| `/blog/articoli/<id>` | GET/POST | GET: l'articolo per intero. POST: modifica solo i campi mandati, **solo se è una bozza** (409 altrimenti) |
| `/link/prodotto` | GET | link della descrizione divisi in interni, esterni e altri, con `ha_link_in_uscita` |
| `/link/prodotti` | GET | riepilogo dei link di tutti i prodotti (`stato`, `solo_senza_link_in_uscita`): totali per prodotto e quanti senza link in uscita |
| `/prodotti` | POST | crea un prodotto in bozza (titolo, descrizione, prezzo, categoria, immagini, SEO); con `tipo=variable` e `attributi` crea un variabile (una variante per combinazione, prezzo unico, senza scorte); `solo_anteprima` non scrive niente; con `percorso_categoria` (elenco di nomi dalla radice) le categorie mancanti si creano una dentro l'altra e il prodotto va nell'ultima; 409 se un nome di categoria esiste già in un altro punto |
| `/categorie/verifica` | POST | `percorsi`: per ogni percorso di categorie cosa si farebbe (esiste / da creare / conflitto) e i nomi che compaiono in punti diversi; sola lettura |
| `/prodotti/pubblica` | POST | pubblica bozze, in due tempi: `solo_anteprima` (predefinito) elenca `da_pubblicare`, `non_pubblicabili` e un `codice_conferma`; la pubblicazione vera lo richiede e lo rifiuta (409) se i prodotti o i loro campi SEO sono cambiati dopo l'anteprima |
| `/categorie` | GET/POST | GET: albero delle categorie prodotto (id, percorso, livello, prodotti, indirizzo). POST: crea una categoria da sola (`nome`, `madre`, `solo_anteprima` predefinito); rifiuta un nome già presente in qualunque ramo (409), la madre inesistente e oltre 5 livelli |
| `/categorie/sposta` | POST | cambia la madre di una categoria, in due tempi come sopra (`id`, `nuova_madre`, `solo_anteprima`, `codice_conferma`); rifiuta categoria predefinita, cicli e oltre 5 livelli |
| `/prodotti/bozze` | GET | prodotti creati e non ancora pubblicati (con tipo e numero di varianti) |
| `/cache/svuota` | POST | svuota la object cache e poi, se c'è LiteSpeed Cache, la cache di pagina: lo chiama il server MCP dopo ogni scrittura visibile sul sito |
| `/credenziali` | GET/POST | stato/generazione della Application Password per `push_contempt_mcp` |

Tutte richiedono autenticazione (sessione wp-admin per le chiamate del
browser, Application Password per le chiamate di `push_contempt_mcp`) e la
capability `manage_woocommerce`.

## Note

- Il React admin usa `wp-scripts` quindi niente build step custom (webpack
  è configurato da `@wordpress/scripts`).
- I tab "Carica prodotti" e "SEO" (parte di scrittura AI) non eseguono mai
  nulla da soli: preparano un messaggio pronto da incollare nel proprio
  assistente AI, che poi chiama `push_contempt_mcp`. Il browser non può
  leggere file dal filesystem del cliente né eseguire un modello
  linguistico, quindi questo passaggio non è automatizzabile da qui.
- I prodotti creati via `/prodotti` nascono sempre in stato bozza, mai
  pubblicati automaticamente: restano nell'elenco "Prodotti in bozza" del
  tab "Carica prodotti" finché non vengono rivisti e pubblicati a mano da
  wp-admin.
