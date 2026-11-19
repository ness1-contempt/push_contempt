<?php
/**
 * Endpoint REST (sola lettura) per esportare il catalogo in locale.
 *
 * @package PushContempt
 */

namespace PushContempt\Rest;

use PushContempt\CategoriaPrincipale;
use WP_REST_Request;
use WP_REST_Response;

/**
 * Due rotte:
 * - `GET /catalogo/riepilogo`: quanti prodotti e immagini, dimensione stimata;
 * - `GET /catalogo/esporta`: i prodotti a pagine con cursore (`dopo_id`), tutti i dati
 *   utili per una copia locale (categorie con percorso, descrizioni, prezzi, scorte,
 *   SEO Yoast, varianti, immagini con URL e ALT).
 *
 * Non scrive niente. Il cestino e' escluso; bozze, privati e in revisione sono inclusi.
 * Solo API native di WordPress/WooCommerce, niente SQL diretto.
 */
class CatalogoController {

	const STATI = array( 'publish', 'draft', 'pending', 'private', 'future' );

	/**
	 * Registra le rotte REST (chiamato su rest_api_init).
	 */
	public static function register(): void {
		register_rest_route(
			'push-contempt/v1',
			'/catalogo/riepilogo',
			array(
				'methods'             => 'GET',
				'callback'            => array( self::class, 'handle_riepilogo' ),
				'permission_callback' => array( self::class, 'permission' ),
			)
		);
		register_rest_route(
			'push-contempt/v1',
			'/catalogo/esporta',
			array(
				'methods'             => 'GET',
				'callback'            => array( self::class, 'handle_esporta' ),
				'permission_callback' => array( self::class, 'permission' ),
				'args'                => array(
					'dopo_id' => array(
						'type'    => 'integer',
						'default' => 0,
					),
					'quanti'  => array(
						'type'    => 'integer',
						'default' => 20,
					),
					'max_px'  => array(
						'type'    => 'integer',
						'default' => 0,
					),
					'solo_id' => array(
						'type'    => 'array',
						'items'   => array( 'type' => 'integer' ),
						'default' => array(),
					),
				),
			)
		);
	}

	/**
	 * Solo chi gestisce il negozio.
	 */
	public static function permission(): bool {
		return current_user_can( 'manage_woocommerce' );
	}

	/**
	 * Gli id dei prodotti da esportare, in ordine crescente, dopo un certo id.
	 *
	 * @param int   $dopo_id Cursore: solo id maggiori.
	 * @param int   $quanti  Quanti al massimo (-1 = tutti).
	 * @param int[] $solo_id Se non vuoto, solo questi id.
	 *
	 * @return int[]
	 */
	private static function id_prodotti( int $dopo_id, int $quanti, array $solo_id = array() ): array {
		$filtro = static function ( string $where ) use ( $dopo_id ): string {
			global $wpdb;
			return $where . $wpdb->prepare( " AND {$wpdb->posts}.ID > %d", $dopo_id );
		};
		add_filter( 'posts_where', $filtro );
		$args = array(
			'post_type'        => 'product',
			'post_status'      => self::STATI,
			'posts_per_page'   => $quanti,
			'orderby'          => 'ID',
			'order'            => 'ASC',
			'fields'           => 'ids',
			'no_found_rows'    => true,
			'suppress_filters' => false,
		);
		if ( array() !== $solo_id ) {
			$args['post__in'] = array_map( 'intval', $solo_id );
		}
		$ids = get_posts( $args );
		remove_filter( 'posts_where', $filtro );
		return array_map( 'intval', $ids );
	}

	/**
	 * Id di tutte le immagini di un prodotto (principale, galleria, varianti), senza doppioni.
	 *
	 * @param \WC_Product $prodotto Il prodotto.
	 *
	 * @return int[]
	 */
	private static function id_immagini( \WC_Product $prodotto ): array {
		$ids = array_merge( array( $prodotto->get_image_id() ), $prodotto->get_gallery_image_ids() );
		if ( $prodotto instanceof \WC_Product_Variable ) {
			foreach ( $prodotto->get_children() as $figlio_id ) {
				$figlio = wc_get_product( $figlio_id );
				if ( $figlio ) {
					$ids[] = $figlio->get_image_id();
				}
			}
		}
		return array_values( array_unique( array_filter( array_map( 'intval', $ids ) ) ) );
	}

	/**
	 * Conteggi e dimensione stimata delle immagini originali.
	 */
	public static function handle_riepilogo(): WP_REST_Response {
		$conteggio = array();
		$immagini  = array();
		$byte      = 0;
		$ids       = self::id_prodotti( 0, -1 );
		foreach ( $ids as $id ) {
			$prodotto = wc_get_product( $id );
			if ( ! $prodotto ) {
				continue;
			}
			$stato               = $prodotto->get_status();
			$conteggio[ $stato ] = ( $conteggio[ $stato ] ?? 0 ) + 1;
			foreach ( self::id_immagini( $prodotto ) as $immagine_id ) {
				if ( isset( $immagini[ $immagine_id ] ) ) {
					continue;
				}
				$immagini[ $immagine_id ] = true;
				$file                     = get_attached_file( $immagine_id );
				if ( $file && file_exists( $file ) ) {
					$byte += (int) filesize( $file );
				}
			}
		}
		return new WP_REST_Response(
			array(
				'prodotti'                 => count( $ids ),
				'prodotti_per_stato'       => $conteggio,
				'immagini'                 => count( $immagini ),
				'dimensione_immagini_byte' => $byte,
			),
			200
		);
	}

