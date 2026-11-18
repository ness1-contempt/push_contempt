import apiFetch from '@wordpress/api-fetch';
import {
	Button,
	CheckboxControl,
	Notice,
	SelectControl,
	Spinner,
} from '@wordpress/components';
import {
	createInterpolateElement,
	Fragment,
	useState,
} from '@wordpress/element';
import { __, _x, sprintf } from '@wordpress/i18n';
import LinkProdotto from './LinkProdotto';
import MessaggioProntoAI from './MessaggioProntoAI';
import useRestFetch from '../hooks/useRestFetch';
import { esitoLink, messaggioLink } from '../lib/messaggioLink';

const OPZIONI_STATO = [
	{ label: __( 'Published', 'push-contempt' ), value: 'publish' },
	{ label: __( 'Drafts', 'push-contempt' ), value: 'draft' },
	{ label: __( 'All', 'push-contempt' ), value: 'any' },
];

/**
 * Elenco degli indirizzi di un prodotto (interni, in uscita, altri), caricato
 * solo quando l'utente lo chiede.
 *
 * @param {Object} props
 * @param {Object} props.dettaglio Stato del caricamento ({ caricamento, errore, dati }).
 */
function DettaglioLink( { dettaglio } ) {
	if ( dettaglio.caricamento ) {
		return <Spinner />;
	}
	if ( dettaglio.errore ) {
		return <p style={ { color: '#d63638' } }>{ dettaglio.errore }</p>;
	}
	const { dati } = dettaglio;
	const gruppi = [
		[ __( 'Outgoing', 'push-contempt' ), dati.esterni ],
		[ __( 'Internal', 'push-contempt' ), dati.interni ],
		[ __( 'Other (anchors, email, phone)', 'push-contempt' ), dati.altri ],
	];
	return (
		<div>
			{ gruppi.map( ( [ nome, link ] ) => (
				<div key={ nome } style={ { marginBottom: '8px' } }>
					<strong>{ nome }</strong>
					{ 0 === link.length && (
						<span style={ { color: '#50575e' } }>
							{ ' ' }
							— { _x( 'none', 'no links', 'push-contempt' ) }
						</span>
					) }
					<ul style={ { margin: '4px 0 0 18px', listStyle: 'disc' } }>
						{ link.map( ( voce, indice ) => (
							<li key={ indice }>
								{ voce.testo ||
									__( '(no text)', 'push-contempt' ) }{ ' ' }
								—{ ' ' }
								<code style={ { wordBreak: 'break-all' } }>
									{ voce.url }
								</code>
								{ voce.nofollow && ' (nofollow)' }
							</li>
						) ) }
					</ul>
				</div>
			) ) }
		</div>
	);
}

/**
 * Controllo dei link nelle descrizioni: quali prodotti non hanno link in
 * uscita (la verifica che Yoast segnala piu' spesso come mancante). Legge dalla
 * REST API del plugin, nessuna AI; aggiungere un link e' invece un lavoro per
 * l'assistente AI del cliente, di cui qui si prepara il messaggio.
 */
