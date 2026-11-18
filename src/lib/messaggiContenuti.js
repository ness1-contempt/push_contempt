import { __, _x, sprintf } from '@wordpress/i18n';

/**
 * Messaggi pronti per l'assistente AI del cliente, per i due lavori della tab
 * Contenuti che richiedono di scrivere testo. Il testo vero sta sul sito:
 * l'assistente lo legge con i suoi strumenti, qui basta dire quale prodotto e
 * in che ordine usarli.
 */

/**
 * Riscrivere la descrizione di un prodotto.
 *
 * @param {{ id: number, titolo: string, parola_chiave_focus: ?string }} prodotto Riga di /descrizione/stato.
 * @return {string} Il messaggio da copiare.
 */
export function messaggioDescrizione( prodotto ) {
	return (
		sprintf(
			/* translators: 1: product name, 2: product ID, 3: focus keyword. */
			__(
				'Rewrite the description of the product «%1$s» (ID %2$d) - focus keyword: %3$s.',
				'push-contempt'
			),
			prodotto.titolo,
			prodotto.id,
			prodotto.parola_chiave_focus ||
				_x( 'none', 'no focus keyword', 'push-contempt' )
		) +
		'\n\n' +
		__(
			'1. Read the current description with leggi_descrizione_prodotto.',
			'push-contempt'
		) +
		'\n' +
		__(
			'2. Write it again in HTML: the keyword in the text and in an H2 heading, at least one internal link and one outgoing link, without inventing technical data you do not know.',
			'push-contempt'
		) +
		'\n' +
		__(
			'3. Save it with aggiorna_descrizione_prodotto and show me before and after (I will always be able to go back to the previous version).',
			'push-contempt'
		)
	);
}

/**
 * Scrivere gli ALT delle immagini di un prodotto.
 *
 * @param {{ id: number, titolo: string, parola_chiave_focus: ?string }} prodotto Riga di /alt/stato.
 * @return {string} Il messaggio da copiare.
 */
export function messaggioAlt( prodotto ) {
	return (
		sprintf(
			/* translators: 1: product name, 2: product ID, 3: focus keyword. */
			__(
				'Write the ALT text of the images of the product «%1$s» (ID %2$d) - focus keyword: %3$s.',
				'push-contempt'
			),
			prodotto.titolo,
			prodotto.id,
			prodotto.parola_chiave_focus ||
				_x( 'none', 'no focus keyword', 'push-contempt' )
		) +
		'\n\n' +
		__(
			'1. Read the images with leggi_alt_immagini_prodotto.',
			'push-contempt'
		) +
		'\n' +
		__(
			'2. For each one write a short ALT that really describes what can be seen and contains the keyword (do not repeat it identically in all of them).',
			'push-contempt'
		) +
		'\n' +
		__(
			'3. Save them with aggiorna_alt_immagini_prodotto and show me before and after.',
			'push-contempt'
		)
	);
}

/**
 * Testo di una descrizione HTML senza tag, accorciato per un'anteprima.
 *
 * @param {?string} html   Descrizione in HTML.
 * @param {number}  massimo Caratteri massimi dell'anteprima.
 * @return {string} Testo semplice, con i puntini se tagliato.
 */
export function anteprimaHtml( html, massimo = 220 ) {
	const testo = ( html ?? '' )
		.replace( /<[^>]*>/g, ' ' )
		.replace( /&nbsp;/g, ' ' )
		.replace( /&amp;/g, '&' )
		.replace( /\s+/g, ' ' )
		.trim();
	return testo.length > massimo
		? `${ testo.slice( 0, massimo ).trimEnd() }…`
		: testo;
}
