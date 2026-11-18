/**
 * Spiegazioni per l'utente della tab SEO. Due argomenti, ciascuno vicino alla
 * parte di schermata che descrive: le versioni dei campi SEO ("versioni") e il
 * confronto con i siti analizzati ("concorrenti"). Sono a scomparsa, chiuse di
 * default, cosi' non occupano spazio a chi le conosce gia'.
 */
import { createInterpolateElement } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
const STILE_DETTAGLIO = {
	maxWidth: '780px',
	margin: '0 0 16px',
	padding: '8px 14px',
	background: '#fff',
	border: '1px solid #dcdcde',
	borderLeft: '4px solid #2271b1',
};

const STILE_ELENCO = { margin: '6px 0 6px 18px', listStyle: 'disc' };

/**
 * Testo tradotto con le parti in grassetto (<strong>) del messaggio.
 *
 * @param {string} messaggio Testo con eventuali <strong>...</strong>.
 */
function testo( messaggio ) {
	return createInterpolateElement( messaggio, { strong: <strong /> } );
}

function Versioni() {
	return (
		<>
			<p>
				{ testo(
					__(
						'Every time your AI assistant writes the SEO title, meta description and keyword of a product, the plugin keeps track of <strong>three versions</strong>, so you never lose anything:',
						'push-contempt'
					)
				) }
			</p>
			<ul style={ STILE_ELENCO }>
				<li>
					{ testo(
						__(
							'<strong>Base</strong>: the starting point, how the product was before the first intervention (normally what you had in Yoast). It does not change while you work. You can redefine it yourself with «Use the current one as the new base»: from that moment the base is no longer the Yoast original, and that state can no longer be recovered.',
							'push-contempt'
						)
					) }
				</li>
				<li>
					{ testo(
						__(
							'<strong>Previous</strong>: the version you come from, i.e. the one there was before the last change, including corrections made by hand in Yoast.',
							'push-contempt'
						)
					) }
				</li>
				<li>
					{ testo(
						__(
							'<strong>Current</strong>: the one in use now in Yoast, the same one Google sees.',
							'push-contempt'
						)
					) }
				</li>
			</ul>
			<p>
				{ testo(
					__(
						"<strong>How to use it.</strong> In the «Versions» column click «Show versions» on a product's row: you see the three versions side by side, with who wrote them (e.g. «competitor x.it» or «manual edit») and when. «Back to the base» and «Back to the previous» put those texts back in Yoast. The version you leave becomes the «previous», so you can always go back. For several products at once tick «Select» and use the bar that appears above the table. Before every action you are asked for a confirmation.",
						'push-contempt'
					)
				) }
			</p>
			<p>
				{ testo(
					__(
						'<strong>Good to know.</strong> The versions concern only the three SEO fields, not the product description. A product appears with versions only after the plugin has written its SEO fields at least once; until then there is a dash in the column.',
						'push-contempt'
					)
				) }
			</p>
		</>
	);
}

function Concorrenti() {
	return (
		<>
			<p>
				{ __(
					"Here appear the sites you had your AI assistant analyze, with a score from 0 to 9 per area. It helps to understand how the competitors' sites are built and where yours can improve.",
					'push-contempt'
				) }
			</p>
			<ol style={ { margin: '6px 0 6px 18px', listStyle: 'decimal' } }>
				<li>
					{ testo(
						__(
							'<strong>Ask for the analysis</strong> to your AI assistant, for example: «Analyze the site https://… and tell me how its SEO is». The analysis runs on your computer, not on your site, and takes from a few tens of seconds to a couple of minutes.',
							'push-contempt'
						)
					) }
				</li>
				<li>
					{ testo(
						__(
							"<strong>See the result here.</strong> Click a site's name to see the evidence behind each score (e.g. «meta descriptions with own text: 3 out of 14») and the limits that lowered an area.",
							'push-contempt'
						)
					) }
				</li>
				<li>
					{ testo(
						__(
							'<strong>Have your own site analyzed too.</strong> It appears first as «Your site» and for the others you see the difference area by area: (+2) means two points better than you, (−1) one point worse.',
							'push-contempt'
						)
					) }
				</li>
				<li>
					{ testo(
						__(
							"<strong>You decide how to use it.</strong> Tick the products in the table above and go to the «Rewrite with inspiration from a competitor» panel: choose the site, the areas to take inspiration from (SEO titles and/or meta description) and, if you want, up to which level of similarity you accept (from 0, none, to 9, copy). The panel prepares a message to paste to your assistant, which writes original texts and checks them before applying them: if you have not set a level, you choose it after seeing the results and nothing is applied before. The changes carry the competitor's name and you can undo them from the versions.",
							'push-contempt'
						)
					) }
				</li>
			</ol>
			<p>
				{ testo(
					__(
						"<strong>What the score measures.</strong> The site's SEO structure: titles, meta descriptions, headings, structured data, content and technical aspects, on a sample of pages. It does not measure ranking, authority, speed or quality of the texts, and it is only a reference: a mediocre site can be a good model for a single area. Of the analyzed site only the scores stay here, never its texts.",
						'push-contempt'
					)
				) }
			</p>
		</>
	);
}

/**
 * @param {Object} props
 * @param {string} props.argomento "versioni" o "concorrenti".
 */
export default function GuidaSeo( { argomento } ) {
	const titolo =
		'versioni' === argomento
			? __( 'How versions work', 'push-contempt' )
			: __(
					'How to use the comparison with competitors',
					'push-contempt'
			  );
	return (
		<details style={ STILE_DETTAGLIO }>
			<summary
				style={ {
					cursor: 'pointer',
					fontWeight: 600,
					padding: '4px 0',
				} }
			>
				{ titolo }
			</summary>
			<div style={ { padding: '4px 0 6px' } }>
				{ 'versioni' === argomento ? <Versioni /> : <Concorrenti /> }
			</div>
		</details>
	);
}