	/**
	 * Una pagina di prodotti con tutti i dati per la copia locale.
	 *
	 * @param WP_REST_Request $request Richiesta REST in arrivo.
	 */
	public static function handle_esporta( WP_REST_Request $request ): WP_REST_Response {
		$dopo_id = max( 0, (int) $request->get_param( 'dopo_id' ) );
		$quanti  = min( 100, max( 1, (int) $request->get_param( 'quanti' ) ) );
		$max_px  = max( 0, (int) $request->get_param( 'max_px' ) );
		$solo_id = (array) $request->get_param( 'solo_id' );

		$ids      = self::id_prodotti( $dopo_id, $quanti, $solo_id );
		$prodotti = array();
		foreach ( $ids as $id ) {
			$prodotto = wc_get_product( $id );
			if ( $prodotto ) {
				$prodotti[] = self::dati_prodotto( $prodotto, $max_px );
			}
		}

		return new WP_REST_Response(
			array(
				'prodotti'  => $prodotti,
				'ultimo_id' => array() === $ids ? $dopo_id : max( $ids ),
				'finito'    => count( $ids ) < $quanti,
			),
			200
		);
	}

	/**
	 * Percorso (nomi dalla radice) di una categoria prodotto.
	 *
	 * @param int $termine_id Id della categoria.
	 *
	 * @return string[]
	 */
	private static function percorso_categoria( int $termine_id ): array {
		$percorso = array();
		$corrente = $termine_id;
		$giri     = 0;
		while ( $corrente > 0 && $giri < 10 ) {
			$termine = get_term( $corrente, 'product_cat' );
			if ( ! $termine || is_wp_error( $termine ) ) {
				break;
			}
			array_unshift( $percorso, html_entity_decode( $termine->name, ENT_QUOTES, 'UTF-8' ) );
			$corrente = (int) $termine->parent;
			++$giri;
		}
		return $percorso;
	}

	/**
	 * Dati di un'immagine allegata.
	 *
	 * @param int    $id     Id dell'allegato.
	 * @param string $ruolo  principale|galleria|variante.
	 * @param int    $ordine Posizione.
	 * @param int    $max_px Larghezza massima (0 = originale).
	 */
	private static function dati_immagine( int $id, string $ruolo, int $ordine, int $max_px ): array {
		$url_originale = (string) wp_get_attachment_url( $id );
		$url           = $url_originale;
		$meta          = wp_get_attachment_metadata( $id );
		if ( $max_px > 0 && is_array( $meta ) && ! empty( $meta['width'] ) && (int) $meta['width'] > $max_px ) {
			$migliore = 0;
			foreach ( (array) ( $meta['sizes'] ?? array() ) as $misura ) {
				$larghezza = (int) ( $misura['width'] ?? 0 );
				if ( $larghezza <= $max_px && $larghezza > $migliore && ! empty( $misura['file'] ) ) {
					$migliore = $larghezza;
					$url      = trailingslashit( dirname( $url_originale ) ) . $misura['file'];
				}
			}
		}
		$file = get_attached_file( $id );
		return array(
			'id_media'        => $id,
			'ruolo'           => $ruolo,
			'ordine'          => $ordine,
			'url'             => $url,
			'url_originale'   => $url_originale,
			'nome_file'       => $file ? basename( $file ) : basename( $url_originale ),
			'alt'             => (string) get_post_meta( $id, '_wp_attachment_image_alt', true ),
			'titolo'          => html_entity_decode( (string) get_the_title( $id ), ENT_QUOTES, 'UTF-8' ),
			'dimensione_byte' => ( $file && file_exists( $file ) ) ? (int) filesize( $file ) : null,
		);
	}

