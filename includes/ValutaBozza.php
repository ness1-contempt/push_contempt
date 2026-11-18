<?php
/**
 * Giudizio su una bozza prima di pubblicarla (nessuna chiamata WordPress/DB).
 *
 * @package PushContempt
 */

namespace PushContempt;

/**
 * Due livelli. I `bloccanti` impediscono la pubblicazione da qui (il prodotto
 * non e' in bozza, non ha prezzo, ha varianti sbagliate): si correggono in
 * wp-admin. Gli `avvisi` si pubblicano comunque ma l'utente li vede prima
 * (niente immagine, campi SEO vuoti, nessuna categoria scelta).
 *
 * Ingresso: `stato`, `titolo`, `prezzo_min` (null se non c'e' un prezzo),
 * `immagine_evidenza` (bool), `titolo_seo`, `meta_description`, `parola_chiave`,
 * `solo_categoria_predefinita` (bool), `errori_varianti` (messaggi degli errori
 * di AnalisiVarianti, vuoto se non e' un variabile).
 */
class ValutaBozza {

	/**
	 * Giudica la bozza.
	 *
	 * @param array $p Dati del prodotto (vedi la descrizione della classe).
	 *
	 * @return array{bloccanti: string[], avvisi: string[]}
	 */
	public static function valuta( array $p ): array {
		$bloccanti = array();
		$avvisi    = array();

		if ( 'draft' !== $p['stato'] ) {
			/* translators: %s: current status of the product. */
			$bloccanti[] = sprintf( __( 'It is not a draft (status: %s): only drafts are published.', 'push-contempt' ), $p['stato'] );
		}
		if ( '' === trim( (string) $p['titolo'] ) ) {
			$bloccanti[] = __( 'The title is empty.', 'push-contempt' );
		}
		if ( null === $p['prezzo_min'] || '' === trim( (string) $p['prezzo_min'] ) ) {
			$bloccanti[] = __( 'No price: once published it could not be bought.', 'push-contempt' );
		}
		foreach ( $p['errori_varianti'] as $messaggio ) {
			/* translators: %s: a problem with the variations. */
			$bloccanti[] = sprintf( __( 'Variations: %s', 'push-contempt' ), $messaggio );
		}

		if ( ! $p['immagine_evidenza'] ) {
			$avvisi[] = __( 'No featured image.', 'push-contempt' );
		}
		foreach (
			array(
				'titolo_seo'       => __( 'SEO title missing.', 'push-contempt' ),
				'meta_description' => __( 'Meta description missing.', 'push-contempt' ),
				'parola_chiave'    => __( 'Focus keyword missing.', 'push-contempt' ),
			) as $campo => $messaggio
		) {
			if ( '' === trim( (string) $p[ $campo ] ) ) {
				$avvisi[] = $messaggio;
			}
		}
		if ( $p['solo_categoria_predefinita'] ) {
			$avvisi[] = __( 'Only in the default category («Uncategorized»).', 'push-contempt' );
		}

		return array(
			'bloccanti' => $bloccanti,
			'avvisi'    => $avvisi,
		);
	}
}
