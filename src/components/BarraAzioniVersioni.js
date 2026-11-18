import { Button } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';

const ETICHETTE = {
	base: __( 'Back to the base', 'push-contempt' ),
	precedente: __( 'Back to the previous', 'push-contempt' ),
	nuova_base: __( 'Use the current one as base', 'push-contempt' ),
};

/**
 * Barra delle azioni sui prodotti selezionati nelle tabelle con versioni (SEO,
 * descrizioni): quanti sono scelti, quanti hanno versioni salvate (le azioni
 * riguardano solo quelli) e i tre pulsanti.
 *
 * @param {Object}   props
 * @param {number}   props.selezionati Prodotti selezionati.
 * @param {number}   props.conVersioni Fra questi, quelli con versioni salvate.
 * @param {boolean}  props.inCorso     Un'azione e' in corso.
 * @param {Function} props.onAzione    Chiamata con 'base', 'precedente' o 'nuova_base'.
 * @param {Function} props.onDeseleziona Svuota la selezione.
 */
export default function BarraAzioniVersioni( {
	selezionati,
	conVersioni,
	inCorso,
	onAzione,
	onDeseleziona,
} ) {
	if ( 0 === selezionati ) {
		return null;
	}
	return (
		<div
			style={ {
				margin: '0 0 12px',
				display: 'flex',
				gap: '8px',
				alignItems: 'center',
				flexWrap: 'wrap',
			} }
		>
			<strong>
				{ sprintf(
					/* translators: %d: number of selected products. */
					__( '%d selected', 'push-contempt' ),
					selezionati
				) }
			</strong>
			<span style={ { color: '#50575e' } }>
				{ sprintf(
					/* translators: %d: number of selected products with saved versions. */
					__(
						'(%d with saved versions: the version actions only concern those)',
						'push-contempt'
					),
					conVersioni
				) }
			</span>
			{ Object.keys( ETICHETTE ).map( ( azione ) => (
				<Button
					key={ azione }
					variant="secondary"
					isBusy={ inCorso }
					disabled={ inCorso || 0 === conVersioni }
					onClick={ () => onAzione( azione ) }
				>
					{ ETICHETTE[ azione ] }
				</Button>
			) ) }
			<Button variant="link" onClick={ onDeseleziona }>
				{ __( 'Deselect', 'push-contempt' ) }
			</Button>
		</div>
	);
}