	/**
	 * Tutti i dati utili di un prodotto.
	 *
	 * @param \WC_Product $prodotto Il prodotto.
	 * @param int         $max_px   Larghezza massima delle immagini (0 = originali).
	 */
	private static function dati_prodotto( \WC_Product $prodotto, int $max_px ): array {
		$id = $prodotto->get_id();

		$categorie = array();
		foreach ( $prodotto->get_category_ids() as $termine_id ) {
			$categorie[] = array(
				'id'       => (int) $termine_id,
				'percorso' => self::percorso_categoria( (int) $termine_id ),
			);
		}
		$principale = CategoriaPrincipale::indice( $categorie, (int) get_post_meta( $id, '_yoast_wpseo_primary_product_cat', true ) );
		if ( null !== $principale ) {
			$scelta = $categorie[ $principale ];
			unset( $categorie[ $principale ] );
			array_unshift( $categorie, $scelta );
			$categorie = array_values( $categorie );
		}

		$immagini = array();
		$viste    = array();
		$ordine   = 0;
		$aggiungi = static function ( int $immagine_id, string $ruolo ) use ( &$immagini, &$viste, &$ordine, $max_px ): void {
			if ( $immagine_id > 0 && ! isset( $viste[ $immagine_id ] ) ) {
				$viste[ $immagine_id ] = true;
				$immagini[]            = self::dati_immagine( $immagine_id, $ruolo, ++$ordine, $max_px );
			}
		};
		$aggiungi( (int) $prodotto->get_image_id(), 'principale' );
		foreach ( $prodotto->get_gallery_image_ids() as $immagine_id ) {
			$aggiungi( (int) $immagine_id, 'galleria' );
		}

		$attributi = array();
		foreach ( $prodotto->get_attributes() as $attributo ) {
			if ( ! $attributo instanceof \WC_Product_Attribute ) {
				continue;
			}
			$attributi[] = array(
				'nome'         => wc_attribute_label( $attributo->get_name() ),
				'valori'       => array_values( array_map( 'strval', $attributo->is_taxonomy() ? wc_get_product_terms( $id, $attributo->get_name(), array( 'fields' => 'names' ) ) : $attributo->get_options() ) ),
				'per_varianti' => (bool) $attributo->get_variation(),
				'visibile'     => (bool) $attributo->get_visible(),
			);
		}

		$varianti = array();
		if ( $prodotto instanceof \WC_Product_Variable ) {
			foreach ( $prodotto->get_children() as $figlio_id ) {
				$figlio = wc_get_product( $figlio_id );
				if ( ! $figlio instanceof \WC_Product_Variation ) {
					continue;
				}
				$aggiungi( (int) $figlio->get_image_id(), 'variante' );
				$varianti[] = array(
					'id'             => $figlio->get_id(),
					'stato'          => $figlio->get_status(),
					'sku'            => $figlio->get_sku(),
					'prezzo_listino' => $figlio->get_regular_price(),
					'prezzo_saldo'   => $figlio->get_sale_price(),
					'scorte'         => array(
						'gestite'  => (bool) $figlio->get_manage_stock(),
						'quantita' => $figlio->get_stock_quantity(),
						'stato'    => $figlio->get_stock_status(),
					),
					'attributi'      => $figlio->get_attributes(),
					'id_immagine'    => (int) $figlio->get_image_id(),
				);
			}
		}

		$tag = wp_get_post_terms( $id, 'product_tag', array( 'fields' => 'names' ) );

		return array(
			'id'                     => $id,
			'nome'                   => html_entity_decode( $prodotto->get_name(), ENT_QUOTES, 'UTF-8' ),
			'slug'                   => $prodotto->get_slug(),
			'stato'                  => $prodotto->get_status(),
			'tipo'                   => $prodotto->get_type(),
			'sku'                    => $prodotto->get_sku(),
			'prezzo_listino'         => $prodotto->get_regular_price(),
			'prezzo_scontato'        => $prodotto->get_sale_price(),
			'saldo_dal'              => $prodotto->get_date_on_sale_from() ? $prodotto->get_date_on_sale_from()->date( 'c' ) : null,
			'saldo_al'               => $prodotto->get_date_on_sale_to() ? $prodotto->get_date_on_sale_to()->date( 'c' ) : null,
			'scorte'                 => array(
				'gestite'  => (bool) $prodotto->get_manage_stock(),
				'quantita' => $prodotto->get_stock_quantity(),
				'stato'    => $prodotto->get_stock_status(),
			),
			'peso'                   => $prodotto->get_weight(),
			'dimensioni'             => array(
				'lunghezza' => $prodotto->get_length(),
				'larghezza' => $prodotto->get_width(),
				'altezza'   => $prodotto->get_height(),
			),
			'categorie'              => $categorie,
			'tag'                    => is_wp_error( $tag ) ? array() : array_values( $tag ),
			'attributi'              => $attributi,
			'varianti'               => $varianti,
			'seo'                    => array(
				'titolo_seo'          => (string) get_post_meta( $id, '_yoast_wpseo_title', true ),
				'meta_description'    => (string) get_post_meta( $id, '_yoast_wpseo_metadesc', true ),
				'parola_chiave_focus' => (string) get_post_meta( $id, '_yoast_wpseo_focuskw', true ),
			),
			'immagini'               => $immagini,
			'descrizione_html'       => $prodotto->get_description(),
			'descrizione_breve_html' => $prodotto->get_short_description(),
			'data_creazione'         => $prodotto->get_date_created() ? $prodotto->get_date_created()->date( 'c' ) : null,
			'data_modifica'          => $prodotto->get_date_modified() ? $prodotto->get_date_modified()->date( 'c' ) : null,
			'link_pubblico'          => get_permalink( $id ),
		);
	}
}
