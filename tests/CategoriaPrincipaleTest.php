<?php
/**
 * Test della scelta della categoria principale (export del catalogo).
 *
 * @package PushContempt
 */

namespace PushContempt\Tests;

use PHPUnit\Framework\TestCase;
use PushContempt\CategoriaPrincipale;

/**
 * Logica pura: nessun bootstrap WordPress.
 */
class CategoriaPrincipaleTest extends TestCase {

	/**
	 * Elenco vuoto: nessuna principale.
	 */
	public function test_elenco_vuoto(): void {
		$this->assertNull( CategoriaPrincipale::indice( array() ) );
	}

	/**
	 * Vince la piu' profonda.
	 */
	public function test_vince_la_piu_profonda(): void {
		$categorie = array(
			array(
				'id'       => 1,
				'percorso' => array( 'Saldi' ),
			),
			array(
				'id'       => 2,
				'percorso' => array( 'Indumenti', 'Magliette' ),
			),
		);
		$this->assertSame( 1, CategoriaPrincipale::indice( $categorie ) );
	}

	/**
	 * A parita' di profondita' la prima.
	 */
	public function test_a_parita_la_prima(): void {
		$categorie = array(
			array(
				'id'       => 5,
				'percorso' => array( 'A', 'B' ),
			),
			array(
				'id'       => 6,
				'percorso' => array( 'C', 'D' ),
			),
		);
		$this->assertSame( 0, CategoriaPrincipale::indice( $categorie ) );
	}

	/**
	 * La primaria di Yoast batte la profondita'; se non e' tra le categorie, si ignora.
	 */
	public function test_primaria_yoast(): void {
		$categorie = array(
			array(
				'id'       => 1,
				'percorso' => array( 'Saldi' ),
			),
			array(
				'id'       => 2,
				'percorso' => array( 'Indumenti', 'Magliette' ),
			),
		);
		$this->assertSame( 0, CategoriaPrincipale::indice( $categorie, 1 ) );
		$this->assertSame( 1, CategoriaPrincipale::indice( $categorie, 99 ) );
	}
}
