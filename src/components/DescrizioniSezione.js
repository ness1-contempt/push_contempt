import { Button, Notice, SelectControl, Spinner } from '@wordpress/components';
import {
	createInterpolateElement,
	Fragment,
	useState,
} from '@wordpress/element';
import { __, _n, _x, sprintf } from '@wordpress/i18n';
import BarraAzioniVersioni from './BarraAzioniVersioni';
import CellaTipoPrezzo from './CellaTipoPrezzo';
import LinkProdotto from './LinkProdotto';
import MessaggioProntoAI from './MessaggioProntoAI';
import VersioniTesti from './VersioniTesti';
import useAzioniVersioni from '../hooks/useAzioniVersioni';
import { azioniVersioni, perQuanti } from '../lib/azioniVersioni';
import useRestFetch from '../hooks/useRestFetch';
import { SOGLIA_DESCRIZIONE_DEFAULT } from '../constants';
import { anteprimaHtml, messaggioDescrizione } from '../lib/messaggiContenuti';

const CAMPI_DESCRIZIONE = [
	{ chiave: 'descrizione', etichetta: __( 'Description', 'push-contempt' ) },
	{
		chiave: 'descrizione_breve',
		etichetta: __( 'Short description', 'push-contempt' ),
	},
];

const FILTRI = {
	tutti: () => true,
	con_versioni: ( prodotto ) => !! prodotto.versioni,
	da_scrivere: ( prodotto ) =>
		prodotto.lunghezza_descrizione < SOGLIA_DESCRIZIONE_DEFAULT,
};

const OPZIONI_FILTRO = [
	{ label: __( 'All', 'push-contempt' ), value: 'tutti' },
	{
		label: __( 'With saved versions (base and previous)', 'push-contempt' ),
		value: 'con_versioni',
	},
	{
		label: sprintf(
			/* translators: %d: minimum number of characters. */
			__( 'Description missing or under %d characters', 'push-contempt' ),
			SOGLIA_DESCRIZIONE_DEFAULT
		),
		value: 'da_scrivere',
	},
];

const AZIONI = azioniVersioni( '/descrizione', {
	base: {
		verbo: _x( 'Put back to the base', 'descriptions', 'push-contempt' ),
		conferma: ( quanti ) =>
			perQuanti(
				quanti,
				__(
					'Put back the descriptions of this product as in the base?',
					'push-contempt'
				),
				/* translators: %d: number of products. */
				_n(
					'Put back the descriptions of %d product as in the base?',
					'Put back the descriptions of %d products as in the base?',
					quanti,
					'push-contempt'
				)
			),
	},
	precedente: {
		verbo: _x(
			'Put back to the previous',
			'descriptions',
			'push-contempt'
		),
		conferma: ( quanti ) =>
			perQuanti(
				quanti,
				__(
					'Put back the descriptions of this product as in the previous?',
					'push-contempt'
				),
				/* translators: %d: number of products. */
				_n(
					'Put back the descriptions of %d product as in the previous?',
					'Put back the descriptions of %d products as in the previous?',
					quanti,
					'push-contempt'
				)
			),
	},
	nuovaBase: {
		conferma: ( quanti ) =>
			perQuanti(
				quanti,
				__(
					'Use the current descriptions of this product as the new base? The base stops being the original text before our changes and that text will no longer be recoverable.',
					'push-contempt'
				),
				/* translators: %d: number of products. */
				_n(
					'Use the current descriptions of %d product as the new base? The base stops being the original text before our changes and that text will no longer be recoverable.',
					'Use the current descriptions of %d products as the new base? The base stops being the original text before our changes and that text will no longer be recoverable.',
					quanti,
					'push-contempt'
				)
			),
	},
} );

/**
 * Descrizioni dei prodotti: quanto sono lunghe, e le versioni salvate (base,
 * precedente, attuale) con il ripristino. Legge e ripristina dalla REST API del
 * plugin, nessuna AI; scrivere una descrizione nuova e' invece un lavoro per
 * l'assistente AI del cliente, di cui qui si prepara il messaggio.
 */
