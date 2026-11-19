<?php
/**
 * Test delle regole per l'immagine di una categoria.
 *
 * @package PushContempt
 */

namespace PushContempt\Tests;

use PHPUnit\Framework\TestCase;
use PushContempt\ImmagineCategoria;

/**
 * Logica pura: nessun bootstrap WordPress.
 */
class ImmagineCategoriaTest extends TestCase {

	/**
	 * Un allegato nuovo valido.
	 *
	 * @param array $extra Valori da cambiare.
	 */
	private function nuovo( array $extra = array() ): array {
		return array_merge(
			array(
				'esiste'        => true,
				'e_immagine'    => true,
				'alt'           => '',
				'condivisa_con' => 0,
			),
			$extra
		);
	}

	public function test_imposta_un_immagine_su_una_categoria_senza(): void {
		$esito = ImmagineCategoria::pianifica(
			array( 'allegato_id' => 0, 'alt' => '' ),
			array( 'allegato_id' => 50, 'alt' => '  Magliette   da <b>uomo</b> ' ),
			$this->nuovo()
		);
		$piano = $esito['piano'];
		$this->assertSame( ImmagineCategoria::IMPOSTA, $piano['azione'] );
		$this->assertSame( 50, $piano['allegato_dopo'] );
		$this->assertSame( 'Magliette da uomo', $piano['alt_dopo'] );
		$this->assertSame( array(), $piano['avvisi'] );
	}

	public function test_senza_alt_avvisa(): void {
		$esito = ImmagineCategoria::pianifica( array( 'allegato_id' => 0, 'alt' => '' ), array( 'allegato_id' => 50 ), $this->nuovo() );
		$this->assertCount( 1, $esito['piano']['avvisi'] );
	}

	public function test_usa_l_alt_che_l_allegato_ha_gia(): void {
		$esito = ImmagineCategoria::pianifica( array( 'allegato_id' => 0, 'alt' => '' ), array( 'allegato_id' => 50 ), $this->nuovo( array( 'alt' => 'Cover rosse' ) ) );
		$this->assertSame( 'Cover rosse', $esito['piano']['alt_dopo'] );
		$this->assertSame( array(), $esito['piano']['avvisi'] );
	}

	public function test_sostituire_dice_che_la_vecchia_resta_in_libreria(): void {
		$esito = ImmagineCategoria::pianifica( array( 'allegato_id' => 40, 'alt' => 'Vecchia' ), array( 'allegato_id' => 50, 'alt' => 'Nuova' ), $this->nuovo() );
		$this->assertSame( 40, $esito['piano']['allegato_prima'] );
		$this->assertStringContainsString( '40', implode( ' ', $esito['piano']['avvisi'] ) );
	}

	public function test_alt_di_un_immagine_condivisa_avvisa(): void {
		$esito = ImmagineCategoria::pianifica(
			array( 'allegato_id' => 0, 'alt' => '' ),
			array( 'allegato_id' => 50, 'alt' => 'Nuovo testo' ),
			$this->nuovo( array( 'alt' => 'Vecchio testo', 'condivisa_con' => 2 ) )
		);
		$this->assertStringContainsString( '2', implode( ' ', $esito['piano']['avvisi'] ) );
	}

	public function test_alt_troppo_lungo_avvisa(): void {
		$esito = ImmagineCategoria::pianifica( array( 'allegato_id' => 0, 'alt' => '' ), array( 'allegato_id' => 50, 'alt' => str_repeat( 'a', 126 ) ), $this->nuovo() );
		$this->assertCount( 1, $esito['piano']['avvisi'] );
	}

	public function test_rimuove(): void {
		$esito = ImmagineCategoria::pianifica( array( 'allegato_id' => 40, 'alt' => 'x' ), array( 'rimuovi' => true ) );
		$this->assertSame( ImmagineCategoria::RIMUOVI, $esito['piano']['azione'] );
		$this->assertSame( 0, $esito['piano']['allegato_dopo'] );
	}

	public function test_solo_alt(): void {
		$esito = ImmagineCategoria::pianifica( array( 'allegato_id' => 40, 'alt' => 'Vecchio' ), array( 'alt' => 'Nuovo' ) );
		$this->assertSame( ImmagineCategoria::SOLO_ALT, $esito['piano']['azione'] );
		$this->assertSame( 40, $esito['piano']['allegato_dopo'] );
		$this->assertSame( 'Nuovo', $esito['piano']['alt_dopo'] );
	}

	public function test_alt_vuoto_lo_toglie_ma_avvisa(): void {
		$esito = ImmagineCategoria::pianifica( array( 'allegato_id' => 40, 'alt' => 'Vecchio' ), array( 'alt' => '' ) );
		$this->assertSame( '', $esito['piano']['alt_dopo'] );
		$this->assertNotEmpty( $esito['piano']['avvisi'] );
	}

	/**
	 * @dataProvider casi_rifiutati
	 *
	 * @param array  $attuale   Immagine di ora.
	 * @param array  $richiesta Richiesta.
	 * @param array  $nuovo     Dati dell'allegato nuovo.
	 * @param string $codice    Codice d'errore atteso.
	 * @param int    $stato     Stato HTTP atteso.
	 */
	public function test_rifiuti( array $attuale, array $richiesta, array $nuovo, string $codice, int $stato ): void {
		$esito = ImmagineCategoria::pianifica( $attuale, $richiesta, $nuovo );
		$this->assertArrayNotHasKey( 'piano', $esito );
		$this->assertSame( $codice, $esito['errore']['codice'] );
		$this->assertSame( $stato, $esito['errore']['stato'] );
	}

	/**
	 * Richieste da rifiutare.
	 */
	public function casi_rifiutati(): array {
		$senza = array( 'allegato_id' => 0, 'alt' => '' );
		$con   = array( 'allegato_id' => 40, 'alt' => 'Testo' );
		return array(
			'niente da fare'              => array( $con, array(), array(), 'richiesta_vuota', 400 ),
			'rimuovi e nuova immagine'    => array( $con, array( 'rimuovi' => true, 'allegato_id' => 50 ), $this->nuovo(), 'richiesta_ambigua', 400 ),
			'rimuovi e alt'               => array( $con, array( 'rimuovi' => true, 'alt' => 'x' ), array(), 'richiesta_ambigua', 400 ),
			'rimuovi senza immagine'      => array( $senza, array( 'rimuovi' => true ), array(), 'nessuna_immagine', 409 ),
			'alt senza immagine'          => array( $senza, array( 'alt' => 'x' ), array(), 'nessuna_immagine', 409 ),
			'alt uguale'                  => array( $con, array( 'alt' => ' Testo ' ), array(), 'nessuna_modifica', 409 ),
			'allegato inesistente'        => array( $senza, array( 'allegato_id' => 9 ), array( 'esiste' => false ), 'allegato_non_trovato', 404 ),
			'allegato non immagine'       => array( $senza, array( 'allegato_id' => 9 ), $this->nuovo( array( 'e_immagine' => false ) ), 'non_e_un_immagine', 400 ),
			'stessa immagine'             => array( $con, array( 'allegato_id' => 40 ), $this->nuovo(), 'nessuna_modifica', 409 ),
			'stessa immagine e stesso alt' => array( $con, array( 'allegato_id' => 40, 'alt' => 'Testo' ), $this->nuovo(), 'nessuna_modifica', 409 ),
		);
	}
}
