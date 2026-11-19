<?php
/**
 * Test di /categorie/immagini e /categorie/immagine su WordPress e WooCommerce veri.
 *
 * @package PushContempt
 */

namespace PushContempt\Tests\Integration;

use PushContempt\Rest\CategorieImmaginiController;

/**
 * Elenco, anteprima, applicazione, rifiuti e permessi.
 */
class CategorieImmaginiControllerTest extends RestTestCase {

	/**
	 * Crea una categoria prodotto.
	 *
	 * @param string $nome  Nome.
	 * @param int    $madre Categoria madre.
	 */
	private function categoria( string $nome, int $madre = 0 ): int {
		$termine = wp_insert_term( $nome, 'product_cat', array( 'parent' => $madre ) );
		$this->assertNotWPError( $termine );
		return (int) $termine['term_id'];
	}

	/**
	 * Un allegato immagine con l'ALT dato.
	 *
	 * @param string $alt   ALT iniziale.
	 * @param string $mime  Tipo del file.
	 */
	private function allegato( string $alt = '', string $mime = 'image/png' ): int {
		// Senza un file con l'estensione giusta WordPress non riconosce l'allegato come immagine.
		$id = self::factory()->attachment->create(
			array(
				'post_mime_type' => $mime,
				'file'           => 'application/pdf' === $mime ? 'documento.pdf' : 'immagine-' . wp_generate_password( 6, false ) . '.png',
			)
		);
		if ( '' !== $alt ) {
			update_post_meta( $id, CategorieImmaginiController::META_ALT, $alt );
		}
		return $id;
	}

	/**
	 * Chiama POST /categorie/immagine in JSON, come fa il server MCP.
	 *
	 * @param array $corpo Parametri.
	 */
	private function modifica( array $corpo ) {
		return $this->richiesta( 'POST', '/categorie/immagine', $corpo, true );
	}

	public function set_up(): void {
		parent::set_up();
		update_option( 'default_product_cat', $this->categoria( 'Senza categoria' ) );
	}

	public function test_l_elenco_dice_chi_ha_l_immagine_e_chi_ha_l_alt_mancante(): void {
		$con_alt   = $this->categoria( 'Con alt' );
		$senza_alt = $this->categoria( 'Senza alt' );
		$nessuna   = $this->categoria( 'Nessuna' );
		update_term_meta( $con_alt, 'thumbnail_id', $this->allegato( 'Un testo' ) );
		update_term_meta( $senza_alt, 'thumbnail_id', $this->allegato() );

		$righe = array_column( $this->richiesta( 'GET', '/categorie/immagini' )->get_data(), null, 'id' );

		$this->assertSame( 'Un testo', $righe[ $con_alt ]['immagine']['alt'] );
		$this->assertFalse( $righe[ $con_alt ]['alt_mancante'] );
		$this->assertTrue( $righe[ $senza_alt ]['alt_mancante'] );
		$this->assertNull( $righe[ $nessuna ]['immagine'] );

		$solo = array_column( $this->richiesta( 'GET', '/categorie/immagini', array( 'solo_senza_immagine' => true ) )->get_data(), 'id' );
		$this->assertContains( $nessuna, $solo );
		$this->assertNotContains( $con_alt, $solo );
	}

	public function test_l_anteprima_non_cambia_niente(): void {
		$categoria = $this->categoria( 'Magliette' );
		$allegato  = $this->allegato();

		$dati = $this->modifica( array( 'id' => $categoria, 'allegato_id' => $allegato, 'alt' => 'Magliette colorate' ) )->get_data();

		$this->assertTrue( $dati['solo_anteprima'] );
		$this->assertSame( $allegato, $dati['dopo']['allegato_id'] );
		$this->assertSame( '', (string) get_term_meta( $categoria, 'thumbnail_id', true ) );
		$this->assertSame( '', (string) get_post_meta( $allegato, CategorieImmaginiController::META_ALT, true ) );
	}

	public function test_imposta_l_immagine_e_l_alt(): void {
		$categoria = $this->categoria( 'Magliette' );
		$allegato  = $this->allegato();

		$dati = $this->modifica( array( 'id' => $categoria, 'allegato_id' => $allegato, 'alt' => 'Magliette colorate', 'solo_anteprima' => false ) )->get_data();

		$this->assertTrue( $dati['applicata'] );
		$this->assertSame( $allegato, (int) get_term_meta( $categoria, 'thumbnail_id', true ) );
		$this->assertSame( 'Magliette colorate', get_post_meta( $allegato, CategorieImmaginiController::META_ALT, true ) );
	}

