import { Button, Notice, Spinner, TextControl } from '@wordpress/components';
import { createInterpolateElement, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import LinkProdotto from './LinkProdotto';
import MessaggioProntoAI from './MessaggioProntoAI';
import StatoCollegamentoAI from './StatoCollegamentoAI';
import useRestFetch from '../hooks/useRestFetch';
import { messaggioCarica } from '../lib/messaggioCarica';

/**
 * Testo tradotto con le parti in grassetto (<strong>) e in codice (<code>).
 *
 * @param {string} messaggio Testo con eventuali <strong> e <code>.
 */
function testo( messaggio ) {
	return createInterpolateElement( messaggio, {
		strong: <strong />,
		code: <code />,
	} );
}

/**
 * Prodotti creati da crea_prodotto e non ancora pubblicati: promemoria
 * persistente di cosa resta da rivedere. Non serve un tracciamento a parte,
 * lo stato "draft" di WooCommerce stesso e' l'elenco (vedi
 * ProdottiController::handle_bozze) - si ricarica da zero ogni volta che si
 * entra in questa tab, cosi' resta aggiornato dopo ogni nuova creazione.
 */
function ProdottiInBozza() {
	// caricamento non serve qui: a differenza delle altre tab-elenco, un
	// refresh manuale lascia visibile la lista precedente invece di
	// nasconderla dietro uno Spinner (nessun flash tra un "Aggiorna" e l'altro).
	const {
		dati: prodotti,
		errore,
		carica,
	} = useRestFetch( () => '/push-contempt/v1/prodotti/bozze' );

	return (
		<div style={ { marginTop: '32px', maxWidth: '640px' } }>
			<div
				style={ {
					display: 'flex',
					alignItems: 'center',
					gap: '8px',
					marginBottom: '8px',
				} }
			>
				<h3 style={ { margin: 0 } }>
					{ __( 'Draft products', 'push-contempt' ) }
				</h3>
				<Button variant="link" onClick={ carica }>
					{ __( 'Update', 'push-contempt' ) }
				</Button>
			</div>
			<p style={ { marginBottom: '16px', color: '#50575e' } }>
				{ __(
					'Products created by your AI assistant but not yet published: open each one to review it (text, images, SEO) and publish it from wp-admin when it is ready.',
					'push-contempt'
				) }
			</p>

			{ errore && (
				<Notice status="error" isDismissible={ false }>
					{ errore }
				</Notice>
			) }

			{ ! prodotti && ! errore && <Spinner /> }

			{ prodotti && 0 === prodotti.length && (
				<p>
					{ __(
						'No draft products at the moment.',
						'push-contempt'
					) }
				</p>
			) }

			{ prodotti && prodotti.length > 0 && (
				<ul>
					{ prodotti.map( ( prodotto ) => (
						<li key={ prodotto.id }>
							<LinkProdotto id={ prodotto.id }>
								{ prodotto.titolo }
							</LinkProdotto>
							{ 'variable' === prodotto.tipo &&
								` — ${ sprintf(
									/* translators: %d: number of variations. */
									_n(
										'variable, %d variation',
										'variable, %d variations',
										prodotto.numero_varianti,
										'push-contempt'
									),
									prodotto.numero_varianti
								) }` }
						</li>
					) ) }
				</ul>
			) }
		</div>
	);
}

/**
 * Caricamento prodotti: richiede testo libero ed estrazione di contenuto da
 * file sul computer del cliente, impossibile da un browser - serve il suo
 * assistente AI (Claude Code, Cursor, ecc. - con push_contempt_mcp
 * configurato, vedi tab Impostazioni). Questa tab non esegue nulla: prepara
 * il percorso cartella e il messaggio da incollare, e mostra se il bridge si
 * e' gia' collegato.
 */
export default function CaricaProdottiTab( { onNavigate } ) {
	const [ cartella, setCartella ] = useState( '' );

	return (
		<div style={ { marginTop: '16px' } }>
			<p
				style={ {
					maxWidth: '780px',
					marginBottom: '16px',
					color: '#50575e',
				} }
			>
				{ __(
					'The upload does not happen from here: it needs to read files on your computer and write the texts with AI, things a browser cannot do. Your AI assistant does it - Claude Code, Cursor, Windsurf and the like (with push_contempt_mcp configured - see the Settings tab if you have not done it yet). Below you prepare the path and the message to paste in the chat with your AI assistant.',
					'push-contempt'
				) }
			</p>

			<StatoCollegamentoAI onNavigate={ onNavigate } />

			<ol
				style={ {
					maxWidth: '640px',
					marginBottom: '16px',
					color: '#1e1e1e',
				} }
			>
				<li>
					{ __(
						'Find the products folder on your computer.',
						'push-contempt'
					) }
				</li>
				<li>
					{ __(
						'Copy its full path: on Windows, Shift + right click on the folder → "Copy as path"; on Mac, Option + right click → "Copy [folder] as Pathname" (or drag it onto a terminal, if you have one open).',
						'push-contempt'
					) }
				</li>
				<li>
					{ __(
						'Paste that path in the field below.',
						'push-contempt'
					) }
				</li>
			</ol>

			<div style={ { maxWidth: '640px', marginBottom: '16px' } }>
				<TextControl
					label={ __(
						'Path of the products folder',
						'push-contempt'
					) }
					value={ cartella }
					onChange={ setCartella }
					placeholder={ __(
						'/Users/name/Desktop/Products',
						'push-contempt'
					) }
					__next40pxDefaultSize
				/>
			</div>

			<MessaggioProntoAI testo={ messaggioCarica( cartella.trim() ) } />

			<details style={ { maxWidth: '640px', margin: '16px 0' } }>
				<summary style={ { cursor: 'pointer', fontWeight: 600 } }>
					{ __(
						'How to organize the folders (categories)',
						'push-contempt'
					) }
				</summary>
				<p>
					{ testo(
						__(
							'The folders are the <strong>mirror of the categories</strong> of WooCommerce, at any depth (up to 5 levels). A folder with the photos and a text file is a product; the folders above it are its categories, one inside the other:',
							'push-contempt'
						)
					) }
				</p>
				<pre
					style={ {
						background: '#f0f0f1',
						padding: '8px',
						whiteSpace: 'pre-wrap',
					} }
				>
					Prodotti/{ '\n' }└ Indumenti/{ '\n' }
					{ '  ' }└ Magliette/{ '\n' }
					{ '    ' }└ Maglietta rossa/ ←{ ' ' }
					{ __( 'photos + text file', 'push-contempt' ) }
				</pre>
				<p>
					{ __(
						'The missing categories are created in the right place (here Magliette inside Indumenti), the existing ones are reused, and the product goes in the lowest category.',
						'push-contempt'
					) }
				</p>
				<p>
					{ testo(
						__(
							'<strong>A category name can exist only once</strong> in the whole tree. If the same category appears in two places (among the folders, or between the folders and the site, for example Magliette both inside Indumenti and inside Sport) the upload of those products <strong>is stopped and the problem is reported to you</strong>, without creating anything: fix the folders or the categories and try again. Doubtful folders are reported too (with photos and subfolders together, or a product outside a category folder).',
							'push-contempt'
						)
					) }
				</p>
			</details>

			<details style={ { maxWidth: '640px', margin: '16px 0' } }>
				<summary style={ { cursor: 'pointer', fontWeight: 600 } }>
					{ __(
						'Products with variations (colors, memory, sizes)',
						'push-contempt'
					) }
				</summary>
				<p>
					{ testo(
						__(
							'A <strong>variable</strong> product has several variations of the same item. They are always created as drafts, with <strong>one price</strong> for all the variations and <strong>no stock</strong> (prices and stock for each single variation are changed later from wp-admin).',
							'push-contempt'
						)
					) }
				</p>
				<p>
					{ testo(
						__(
							"<strong>Precise way.</strong> In the product's text file write a single line with the attributes separated by <code>|</code> and the values separated by commas:",
							'push-contempt'
						)
					) }
				</p>
				<pre
					style={ {
						background: '#f0f0f1',
						padding: '8px',
						whiteSpace: 'pre-wrap',
					} }
				>
					varianti: Colore: Nero, Bianco | Memoria: 256 GB, 512 GB
				</pre>
				<p>
					{ testo(
						__(
							'The variations are all the combinations (here 4). Values and names cannot contain <code>|</code> or commas; at most 4 attributes and 50 variations.',
							'push-contempt'
						)
					) }
				</p>
				<p>
					{ testo(
						__(
							'<strong>Automatic way.</strong> Without that line the assistant tries to work out the variations from the free text. It is more convenient but it can make mistakes: misread a value, invent one, take a description for a variation. That is why before creating it must show you the <strong>preview</strong> (the variations that would be created) and wait for your ok. Always check it.',
							'push-contempt'
						)
					) }
				</p>
			</details>

			<ProdottiInBozza />
		</div>
	);
}
