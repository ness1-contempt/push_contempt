import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import AltSezione from './AltSezione';
import DescrizioniSezione from './DescrizioniSezione';
import LinkDescrizioniSezione from './LinkDescrizioniSezione';
import StatoCollegamentoAI from './StatoCollegamentoAI';

const SEZIONI = [
	{
		nome: 'descrizioni',
		titolo: __( 'Descriptions', 'push-contempt' ),
		Contenuto: DescrizioniSezione,
	},
	{
		nome: 'alt',
		titolo: __( 'Images (ALT)', 'push-contempt' ),
		Contenuto: AltSezione,
	},
	{
		nome: 'link',
		titolo: __( 'Links', 'push-contempt' ),
		Contenuto: LinkDescrizioniSezione,
	},
];

/**
 * Strumenti sui testi dei prodotti: descrizioni (con le versioni salvate),
 * testo ALT delle immagini e link nelle descrizioni. Ogni sezione legge dalla
 * REST API del plugin; per scrivere i testi serve l'assistente AI del cliente,
 * e ogni sezione prepara il messaggio da dargli.
 *
 * @param {Object}   props
 * @param {Function} props.onNavigate Cambia tab (serve al link verso Impostazioni).
 */
export default function ContenutiTab( { onNavigate } ) {
	const [ sezione, setSezione ] = useState( 'descrizioni' );
	const { Contenuto } = SEZIONI.find( ( voce ) => voce.nome === sezione );

	return (
		<div style={ { marginTop: '16px' } }>
			<StatoCollegamentoAI onNavigate={ onNavigate } />
			<div
				role="group"
				aria-label={ __( 'Section', 'push-contempt' ) }
				style={ { display: 'flex', gap: '8px', margin: '16px 0 0' } }
			>
				{ SEZIONI.map( ( voce ) => (
					<Button
						key={ voce.nome }
						variant={
							voce.nome === sezione ? 'primary' : 'secondary'
						}
						aria-pressed={ voce.nome === sezione }
						onClick={ () => setSezione( voce.nome ) }
					>
						{ voce.titolo }
					</Button>
				) ) }
			</div>
			<Contenuto />
		</div>
	);
}
