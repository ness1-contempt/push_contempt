import apiFetch from '@wordpress/api-fetch';
import { __ } from '@wordpress/i18n';
import { Notice, ToggleControl } from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';

/**
 * Accende o spegne i dati strutturati "ProductGroup" dei prodotti variabili
 * (vedi SchemaVarianti nel plugin): una riga per variante nel markup della
 * scheda prodotto, invece del solo intervallo di prezzo di WooCommerce.
 */
export default function InterruttoreSchemaVarianti() {
	const [ attivo, setAttivo ] = useState( null );
	const [ errore, setErrore ] = useState( null );

	useEffect( () => {
		apiFetch( { path: '/push-contempt/v1/seo/schema-varianti' } )
			.then( ( risposta ) => setAttivo( risposta.attivo ) )
			.catch( ( err ) =>
				setErrore(
					err.message || __( 'Error while loading.', 'push-contempt' )
				)
			);
	}, [] );

	const cambia = ( valore ) => {
		setErrore( null );
		apiFetch( {
			path: '/push-contempt/v1/seo/schema-varianti',
			method: 'POST',
			data: { attivo: valore },
		} )
			.then( ( risposta ) => setAttivo( risposta.attivo ) )
			.catch( ( err ) =>
				setErrore(
					err.message || __( 'Error while saving.', 'push-contempt' )
				)
			);
	};

	if ( null === attivo && ! errore ) {
		return null;
	}

	return (
		<div style={ { margin: '16px 0', maxWidth: '780px' } }>
			{ null !== attivo && (
				<ToggleControl
					label={ __(
						'Structured data of variable products',
						'push-contempt'
					) }
					help={
						attivo
							? __(
									'On: on the page of a variable product Google receives one entry for each variation (color, size, price, availability). If the variations data is not reliable, the WooCommerce markup stays.',
									'push-contempt'
							  )
							: __(
									'Off: the page of variable products has only the WooCommerce markup (a single minimum–maximum price).',
									'push-contempt'
							  )
					}
					checked={ attivo }
					onChange={ cambia }
					__nextHasNoMarginBottom
				/>
			) }
			{ errore && (
				<Notice status="error" isDismissible={ false }>
					{ errore }
				</Notice>
			) }
		</div>
	);
}
