<?php
/**
 * Endpoint REST per il testo ALT delle immagini di un prodotto.
 *
 * @package PushContempt
 */

namespace PushContempt\Rest;

use PushContempt\AnalisiAlt;
use PushContempt\PrezzoProdotto;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;

/**
 * GET elenca le immagini del prodotto (in evidenza + galleria) con il loro
 * ALT, POST riscrive l'ALT di quelle indicate. Si toccano solo immagini che
 * appartengono al prodotto: un id di allegato qualsiasi viene rifiutato.
 * L'ALT e' il meta nativo `_wp_attachment_image_alt` dell'allegato.
 */
class AltImmaginiController {

	const META_ALT = '_wp_attachment_image_alt';

	/**
	 * Registra la rotta REST (chiamato su rest_api_init).
	 */
	public static function register(): void {
		register_rest_route(
			'push-contempt/v1',
			'/alt/prodotto',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( self::class, 'handle_leggi' ),
					'permission_callback' => array( self::class, 'permission' ),
					'args'                => array(
						'id' => array(
							'type'     => 'integer',
							'required' => true,
						),
					),
				),
				array(
					'methods'             => 'POST',
					'callback'            => array( self::class, 'handle_scrivi' ),
					'permission_callback' => array( self::class, 'permission' ),
					'args'                => array(
						'id'       => array(
							'type'     => 'integer',
							'required' => true,
						),
						'immagini' => array(
							'type'     => 'array',
							'required' => true,
							'items'    => array(
								'type'       => 'object',
								'properties' => array(
									'allegato_id' => array( 'type' => 'integer' ),
									'alt'         => array( 'type' => 'string' ),
								),
								'required'   => array( 'allegato_id', 'alt' ),
							),
						),
					),
				),
			)
		);

		register_rest_route(
			'push-contempt/v1',
			'/alt/stato',
			array(
				'methods'             => 'GET',
				'callback'            => array( self::class, 'handle_stato' ),
				'permission_callback' => array( self::class, 'permission' ),
			)
		);
	}

	/**
	 * Solo chi gestisce il negozio puo' leggere/scrivere questo endpoint.
	 */
	public static function permission(): bool {
		return current_user_can( 'manage_woocommerce' );
	}

	/**
	 * Prodotto dato il suo id, o un errore 404 se non esiste.
	 *
	 * @param int $prodotto_id Id del prodotto da cercare.
	 *
	 * @return \WC_Product|WP_Error
	 */
	private static function trova_prodotto( int $prodotto_id ) {
		$prodotto = wc_get_product( $prodotto_id );
		if ( ! $prodotto || $prodotto->is_type( 'variation' ) ) {
			return new WP_Error(
				'push_contempt_prodotto_non_trovato',
				/* translators: %d: product ID. */
				sprintf( __( 'No product with ID %d', 'push-contempt' ), $prodotto_id ),
				array( 'status' => 404 )
			);
		}
		return $prodotto;
	}

	/**
	 * Le immagini del prodotto: id allegato => ruolo ("principale", "galleria" o
	 * "variante"), nell'ordine in cui compaiono nella scheda, senza doppioni.
	 *
	 * @param \WC_Product $prodotto Il prodotto.
	 */
	private static function ruoli_immagini( \WC_Product $prodotto ): array {
		$ruoli = array();
		if ( $prodotto->get_image_id() ) {
			$ruoli[ (int) $prodotto->get_image_id() ] = 'principale';
		}
		foreach ( $prodotto->get_gallery_image_ids() as $allegato_id ) {
			if ( ! isset( $ruoli[ (int) $allegato_id ] ) ) {
				$ruoli[ (int) $allegato_id ] = 'galleria';
			}
		}
		// Un variabile puo' avere un'immagine per variante (il colore, il modello).
		if ( $prodotto instanceof \WC_Product_Variable ) {
			foreach ( $prodotto->get_children() as $variante_id ) {
				$variante    = wc_get_product( $variante_id );
				$allegato_id = $variante ? (int) $variante->get_image_id( 'edit' ) : 0;
				if ( $allegato_id && ! isset( $ruoli[ $allegato_id ] ) ) {
					$ruoli[ $allegato_id ] = 'variante';
				}
			}
		}
		return $ruoli;
	}

	/**
	 * ALT di un allegato (stringa vuota se manca).
	 *
	 * @param int $allegato_id Id dell'allegato.
	 */
	private static function alt_di( int $allegato_id ): string {
		return (string) get_post_meta( $allegato_id, self::META_ALT, true );
	}

	/**
	 * Immagine in evidenza e galleria del prodotto, ciascuna con ALT e file.
	 *
	 * @param WP_REST_Request $request Richiesta REST in arrivo.
	 *
	 * @return WP_REST_Response|WP_Error
	 */
	public static function handle_leggi( WP_REST_Request $request ) {
		$prodotto_id = (int) $request->get_param( 'id' );
		$prodotto    = self::trova_prodotto( $prodotto_id );
		if ( is_wp_error( $prodotto ) ) {
			return $prodotto;
		}

		$parola_chiave = (string) get_post_meta( $prodotto_id, '_yoast_wpseo_focuskw', true );
		return new WP_REST_Response(
			array(
				'id'                  => $prodotto_id,
				'titolo'              => $prodotto->get_name(),
				'parola_chiave_focus' => '' !== $parola_chiave ? $parola_chiave : null,
				'immagini'            => self::immagini( $prodotto, $parola_chiave ),
			),
			200
		);
	}

	/**
	 * Le immagini del prodotto con ALT, file, miniatura e il problema dell'ALT (null se va bene).
	 *
	 * @param \WC_Product $prodotto      Il prodotto.
	 * @param string      $parola_chiave Parola chiave focus (vuota se non c'e').
	 */
	private static function immagini( \WC_Product $prodotto, string $parola_chiave ): array {
		$immagini = array();
		foreach ( self::ruoli_immagini( $prodotto ) as $allegato_id => $ruolo ) {
			$alt        = self::alt_di( $allegato_id );
			$immagini[] = array(
				'allegato_id' => $allegato_id,
				'ruolo'       => $ruolo,
				'alt'         => $alt,
				'problema'    => AnalisiAlt::problema( $alt, $parola_chiave ),
				'file'        => basename( (string) get_attached_file( $allegato_id ) ),
				'url'         => (string) wp_get_attachment_url( $allegato_id ),
				'miniatura'   => (string) wp_get_attachment_image_url( $allegato_id, 'thumbnail' ),
			);
		}
		return $immagini;
	}

	/**
	 * Tutti i prodotti pubblicati o in bozza con le loro immagini e quante
	 * hanno l'ALT mancante o senza la parola chiave.
	 */
	public static function handle_stato(): WP_REST_Response {
		$prodotti = wc_get_products(
			array(
				'status'  => array( 'publish', 'draft' ),
				'limit'   => -1,
				'orderby' => 'title',
				'order'   => 'ASC',
			)
		);

		$risultato = array();
		foreach ( $prodotti as $prodotto ) {
			$parola_chiave = (string) get_post_meta( $prodotto->get_id(), '_yoast_wpseo_focuskw', true );
			$immagini      = self::immagini( $prodotto, $parola_chiave );
			$risultato[]   = array_merge(
				array(
					'id'                  => $prodotto->get_id(),
					'titolo'              => $prodotto->get_name(),
					'stato'               => $prodotto->get_status(),
					'parola_chiave_focus' => '' !== $parola_chiave ? $parola_chiave : null,
					'numero_immagini'     => count( $immagini ),
				),
				AnalisiAlt::conta( array_column( $immagini, 'problema' ) ),
				PrezzoProdotto::di( $prodotto ),
				array( 'immagini' => $immagini )
			);
		}

		return new WP_REST_Response( $risultato, 200 );
	}

	/**
	 * Riscrive l'ALT delle immagini indicate. Se anche una sola non appartiene
	 * al prodotto la richiesta e' rifiutata (400) e non si scrive niente.
	 * Risposta: per ogni immagine ALT prima e dopo.
	 *
	 * @param WP_REST_Request $request Richiesta REST in arrivo.
	 *
	 * @return WP_REST_Response|WP_Error
	 */
	public static function handle_scrivi( WP_REST_Request $request ) {
		$prodotto_id = (int) $request->get_param( 'id' );
		$prodotto    = self::trova_prodotto( $prodotto_id );
		if ( is_wp_error( $prodotto ) ) {
			return $prodotto;
		}

		$ruoli    = self::ruoli_immagini( $prodotto );
		$nuovi    = array();
		$estranee = array();
		foreach ( (array) $request->get_param( 'immagini' ) as $immagine ) {
			$allegato_id = (int) $immagine['allegato_id'];
			if ( ! isset( $ruoli[ $allegato_id ] ) ) {
				$estranee[] = $allegato_id;
				continue;
			}
			$nuovi[ $allegato_id ] = sanitize_text_field( (string) $immagine['alt'] );
		}
		if ( $estranee ) {
			return new WP_Error(
				'push_contempt_immagine_non_del_prodotto',
				/* translators: 1: attachment IDs, 2: product ID. */
				sprintf( __( 'The images %1$s do not belong to product %2$d: nothing was written.', 'push-contempt' ), implode( ', ', $estranee ), $prodotto_id ),
				array( 'status' => 400 )
			);
		}

		$esiti = array();
		foreach ( $nuovi as $allegato_id => $alt ) {
			$prima = self::alt_di( $allegato_id );
			if ( '' === $alt ) {
				delete_post_meta( $allegato_id, self::META_ALT );
			} else {
				update_post_meta( $allegato_id, self::META_ALT, $alt );
			}
			$esiti[] = array(
				'allegato_id' => $allegato_id,
				'ruolo'       => $ruoli[ $allegato_id ],
				'prima'       => $prima,
				'dopo'        => self::alt_di( $allegato_id ),
			);
		}

		// L'ALT e' un meta dell'allegato: la pagina del prodotto in cache non se ne accorge da sola.
		do_action( 'litespeed_purge_post', $prodotto_id );

		return new WP_REST_Response(
			array(
				'id'       => $prodotto_id,
				'immagini' => $esiti,
			),
			200
		);
	}
}
