<?php
/**
 * REST endpoint to empty the site's caches after a change made by the MCP server.
 *
 * @package PushContempt
 */

namespace PushContempt\Rest;

use WP_REST_Response;

/**
 * Empties the caches that would keep showing old content after a write.
 *
 * Order matters: first the object cache (data read by WordPress), then the page cache
 * (already rendered HTML). The other way round, a visit in between could fill the page
 * cache again with stale data still in the object cache.
 *
 * The page cache is emptied only through the caching plugins the site really has: today
 * LiteSpeed Cache (its `litespeed_purge_all` action, which works inside a real HTTP
 * request like this one). Without one there is nothing else to empty.
 */
class CacheController {

	/**
	 * Registers the route (called on rest_api_init).
	 */
	public static function register(): void {
		register_rest_route(
			'push-contempt/v1',
			'/cache/svuota',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'handle' ),
				'permission_callback' => array( self::class, 'permission' ),
			)
		);
	}

	/**
	 * Only those who manage the shop.
	 */
	public static function permission(): bool {
		return current_user_can( 'manage_woocommerce' );
	}

	/**
	 * Empties object cache and page cache; `cache` lists what was emptied.
	 */
	public static function handle(): WP_REST_Response {
		$svuotate = array();
		if ( wp_cache_flush() ) {
			$svuotate[] = 'object_cache';
		}
		if ( has_action( 'litespeed_purge_all' ) ) {
			do_action( 'litespeed_purge_all' );
			$svuotate[] = 'litespeed';
		}
		return new WP_REST_Response(
			array(
				'svuotata' => true,
				'cache'    => $svuotate,
			)
		);
	}
}
