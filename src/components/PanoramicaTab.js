import apiFetch from '@wordpress/api-fetch';
import { Notice, Spinner } from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import BarChart from './BarChart';
import StatCard from './StatCard';
import {
	SOGLIA_DESCRIZIONE_DEFAULT,
	SOGLIA_SCORTE_DEFAULT,
} from '../constants';
import etichettaScorta from '../lib/etichettaScorta';

const COLORE_ESAURITO = '#d63638';
const COLORE_NORMALE = '#2271b1';

/**
 * Riepilogo generale: numeri chiave e un grafico per le tab "solo script"
 * che beneficiano di una vista d'insieme (Scorte, Vendite, Salute catalogo).
 * SEO e Carica prodotti non compaiono qui per ora.
 */
export default function PanoramicaTab( { onNavigate } ) {
	const [ dati, setDati ] = useState( null );
	const [ errore, setErrore ] = useState( null );

	useEffect( () => {
		Promise.all( [
			apiFetch( {
				path: `/push-contempt/v1/scorte?soglia=${ SOGLIA_SCORTE_DEFAULT }`,
			} ),
			apiFetch( { path: '/push-contempt/v1/vendite?periodo=1_mese' } ),
			apiFetch( {
				path: `/push-contempt/v1/salute-catalogo?soglia_descrizione=${ SOGLIA_DESCRIZIONE_DEFAULT }`,
			} ),
		] )
			.then( ( [ scorte, vendite, salute ] ) =>
				setDati( { scorte, vendite, salute } )
			)
			.catch( ( err ) =>
				setErrore(
					err.message || __( 'Error while loading.', 'push-contempt' )
				)
			);
	}, [] );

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
					'First look at the shop: critical stock, last month\'s sales and catalog problems, with the default thresholds of the respective tabs. Click "Go to..." on each box for the filters and the full list.',
					'push-contempt'
				) }
			</p>

			{ errore && (
				<Notice status="error" isDismissible={ false }>
					{ errore }
				</Notice>
			) }

			{ ! errore && ! dati && <Spinner /> }

			{ dati && <Riquadri dati={ dati } onNavigate={ onNavigate } /> }
		</div>
	);
}

function Riquadri( { dati, onNavigate } ) {
	const righeScorte = dati.scorte.slice( 0, 8 ).map( ( prodotto ) => ( {
		etichetta: etichettaScorta( prodotto ),
		valore: prodotto.scorte ?? 0,
		colore: prodotto.esaurito ? COLORE_ESAURITO : COLORE_NORMALE,
		etichettaValore: prodotto.esaurito
			? __( 'Out of stock', 'push-contempt' )
			: String( prodotto.scorte ),
	} ) );

	const righeVendite = dati.vendite.piu_venduti
		.slice( 0, 5 )
		.map( ( riga ) => ( {
			etichetta: riga.titolo,
			valore: riga.quantita_venduta,
			colore: COLORE_NORMALE,
			etichettaValore: sprintf(
				/* translators: %d: number of pieces sold. */ __(
					'%d pcs',
					'push-contempt'
				),
				riga.quantita_venduta
			),
		} ) );

	const conteggiProblemi = {};
	dati.salute.forEach( ( prodotto ) =>
		prodotto.problemi.forEach( ( problema ) => {
			// Il testo della descrizione troppo corta include la soglia scelta
			// ("... meno di 50 caratteri"): si raggruppa sulla parte fissa.
			const chiave = problema.split( ' (' )[ 0 ];
			conteggiProblemi[ chiave ] =
				( conteggiProblemi[ chiave ] || 0 ) + 1;
		} )
	);
	const righeSalute = Object.entries( conteggiProblemi )
		.sort( ( a, b ) => b[ 1 ] - a[ 1 ] )
		.map( ( [ etichetta, valore ] ) => ( {
			etichetta,
			valore,
			colore: COLORE_NORMALE,
			etichettaValore: String( valore ),
		} ) );

	return (
		<div style={ { display: 'flex', gap: '16px', flexWrap: 'wrap' } }>
			<StatCard
				titolo={ __( 'Stock', 'push-contempt' ) }
				valoreGrande={ dati.scorte.length }
				descrizione={ sprintf(
					/* translators: %d: stock threshold. */
					__(
						'Products (or variations) out of stock or with stock at or below %d units.',
						'push-contempt'
					),
					SOGLIA_SCORTE_DEFAULT
				) }
				azioneLabel={ __( 'Go to Stock →', 'push-contempt' ) }
				onAzione={ () => onNavigate( 'scorte' ) }
			>
				{ 0 === righeScorte.length && (
					<p>
						{ __(
							'No product below the threshold.',
							'push-contempt'
						) }
					</p>
				) }
				{ righeScorte.length > 0 && (
					<>
						<BarChart righe={ righeScorte } />
						<div
							style={ {
								display: 'flex',
								gap: '16px',
								marginTop: '8px',
								fontSize: '12px',
								color: '#50575e',
							} }
						>
							<Legenda
								colore={ COLORE_ESAURITO }
								etichetta={ __(
									'Out of stock',
									'push-contempt'
								) }
							/>
							<Legenda
								colore={ COLORE_NORMALE }
								etichetta={ __(
									'Below threshold',
									'push-contempt'
								) }
							/>
						</div>
					</>
				) }
			</StatCard>

			<StatCard
				titolo={ __( 'Sales', 'push-contempt' ) }
				valoreGrande={ `€ ${ dati.vendite.ricavo_totale_periodo }` }
				descrizione={ sprintf(
					/* translators: %s: start date. */
					__(
						'Net revenue in the last month (since %s). Best-selling products by quantity.',
						'push-contempt'
					),
					dati.vendite.dal
				) }
				azioneLabel={ __( 'Go to Sales →', 'push-contempt' ) }
				onAzione={ () => onNavigate( 'vendite' ) }
			>
				{ 0 === righeVendite.length && (
					<p>{ __( 'No sales in the period.', 'push-contempt' ) }</p>
				) }
				{ righeVendite.length > 0 && (
					<BarChart righe={ righeVendite } />
				) }
			</StatCard>

			<StatCard
				titolo={ __( 'Catalog health', 'push-contempt' ) }
				valoreGrande={ dati.salute.length }
				descrizione={ __(
					'Published products with at least one problem, by most frequent type of problem.',
					'push-contempt'
				) }
				azioneLabel={ __( 'Go to Catalog health →', 'push-contempt' ) }
				onAzione={ () => onNavigate( 'salute-catalogo' ) }
			>
				{ 0 === righeSalute.length && (
					<p>
						{ __(
							'No problems found in the catalog.',
							'push-contempt'
						) }
					</p>
				) }
				{ righeSalute.length > 0 && <BarChart righe={ righeSalute } /> }
			</StatCard>
		</div>
	);
}

function Legenda( { colore, etichetta } ) {
	return (
		<span
			style={ {
				display: 'inline-flex',
				alignItems: 'center',
				gap: '4px',
			} }
		>
			<span
				style={ {
					width: '10px',
					height: '10px',
					background: colore,
					borderRadius: '2px',
				} }
			/>
			{ etichetta }
		</span>
	);
}
