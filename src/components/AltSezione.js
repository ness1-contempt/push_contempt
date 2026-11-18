import apiFetch from '@wordpress/api-fetch';
import {
	Button,
	Notice,
	SelectControl,
	Spinner,
	TextControl,
} from '@wordpress/components';
import { Fragment, useState } from '@wordpress/element';
import { __, _x, sprintf } from '@wordpress/i18n';
import CellaTipoPrezzo from './CellaTipoPrezzo';
import LinkProdotto from './LinkProdotto';
import MessaggioProntoAI from './MessaggioProntoAI';
import useRestFetch from '../hooks/useRestFetch';
import { messaggioAlt } from '../lib/messaggiContenuti';

const ETICHETTE_RUOLO = {
	principale: __( 'featured image', 'push-contempt' ),
	galleria: __( 'gallery', 'push-contempt' ),
	variante: __( 'image of a variation', 'push-contempt' ),
};

const OPZIONI_FILTRO = [
	{
		label: __(
			'Only with problems (missing ALT or without keyword)',
			'push-contempt'
		),
		value: 'problemi',
	},
	{
		label: __( 'All products with images', 'push-contempt' ),
		value: 'tutti',
	},
];

const FILTRI = {
	problemi: ( prodotto ) =>
		prodotto.mancanti + prodotto.senza_parola_chiave > 0,
	tutti: ( prodotto ) => prodotto.numero_immagini > 0,
};

const PROBLEMI = {
	mancante: __( 'Missing ALT', 'push-contempt' ),
	senza_parola_chiave: __( 'Keyword missing', 'push-contempt' ),
};

/**
 * Le immagini di un prodotto con il loro ALT, modificabile a mano: salva solo
 * quelle cambiate.
 *
 * @param {Object}   props
 * @param {Object}   props.prodotto Riga di /alt/stato.
 * @param {boolean}  props.occupato Un salvataggio e' in corso.
 * @param {Function} props.onSalva  Chiamata con l'elenco { allegato_id, alt } delle immagini cambiate.
 */
function ModificaAlt( { prodotto, occupato, onSalva } ) {
	const [ modifiche, setModifiche ] = useState( {} );
	const cambiate = prodotto.immagini.filter(
		( immagine ) =>
			undefined !== modifiche[ immagine.allegato_id ] &&
			modifiche[ immagine.allegato_id ] !== immagine.alt
	);

	return (
		<div style={ { padding: '8px 0' } }>
			{ prodotto.parola_chiave_focus && (
				<p style={ { color: '#50575e', marginTop: 0 } }>
					{ __( 'Focus keyword:', 'push-contempt' ) }{ ' ' }
					<strong>{ prodotto.parola_chiave_focus }</strong>
				</p>
			) }
			{ prodotto.immagini.map( ( immagine ) => (
				<div
					key={ immagine.allegato_id }
					style={ {
						display: 'flex',
						gap: '12px',
						alignItems: 'flex-start',
						marginBottom: '12px',
					} }
				>
					{ immagine.miniatura ? (
						<img
							src={ immagine.miniatura }
							alt=""
							width={ 64 }
							height={ 64 }
							style={ {
								objectFit: 'cover',
								border: '1px solid #dcdcde',
								flex: 'none',
							} }
						/>
					) : (
						<div
							style={ {
								width: 64,
								height: 64,
								background: '#f0f0f1',
								flex: 'none',
							} }
						/>
					) }
					<div style={ { flex: '1 1 auto', maxWidth: '640px' } }>
						<TextControl
							label={ `ALT — ${
								ETICHETTE_RUOLO[ immagine.ruolo ] ??
								ETICHETTE_RUOLO.galleria
							}` }
							help={ immagine.file }
							value={
								modifiche[ immagine.allegato_id ] ??
								immagine.alt
							}
							onChange={ ( testo ) =>
								setModifiche( ( precedenti ) => ( {
									...precedenti,
									[ immagine.allegato_id ]: testo,
								} ) )
							}
							__nextHasNoMarginBottom
						/>
						{ immagine.problema &&
							undefined === modifiche[ immagine.allegato_id ] && (
								<span
									style={ {
										color: '#b32d2e',
										fontSize: '12px',
									} }
								>
									{ PROBLEMI[ immagine.problema ] }
								</span>
							) }
					</div>
				</div>
			) ) }
			<Button
				variant="primary"
				isBusy={ occupato }
				disabled={ occupato || 0 === cambiate.length }
				onClick={ () =>
					onSalva(
						cambiate.map( ( immagine ) => ( {
							allegato_id: immagine.allegato_id,
							alt: modifiche[ immagine.allegato_id ],
						} ) )
					)
				}
			>
				{ 0 === cambiate.length
					? __( 'Save ALT', 'push-contempt' )
					: sprintf(
							/* translators: %d: number of changed images. */
							__( 'Save ALT (%d)', 'push-contempt' ),
							cambiate.length
					  ) }
			</Button>
		</div>
	);
}

/**
 * Immagini dei prodotti e loro testo ALT: quali ne hanno uno mancante o senza
 * la parola chiave (due controlli di Yoast), e modifica a mano. Legge e scrive
 * sulla REST API del plugin, nessuna AI; scrivere gli ALT al posto tuo e' un
 * lavoro per l'assistente AI del cliente, di cui qui si prepara il messaggio.
 */
