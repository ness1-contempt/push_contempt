import { __, sprintf } from '@wordpress/i18n';

/**
 * Messaggio pronto per l'assistente AI del cliente: aggiungere un link in
 * uscita alla descrizione di un prodotto che non ne ha. Il testo resta sul
 * sito (l'assistente lo legge con i suoi strumenti), qui basta identificare il
 * prodotto e dire quali strumenti usare, nell'ordine giusto.
 *
 * @param {{ id: number, titolo: string }} prodotto Riga del riepilogo dei link.
 * @return {string} Il messaggio da copiare.
 */
export function messaggioLink( prodotto ) {
	return (
		sprintf(
			/* translators: 1: product name, 2: product ID. */
			__(
				'Add an outgoing link to the description of the product «%1$s» (ID %2$d).',
				'push-contempt'
			),
			prodotto.titolo,
			prodotto.id
		) +
		'\n\n' +
		__(
			'1. Read the current description with leggi_descrizione_prodotto and the links it already has with analizza_link_prodotto.',
			'push-contempt'
		) +
		'\n' +
		__(
			'2. Choose a relevant link to an authoritative source (manufacturer site, official data sheet) and insert it in the text naturally, without changing the rest.',
			'push-contempt'
		) +
		'\n' +
		__(
			'3. Write the new description with aggiorna_descrizione_prodotto and show me before and after.',
			'push-contempt'
		)
	);
}

/**
 * Cosa dice la colonna "Esito" per un prodotto del riepilogo.
 *
 * @param {{ totale_interni: number, ha_link_in_uscita: boolean }} riga Riga del riepilogo.
 * @return {string} Esito in italiano.
 */
export function esitoLink( riga ) {
	if ( ! riga.ha_link_in_uscita && 0 === riga.totale_interni ) {
		return __( 'No links', 'push-contempt' );
	}
	if ( ! riga.ha_link_in_uscita ) {
		return __( 'Outgoing link missing', 'push-contempt' );
	}
	return 'OK';
}
