import { __, _n, _x, sprintf } from '@wordpress/i18n';

/**
 * Riepilogo a parole dei problemi trovati sulle varianti di un prodotto variabile.
 *
 * @param {{ errori: number, avvisi: number, suggerimenti: number }|null|undefined} problemi
 *   `problemi_varianti` di una riga di /seo/stato (null per i prodotti non variabili).
 * @return {string} Testo da mostrare; vuoto se il prodotto non e' variabile.
 */
export function etichettaSaluteVarianti( problemi ) {
	if ( ! problemi ) {
		return '';
	}
	const pezzi = [
		[
			problemi.errori,
			/* translators: %d: number of errors. */ _n(
				'%d error',
				'%d errors',
				problemi.errori,
				'push-contempt'
			),
		],
		[
			problemi.avvisi,
			/* translators: %d: number of warnings. */ _n(
				'%d warning',
				'%d warnings',
				problemi.avvisi,
				'push-contempt'
			),
		],
		[
			problemi.suggerimenti,
			/* translators: %d: number of suggestions. */ _n(
				'%d suggestion',
				'%d suggestions',
				problemi.suggerimenti,
				'push-contempt'
			),
		],
	]
		.filter( ( [ quanti ] ) => quanti > 0 )
		.map( ( [ quanti, testo ] ) => sprintf( testo, quanti ) );
	return pezzi.length
		? pezzi.join( ', ' )
		: __( 'Variations all right', 'push-contempt' );
}

/**
 * Se un variabile ha almeno un errore o un avviso nelle varianti (i suggerimenti non contano).
 *
 * @param {{ errori: number, avvisi: number }|null|undefined} problemi `problemi_varianti` della riga.
 * @return {boolean} true se va controllato.
 */
export function haProblemiVarianti( problemi ) {
	return !! problemi && problemi.errori + problemi.avvisi > 0;
}

/**
 * Colore del testo per una gravita' dell'analisi delle varianti.
 */
export const COLORE_GRAVITA = {
	errore: '#b32d2e',
	avviso: '#996800',
	suggerimento: '#50575e',
};

/**
 * Messaggio pronto per l'assistente AI su un prodotto variabile.
 *
 * @param {{ id: number, titolo: string, parola_chiave_focus: string|null }} prodotto Riga della tabella.
 * @return {string} Testo da incollare nella chat.
 */
export function messaggioProdottoVariabile( prodotto ) {
	return sprintf(
		/* translators: 1: product name, 2: product ID, 3: current focus keyword. */
		__(
			'Optimize the SEO of the variable product "%1$s" (ID %2$d) on WooCommerce: current focus keyword: %3$s. First read the variations and the problems with leggi_seo_varianti, then fix the SEO title, meta description and description of the product (they must talk about the product with its variations, not about just one), aggiorna_seo_varianti for the descriptions and SKUs of the variations and the ALT texts of the variation images. Show me what you will change before writing.',
			'push-contempt'
		),
		prodotto.titolo,
		prodotto.id,
		prodotto.parola_chiave_focus ||
			_x( 'none', 'no focus keyword', 'push-contempt' )
	);
}
