import { Button } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';

/**
 * I campi delle versioni SEO (Yoast): quelli di default del componente.
 */
const CAMPI_SEO = [
	{ chiave: 'titolo_seo', etichetta: __( 'SEO title', 'push-contempt' ) },
	{
		chiave: 'meta_description',
		etichetta: __( 'Meta description', 'push-contempt' ),
	},
	{
		chiave: 'parola_chiave_focus',
		etichetta: __( 'Keyword', 'push-contempt' ),
	},
];

/**
 * Data breve di una versione (vuota se non nota).
 *
 * @param {string} iso Data in formato ISO 8601.
 */
function data( iso ) {
	return iso ? new Date( iso ).toLocaleString() : '';
}

// Origins the plugin saves with a version (stored in Italian, see SeoSnapshot), as shown to the
// user. Free-text origins (e.g. "concorrente tomatosmartphone.it") are shown as they are.
const ORIGINI = {
	'stato iniziale': __( 'initial state', 'push-contempt' ),
	'modifica manuale': __( 'manual edit', 'push-contempt' ),
	"impostata dall'utente": __( 'set by the user', 'push-contempt' ),
	'ripristino della base': __( 'restore of the base', 'push-contempt' ),
	'ripristino del precedente': __(
		'restore of the previous',
		'push-contempt'
	),
};

/**
 * Una delle tre versioni: nome, che cos'e', i tre campi, chi l'ha prodotta e
 * il pulsante dell'azione che la riguarda.
 */
function Scheda( {
	titolo,
	sottotitolo,
	colore,
	etichetta,
	versione,
	nota,
	azione,
	campi,
	formatta,
} ) {
	return (
		<div
			style={ {
				flex: '1 1 0',
				minWidth: '240px',
				background: '#fff',
				border: '1px solid #dcdcde',
				borderTop: `4px solid ${ colore }`,
				padding: '10px 12px',
			} }
		>
			<div style={ { fontWeight: 600 } }>{ titolo }</div>
			<div
				style={ {
					color: '#50575e',
					fontSize: '12px',
					marginBottom: '6px',
				} }
			>
				{ sottotitolo }
			</div>
			<div
				style={ {
					display: 'inline-block',
					background: colore,
					color: '#fff',
					fontSize: '11px',
					padding: '1px 8px',
					borderRadius: '10px',
					marginBottom: '8px',
				} }
			>
				{ etichetta }
			</div>
			{ campi.map( ( campo ) => (
				<div key={ campo.chiave } style={ { marginBottom: '4px' } }>
					<span style={ { color: '#50575e', fontSize: '12px' } }>
						{ campo.etichetta }:{ ' ' }
					</span>
					{ formatta( versione[ campo.chiave ] ) || '—' }
				</div>
			) ) }
			<div
				style={ {
					color: '#50575e',
					fontSize: '12px',
					margin: '8px 0',
				} }
			>
				{ [
					ORIGINI[ versione.origine ] ?? versione.origine,
					data( versione.salvato_il ),
				]
					.filter( Boolean )
					.join( ', ' ) }
			</div>
			{ nota && (
				<div
					style={ {
						color: '#50575e',
						fontSize: '12px',
						marginBottom: '6px',
					} }
				>
					{ nota }
				</div>
			) }
			{ azione }
		</div>
	);
}

/**
 * Le tre versioni di un gruppo di campi di un prodotto (SEO o descrizioni):
 * base (punto di partenza), precedente (la versione da cui si viene) e
 * attuale (quella in uso adesso). Alla base va detto chiaramente se e'
 * l'originale o se l'utente l'ha ridefinita.
 *
 * @param {Object}   props
 * @param {Object}   props.versioni `versioni` di una riga di /seo/stato o /descrizione/stato.
 * @param {Function} props.onAzione Chiamata con 'base', 'precedente' o 'nuova_base'.
 * @param {boolean}  props.occupato Un'azione e' in corso.
 * @param {Array}    props.campi    Campi da mostrare: { chiave, etichetta }.
 * @param {string}   props.fonte    Dove stanno i valori in uso ("Yoast", "WooCommerce").
 * @param {Function} props.formatta Come mostrare il valore di un campo (es. togliere i tag HTML).
 */
export default function VersioniTesti( {
	versioni,
	onAzione,
	occupato,
	campi = CAMPI_SEO,
	fonte = 'Yoast',
	formatta = ( valore ) => valore,
} ) {
	const { base, precedente, attuale } = versioni;
	const baseOriginale = 'originale' === base.tipo;

	return (
		<div
			style={ {
				display: 'flex',
				gap: '12px',
				flexWrap: 'wrap',
				padding: '8px 0',
			} }
		>
			<Scheda
				titolo={ __( 'Base', 'push-contempt' ) }
				sottotitolo={ __( 'The starting point', 'push-contempt' ) }
				colore={ baseOriginale ? '#2271b1' : '#996800' }
				etichetta={
					baseOriginale
						? __(
								'Original: as it was before our changes',
								'push-contempt'
						  )
						: sprintf(
								/* translators: %s: where the texts come from (Yoast, WooCommerce). */
								__(
									'Set by you: it is not the %s original',
									'push-contempt'
								),
								fonte
						  )
				}
				versione={ base }
				campi={ campi }
				formatta={ formatta }
				azione={
					<Button
						variant="secondary"
						disabled={ occupato || versioni.attuale_e_base }
						onClick={ () => onAzione( 'base' ) }
					>
						{ __( 'Back to the base', 'push-contempt' ) }
					</Button>
				}
			/>
			<Scheda
				titolo={ __( 'Previous', 'push-contempt' ) }
				sottotitolo={ __(
					'The version you come from',
					'push-contempt'
				) }
				colore="#787c82"
				etichetta={ __( 'Before the last change', 'push-contempt' ) }
				versione={ precedente }
				campi={ campi }
				formatta={ formatta }
				nota={
					versioni.precedente_e_base
						? __( 'Same as the base.', 'push-contempt' )
						: null
				}
				azione={
					<Button
						variant="secondary"
						disabled={ occupato || versioni.attuale_e_precedente }
						onClick={ () => onAzione( 'precedente' ) }
					>
						{ __( 'Back to the previous', 'push-contempt' ) }
					</Button>
				}
			/>
			<Scheda
				titolo={ __( 'Current', 'push-contempt' ) }
				sottotitolo={ sprintf(
					/* translators: %s: where the texts come from (Yoast, WooCommerce). */
					__( 'In use now in %s', 'push-contempt' ),
					fonte
				) }
				colore="#00a32a"
				etichetta={ __( 'In use', 'push-contempt' ) }
				versione={ attuale }
				campi={ campi }
				formatta={ formatta }
				nota={
					versioni.attuale_e_base
						? __( 'Same as the base.', 'push-contempt' )
						: null
				}
				azione={
					<Button
						variant="tertiary"
						disabled={ occupato || versioni.attuale_e_base }
						onClick={ () => onAzione( 'nuova_base' ) }
					>
						{ __(
							'Use the current one as the new base',
							'push-contempt'
						) }
					</Button>
				}
			/>
		</div>
	);
}