export default function LinkDescrizioniSezione() {
	const [ stato, setStato ] = useState( 'publish' );
	const [ soloSenzaUscita, setSoloSenzaUscita ] = useState( true );
	const [ dettagli, setDettagli ] = useState( {} );
	const [ idMessaggio, setIdMessaggio ] = useState( null );

	// La query si ricalcola a ogni carica(): i filtri cambiano l'elenco solo con "Controlla".
	const { dati, caricamento, errore, carica } = useRestFetch(
		() =>
			`/push-contempt/v1/link/prodotti?stato=${ stato }&solo_senza_link_in_uscita=${ soloSenzaUscita }`
	);

	const mostraDettaglio = ( id ) => {
		if ( dettagli[ id ] ) {
			// Secondo clic: chiude.
			setDettagli( ( precedenti ) => {
				const { [ id ]: _, ...resto } = precedenti;
				return resto;
			} );
			return;
		}
		setDettagli( ( precedenti ) => ( {
			...precedenti,
			[ id ]: { caricamento: true },
		} ) );
		apiFetch( { path: `/push-contempt/v1/link/prodotto?id=${ id }` } )
			.then( ( risposta ) =>
				setDettagli( ( precedenti ) => ( {
					...precedenti,
					[ id ]: { dati: risposta },
				} ) )
			)
			.catch( ( err ) =>
				setDettagli( ( precedenti ) => ( {
					...precedenti,
					[ id ]: {
						errore:
							err.message ||
							__( 'Error while loading.', 'push-contempt' ),
					},
				} ) )
			);
	};

	const prodottoMessaggio = dati?.prodotti.find(
		( riga ) => riga.id === idMessaggio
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
					'Checks the description of each product and says how many links it has to other pages of your site (internal) and to other sites (outgoing). Yoast reports the lack of outgoing links as a problem: here you see right away which products lack them. Click "See links" for a product\'s addresses; "Prepare message" gives you the text to give your AI assistant to add one.',
					'push-contempt'
				) }
			</p>
			<div
				style={ {
					display: 'flex',
					gap: '16px',
					alignItems: 'flex-end',
					marginBottom: '16px',
					flexWrap: 'wrap',
				} }
			>
				<SelectControl
					label={ __( 'Products', 'push-contempt' ) }
					value={ stato }
					options={ OPZIONI_STATO }
					onChange={ setStato }
				/>
				<CheckboxControl
					label={ __(
						'Only those without outgoing links',
						'push-contempt'
					) }
					checked={ soloSenzaUscita }
					onChange={ setSoloSenzaUscita }
				/>
				<Button
					variant="primary"
					onClick={ carica }
					isBusy={ caricamento }
				>
					{ __( 'Check', 'push-contempt' ) }
				</Button>
			</div>

			{ errore && (
				<Notice status="error" isDismissible={ false }>
					{ errore }
				</Notice>
			) }

			{ caricamento && <Spinner /> }

			{ ! caricamento && dati && (
				<p style={ { marginBottom: '12px' } }>
					{ createInterpolateElement(
						sprintf(
							/* translators: 1: products analyzed, 2: without outgoing links, 3: without internal links. */
							__(
								'Analyzed <strong>%1$d</strong> products: <strong>%2$d</strong> without outgoing links, <strong>%3$d</strong> without internal links.',
								'push-contempt'
							),
							dati.analizzati,
							dati.senza_link_in_uscita,
							dati.senza_link_interni
						),
						{ strong: <strong /> }
					) }
				</p>
			) }

			{ ! caricamento && dati && 0 === dati.prodotti.length && (
				<p>{ __( 'No products to show.', 'push-contempt' ) }</p>
			) }

			{ ! caricamento && dati && dati.prodotti.length > 0 && (
				<table className="wp-list-table widefat fixed striped">
					<thead>
						<tr>
							<th style={ { width: '32%' } }>
								{ __( 'Product', 'push-contempt' ) }
							</th>
							<th style={ { width: '9%' } }>
								{ __( 'Internal', 'push-contempt' ) }
							</th>
							<th style={ { width: '10%' } }>
								{ __( 'Outgoing', 'push-contempt' ) }
							</th>
							<th style={ { width: '21%' } }>
								{ __( 'Result', 'push-contempt' ) }
							</th>
							<th>{ __( 'Actions', 'push-contempt' ) }</th>
						</tr>
					</thead>
					<tbody>
						{ dati.prodotti.map( ( riga ) => (
							<Fragment key={ riga.id }>
								<tr>
									<td>
										<LinkProdotto id={ riga.id }>
											{ riga.titolo }
										</LinkProdotto>
										{ 'publish' !== riga.stato &&
											` (${ _x(
												'draft',
												'post status',
												'push-contempt'
											) })` }
									</td>
									<td>{ riga.totale_interni }</td>
									<td>{ riga.totale_esterni }</td>
									<td>{ esitoLink( riga ) }</td>
									<td style={ { whiteSpace: 'nowrap' } }>
										<Button
											variant="link"
											onClick={ () =>
												mostraDettaglio( riga.id )
											}
										>
											{ dettagli[ riga.id ]
												? __( 'Hide', 'push-contempt' )
												: __(
														'See links',
														'push-contempt'
												  ) }
										</Button>
										{ ! riga.ha_link_in_uscita && (
											<>
												{ ' · ' }
												<Button
													variant="link"
													onClick={ () =>
														setIdMessaggio(
															riga.id
														)
													}
												>
													{ __(
														'Prepare message',
														'push-contempt'
													) }
												</Button>
											</>
										) }
									</td>
								</tr>
								{ dettagli[ riga.id ] && (
									<tr>
										<td colSpan={ 5 }>
											<DettaglioLink
												dettaglio={
													dettagli[ riga.id ]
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

			{ prodottoMessaggio && (
				<div style={ { marginTop: '24px' } }>
					<MessaggioProntoAI
						testo={ messaggioLink( prodottoMessaggio ) }
					/>
				</div>
			) }
		</div>
	);
}
