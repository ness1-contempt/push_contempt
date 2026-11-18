import { Button, Notice, SelectControl, Spinner } from '@wordpress/components';
import { Fragment, useState } from '@wordpress/element';
import { __, _n, _x, sprintf } from '@wordpress/i18n';
import BarraAzioniVersioni from './BarraAzioniVersioni';
import CellaTipoPrezzo from './CellaTipoPrezzo';
import ConcorrentiSezione from './ConcorrentiSezione';
import GuidaSeo from './GuidaSeo';
import IspirazioneConcorrente from './IspirazioneConcorrente';
import LinkProdotto from './LinkProdotto';
import MessaggioProntoAI from './MessaggioProntoAI';
import StatoCollegamentoAI from './StatoCollegamentoAI';
import VersioniTesti from './VersioniTesti';
import useAzioniVersioni from '../hooks/useAzioniVersioni';
import { azioniVersioni, perQuanti } from '../lib/azioniVersioni';
import useRestFetch from '../hooks/useRestFetch';
import InterruttoreSchemaVarianti from './InterruttoreSchemaVarianti';
import VariantiDettaglio from './VariantiDettaglio';
import {
	haProblemiVarianti,
	messaggioProdottoVariabile,
} from '../lib/saluteVarianti';

const TRE_ORE_IN_MS = 3 * 60 * 60 * 1000;

/**
 * Da quanto tempo esiste il prodotto, in ms - Infinity se la data non c'e'
 * (non dovrebbe succedere, ma evita che un prodotto senza data finisca per
 * sbaglio nel filtro "appena inseriti").
 *
 * @param {Object} prodotto Riga della tabella (serve `data_creazione`).
 */
function etaInMs( prodotto ) {
	return prodotto.data_creazione
		? Date.now() - new Date( prodotto.data_creazione ).getTime()
		: Infinity;
}

/**
 * "Appena inseriti" e "Catalogo consolidato" sono mutuamente esclusivi (le
 * 3 ore decidono in quale dei due finisce un prodotto pubblicato). "In
 * bozza" invece guarda solo lo stato, non l'eta': una bozza appena creata
 * compare sia qui sia in "Appena inseriti" (serve in entrambe le liste di
 * lavoro), una bozza vecchia di settimane compare solo qui.
 */
const FILTRI = {
	tutti: () => true,
	appena_inseriti: ( prodotto ) => etaInMs( prodotto ) <= TRE_ORE_IN_MS,
	bozza: ( prodotto ) => 'draft' === prodotto.stato,
	consolidato: ( prodotto ) =>
		'publish' === prodotto.stato && etaInMs( prodotto ) > TRE_ORE_IN_MS,
	con_versioni: ( prodotto ) => !! prodotto.versioni,
	variabili: ( prodotto ) => 'variable' === prodotto.tipo,
	varianti_con_problemi: ( prodotto ) =>
		haProblemiVarianti( prodotto.problemi_varianti ),
};

const OPZIONI_FILTRO = [
	{ label: __( 'All', 'push-contempt' ), value: 'tutti' },
	{
		label: __( 'Just added (last 3 hours)', 'push-contempt' ),
		value: 'appena_inseriti',
	},
	{ label: __( 'As draft', 'push-contempt' ), value: 'bozza' },
	{
		label: __(
			'Established catalog (more than 3 hours old)',
			'push-contempt'
		),
		value: 'consolidato',
	},
	{
		label: __( 'With saved versions (base and previous)', 'push-contempt' ),
		value: 'con_versioni',
	},
	{ label: __( 'Variable products', 'push-contempt' ), value: 'variabili' },
	{
		label: __(
			'Variable products with problems in the variations',
			'push-contempt'
		),
		value: 'varianti_con_problemi',
	},
];

const AZIONI = azioniVersioni( '/seo', {
	base: {
		verbo: _x( 'Put back to the base', 'SEO fields', 'push-contempt' ),
		conferma: ( quanti ) =>
			perQuanti(
				quanti,
				__(
					'Put back the SEO fields of this product as in the base?',
					'push-contempt'
				),
				/* translators: %d: number of products. */
				_n(
					'Put back the SEO fields of %d product as in the base?',
					'Put back the SEO fields of %d products as in the base?',
					quanti,
					'push-contempt'
				)
			),
	},
	precedente: {
		verbo: _x( 'Put back to the previous', 'SEO fields', 'push-contempt' ),
		conferma: ( quanti ) =>
			perQuanti(
				quanti,
				__(
					'Put back the SEO fields of this product as in the previous?',
					'push-contempt'
				),
				/* translators: %d: number of products. */
				_n(
					'Put back the SEO fields of %d product as in the previous?',
					'Put back the SEO fields of %d products as in the previous?',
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
					'Use the current values of this product as the new base? The base stops being the original state before our changes and that state will no longer be recoverable.',
					'push-contempt'
				),
				/* translators: %d: number of products. */
				_n(
					'Use the current values of %d product as the new base? The base stops being the original state before our changes and that state will no longer be recoverable.',
					'Use the current values of %d products as the new base? The base stops being the original state before our changes and that state will no longer be recoverable.',
					quanti,
					'push-contempt'
				)
			),
	},
} );

