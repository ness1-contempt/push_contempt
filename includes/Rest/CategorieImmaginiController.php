<?php
/**
 * Endpoint REST per le immagini delle categorie prodotto.
 *
 * @package PushContempt
 */

namespace PushContempt\Rest;

use PushContempt\ImmagineCategoria;
use PushContempt\SpostamentoCategoria;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;

/**
 * GET `/categorie/immagini` elenca le categorie con l'immagine (id, file, indirizzo, ALT).
 * POST `/categorie/immagine` imposta/sostituisce l'immagine con un allegato della libreria
 * media, la toglie, o riscrive solo l'ALT: anteprima di default (non cambia niente), poi
 * `solo_anteprima=false` applica. Non serve il codice di conferma: l'immagine precedente
 * resta nella libreria e l'anteprima ne dice l'id, quindi si torna indietro reimpostandola.
 */
class CategorieImmaginiController {

	const META_IMMAGINE = 'thumbnail_id';
	const META_ALT      = '_wp_attachment_image_alt';

	/**
	 * Registra le rotte REST (chiamato su rest_api_init).
	 */
	public static function register(): void {
		register_rest_route(
			'push-contempt/v1',
			'/categorie/immagini',
			array(
				'methods'             => 'GET',
				'callback'            => array( self::class, 'handle_elenco' ),
				'permission_callback' => array( self::class, 'permission' ),
				'args'                => array(
					'solo_senza_immagine' => array(
						'type'    => 'boolean',
						'default' => false,
					),
				),
			)
		);
		register_rest_route(
			'push-contempt/v1',
			'/categorie/immagine',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'handle_modifica' ),
				'permission_callback' => array( self::class, 'permission' ),
				'args'                => array(
					'id'             => array(
						'type'     => 'integer',
						'required' => true,
					),
					'allegato_id'    => array(
						'type'    => array( 'integer', 'null' ),
						'default' => null,
						'minimum' => 1,
					),
					'rimuovi'        => array(
						'type'    => 'boolean',
						'default' => false,
					),
					'alt'            => array(
						'type'    => array( 'string', 'null' ),
						'default' => null,
					),
					'solo_anteprima' => array(
						'type'    => 'boolean',
						'default' => true,
					),
				),
			)
		);
	}

	/**
	 * Solo chi gestisce il negozio puo' leggere e cambiare le immagini delle categorie.
	 */
	public static function permission(): bool {
		return current_user_can( 'manage_woocommerce' );
	}

	/**
	 * L'immagine di una categoria: `{ allegato_id, url, file, alt }` (allegato_id 0 = nessuna).
	 *
	 * @param int $categoria_id Id della categoria.
	 */
	private static function immagine_di( int $categoria_id ): array {
		$allegato_id = (int) get_term_meta( $categoria_id, self::META_IMMAGINE, true );
		if ( $allegato_id > 0 && ! wp_attachment_is_image( $allegato_id ) ) {
			$allegato_id = 0; // L'allegato non c'e' piu' (o non e' un'immagine): per il sito e' come se non ci fosse.
		}
		if ( $allegato_id <= 0 ) {
			return array(
				'allegato_id' => 0,
				'url'         => null,
				'file'        => null,
				'alt'         => '',
			);
		}
		$url = wp_get_attachment_url( $allegato_id );
		return array(
			'allegato_id' => $allegato_id,
			'url'         => $url ? $url : null,
			'file'        => basename( (string) get_attached_file( $allegato_id ) ),
			'alt'         => (string) get_post_meta( $allegato_id, self::META_ALT, true ),
		);
	}

	/**
	 * Quante altre categorie usano lo stesso allegato.
	 *
	 * @param int $allegato_id  Allegato.
	 * @param int $categoria_id Categoria da non contare.
	 */
	private static function altre_categorie_con( int $allegato_id, int $categoria_id ): int {
		$termini = get_terms(
			array(
				'taxonomy'   => 'product_cat',
				'hide_empty' => false,
				'fields'     => 'ids',
				'exclude'    => array( $categoria_id ),
				// phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query -- poche decine di categorie.
				'meta_query' => array(
					array(
						'key'   => self::META_IMMAGINE,
						'value' => $allegato_id,
					),
				),
			)
		);
		return is_wp_error( $termini ) ? 0 : count( $termini );
	}

	/**
	 * Le categorie con la loro immagine.
	 *
	 * @param WP_REST_Request $request Richiesta REST in arrivo.
	 */
	public static function handle_elenco( WP_REST_Request $request ): WP_REST_Response {
		$categorie = CategorieController::categorie();
		$predef    = (int) get_option( 'default_product_cat' );
		$righe     = array();
		foreach ( $categorie as $categoria ) {
			$immagine = self::immagine_di( $categoria['id'] );
			if ( $request->get_param( 'solo_senza_immagine' ) && $immagine['allegato_id'] > 0 ) {
				continue;
			}
			$righe[] = array(
				'id'           => $categoria['id'],
				'nome'         => $categoria['nome'],
				'percorso'     => SpostamentoCategoria::percorso( $categorie, $categoria['id'] ),
				'prodotti'     => $categoria['prodotti'],
				'predefinita'  => $categoria['id'] === $predef,
				'immagine'     => $immagine['allegato_id'] > 0 ? $immagine : null,
				'alt_mancante' => $immagine['allegato_id'] > 0 && '' === $immagine['alt'],
			);
		}
		usort( $righe, static fn( array $a, array $b ): int => strcmp( $a['percorso'], $b['percorso'] ) );
		return new WP_REST_Response( $righe, 200 );
	}

	/**
	 * Anteprima o esecuzione della modifica.
	 *
	 * @param WP_REST_Request $request Richiesta REST in arrivo.
	 *
	 * @return WP_REST_Response|WP_Error
	 */
	public static function handle_modifica( WP_REST_Request $request ) {
		$id        = (int) $request->get_param( 'id' );
		$categorie = CategorieController::categorie();
		$per_id    = array_column( $categorie, null, 'id' );
		if ( ! isset( $per_id[ $id ] ) ) {
			/* translators: %d: category ID. */
			return new WP_Error( 'push_contempt_categoria_non_trovata', sprintf( __( 'No category with ID %d.', 'push-contempt' ), $id ), array( 'status' => 404 ) );
		}

		$attuale  = self::immagine_di( $id );
		$allegato = $request->get_param( 'allegato_id' );
		$alt      = $request->get_param( 'alt' );
		$nuovo    = array();
		if ( null !== $allegato ) {
			$allegato = (int) $allegato;
			$post     = get_post( $allegato );
			$esiste   = $post && 'attachment' === $post->post_type;
			$nuovo    = array(
				'esiste'        => $esiste,
				'e_immagine'    => $esiste && wp_attachment_is_image( $allegato ),
				'alt'           => $esiste ? (string) get_post_meta( $allegato, self::META_ALT, true ) : '',
				'condivisa_con' => $esiste ? self::altre_categorie_con( $allegato, $id ) : 0,
			);
		}

		$esito = ImmagineCategoria::pianifica(
			$attuale,
			array(
				'allegato_id' => $allegato,
				'rimuovi'     => (bool) $request->get_param( 'rimuovi' ),
				'alt'         => $alt,
			),
			$nuovo
		);
		if ( isset( $esito['errore'] ) ) {
			return new WP_Error( 'push_contempt_' . $esito['errore']['codice'], $esito['errore']['messaggio'], array( 'status' => $esito['errore']['stato'] ) );
		}
		$piano    = $esito['piano'];
		$base     = array(
			'id'       => $id,
			'nome'     => $per_id[ $id ]['nome'],
			'percorso' => SpostamentoCategoria::percorso( $categorie, $id ),
			'azione'   => $piano['azione'],
			'prima'    => array(
				'allegato_id' => $piano['allegato_prima'],
				'url'         => $attuale['url'],
				'alt'         => $piano['alt_prima'],
			),
			'avvisi'   => $piano['avvisi'],
		);
		$url_dopo = $piano['allegato_dopo'] > 0 ? wp_get_attachment_url( $piano['allegato_dopo'] ) : null;
		$dopo     = array(
			'allegato_id' => $piano['allegato_dopo'],
			'url'         => $url_dopo ? $url_dopo : null,
			'alt'         => $piano['alt_dopo'],
		);

		if ( $request->get_param( 'solo_anteprima' ) ) {
			return new WP_REST_Response(
				array_merge(
					$base,
					array(
						'solo_anteprima' => true,
						'dopo'           => $dopo,
					)
				),
				200
			);
		}

		if ( ImmagineCategoria::RIMUOVI === $piano['azione'] ) {
			delete_term_meta( $id, self::META_IMMAGINE );
		} else {
			if ( $piano['allegato_dopo'] !== $piano['allegato_prima'] ) {
				update_term_meta( $id, self::META_IMMAGINE, $piano['allegato_dopo'] );
			}
			if ( null !== $alt ) {
				if ( '' === $piano['alt_dopo'] ) {
					delete_post_meta( $piano['allegato_dopo'], self::META_ALT );
				} else {
					update_post_meta( $piano['allegato_dopo'], self::META_ALT, $piano['alt_dopo'] );
				}
			}
		}
		clean_term_cache( $id, 'product_cat' );
		do_action( 'litespeed_purge_all' ); // L'immagine compare nella pagina della categoria, nel negozio e nei blocchi della home.

		return new WP_REST_Response(
			array_merge(
				$base,
				array(
					'applicata' => true,
					'dopo'      => $dopo,
				)
			),
			200
		);
	}
}
