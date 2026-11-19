<?php
/**
 * Regole per cambiare l'immagine di una categoria prodotto (nessuna chiamata WordPress/DB).
 *
 * @package PushContempt
 */

namespace PushContempt;

/**
 * Tre azioni, mai miste nella stessa richiesta: impostare (o sostituire) l'immagine con un
 * allegato della libreria media, togliere l'immagine, oppure riscrivere solo il testo ALT
 * dell'immagine attuale. Lavora su dati gia' letti: l'immagine attuale `{ allegato_id, alt }`
 * (allegato_id 0 = nessuna) e, se se ne chiede una nuova, com'e' fatto quell'allegato.
 */
class ImmagineCategoria {

	const IMPOSTA  = 'imposta';
	const RIMUOVI  = 'rimuovi';
	const SOLO_ALT = 'solo_alt';

	/**
	 * Lunghezza oltre la quale un ALT e' troppo lungo per essere letto bene.
	 */
	const ALT_LUNGHEZZA_CONSIGLIATA = 125;

	/**
	 * Il piano della modifica, o l'errore.
	 *
	 * @param array $attuale   `{ allegato_id: int, alt: string }` dell'immagine di ora.
	 * @param array $richiesta `{ allegato_id: ?int, rimuovi: bool, alt: ?string }`.
	 * @param array $nuovo     Solo se si chiede un'altra immagine: `{ esiste: bool, e_immagine: bool,
	 *                         alt: string, condivisa_con: int }` (condivisa_con = quante altre
	 *                         categorie usano gia' quell'allegato).
	 *
	 * @return array{errore?: array{codice: string, messaggio: string, stato: int}, piano?: array}
	 */
	public static function pianifica( array $attuale, array $richiesta, array $nuovo = array() ): array {
		$allegato = $richiesta['allegato_id'] ?? null;
		$rimuovi  = ! empty( $richiesta['rimuovi'] );
		$alt      = isset( $richiesta['alt'] ) ? self::pulisci_alt( (string) $richiesta['alt'] ) : null;
		$prima    = (int) ( $attuale['allegato_id'] ?? 0 );
		$alt_pre  = (string) ( $attuale['alt'] ?? '' );

		if ( $rimuovi && ( null !== $allegato || null !== $alt ) ) {
			return self::errore( 'richiesta_ambigua', __( 'Removing the image cannot be combined with a new image or a new ALT text: do one thing at a time.', 'push-contempt' ), 400 );
		}
		if ( ! $rimuovi && null === $allegato && null === $alt ) {
			return self::errore( 'richiesta_vuota', __( 'Nothing to do: give an image (allegato_id), a new ALT text (alt) or ask to remove the image (rimuovi).', 'push-contempt' ), 400 );
		}

		if ( $rimuovi ) {
			if ( $prima <= 0 ) {
				return self::errore( 'nessuna_immagine', __( 'The category has no image to remove.', 'push-contempt' ), 409 );
			}
			return array(
				'piano' => self::piano( self::RIMUOVI, $prima, 0, $alt_pre, '', array() ),
			);
		}

		if ( null === $allegato ) {
			// Solo ALT.
			if ( $prima <= 0 ) {
				return self::errore( 'nessuna_immagine', __( 'The category has no image: give an image (allegato_id) first.', 'push-contempt' ), 409 );
			}
			if ( $alt === $alt_pre ) {
				return self::errore( 'nessuna_modifica', __( 'The image already has this ALT text: nothing to change.', 'push-contempt' ), 409 );
			}
			return array(
				'piano' => self::piano( self::SOLO_ALT, $prima, $prima, $alt_pre, (string) $alt, array() ),
			);
		}

		$allegato = (int) $allegato;
		if ( empty( $nuovo['esiste'] ) ) {
			/* translators: %d: attachment ID. */
			return self::errore( 'allegato_non_trovato', sprintf( __( 'No file with ID %d in the media library.', 'push-contempt' ), $allegato ), 404 );
		}
		if ( empty( $nuovo['e_immagine'] ) ) {
			/* translators: %d: attachment ID. */
			return self::errore( 'non_e_un_immagine', sprintf( __( 'The file %d in the media library is not an image.', 'push-contempt' ), $allegato ), 400 );
		}
		if ( $allegato === $prima && ( null === $alt || $alt === $alt_pre ) ) {
			return self::errore( 'nessuna_modifica', __( 'The category already has this image: nothing to change.', 'push-contempt' ), 409 );
		}

		$alt_dopo = null !== $alt ? $alt : (string) ( $nuovo['alt'] ?? '' );
		return array(
			'piano' => self::piano( self::IMPOSTA, $prima, $allegato, $alt_pre, $alt_dopo, $nuovo ),
		);
	}

