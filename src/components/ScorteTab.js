import { Button, Notice, Spinner, TextControl } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import LinkProdotto from './LinkProdotto';
import useRestFetch from '../hooks/useRestFetch';
import { SOGLIA_SCORTE_DEFAULT } from '../constants';
import etichettaScorta from '../lib/etichettaScorta';

/**
 * Alert scorte: chiama direttamente la REST API del plugin, nessuna AI.
 */
export default function ScorteTab() {
	const [ soglia, setSoglia ] = useState( String( SOGLIA_SCORTE_DEFAULT ) );
	// Il path si ricalcola a ogni carica(): la soglia aggiorna la query solo
	// quando l'utente preme "Aggiorna", non a ogni cifra digitata nel campo.
	const {
		dati: prodotti,
		caricamento,
		errore,
		carica,
	} = useRestFetch(
		() =>
			`/push-contempt/v1/scorte?soglia=${ encodeURIComponent( soglia ) }`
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
					'Lists the published products that are out of stock or whose remaining stock is at or below the given threshold (products without stock management appear only if they are out of stock). For a variable product the single variations (size, color...) with low stock or out of stock also appear. Change the threshold and press "Update" to see the list again; click a product to open its edit page.',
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
				<TextControl
					label={ __( 'Stock threshold', 'push-contempt' ) }
					type="number"
					value={ soglia }
					onChange={ setSoglia }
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

			{ ! caricamento && prodotti && 0 === prodotti.length && (
				<p>
					{ __( 'No product below the threshold.', 'push-contempt' ) }
				</p>
			) }

			{ ! caricamento && prodotti && prodotti.length > 0 && (
				<table className="wp-list-table widefat fixed striped">
					<thead>
						<tr>
							<th>{ __( 'Product', 'push-contempt' ) }</th>
							<th>{ __( 'SKU', 'push-contempt' ) }</th>
							<th>{ __( 'Stock', 'push-contempt' ) }</th>
							<th>{ __( 'Status', 'push-contempt' ) }</th>
						</tr>
					</thead>
					<tbody>
						{ prodotti.map( ( prodotto ) => (
							<tr
								key={ `${ prodotto.id }-${
									prodotto.variante_id ?? ''
								}` }
							>
								<td>
									<LinkProdotto id={ prodotto.id }>
										{ etichettaScorta( prodotto ) }
									</LinkProdotto>
								</td>
								<td>{ prodotto.sku || '—' }</td>
								<td>
									{ null === prodotto.scorte
										? '—'
										: prodotto.scorte }
								</td>
								<td>
									{ prodotto.esaurito
										? __( 'Out of stock', 'push-contempt' )
										: __(
												'Below threshold',
												'push-contempt'
										  ) }
								</td>
							</tr>
						) ) }
					</tbody>
				</table>
			) }
		</div>
	);
}
