import { __, _n, sprintf } from '@wordpress/i18n';

/**
 * Messaggio pronto per l'assistente AI del cliente: scrivere articoli per il blog e salvarli in
 * bozza. Brief, prodotti e articoli gia' presenti li legge l'assistente dal plugin con i suoi
 * tool (leggi_brief_blog, contesto_blog): qui si dicono solo le regole che non devono saltare.
 *
 * @param {number}  nArticoli Quanti articoli scrivere in questa sessione.
 * @param {boolean} aeoGeo    Se nel brief e' attiva l'ottimizzazione AEO/GEO.
 * @return {string} Il messaggio da copiare.
 */
export function messaggioBlog( nArticoli, aeoGeo = true ) {
	const quanti =
		1 === nArticoli
			? __( 'an article', 'push-contempt' )
			: sprintf(
					/* translators: %d: number of articles. */ _n(
						'%d article',
						'%d articles',
						nArticoli,
						'push-contempt'
					),
					nArticoli
			  );
	return (
		sprintf(
			/* translators: %s: how many articles ("an article", "3 articles"). */
			__(
				"Write %s for the shop's blog and save them as drafts. Start from leggi_brief_blog and contesto_blog: topic, audience, tone, length, products and existing articles are saved in the plugin.",
				'push-contempt'
			),
			quanti
		) +
		'\n\n' +
		__(
			'Before writing, propose the plan to me (for each article title, key phrase and products to link, without repeating topics already covered) and wait for my ok.',
			'push-contempt'
		) +
		'\n\n' +
		( aeoGeo
			? __(
					'Optimize each article for AEO and GEO following the rules you find in leggi_brief_blog (regole_aeo_geo): questions as subheadings with a short answer, lists, tables, FAQ.',
					'push-contempt'
			  ) + '\n\n'
			: '' ) +
		__(
			"Then write each article in HTML with H2/H3, using only information you can verify (look for sources on the web and link at least one): no invented data, statistics, quotes or product features, and no prices in the text. Link the products with the addresses from contesto_blog. Images must not be generated: use the products' ones or the ones I point you to, with a descriptive ALT.",
			'push-contempt'
		) +
		'\n\n' +
		__(
			'Save with crea_articolo_bozza, fix the warnings it returns and at the end report to me for each article title, words, links and edit address. Do not publish anything: I review and publish the drafts myself.',
			'push-contempt'
		)
	);
}