	public function test_sostituisce_e_la_vecchia_resta_nella_libreria(): void {
		$categoria = $this->categoria( 'Magliette' );
		$vecchia   = $this->allegato( 'Vecchia' );
		$nuova     = $this->allegato( 'Nuova' );
		update_term_meta( $categoria, 'thumbnail_id', $vecchia );

		$dati = $this->modifica( array( 'id' => $categoria, 'allegato_id' => $nuova, 'solo_anteprima' => false ) )->get_data();

		$this->assertSame( $vecchia, $dati['prima']['allegato_id'] );
		$this->assertSame( $nuova, (int) get_term_meta( $categoria, 'thumbnail_id', true ) );
		$this->assertSame( 'attachment', get_post_type( $vecchia ) );
	}

	public function test_toglie_l_immagine_senza_cancellare_il_file(): void {
		$categoria = $this->categoria( 'Magliette' );
		$allegato  = $this->allegato( 'Testo' );
		update_term_meta( $categoria, 'thumbnail_id', $allegato );

		$dati = $this->modifica( array( 'id' => $categoria, 'rimuovi' => true, 'solo_anteprima' => false ) )->get_data();

		$this->assertTrue( $dati['applicata'] );
		$this->assertSame( '', (string) get_term_meta( $categoria, 'thumbnail_id', true ) );
		$this->assertSame( 'attachment', get_post_type( $allegato ) );
	}

	public function test_riscrive_solo_l_alt(): void {
		$categoria = $this->categoria( 'Magliette' );
		$allegato  = $this->allegato( 'Vecchio' );
		update_term_meta( $categoria, 'thumbnail_id', $allegato );

		$this->modifica( array( 'id' => $categoria, 'alt' => 'Magliette da uomo', 'solo_anteprima' => false ) );

		$this->assertSame( $allegato, (int) get_term_meta( $categoria, 'thumbnail_id', true ) );
		$this->assertSame( 'Magliette da uomo', get_post_meta( $allegato, CategorieImmaginiController::META_ALT, true ) );
	}

	public function test_un_alt_vuoto_lo_toglie(): void {
		$categoria = $this->categoria( 'Magliette' );
		$allegato  = $this->allegato( 'Vecchio' );
		update_term_meta( $categoria, 'thumbnail_id', $allegato );

		$this->modifica( array( 'id' => $categoria, 'alt' => '', 'solo_anteprima' => false ) );

		$this->assertSame( '', (string) get_post_meta( $allegato, CategorieImmaginiController::META_ALT, true ) );
	}

	public function test_l_anteprima_avvisa_se_l_immagine_e_di_altre_categorie(): void {
		$prima   = $this->categoria( 'Prima' );
		$seconda = $this->categoria( 'Seconda' );
		$allegato = $this->allegato( 'Condiviso' );
		update_term_meta( $prima, 'thumbnail_id', $allegato );

		$dati = $this->modifica( array( 'id' => $seconda, 'allegato_id' => $allegato, 'alt' => 'Diverso' ) )->get_data();

		$this->assertNotEmpty( $dati['avvisi'] );
		$this->assertStringContainsString( '1', implode( ' ', $dati['avvisi'] ) );
	}

	public function test_rifiuti(): void {
		$categoria = $this->categoria( 'Magliette' );
		$pdf       = $this->allegato( '', 'application/pdf' );

		$this->assertSame( 404, $this->modifica( array( 'id' => 999999, 'rimuovi' => true ) )->get_status() );
		$this->assertSame( 404, $this->modifica( array( 'id' => $categoria, 'allegato_id' => 999999 ) )->get_status() );
		$this->assertSame( 400, $this->modifica( array( 'id' => $categoria, 'allegato_id' => $pdf ) )->get_status() );
		$this->assertSame( 400, $this->modifica( array( 'id' => $categoria ) )->get_status() );
		$this->assertSame( 409, $this->modifica( array( 'id' => $categoria, 'rimuovi' => true ) )->get_status() );
		$this->assertSame( 409, $this->modifica( array( 'id' => $categoria, 'alt' => 'x' ) )->get_status() );
	}

	public function test_solo_chi_gestisce_il_negozio(): void {
		$categoria = $this->categoria( 'Magliette' );
		$this->accedi_come( 'customer' );

		$this->assertSame( 403, $this->richiesta( 'GET', '/categorie/immagini' )->get_status() );
		$this->assertSame( 403, $this->modifica( array( 'id' => $categoria, 'rimuovi' => true ) )->get_status() );
	}
}
