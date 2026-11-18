import { __, sprintf } from '@wordpress/i18n';

/**
 * Messaggio pronto per l'assistente AI del cliente: caricare i prodotti nuovi
 * di una cartella. Spiega le cartelle come albero di categorie e i prodotti variabili, perche' e' il punto in
 * cui un assistente che fa tutto da solo puo' sbagliare: le varianti vanno
 * prima mostrate in anteprima, e se non sono scritte nel formato previsto
 * serve il via libera dell'utente.
 *
 * @param {string} cartella Percorso della cartella (vuoto = segnaposto da riempire).
 * @return {string} Il messaggio da copiare.
 */
export function messaggioCarica( cartella ) {
	const posto =
		cartella || __( '[PASTE THE FOLDER PATH HERE]', 'push-contempt' );
	return (
		sprintf(
			/* translators: %s: folder path. */
			__(
				'Upload to WooCommerce the new products you find in %s: for each one read the available images and text, create the product with a suitable title, description and category, and also write the SEO title and meta description with Yoast.',
				'push-contempt'
			),
			posto
		) +
		'\n\n' +
		__(
			'Products with variations (colors, memory, sizes...): use crea_prodotto_variabile. If the text file has a line "varianti: Colore: Nero, Bianco | Memoria: 256 GB, 512 GB" use it as it is. If the variations are only described in the text, work them out from what is really written, without inventing values, and before creating show me the preview of the variations and wait for my ok. One price for all the variations, no stock.',
			'push-contempt'
		) +
		'\n\n' +
		__(
			'The folders mirror the WooCommerce categories (e.g. Indumenti/Magliette/<Product>/): use the percorso_categoria the scan finds, so the missing categories are created one inside the other. A category name must exist only once: if the scan reports problems with the categories, or folders to check, do not upload those products and report the problem to me as it is, without solving it yourself.',
			'push-contempt'
		)
	);
}
