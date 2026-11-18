import { CheckboxControl, SelectControl } from '@wordpress/components';
import { createInterpolateElement, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import {
	AREE_ISPIRAZIONE,
	LIVELLI_SOMIGLIANZA,
	messaggioIspirazione,
} from '../lib/messaggioIspirazione';
import MessaggioProntoAI from './MessaggioProntoAI';

/**
 * Prepara il messaggio per l'assistente AI che riscrive titolo SEO e meta
 * description dei prodotti scelti nella tabella prendendo ispirazione da un
 * sito analizzato. Qui l'utente decide tre cose, prima che l'AI scriva
 * qualunque cosa: da quale concorrente, per quali aree, e (se vuole) fino a
 * che livello di somiglianza accetta. Il plugin non scrive niente: produce solo
 * il messaggio, e l'AI lavora con i suoi strumenti.
 *
 * @param {Object}   props
 * @param {Object[]} props.prodotti Prodotti selezionati nella tabella.
 * @param {Object[]} props.analisi  Elenco di /concorrenti (con `ultima` e `storico`).
 */
export default function IspirazioneConcorrente( { prodotti, analisi } ) {
	const concorrenti = ( analisi || [] ).filter(
		( riga ) => ! riga.ultima.proprio
	);
	const [ sito, setSito ] = useState( '' );
	const [ aree, setAree ] = useState( [] );
	const [ livello, setLivello ] = useState( '' );

	const scelto = concorrenti.find(
		( riga ) => riga.ultima.sito === sito
	)?.ultima;
	const pronto = scelto && aree.length > 0 && prodotti.length > 0;

	const attivaArea = ( chiave, attiva ) =>
		setAree( ( precedenti ) =>
			attiva
				? [ ...precedenti, chiave ]
				: precedenti.filter( ( a ) => a !== chiave )
		);

	return (
		<div style={ { marginTop: '32px', maxWidth: '780px' } }>
			<h3>
				{ __(
					'Rewrite with inspiration from a competitor',
					'push-contempt'
				) }
			</h3>
			<p style={ { color: '#50575e' } }>
				{ __(
					'Choose the products in the table, an already analyzed site and the areas to take inspiration from: I will prepare the message to paste to your AI assistant. It writes nothing by itself: the texts are written by the assistant, original, and you decide the level of similarity you accept before anything is applied.',
					'push-contempt'
				) }
			</p>

			{ 0 === concorrenti.length ? (
				<p>
					{ createInterpolateElement(
						__(
							'<strong>No competitor analyzed yet.</strong> Ask your assistant to analyze a site: it will appear in the «Competitors and comparison» section and you will be able to choose it here.',
							'push-contempt'
						),
						{ strong: <strong /> }
					) }
				</p>
			) : (
				<>
					<p>
						<strong>
							{ __( '1. Products:', 'push-contempt' ) }
						</strong>{ ' ' }
						{ 0 === prodotti.length
							? __(
									'tick at least one product in the first column of the table.',
									'push-contempt'
							  )
							: sprintf(
									/* translators: %d: number of selected products. */
									__(
										'%d selected in the table.',
										'push-contempt'
									),
									prodotti.length
							  ) }
					</p>

					<SelectControl
						label={ __( '2. Competitor', 'push-contempt' ) }
						value={ sito }
						options={ [
							{
								label: __(
									'Choose an analyzed site…',
									'push-contempt'
								),
								value: '',
							},
							...concorrenti.map( ( { ultima } ) => ( {
								label: sprintf(
									/* translators: 1: site, 2: score, 3: date of the analysis. */
									__(
										'%1$s (score %2$s/9, %3$s)',
										'push-contempt'
									),
									ultima.sito,
									ultima.punteggio ?? '—',
									new Date(
										ultima.ricevuta_il
									).toLocaleDateString()
								),
								value: ultima.sito,
							} ) ),
						] }
						onChange={ setSito }
					/>

					<fieldset
						style={ { border: 0, padding: 0, margin: '0 0 16px' } }
					>
						<legend
							style={ { fontWeight: 600, marginBottom: '4px' } }
						>
							{ __(
								'3. Areas to take inspiration from',
								'push-contempt'
							) }
						</legend>
						{ AREE_ISPIRAZIONE.map( ( area ) => (
							<CheckboxControl
								key={ area.chiave }
								label={
									scelto?.aree[ area.chiave ]
										? sprintf(
												/* translators: 1: area name, 2: competitor score in that area. */
												__(
													'%1$s (the competitor has %2$s/9)',
													'push-contempt'
												),
												area.etichetta,
												scelto.aree[ area.chiave ]
													.punteggio
										  )
										: area.etichetta
								}
								checked={ aree.includes( area.chiave ) }
								onChange={ ( attiva ) =>
									attivaArea( area.chiave, attiva )
								}
							/>
						) ) }
						<p
							style={ {
								color: '#50575e',
								fontSize: '12px',
								margin: '4px 0 0',
							} }
						>
							{ __(
								"These are the two areas that correspond to the fields the assistant writes. The others (headings, structured data, content, technical aspects) concern the site structure or the description. The competitor's score is only a reference: a low score does not rule out a good model.",
								'push-contempt'
							) }
						</p>
					</fieldset>

					<SelectControl
						label={ __(
							'4. Accepted similarity (0 = none, 9 = copy)',
							'push-contempt'
						) }
						value={ livello }
						options={ LIVELLI_SOMIGLIANZA.map( ( l ) => ( {
							label: l.etichetta,
							value: l.valore,
						} ) ) }
						onChange={ setLivello }
					/>

					{ pronto ? (
						<MessaggioProntoAI
							testo={ messaggioIspirazione( {
								prodotti,
								concorrente: scelto,
								aree,
								livello,
							} ) }
							etichetta={ __(
								'Message ready for your AI assistant:',
								'push-contempt'
							) }
						/>
					) : (
						<p style={ { color: '#50575e' } }>
							{ __(
								'The message appears here when you have chosen at least one product, a competitor and an area.',
								'push-contempt'
							) }
						</p>
					) }
				</>
			) }
		</div>
	);
}
