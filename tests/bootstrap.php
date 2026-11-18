<?php
/**
 * Bootstrap of the unit tests (pure logic, no WordPress).
 *
 * The classes translate their messages with the gettext functions of WordPress: here
 * they return the source text (English), as WordPress does when no translation is loaded.
 *
 * @package PushContempt
 */

require_once dirname( __DIR__ ) . '/vendor/autoload.php';

if ( ! function_exists( '__' ) ) {
	/**
	 * Stand-in for __().
	 *
	 * @param string $text   Text.
	 * @param string $domain Text domain.
	 */
	function __( $text, $domain = 'default' ) { // phpcs:ignore
		return $text;
	}

	/**
	 * Stand-in for esc_html__() (the test texts contain no HTML).
	 *
	 * @param string $text   Text.
	 * @param string $domain Text domain.
	 */
	function esc_html__( $text, $domain = 'default' ) { // phpcs:ignore
		return $text;
	}

	/**
	 * Stand-in for _x().
	 *
	 * @param string $text    Text.
	 * @param string $context Context.
	 * @param string $domain  Text domain.
	 */
	function _x( $text, $context, $domain = 'default' ) { // phpcs:ignore
		return $text;
	}

	/**
	 * Stand-in for _n().
	 *
	 * @param string $single Singular.
	 * @param string $plural Plural.
	 * @param int    $number Number.
	 * @param string $domain Text domain.
	 */
	function _n( $single, $plural, $number, $domain = 'default' ) { // phpcs:ignore
		return 1 === (int) $number ? $single : $plural;
	}
}
