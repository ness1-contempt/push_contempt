import apiFetch from '@wordpress/api-fetch';
import { Button, Notice } from '@wordpress/components';
import { createInterpolateElement, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import MessaggioProntoAI from './MessaggioProntoAI';

/**
 * Genera una Application Password nativa di WordPress per collegare
 * push_contempt_mcp a questo sito, senza passare da wp-admin -> Profilo ne'
 * da un terminale. A differenza dei token JWT usati da altri server MCP per
 * WordPress (che scadono ogni poche ore), questa non scade da sola - resta
 * valida finche' non viene rigenerata o revocata.
 */
export default function ImpostazioniTab() {
	const [ credenziali, setCredenziali ] = useState( null );
	const [ caricamento, setCaricamento ] = useState( false );
	const [ errore, setErrore ] = useState( null );

	const genera = () => {
		setCaricamento( true );
		setErrore( null );
		apiFetch( { path: '/push-contempt/v1/credenziali', method: 'POST' } )
			.then( setCredenziali )
			.catch( ( err ) =>
				setErrore(
					err.message ||
						__( 'Error while generating.', 'push-contempt' )
				)
			)
			.finally( () => setCaricamento( false ) );
	};

	const testoEnv = credenziali
		? `WP_SITE_URL=${ credenziali.sito }\nWP_APP_USER=${ credenziali.utente }\nWP_APP_PASSWORD=${ credenziali.password }`
		: '';

	return (
		<div style={ { marginTop: '16px' } }>
			<p
				style={ {
					maxWidth: '780px',
					marginBottom: '16px',
					color: '#50575e',
				} }
			>
				{ createInterpolateElement(
					__(
						'Generate the credentials to connect your AI assistant (Claude Code, Cursor, Windsurf and the like) to this site after installing push_contempt_mcp. Once you click the "Generate credentials" button the old ones stop working, so copy them and paste them into the <code>.env</code> file in the push_contempt_mcp folder, replacing the old fields with the newly generated ones.',
						'push-contempt'
					),
					{ code: <code /> }
				) }
			</p>

			<Button variant="primary" onClick={ genera } isBusy={ caricamento }>
				{ credenziali
					? __( 'Regenerate credentials', 'push-contempt' )
					: __( 'Generate credentials', 'push-contempt' ) }
			</Button>

			{ errore && (
				<Notice
					status="error"
					isDismissible={ false }
					style={ { marginTop: '16px', maxWidth: '640px' } }
				>
					{ errore }
				</Notice>
			) }

			{ credenziali && (
				<div style={ { marginTop: '16px', maxWidth: '640px' } }>
					<Notice status="warning" isDismissible={ false }>
						{ __(
							'This password is shown only once: WordPress does not store it again in clear text. Copy it now.',
							'push-contempt'
						) }
					</Notice>
					<div style={ { marginTop: '12px' } }>
						<MessaggioProntoAI
							testo={ testoEnv }
							etichetta={ __(
								'Paste into push_contempt_mcp/.env:',
								'push-contempt'
							) }
							etichettaBottone={ __( 'Copy', 'push-contempt' ) }
						/>
					</div>
				</div>
			) }
		</div>
	);
}
