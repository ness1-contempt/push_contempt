import { __, sprintf } from '@wordpress/i18n';

const AVVISO_SCAMBIO = __(
	'The current version will become the «previous»: you will always be able to go back to it.',
	'push-contempt'
);

/**
 * Le azioni sulle versioni (torna alla base, torna al precedente, usa l'attuale come base)
 * per una famiglia di testi: stesse rotte REST e stesse regole per i campi SEO e per le
 * descrizioni. Cambiano solo il prefisso della rotta e i testi, che il chiamante passa gia'
 * tradotti perche' il soggetto cambia ("i campi SEO", "le descrizioni").
 *
 * @param {string} prefisso Prefisso della rotta: '/seo' o '/descrizione'.
 * @param {Object} testi    { base, precedente, nuovaBase }, ciascuno con `conferma( quanti )`;
 *                          `base` e `precedente` anche con `verbo` (l'esito mostrato).
 * @return {Object} Le azioni per useAzioniVersioni.
 */
export function azioniVersioni( prefisso, testi ) {
	return {
		base: {
			path: `${ prefisso }/ripristina`,
			dati: { versione: 'base' },
			esitoOk: 'ripristinato',
			verbo: testi.base.verbo,
			conferma: ( quanti ) =>
				`${ testi.base.conferma( quanti ) } ${ AVVISO_SCAMBIO }`,
		},
		precedente: {
			path: `${ prefisso }/ripristina`,
			dati: { versione: 'precedente' },
			esitoOk: 'ripristinato',
			verbo: testi.precedente.verbo,
			conferma: ( quanti ) =>
				`${ testi.precedente.conferma( quanti ) } ${ AVVISO_SCAMBIO }`,
		},
		nuova_base: {
			path: `${ prefisso }/base`,
			dati: {},
			esitoOk: 'impostata',
			verbo: __( 'New base set', 'push-contempt' ),
			conferma: testi.nuovaBase.conferma,
		},
	};
}

/**
 * Frase per uno o piu' prodotti: quella fissa per uno ("questo prodotto"), il plurale con il
 * numero per gli altri (in molte lingue la forma "singolare" vale anche per 21, 31...).
 *
 * @param {number} quanti Numero di prodotti.
 * @param {string} uno    Frase tradotta per un solo prodotto.
 * @param {string} molti  Frase tradotta con %d, gia' scelta con _n() per `quanti`.
 * @return {string} La frase.
 */
export function perQuanti( quanti, uno, molti ) {
	return 1 === quanti ? uno : sprintf( molti, quanti );
}