	/**
	 * Il testo ALT senza tag, a spazi singoli e senza spazi ai bordi.
	 *
	 * @param string $alt Testo ricevuto.
	 */
	public static function pulisci_alt( string $alt ): string {
		// phpcs:ignore WordPress.WP.AlternativeFunctions.strip_tags_strip_tags -- logica pura, senza WordPress (wp_strip_all_tags non c'e').
		return trim( (string) preg_replace( '/\s+/u', ' ', strip_tags( $alt ) ) );
	}

	/**
	 * Costruisce il piano con gli avvisi.
	 *
	 * @param string $azione   Una delle costanti di azione.
	 * @param int    $prima    Allegato di ora (0 = nessuno).
	 * @param int    $dopo     Allegato dopo la modifica (0 = nessuno).
	 * @param string $alt_pre  ALT di ora.
	 * @param string $alt_dopo ALT dopo la modifica.
	 * @param array  $nuovo    Dati dell'allegato nuovo (vuoto se non cambia).
	 */
	private static function piano( string $azione, int $prima, int $dopo, string $alt_pre, string $alt_dopo, array $nuovo ): array {
		$avvisi = array();
		if ( self::RIMUOVI !== $azione && '' === $alt_dopo ) {
			$avvisi[] = __( 'The image has no ALT text: write one (it describes the image to search engines and to screen readers).', 'push-contempt' );
		}
		if ( self::RIMUOVI !== $azione && mb_strlen( $alt_dopo ) > self::ALT_LUNGHEZZA_CONSIGLIATA ) {
			/* translators: %d: recommended maximum number of characters. */
			$avvisi[] = sprintf( __( 'The ALT text is longer than %d characters: shorter is better.', 'push-contempt' ), self::ALT_LUNGHEZZA_CONSIGLIATA );
		}
		$condivisa = (int) ( $nuovo['condivisa_con'] ?? 0 );
		if ( self::IMPOSTA === $azione && $condivisa > 0 && '' !== $alt_dopo && (string) ( $nuovo['alt'] ?? '' ) !== $alt_dopo ) {
			/* translators: %d: number of other categories. */
			$avvisi[] = sprintf( __( 'This image is also used by %d other categories: the ALT text belongs to the image, so it changes there too.', 'push-contempt' ), $condivisa );
		}
		if ( self::SOLO_ALT === $azione || ( self::IMPOSTA === $azione && $prima === $dopo ) ) {
			$avvisi[] = __( 'The ALT text belongs to the image: it changes everywhere the same image is used.', 'push-contempt' );
		}
		if ( self::IMPOSTA === $azione && $prima > 0 && $prima !== $dopo ) {
			/* translators: %d: attachment ID. */
			$avvisi[] = sprintf( __( 'The previous image (%d) stays in the media library: to go back, set it again.', 'push-contempt' ), $prima );
		}
		if ( self::RIMUOVI === $azione ) {
			/* translators: %d: attachment ID. */
			$avvisi[] = sprintf( __( 'The image (%d) stays in the media library: to go back, set it again.', 'push-contempt' ), $prima );
		}

		return array(
			'azione'         => $azione,
			'allegato_prima' => $prima,
			'allegato_dopo'  => $dopo,
			'alt_prima'      => $alt_pre,
			'alt_dopo'       => $alt_dopo,
			'avvisi'         => $avvisi,
		);
	}

	/**
	 * Un errore nel formato di uscita.
	 *
	 * @param string $codice    Identificativo stabile.
	 * @param string $messaggio Messaggio per chi legge.
	 * @param int    $stato     Codice HTTP.
	 *
	 * @return array{errore: array{codice: string, messaggio: string, stato: int}}
	 */
	private static function errore( string $codice, string $messaggio, int $stato ): array {
		return array(
			'errore' => array(
				'codice'    => $codice,
				'messaggio' => $messaggio,
				'stato'     => $stato,
			),
		);
	}
}
