<?php
/**
 * Integration tests of the cache endpoint.
 *
 * @package PushContempt
 */

namespace PushContempt\Tests\Integration;

/**
 * POST /cache/svuota.
 */
class CacheControllerTest extends RestTestCase {

	/**
	 * Empties the object cache; the page cache only through a caching plugin that is there.
	 */
	public function test_svuota_la_object_cache_e_la_cache_di_pagina_se_c_e(): void {
		wp_cache_set( 'chiave', 'vecchio', 'push_contempt_test' );

		$dati = $this->richiesta( 'POST', '/cache/svuota' )->get_data();

		$this->assertTrue( $dati['svuotata'] );
		$this->assertContains( 'object_cache', $dati['cache'] );
		$this->assertNotContains( 'litespeed', $dati['cache'] );
		$this->assertFalse( wp_cache_get( 'chiave', 'push_contempt_test' ) );

		$chiamata = 0;
		add_action(
			'litespeed_purge_all',
			static function () use ( &$chiamata ) {
				++$chiamata;
			}
		);
		$dati = $this->richiesta( 'POST', '/cache/svuota' )->get_data();
		$this->assertContains( 'litespeed', $dati['cache'] );
		$this->assertSame( 1, $chiamata );
	}

	/**
	 * Nobody but those who manage the shop.
	 */
	public function test_serve_il_permesso_del_negozio(): void {
		$this->accedi_come( 'subscriber' );
		$this->assertSame( 403, $this->richiesta( 'POST', '/cache/svuota' )->get_status() );
		$this->accedi_come( '' );
		$this->assertSame( 401, $this->richiesta( 'POST', '/cache/svuota' )->get_status() );
	}
}
