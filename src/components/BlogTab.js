import apiFetch from '@wordpress/api-fetch';
import {
	Button,
	CheckboxControl,
	ToggleControl,
	Notice,
	SelectControl,
	Spinner,
	TextControl,
	TextareaControl,
} from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import LinkProdotto from './LinkProdotto';
import MessaggioProntoAI from './MessaggioProntoAI';
import StatoCollegamentoAI from './StatoCollegamentoAI';
import useRestFetch from '../hooks/useRestFetch';
import { messaggioBlog } from '../lib/messaggioBlog';

const LINGUE = [
	{ label: 'Italiano', value: 'it' },
	{ label: 'English', value: 'en' },
	{ label: 'Français', value: 'fr' },
	{ label: 'Deutsch', value: 'de' },
	{ label: 'Español', value: 'es' },
];

const LUNGHEZZE = [ 600, 900, 1200, 1500, 2000 ].map( ( parole ) => ( {
	/* translators: %d: number of words. */
	label: sprintf( __( 'about %d words', 'push-contempt' ), parole ),
	value: String( parole ),
} ) );

/**
 * Le indicazioni del negozio per il blog (argomento, pubblico, tono, ...), salvate nel plugin:
 * le legge l'assistente AI con leggi_brief_blog, cosi' il messaggio da incollare resta corto.
 *
 * @param {Object}   props
 * @param {Function} props.onSalvato Chiamata con il brief salvato.
 */