export default function DescrizioniSezione() {
	const {
		dati: prodotti,
		caricamento,
		errore,
		carica,
	} = useRestFetch( () => '/push-contempt/v1/descrizione/stato' );
	const [ filtro, setFiltro ] = useState( 'tutti' );
	const [ selezionati, setSelezionati ] = useState( new Set() );
	const [ aperto, setAperto ] = useState( null );
	const [ prodottoMessaggio, setProdottoMessaggio ] = useState( null );
	const { inCorso, esito, rimuoviEsito, esegui } = useAzioniVersioni(
		AZIONI,
		() => {
			setSelezionati( new Set() );
			carica();
		}
	);

	const visibili = prodotti ? prodotti.filter( FILTRI[ filtro ] ) : null;
	const scelti = prodotti
		? prodotti.filter( ( p ) => selezionati.has( p.id ) )
		: [];
	const sceltiConVersioni = scelti.filter( ( p ) => p.versioni );

	const attivaSelezione = ( id, attiva ) => {
		setSelezionati( ( precedenti ) => {
			const nuovi = new Set( precedenti );
			if ( attiva ) {
				nuovi.add( id );
			} else {
				nuovi.delete( id );
			}
			return nuovi;
		} );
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
				{ createInterpolateElement(
					__(
						'For each product shows how long the description and the short description are. When the AI assistant rewrites a description, the plugin keeps the <strong>base</strong> (the text before the first intervention) and the <strong>previous</strong> (the one just replaced): from here you can put them back, even on several products at once, and you will always be able to go back. "Prepare message" gives you the text to give the assistant to rewrite one.',
						'push-contempt'
					),
					{ strong: <strong /> }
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
				{ visibili && visibili.length > 0 && (
					<Button
						variant="tertiary"
						onClick={ () =>
							setSelezionati(
								new Set( visibili.map( ( p ) => p.id ) )
							)
						}
					>
						{ __( 'Select all visible', 'push-contempt' ) }
					</Button>
				) }
				{ visibili && visibili.some( ( p ) => p.versioni ) && (
					<Button
						variant="tertiary"
						onClick={ () =>
							setSelezionati(
								new Set(
									visibili
										.filter( ( p ) => p.versioni )
										.map( ( p ) => p.id )
								)
							)
						}
					>
						{ __(
							'Select all with saved versions',
							'push-contempt'
						) }
					</Button>
				) }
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

			<BarraAzioniVersioni
				selezionati={ selezionati.size }
				conVersioni={ sceltiConVersioni.length }
				inCorso={ inCorso }
				onAzione={ ( azione ) =>
					esegui(
						azione,
						sceltiConVersioni.map( ( p ) => p.id )
					)
				}
				onDeseleziona={ () => setSelezionati( new Set() ) }
			/>

			{ esito && (
				<Notice status={ esito.status } onRemove={ rimuoviEsito }>
					{ esito.testo }
				</Notice>
			) }

			{ caricamento && <Spinner /> }

			{ ! caricamento && visibili && visibili.length > 0 && (
				<table className="wp-list-table widefat fixed striped">
					<thead>
						<tr>
							<th style={ { width: '34px' } }>
								<span className="screen-reader-text">
									{ __( 'Select', 'push-contempt' ) }
								</span>
							</th>
							<th style={ { width: '26%' } }>
								{ __( 'Product', 'push-contempt' ) }
							</th>
							<th style={ { width: '14%' } }>
								{ __( 'Type and price', 'push-contempt' ) }
							</th>
							<th>{ __( 'Status', 'push-contempt' ) }</th>
							<th>{ __( 'Description', 'push-contempt' ) }</th>
							<th>
								{ __( 'Short description', 'push-contempt' ) }
							</th>
							<th>{ __( 'Write with AI', 'push-contempt' ) }</th>
							<th>{ __( 'Versions', 'push-contempt' ) }</th>
						</tr>
					</thead>
					<tbody>
						{ visibili.map( ( prodotto ) => (
							<Fragment key={ prodotto.id }>
								<tr>
									<td>
										<input
											type="checkbox"
											aria-label={ sprintf(
												/* translators: %s: product name. */ __(
													'Select %s',
													'push-contempt'
												),
												prodotto.titolo
											) }
											checked={ selezionati.has(
												prodotto.id
											) }
											onChange={ ( evento ) =>
												attivaSelezione(
													prodotto.id,
													evento.target.checked
												)
											}
										/>
									</td>
									<td>
										<LinkProdotto id={ prodotto.id }>
											{ prodotto.titolo }
										</LinkProdotto>
									</td>
									<td>
										<CellaTipoPrezzo
											prodotto={ prodotto }
										/>
									</td>
									<td>
										{ 'draft' === prodotto.stato
											? __( 'Draft', 'push-contempt' )
											: _x(
													'Published',
													'product status',
													'push-contempt'
											  ) }
									</td>
									<td>
										{ prodotto.lunghezza_descrizione > 0 ? (
											sprintf(
												/* translators: %d: number of characters. */
												_n(
													'%d character',
													'%d characters',
													prodotto.lunghezza_descrizione,
													'push-contempt'
												),
												prodotto.lunghezza_descrizione
											)
										) : (
											<span
												style={ { color: '#b32d2e' } }
											>
												{ __(
													'Missing',
													'push-contempt'
												) }
											</span>
										) }
									</td>
									<td>
										{ prodotto.lunghezza_descrizione_breve >
										0
											? sprintf(
													/* translators: %d: number of characters. */
													_n(
														'%d character',
														'%d characters',
														prodotto.lunghezza_descrizione_breve,
														'push-contempt'
													),
													prodotto.lunghezza_descrizione_breve
											  )
											: '—' }
									</td>
									<td>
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
									<td>
										{ prodotto.versioni ? (
											<Button
												variant="link"
												onClick={ () =>
													setAperto(
														aperto === prodotto.id
															? null
															: prodotto.id
													)
												}
											>
												{ aperto === prodotto.id
													? __(
															'Hide versions',
															'push-contempt'
													  )
													: __(
															'Show versions',
															'push-contempt'
													  ) }
											</Button>
										) : (
											'—'
										) }
									</td>
								</tr>
								{ prodotto.versioni &&
									aperto === prodotto.id && (
										<tr>
											<td colSpan={ 8 }>
												<VersioniTesti
													versioni={
														prodotto.versioni
													}
													occupato={ inCorso }
													campi={ CAMPI_DESCRIZIONE }
													fonte="WooCommerce"
													formatta={ anteprimaHtml }
													onAzione={ ( azione ) =>
														esegui( azione, [
															prodotto.id,
														] )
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
					{ __( 'No product in this category.', 'push-contempt' ) }
				</p>
			) }

			{ prodottoMessaggio && (
				<div style={ { marginTop: '16px' } }>
					<MessaggioProntoAI
						testo={ messaggioDescrizione( prodottoMessaggio ) }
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