export default function AltSezione() {
	const {
		dati: prodotti,
		caricamento,
		errore,
		carica,
	} = useRestFetch( () => '/push-contempt/v1/alt/stato' );
	const [ filtro, setFiltro ] = useState( 'problemi' );
	const [ aperto, setAperto ] = useState( null );
	const [ prodottoMessaggio, setProdottoMessaggio ] = useState( null );
	const [ inCorso, setInCorso ] = useState( false );
	const [ esito, setEsito ] = useState( null );

	const visibili = prodotti ? prodotti.filter( FILTRI[ filtro ] ) : null;

	const salva = ( prodotto, immagini ) => {
		setInCorso( true );
		setEsito( null );
		apiFetch( {
			path: '/push-contempt/v1/alt/prodotto',
			method: 'POST',
			data: { id: prodotto.id, immagini },
		} )
			.then( ( risposta ) => {
				setEsito( {
					status: 'success',
					testo: sprintf(
						/* translators: 1: product name, 2: number of images saved. */
						__( 'ALT saved for «%1$s»: %2$d.', 'push-contempt' ),
						prodotto.titolo,
						risposta.immagini.length
					),
				} );
				carica();
			} )
			.catch( ( err ) =>
				setEsito( {
					status: 'error',
					testo:
						err.message || __( 'Saving failed.', 'push-contempt' ),
				} )
			)
			.finally( () => setInCorso( false ) );
	};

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
					'For each product counts the images (featured, gallery and, in variable products, those of the variations) with the ALT text missing or not containing the focus keyword: these are two Yoast checks. "Edit ALT" shows the images and lets you fix the text by hand; "Prepare message" gives you the text to give your AI assistant to write them for you.',
					'push-contempt'
				) }
			</p>

			<div
				style={ {
					margin: '16px 0',
					display: 'flex',
					gap: '16px',
					alignItems: 'flex-end',
					flexWrap: 'wrap',
				} }
			>
				<Button
					variant="primary"
					onClick={ carica }
					isBusy={ caricamento }
				>
					{ __( 'Update', 'push-contempt' ) }
				</Button>
				<SelectControl
					label={ __( 'Show', 'push-contempt' ) }
					value={ filtro }
					options={ OPZIONI_FILTRO }
					onChange={ setFiltro }
				/>
			</div>

			{ errore && (
				<Notice status="error" isDismissible={ false }>
					{ errore }
				</Notice>
			) }

			{ esito && (
				<Notice
					status={ esito.status }
					onRemove={ () => setEsito( null ) }
				>
					{ esito.testo }
				</Notice>
			) }

			{ caricamento && <Spinner /> }

			{ ! caricamento && visibili && visibili.length > 0 && (
				<table className="wp-list-table widefat fixed striped">
					<thead>
						<tr>
							<th style={ { width: '22%' } }>
								{ __( 'Product', 'push-contempt' ) }
							</th>
							<th style={ { width: '15%' } }>
								{ __( 'Type and price', 'push-contempt' ) }
							</th>
							<th style={ { width: '14%' } }>
								{ __( 'Focus keyword', 'push-contempt' ) }
							</th>
							<th>{ __( 'Images', 'push-contempt' ) }</th>
							<th>{ __( 'Missing ALTs', 'push-contempt' ) }</th>
							<th>
								{ __( 'Without keyword', 'push-contempt' ) }
							</th>
							<th style={ { width: '250px' } }>
								{ __( 'Actions', 'push-contempt' ) }
							</th>
						</tr>
					</thead>
					<tbody>
						{ visibili.map( ( prodotto ) => (
							<Fragment key={ prodotto.id }>
								<tr>
									<td>
										<LinkProdotto id={ prodotto.id }>
											{ prodotto.titolo }
										</LinkProdotto>
										{ 'publish' !== prodotto.stato &&
											` (${ _x(
												'draft',
												'post status',
												'push-contempt'
											) })` }
									</td>
									<td>
										<CellaTipoPrezzo
											prodotto={ prodotto }
										/>
									</td>
									<td>
										{ prodotto.parola_chiave_focus || '—' }
									</td>
									<td>{ prodotto.numero_immagini }</td>
									<td>{ prodotto.mancanti }</td>
									<td>
										{ prodotto.parola_chiave_focus
											? prodotto.senza_parola_chiave
											: '—' }
									</td>
									<td style={ { whiteSpace: 'nowrap' } }>
										{ prodotto.numero_immagini > 0 && (
											<>
												<Button
													variant="link"
													onClick={ () =>
														setAperto(
															aperto ===
																prodotto.id
																? null
																: prodotto.id
														)
													}
												>
													{ aperto === prodotto.id
														? __(
																'Close',
																'push-contempt'
														  )
														: __(
																'Edit ALT',
																'push-contempt'
														  ) }
												</Button>
												{ ' · ' }
											</>
										) }
										<Button
											variant="link"
											onClick={ () =>
												setProdottoMessaggio( prodotto )
											}
										>
											{ __(
												'Prepare message',
												'push-contempt'
											) }
										</Button>
									</td>
								</tr>
								{ aperto === prodotto.id && (
									<tr>
										<td colSpan={ 7 }>
											<ModificaAlt
												prodotto={ prodotto }
												occupato={ inCorso }
												onSalva={ ( immagini ) =>
													salva( prodotto, immagini )
												}
											/>
										</td>
									</tr>
								) }
							</Fragment>
						) ) }
					</tbody>
				</table>
			) }

			{ ! caricamento && visibili && 0 === visibili.length && (
				<p style={ { color: '#50575e' } }>
					{ 'problemi' === filtro
						? __( 'No product with ALT to fix.', 'push-contempt' )
						: __( 'No product with images.', 'push-contempt' ) }
				</p>
			) }

			{ prodottoMessaggio && (
				<div style={ { marginTop: '16px' } }>
					<MessaggioProntoAI
						testo={ messaggioAlt( prodottoMessaggio ) }
						etichetta={ sprintf(
							/* translators: %s: product name. */
							__( 'Message ready for "%s":', 'push-contempt' ),
							prodottoMessaggio.titolo
						) }
					/>
				</div>
			) }
		</div>
	);
}
