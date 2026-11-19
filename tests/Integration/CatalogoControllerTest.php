<?php
/**
 * Test di /catalogo/riepilogo e /catalogo/esporta su WordPress e WooCommerce veri.
 *
 * @package PushContempt
 */

namespace PushContempt\Tests\Integration;

/**
 * Stati inclusi, cursore, categoria principale per prima, varianti, solo lettura e permessi.
 */
class CatalogoControllerTest extends RestTestCase {

	/**
	 * Crea un prodotto semplice.
	 *
	 * @param string $nome   Nome.
	 * @param string $stato  Stato.
	 * @param int[]  $cat_id Categorie.
	 */
	private function semplice( string $nome, string $stato = 'publish', array $cat_id = array() ): int {
		$prodotto = new \WC_Product_Simple();
		$prodotto->set_name( $nome );
		$prodotto->set_status( $stato );
		$prodotto->set_regular_price( '10' );
		$prodotto->set_description( '<p>Testo di ' . $nome . '</p>' );
		if ( array() !== $cat_id ) {
			$prodotto->set_category_ids( $cat_id );
		}
		return $prodotto->save();
	}

	/**
	 * Una categoria prodotto.
	 *
	 * @param string $nome  Nome.
	 * @param int    $madre Madre.
	 */
	private function categoria( string $nome, int $madre = 0 ): int {
		$termine = wp_insert_term( $nome, 'product_cat', array( 'parent' => $madre ) );
		$this->assertNotWPError( $termine );
		return (int) $termine['term_id'];
	}

	public function test_bozze_e_privati_inclusi_cestino_escluso(): void {
		$pubblicato = $this->semplice( 'Pubblicato' );
		$bozza      = $this->semplice( 'Bozza', 'draft' );
		$privato    = $this->semplice( 'Privato', 'private' );
		$cestino    = $this->semplice( 'Cestino' );
		wp_trash_post( $cestino );

		$ids = array_column( $this->richiesta( 'GET', '/catalogo/esporta' )->get_data()['prodotti'], 'id' );

		$this->assertSame( array( $pubblicato, $bozza, $privato ), $ids );
		$riepilogo = $this->richiesta( 'GET', '/catalogo/riepilogo' )->get_data();
		$this->assertSame( 3, $riepilogo['prodotti'] );
		$this->assertSame( 1, $riepilogo['prodotti_per_stato']['draft'] );
	}

	public function test_il_cursore_scorre_a_pagine_senza_ripetere(): void {
		$creati = array();
		for ( $i = 1; $i <= 5; $i++ ) {
			$creati[] = $this->semplice( "P$i" );
		}

		$visti = array();
		$dopo  = 0;
		do {
			$pagina = $this->richiesta(
				'GET',
				'/catalogo/esporta',
				array(
					'dopo_id' => $dopo,
					'quanti'  => 2,
				)
			)->get_data();
			$this->assertLessThanOrEqual( 2, count( $pagina['prodotti'] ) );
			$visti = array_merge( $visti, array_column( $pagina['prodotti'], 'id' ) );
			$dopo  = $pagina['ultimo_id'];
		} while ( ! $pagina['finito'] );

		$this->assertSame( $creati, $visti );
	}

	public function test_la_categoria_principale_e_la_prima_con_percorso(): void {
		$saldi     = $this->categoria( 'Saldi' );
		$abiti     = $this->categoria( 'Abiti' );
		$magliette = $this->categoria( 'Magliette', $abiti );
		$id        = $this->semplice( 'Maglia', 'publish', array( $saldi, $magliette ) );

		$dati = $this->richiesta( 'GET', '/catalogo/esporta', array( 'solo_id' => array( $id ) ) )->get_data()['prodotti'][0];

		$this->assertSame( array( 'Abiti', 'Magliette' ), $dati['categorie'][0]['percorso'] );
		$this->assertSame( array( 'Saldi' ), $dati['categorie'][1]['percorso'] );
	}

	public function test_la_primaria_di_yoast_vince(): void {
		$saldi     = $this->categoria( 'Saldi' );
		$abiti     = $this->categoria( 'Abiti' );
		$magliette = $this->categoria( 'Magliette', $abiti );
		$id        = $this->semplice( 'Maglia', 'publish', array( $saldi, $magliette ) );
		update_post_meta( $id, '_yoast_wpseo_primary_product_cat', $saldi );

		$dati = $this->richiesta( 'GET', '/catalogo/esporta', array( 'solo_id' => array( $id ) ) )->get_data()['prodotti'][0];

		$this->assertSame( array( 'Saldi' ), $dati['categorie'][0]['percorso'] );
	}

	public function test_campi_descrizione_seo_e_prezzo(): void {
		$id = $this->semplice( 'Con SEO' );
		update_post_meta( $id, '_yoast_wpseo_title', 'Titolo SEO' );
		update_post_meta( $id, '_yoast_wpseo_focuskw', 'parola' );

		$dati = $this->richiesta( 'GET', '/catalogo/esporta', array( 'solo_id' => array( $id ) ) )->get_data()['prodotti'][0];

		$this->assertSame( '10', $dati['prezzo_listino'] );
		$this->assertSame( '<p>Testo di Con SEO</p>', $dati['descrizione_html'] );
		$this->assertSame( 'Titolo SEO', $dati['seo']['titolo_seo'] );
		$this->assertSame( 'parola', $dati['seo']['parola_chiave_focus'] );
		$this->assertSame( 'simple', $dati['tipo'] );
	}

	public function test_un_variabile_ha_le_sue_varianti(): void {
		$felpa = $this->felpa();

		$dati = $this->richiesta( 'GET', '/catalogo/esporta', array( 'solo_id' => array( $felpa->get_id() ) ) )->get_data()['prodotti'][0];

		$this->assertSame( 'variable', $dati['tipo'] );
		$this->assertCount( 4, $dati['varianti'] );
		$this->assertSame( array( 'Colore', 'Taglia' ), array_column( $dati['attributi'], 'nome' ) );
		$this->assertTrue( $dati['attributi'][0]['per_varianti'] );
		$this->assertSame( array( 'Nero', 'Grigio' ), $dati['attributi'][0]['valori'] );
	}

	public function test_un_cliente_non_puo_leggere(): void {
		$this->accedi_come( 'customer' );

		$this->assertSame( 403, $this->richiesta( 'GET', '/catalogo/esporta' )->get_status() );
		$this->assertSame( 403, $this->richiesta( 'GET', '/catalogo/riepilogo' )->get_status() );
	}
}