function BriefBlog( { onSalvato } ) {
	const [ brief, setBrief ] = useState( null );
	const [ categorie, setCategorie ] = useState( [] );
	const [ errore, setErrore ] = useState( null );
	const [ salvato, setSalvato ] = useState( false );
	const [ inCorso, setInCorso ] = useState( false );

	useEffect( () => {
		apiFetch( { path: '/push-contempt/v1/blog/brief' } )
			.then( ( dati ) => {
				setBrief( dati );
				onSalvato( dati );
			} )
			.catch( ( err ) =>
				setErrore(
					err.message ||
						__( 'Error while loading the brief.', 'push-contempt' )
				)
			);
		apiFetch( { path: '/wp/v2/product_cat?per_page=100&_fields=id,name' } )
			.then( setCategorie )
			.catch( () => setCategorie( [] ) );
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [] );

	if ( errore ) {
		return (
			<Notice status="error" isDismissible={ false }>
				{ errore }
			</Notice>
		);
	}
	if ( ! brief ) {
		return <Spinner />;
	}

	const cambia = ( campo ) => ( valore ) => {
		setSalvato( false );
		setBrief( { ...brief, [ campo ]: valore } );
	};
	const cambiaCategoria = ( id, scelta ) => {
		const altre = brief.categorie_prodotti.filter( ( x ) => x !== id );
		cambia( 'categorie_prodotti' )( scelta ? [ ...altre, id ] : altre );
	};

	const salva = () => {
		setInCorso( true );
		setErrore( null );
		apiFetch( {
			path: '/push-contempt/v1/blog/brief',
			method: 'POST',
			data: brief,
		} )
			.then( ( dati ) => {
				setBrief( dati );
				onSalvato( dati );
				setSalvato( true );
			} )
			.catch( ( err ) =>
				setErrore(
					err.message || __( 'Saving failed.', 'push-contempt' )
				)
			)
			.finally( () => setInCorso( false ) );
	};

	return (
		<div style={ { maxWidth: '640px', marginBottom: '24px' } }>
			<h3 style={ { marginTop: 0 } }>
				{ __( 'Blog brief', 'push-contempt' ) }
			</h3>
			<TextControl
				label={ __( 'Topic', 'push-contempt' ) }
				help={ __(
					'What the blog must talk about (e.g. backpacks and trekking gear).',
					'push-contempt'
				) }
				value={ brief.argomento }
				onChange={ cambia( 'argomento' ) }
				__next40pxDefaultSize
			/>
			<TextControl
				label={ __( 'Audience', 'push-contempt' ) }
				help={ __(
					'Who it is aimed at (e.g. beginner hikers).',
					'push-contempt'
				) }
				value={ brief.pubblico }
				onChange={ cambia( 'pubblico' ) }
				__next40pxDefaultSize
			/>
			<TextControl
				label={ __( 'Tone', 'push-contempt' ) }
				help={ __(
					'How to write (e.g. friendly and practical, without jargon).',
					'push-contempt'
				) }
				value={ brief.tono }
				onChange={ cambia( 'tono' ) }
				__next40pxDefaultSize
			/>
			<div style={ { display: 'flex', gap: '16px', flexWrap: 'wrap' } }>
				<SelectControl
					label={ __( 'Language', 'push-contempt' ) }
					value={ brief.lingua }
					options={ LINGUE }
					onChange={ cambia( 'lingua' ) }
					__next40pxDefaultSize
				/>
				<SelectControl
					label={ __( 'Length', 'push-contempt' ) }
					value={ String( brief.lunghezza_parole ) }
					options={ LUNGHEZZE }
					onChange={ ( valore ) =>
						cambia( 'lunghezza_parole' )( Number( valore ) )
					}
					__next40pxDefaultSize
				/>
				<TextControl
					label={ __( 'Articles at a time', 'push-contempt' ) }
					type="number"
					min={ 1 }
					max={ 10 }
					value={ brief.n_articoli }
					onChange={ ( valore ) =>
						cambia( 'n_articoli' )( Number( valore ) )
					}
					__next40pxDefaultSize
				/>
			</div>

			{ categorie.length > 0 && (
				<fieldset
					style={ { margin: '8px 0 16px', border: 0, padding: 0 } }
				>
					<legend style={ { fontWeight: 600, marginBottom: '8px' } }>
						{ __(
							'Products to feature (no choice = the whole catalog)',
							'push-contempt'
						) }
					</legend>
					{ categorie.map( ( categoria ) => (
						<CheckboxControl
							key={ categoria.id }
							label={ categoria.name }
							checked={ brief.categorie_prodotti.includes(
								categoria.id
							) }
							onChange={ ( scelta ) =>
								cambiaCategoria( categoria.id, scelta )
							}
							__nextHasNoMarginBottom
						/>
					) ) }
				</fieldset>
			) }

			<ToggleControl
				label={ __( 'Optimize for AEO and GEO', 'push-contempt' ) }
				help={ __(
					'Writing designed for answer engines and AIs like ChatGPT or Perplexity: questions as subheadings with a short answer, lists, tables and FAQ. The rules are in the MCP server.',
					'push-contempt'
				) }
				checked={ brief.ottimizza_aeo_geo }
				onChange={ cambia( 'ottimizza_aeo_geo' ) }
				__nextHasNoMarginBottom
			/>

			<TextareaControl
				label={ __( 'Notes for the assistant', 'push-contempt' ) }
				help={ __(
					'Extra rules: what to avoid, how to mention the products, AEO/GEO directions...',
					'push-contempt'
				) }
				value={ brief.note }
				onChange={ cambia( 'note' ) }
				rows={ 4 }
			/>

			<Button
				variant="primary"
				onClick={ salva }
				isBusy={ inCorso }
				disabled={ inCorso }
			>
				{ __( 'Save brief', 'push-contempt' ) }
			</Button>
			{ salvato && (
				<span style={ { marginLeft: '12px' } }>
					{ __( 'Saved ✓', 'push-contempt' ) }
				</span>
			) }
		</div>
	);
}

/**
 * Bozze del blog in attesa di revisione: lo stato "draft" di WordPress e' l'elenco (vedi
 * BlogController::handle_elenco), niente tracciamento a parte. Un refresh manuale lascia
 * visibile la lista precedente.
 */
function BozzeBlog() {
	const {
		dati: articoli,
		errore,
		carica,
	} = useRestFetch( () => '/push-contempt/v1/blog/articoli?stato=draft' );

	return (
		<div style={ { marginTop: '32px', maxWidth: '780px' } }>
			<div
				style={ {
					display: 'flex',
					alignItems: 'center',
					gap: '8px',
					marginBottom: '8px',
				} }
			>
				<h3 style={ { margin: 0 } }>
					{ __( 'Draft articles', 'push-contempt' ) }
				</h3>
				<Button variant="link" onClick={ carica }>
					{ __( 'Update', 'push-contempt' ) }
				</Button>
			</div>
			<p style={ { marginBottom: '16px', color: '#50575e' } }>
				{ __(
					'Articles written by your AI assistant and not yet published: open them to review them (text, sources, images, SEO) and publish them from wp-admin when they are ready. Drafts must always be read by a person before going out.',
					'push-contempt'
				) }
			</p>

			{ errore && (
				<Notice status="error" isDismissible={ false }>
					{ errore }
				</Notice>
			) }

			{ ! articoli && ! errore && <Spinner /> }

			{ articoli && 0 === articoli.length && (
				<p>
					{ __(
						'No draft articles at the moment.',
						'push-contempt'
					) }
				</p>
			) }

			{ articoli && articoli.length > 0 && (
				<table className="widefat striped">
					<thead>
						<tr>
							<th>{ __( 'Title', 'push-contempt' ) }</th>
							<th>{ __( 'Words', 'push-contempt' ) }</th>
							<th>{ __( 'Internal links', 'push-contempt' ) }</th>
							<th>{ __( 'External links', 'push-contempt' ) }</th>
							<th>
								{ __( 'Linked products', 'push-contempt' ) }
							</th>
						</tr>
					</thead>
					<tbody>
						{ articoli.map( ( articolo ) => (
							<tr key={ articolo.id }>
								<td>
									<LinkProdotto id={ articolo.id }>
										{ articolo.titolo }
									</LinkProdotto>
								</td>
								<td>{ articolo.n_parole }</td>
								<td>{ articolo.n_link_interni ?? '—' }</td>
								<td>{ articolo.n_link_esterni ?? '—' }</td>
								<td>{ articolo.prodotti_collegati.length }</td>
							</tr>
						) ) }
					</tbody>
				</table>
			) }
		</div>
	);
}

/**
 * Blog: la scrittura richiede l'AI, che sta sul computer del cliente (il plugin non ne usa).
 * Questa tab salva il brief nel plugin, prepara il messaggio da incollare nella chat
 * dell'assistente e mostra le bozze che ha lasciato.
 *
 * @param {Object}   props
 * @param {Function} props.onNavigate Cambia tab (serve al link verso Impostazioni).
 */
export default function BlogTab( { onNavigate } ) {
	const [ brief, setBrief ] = useState( null );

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
					'Articles are not written from here: your AI assistant writes them (Claude Code, Cursor, Windsurf and the like, with push_contempt_mcp configured) and leaves them as drafts. Here you define what the blog must talk about, copy the message to paste in the chat and review the drafts.',
					'push-contempt'
				) }
			</p>

			<StatoCollegamentoAI onNavigate={ onNavigate } />

			<BriefBlog onSalvato={ setBrief } />

			{ brief && brief.compilato ? (
				<MessaggioProntoAI
					testo={ messaggioBlog(
						brief.n_articoli,
						brief.ottimizza_aeo_geo
					) }
				/>
			) : (
				brief && (
					<p style={ { color: '#50575e' } }>
						{ __(
							'Write the topic and save the brief to get the message ready.',
							'push-contempt'
						) }
					</p>
				)
			) }

			<BozzeBlog />
		</div>
	);
}