/**
 * Messaggio pronto da incollare nella chat dell'assistente AI del cliente
 * per un prodotto specifico. A differenza di Carica prodotti qui non serve
 * alcun percorso locale: tutto il contesto (titolo, SEO attuale) e' gia' sul
 * sito, quindi arriva via REST - il messaggio si limita a identificare il
 * prodotto e cosa manca.
 *
 * @param {Object} prodotto Riga della tabella (id, titolo, parola_chiave_focus, ...).
 */
function messaggioPronto( prodotto ) {
	if ( 'variable' === prodotto.tipo ) {
		return messaggioProdottoVariabile( prodotto );
	}
	return sprintf(
		/* translators: 1: product name, 2: product ID, 3: current focus keyword. */
		__(
			'Write an optimized SEO title and meta description for the product "%1$s" (ID %2$d) on WooCommerce - current focus keyword: %3$s - then update them with push_contempt_mcp.',
			'push-contempt'
		),
		prodotto.titolo,
		prodotto.id,
		prodotto.parola_chiave_focus ||
			_x( 'none', 'no focus keyword', 'push-contempt' )
	);
}

/**
 * Vista d'insieme SEO: la tabella chiama direttamente la REST API del
 * plugin, nessuna AI. Il filtro (vedi FILTRI per i dettagli di sovrapposizione
 * tra i casi) e' applicato lato client sull'intero elenco gia' scaricato,
 * cosi' cambiarlo non richiede una nuova chiamata REST. La scrittura SEO
 * vera e propria serve l'assistente AI del cliente (stesso trattamento di
 * Carica prodotti: nessun bottone-azione, solo stato del collegamento e
 * messaggio pronto - qui per singolo prodotto).
 */
