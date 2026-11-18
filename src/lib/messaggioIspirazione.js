import { __, _x, sprintf } from '@wordpress/i18n';

/**
 * Le aree della valutazione da cui si puo' prendere ispirazione per i campi
 * SEO dei prodotti: solo quelle che corrispondono a un campo che l'assistente
 * scrive (titolo SEO, meta description). Le altre (intestazioni, dati
 * strutturati, contenuto, aspetti tecnici) riguardano la struttura del sito o
 * la descrizione, non questi campi.
 */
export const AREE_ISPIRAZIONE = [
	{
		chiave: 'titoli',
		etichetta: __( 'SEO titles', 'push-contempt' ),
		nome: _x(
			'SEO titles',
			'area name inside a sentence',
			'push-contempt'
		),
	},
	{
		chiave: 'meta_description',
		etichetta: __( 'Meta description', 'push-contempt' ),
		nome: __( 'meta description', 'push-contempt' ),
	},
];

/**
 * Livelli di somiglianza che l'utente puo' fissare in anticipo (scala di
 * controlla_somiglianza: 0 nessuna somiglianza, 9 copia). Senza scelta il
 * livello lo decide lui in chat, dopo aver visto i risultati.
 */
export const LIVELLI_SOMIGLIANZA = [
	{
		valore: '',
		etichetta: __(
			"I'll decide after seeing the results",
			'push-contempt'
		),
	},
	{
		valore: '2',
		etichetta: __(
			'Up to 2: only occasional coincidences',
			'push-contempt'
		),
	},
	{
		valore: '4',
		etichetta: __( 'Up to 4: a few phrases in common', 'push-contempt' ),
	},
	{
		valore: '6',
		etichetta: __( 'Up to 6: traced parts too', 'push-contempt' ),
	},
];

/**
 * Nomi di piu' aree uniti in una frase ("titoli SEO e meta description").
 *
 * @param {Object[]} aree Aree di AREE_ISPIRAZIONE.
 * @return {string} I nomi uniti.
 */
function uniti( aree ) {
	return aree
		.map( ( a ) => a.nome )
		.join( ` ${ __( 'and', 'push-contempt' ) } ` );
}

/**
 * Messaggio da incollare nella chat dell'assistente AI: riscrivere titolo SEO e
 * meta description di alcuni prodotti prendendo ispirazione da un sito gia'
 * analizzato, solo per le aree scelte dall'utente. Il messaggio ripete le regole
 * che l'utente ha deciso (aree, livello di somiglianza) e quelle del progetto
 * (testi originali, controllo prima di scrivere, origine tracciata).
 *
 * @param {Object}   dati
 * @param {Object[]} dati.prodotti   Righe di /seo/stato (id, titolo, parola_chiave_focus).
 * @param {Object}   dati.concorrente `ultima` di /concorrenti (sito, url, data, punteggio, aree).
 * @param {string[]} dati.aree       Chiavi delle aree scelte (vedi AREE_ISPIRAZIONE).
 * @param {string}   dati.livello    Livello massimo accettato ('' = lo decide l'utente in chat).
 */
export function messaggioIspirazione( {
	prodotti,
	concorrente,
	aree,
	livello,
} ) {
	const scelte = AREE_ISPIRAZIONE.filter( ( area ) =>
		aree.includes( area.chiave )
	);
	const nonScelte = AREE_ISPIRAZIONE.filter(
		( area ) => ! aree.includes( area.chiave )
	);
	const punteggi = scelte
		.map(
			( area ) =>
				`${ area.nome } ${
					concorrente.aree[ area.chiave ]?.punteggio ?? '—'
				}/9`
		)
		.join( ', ' );
	const indirizzo = concorrente.url || `https://${ concorrente.sito }`;
	const elencoProdotti = prodotti
		.map( ( p ) =>
			sprintf(
				/* translators: 1: product name, 2: product ID, 3: current focus keyword. */
				__(
					'- %1$s (ID %2$d), current focus keyword: %3$s',
					'push-contempt'
				),
				p.titolo,
				p.id,
				p.parola_chiave_focus ||
					_x( 'none', 'no focus keyword', 'push-contempt' )
			)
		)
		.join( '\n' );
	const regolaLivello = livello
		? sprintf(
				/* translators: %s: maximum similarity level, 0-9. */
				__(
					'The maximum level of similarity I accept is %s out of 9: pass it as the threshold to controlla_somiglianza and, if a text exceeds it, rewrite it. Show me the score and similar passages anyway before applying.',
					'push-contempt'
				),
				livello
		  )
		: __(
				'I will choose the level of similarity I accept after seeing the results: show me the score, meaning and similar passages of each text and do not apply anything until I tell you.',
				'push-contempt'
		  );
	const lasciare = nonScelte.length
		? ' ' +
		  sprintf(
				/* translators: %s: names of the areas not chosen. */
				__(
					'For %s do not follow the competitor: keep the current ones (aggiorna_seo_prodotto wants all three fields, so pass the existing ones unchanged).',
					'push-contempt'
				),
				uniti( nonScelte )
		  )
		: '';

	return [
		sprintf(
			/* translators: 1: names of the chosen areas, 2: competitor site. */
			__(
				'Rewrite the %1$s of the products below taking inspiration from the competitor site %2$s.',
				'push-contempt'
			),
			uniti( scelte ),
			concorrente.sito
		),
		'',
		sprintf(
			/* translators: 1: competitor address, 2: analysis date, 3: overall score, 4: scores of the chosen areas. */
			__(
				'Competitor: %1$s (analyzed on %2$s, overall score %3$s/9; in the chosen areas: %4$s).',
				'push-contempt'
			),
			indirizzo,
			concorrente.data || __( 'unknown date', 'push-contempt' ),
			concorrente.punteggio ?? '—',
			punteggi
		),
		sprintf(
			/* translators: %s: names of the chosen areas. */
			__(
				'I chose the areas to take inspiration from: %s.',
				'push-contempt'
			),
			scelte.map( ( a ) => a.nome ).join( ', ' )
		) + lasciare,
		'',
		__( 'Products:', 'push-contempt' ),
		elencoProdotti,
		'',
		__( 'How to proceed:', 'push-contempt' ),
		__(
			'1. Analyze the competitor site with analizza_seo_sito and use it only as inspiration: write ORIGINAL texts, in your own words and only true things about our products, without copying sentences, titles or descriptions. Keep the current focus keyword (if it is missing, propose one).',
			'push-contempt'
		),
		sprintf(
			/* translators: %s: the rule on the similarity level. */
			__(
				'2. Before applying, check each text with controlla_somiglianza. %s',
				'push-contempt'
			),
			regolaLivello
		),
		sprintf(
			/* translators: %s: competitor site. */
			__(
				'3. Apply with aggiorna_seo_prodotto passing origine="competitor %s".',
				'push-contempt'
			),
			concorrente.sito
		),
		__(
			'4. At the end show me before and after for each product. The previous versions stay in the SEO tab (base and previous): from there I can go back.',
			'push-contempt'
		),
	].join( '\n' );
}
