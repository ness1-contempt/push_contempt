import { Button, Notice, Spinner, TextControl } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import CellaTipoPrezzo from './CellaTipoPrezzo';
import LinkProdotto from './LinkProdotto';
import useRestFetch from '../hooks/useRestFetch';
import { SOGLIA_DESCRIZIONE_DEFAULT } from '../constants';

/**
 * Salute catalogo: chiama direttamente la REST API del plugin, nessuna AI.
 */
export default function SaluteCatalogoTab() {
	const [ sogliaDescrizione, setSogliaDescrizione ] = useState(
		String( SOGLIA_DESCRIZIONE_DEFAULT )
	);
	const {
		dati: prodotti,
		caricamento,
		errore,
		carica,
	} = useRestFetch(
		() =>
			`/push-contempt/v1/salute-catalogo?soglia_descrizione=${ encodeURIComponent(
				sogliaDescrizione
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
					'Lists the published products with at least one problem: no image, no category, missing price or description too short compared with the given threshold. Click a product to open its edit page and fix it.',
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
					label={ __(
						'Minimum description length (characters)',
						'push-contempt'
					) }
					type="number"
					value={ sogliaDescrizione }
					onChange={ setSogliaDescrizione }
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
					{ __(
						'No problems found in the catalog.',
						'push-contempt'
					) }
				</p>
			) }

			{ ! caricamento && prodotti && prodotti.length > 0 && (
				<table className="wp-list-table widefat fixed striped">
					<thead>
						<tr>
							<th>{ __( 'Product', 'push-contempt' ) }</th>
							<th>{ __( 'Type and price', 'push-contempt' ) }</th>
							<th>{ __( 'Problems', 'push-contempt' ) }</th>
						</tr>
					</thead>
					<tbody>
						{ prodotti.map( ( prodotto ) => (
							<tr key={ prodotto.id }>
								<td>
									<LinkProdotto id={ prodotto.id }>
										{ prodotto.titolo }
									</LinkProdotto>
								</td>
								<td>
									<CellaTipoPrezzo prodotto={ prodotto } />
								</td>
								<td>{ prodotto.problemi.join( ', ' ) }</td>
							</tr>
						) ) }
					</tbody>
				</table>
			) }
		</div>
	);
}