export default function SeoStatoTab( { onNavigate } ) {
	const {
		dati: prodotti,
		caricamento,
		errore,
		carica,
	} = useRestFetch( () => '/push-contempt/v1/seo/stato' );
	const concorrenti = useRestFetch( () => '/push-contempt/v1/concorrenti' );
	const [ prodottoSelezionato, setProdottoSelezionato ] = useState( null );
	const [ filtro, setFiltro ] = useState( 'tutti' );
	const [ selezionati, setSelezionati ] = useState( new Set() );
	const [ aperto, setAperto ] = useState( null );
	const [ variantiAperte, setVariantiAperte ] = useState( null );

	const prodottiFiltrati = prodotti
		? prodotti.filter( FILTRI[ filtro ] )
		: null;
	const conVersioniVisibili = prodottiFiltrati
		? prodottiFiltrati.filter( ( p ) => p.versioni )
		: [];
	const prodottiScelti = prodotti
		? prodotti.filter( ( p ) => selezionati.has( p.id ) )
		: [];
	const sceltiConVersioni = prodottiScelti.filter( ( p ) => p.versioni );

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

	const { inCorso, esito, rimuoviEsito, esegui } = useAzioniVersioni(
		AZIONI,
		() => {
			setSelezionati( new Set() );
			carica();
		}
	);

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
					'For each published or draft product shows whether the SEO title, meta description and focus keyword (set by Yoast) are present and how long they are - useful to understand where to start an optimization. Use the filter to focus on the products just uploaded, on those still in draft or on the established catalog. Click a product to open its edit page and fix the SEO fields.',
					'push-contempt'
				) }
			</p>
			<StatoCollegamentoAI onNavigate={ onNavigate } />
			<div style={ { marginTop: '16px' } }>
				<GuidaSeo argomento="versioni" />
			</div>

			<InterruttoreSchemaVarianti />

			<div
				style={ {
					margin: '16px 0',
					display: 'flex',
					gap: '16px',
					alignItems: 'flex-end',
				} }
			>
				<Button
					variant="primary"
					onClick={ carica }
					isBusy={ caricamento }
				>
					{ __( 'Update', 'push-contempt' ) }
				</Button>
				{ prodottiFiltrati && prodottiFiltrati.length > 0 && (
					<Button
						variant="tertiary"
						onClick={ () =>
							setSelezionati(
								new Set( prodottiFiltrati.map( ( p ) => p.id ) )
							)
						}
					>
						{ __( 'Select all visible', 'push-contempt' ) }
					</Button>
				) }
				{ conVersioniVisibili.length > 0 && (
					<Button
						variant="tertiary"
						onClick={ () =>
							setSelezionati(
								new Set(
									conVersioniVisibili.map( ( p ) => p.id )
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
					style={ { minWidth: '280px' } }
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

			{ ! caricamento &&
				prodottiFiltrati &&
				prodottiFiltrati.length > 0 && (
					<table className="wp-list-table widefat fixed striped">
						<thead>
							<tr>
								<th style={ { width: '34px' } }>
									<span className="screen-reader-text">
										{ __( 'Select', 'push-contempt' ) }
									</span>
								</th>
								<th>{ __( 'Product', 'push-contempt' ) }</th>
								<th>
									{ __( 'Type and price', 'push-contempt' ) }
								</th>
								<th>{ __( 'Status', 'push-contempt' ) }</th>
								<th>{ __( 'Added', 'push-contempt' ) }</th>
								<th>{ __( 'SEO title', 'push-contempt' ) }</th>
								<th>
									{ __(
										'Meta description',
										'push-contempt'
									) }
								</th>
								<th>
									{ __( 'Focus keyword', 'push-contempt' ) }
								</th>
								<th>
									{ __( 'Write with AI', 'push-contempt' ) }
								</th>
								<th>{ __( 'Versions', 'push-contempt' ) }</th>
							</tr>
						</thead>
						<tbody>
							{ prodottiFiltrati.map( ( prodotto ) => (
								<Fragment key={ prodotto.id }>
									<tr>
										<td>
											<input
												type="checkbox"
												/* translators: %s: product name. */
												aria-label={ sprintf(
													__(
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
											{ prodotto.problemi_varianti && (
												<Button
													variant="link"
													onClick={ () =>
														setVariantiAperte(
															variantiAperte ===
																prodotto.id
																? null
																: prodotto.id
														)
													}
												>
													{ variantiAperte ===
													prodotto.id
														? __(
																'Hide variations',
																'push-contempt'
														  )
														: __(
																'Show variations',
																'push-contempt'
														  ) }
												</Button>
											) }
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
											{ prodotto.data_creazione
												? new Date(
														prodotto.data_creazione
												  ).toLocaleString()
												: '—' }
										</td>
										<td>
											{ prodotto.titolo_seo ? (
												sprintf(
													/* translators: %d: number of characters. */
													_n(
														'%d character',
														'%d characters',
														prodotto.lunghezza_titolo_seo,
														'push-contempt'
													),
													prodotto.lunghezza_titolo_seo
												)
											) : (
												<span
													style={ {
														color: '#b32d2e',
													} }
												>
													{ __(
														'Missing',
														'push-contempt'
													) }
												</span>
											) }
										</td>
										<td>
											{ prodotto.meta_description ? (
												sprintf(
													/* translators: %d: number of characters. */
													_n(
														'%d character',
														'%d characters',
														prodotto.lunghezza_meta_description,
														'push-contempt'
													),
													prodotto.lunghezza_meta_description
												)
											) : (
												<span
													style={ {
														color: '#b32d2e',
													} }
												>
													{ __(
														'Missing',
														'push-contempt'
													) }
												</span>
											) }
										</td>
										<td>
											{ prodotto.parola_chiave_focus ||
												'—' }
										</td>
										<td>
											<Button
												variant="link"
												onClick={ () =>
													setProdottoSelezionato(
														prodotto
													)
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
															aperto ===
																prodotto.id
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
									{ prodotto.problemi_varianti &&
										variantiAperte === prodotto.id && (
											<tr>
												<td colSpan={ 10 }>
													<VariantiDettaglio
														id={ prodotto.id }
													/>
												</td>
											</tr>
										) }
									{ prodotto.versioni &&
										aperto === prodotto.id && (
											<tr>
												<td colSpan={ 10 }>
													<VersioniTesti
														versioni={
															prodotto.versioni
														}
														occupato={ inCorso }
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

			{ ! caricamento &&
				prodottiFiltrati &&
				0 === prodottiFiltrati.length && (
					<p style={ { color: '#50575e' } }>
						{ __(
							'No product in this category.',
							'push-contempt'
						) }
					</p>
				) }

			{ prodottoSelezionato && (
				<div style={ { marginTop: '16px' } }>
					<MessaggioProntoAI
						testo={ messaggioPronto( prodottoSelezionato ) }
						etichetta={ sprintf(
							/* translators: %s: product name. */
							__( 'Message ready for "%s":', 'push-contempt' ),
							prodottoSelezionato.titolo
						) }
					/>
				</div>
			) }

			<IspirazioneConcorrente
				prodotti={ prodottiScelti }
				analisi={ concorrenti.dati }
			/>

			<ConcorrentiSezione
				righe={ concorrenti.dati }
				caricamento={ concorrenti.caricamento }
				errore={ concorrenti.errore }
				carica={ concorrenti.carica }
			/>
		</div>
	);
}
