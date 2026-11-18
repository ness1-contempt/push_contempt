import { Button, Notice, SelectControl, Spinner } from '@wordpress/components';
import { createInterpolateElement, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import LinkProdotto from './LinkProdotto';
import useRestFetch from '../hooks/useRestFetch';

const PERIODI = [
	{ label: __( 'Last month', 'push-contempt' ), value: '1_mese' },
	{ label: __( 'Last 3 months', 'push-contempt' ), value: '3_mesi' },
	{ label: __( 'Last 6 months', 'push-contempt' ), value: '6_mesi' },
	{ label: __( 'Last year', 'push-contempt' ), value: '1_anno' },
];

/**
 * Report vendite: chiama direttamente la REST API del plugin, nessuna AI.
 */
export default function VenditeTab() {
	const [ periodo, setPeriodo ] = useState( '1_mese' );
	const { dati, caricamento, errore, carica } = useRestFetch(
		() =>
			`/push-contempt/v1/vendite?periodo=${ encodeURIComponent(
				periodo
			) }`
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
					'For the chosen period, shows the best-selling products (quantity and net revenue on completed or processing orders) and those never sold - useful to understand what to push and what maybe to remove from the catalog. Click a product to open its edit page.',
					'push-contempt'
				) }
			</p>
			<div
				style={ {
					display: 'flex',
					gap: '8px',
					alignItems: 'flex-end',
					marginBottom: '16px',
				} }
			>
				<SelectControl
					label={ __( 'Period', 'push-contempt' ) }
					value={ periodo }
					options={ PERIODI }
					onChange={ setPeriodo }
				/>
				<Button
					variant="primary"
					onClick={ carica }
					isBusy={ caricamento }
				>
					{ __( 'Update', 'push-contempt' ) }
				</Button>
			</div>

			{ errore && (
				<Notice status="error" isDismissible={ false }>
					{ errore }
				</Notice>
			) }

			{ caricamento && <Spinner /> }

			{ ! caricamento && dati && (
				<>
					<p>
						{ createInterpolateElement(
							sprintf(
								/* translators: 1: start date, 2: net revenue. */
								__(
									'Since %1$s · Net revenue in the period: <strong>%2$s</strong>',
									'push-contempt'
								),
								dati.dal,
								dati.ricavo_totale_periodo
							),
							{ strong: <strong /> }
						) }
					</p>

					<h3>{ __( 'Best sellers', 'push-contempt' ) }</h3>
					{ 0 === dati.piu_venduti.length && (
						<p>
							{ __( 'No sales in the period.', 'push-contempt' ) }
						</p>
					) }
					{ dati.piu_venduti.length > 0 && (
						<table
							className="wp-list-table widefat fixed striped"
							style={ { marginBottom: '24px' } }
						>
							<thead>
								<tr>
									<th>
										{ __( 'Product', 'push-contempt' ) }
									</th>
									<th>
										{ __(
											'Quantity sold',
											'push-contempt'
										) }
									</th>
									<th>
										{ __( 'Net revenue', 'push-contempt' ) }
									</th>
								</tr>
							</thead>
							<tbody>
								{ dati.piu_venduti.map( ( riga ) => (
									<tr key={ riga.id }>
										<td>
											<LinkProdotto id={ riga.id }>
												{ riga.titolo }
											</LinkProdotto>
										</td>
										<td>{ riga.quantita_venduta }</td>
										<td>{ riga.ricavo_netto }</td>
									</tr>
								) ) }
							</tbody>
						</table>
					) }

					<h3>{ __( 'Never sold', 'push-contempt' ) }</h3>
					{ 0 === dati.mai_venduti.length && (
						<p>
							{ __(
								'All the published products have at least one sale in the period.',
								'push-contempt'
							) }
						</p>
					) }
					{ dati.mai_venduti.length > 0 && (
						<ul>
							{ dati.mai_venduti.map( ( prodotto ) => (
								<li key={ prodotto.id }>
									<LinkProdotto id={ prodotto.id }>
										{ prodotto.titolo }
									</LinkProdotto>
								</li>
							) ) }
						</ul>
					) }
				</>
			) }
		</div>
	);
}
