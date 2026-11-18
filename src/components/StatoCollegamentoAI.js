import apiFetch from '@wordpress/api-fetch';
import { Button, Notice, Spinner } from '@wordpress/components';
import {
	createInterpolateElement,
	useEffect,
	useState,
} from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

/**
 * Notice di stato del collegamento push_contempt_mcp, letto dal last_used
 * della sua Application Password (vedi CredenzialiController::handle_stato).
 * Condiviso da ogni tab che prepara un messaggio per l'assistente AI invece
 * di eseguire l'azione in prima persona (Carica prodotti, SEO).
 */
export default function StatoCollegamentoAI( { onNavigate } ) {
	const [ stato, setStato ] = useState( null );
	const [ errore, setErrore ] = useState( null );

	useEffect( () => {
		apiFetch( { path: '/push-contempt/v1/credenziali' } )
			.then( setStato )
			.catch( ( err ) =>
				setErrore(
					err.message ||
						__(
							'Error while checking the status.',
							'push-contempt'
						)
				)
			);
	}, [] );

	if ( ! stato && ! errore ) {
		return <Spinner />;
	}

	if ( errore ) {
		return (
			<Notice
				status="error"
				isDismissible={ false }
				style={ { maxWidth: '640px', marginBottom: '16px' } }
			>
				{ errore }
			</Notice>
		);
	}

	if ( ! stato.esiste ) {
		return (
			<Notice
				status="warning"
				isDismissible={ false }
				style={ { maxWidth: '640px', marginBottom: '16px' } }
			>
				{ createInterpolateElement(
					__(
						'No push_contempt_mcp credentials found. <link>Go to Settings</link> to generate them.',
						'push-contempt'
					),
					{
						link: (
							<Button
								variant="link"
								onClick={ () => onNavigate( 'impostazioni' ) }
							/>
						),
					}
				) }
			</Notice>
		);
	}

	return (
		<Notice
			status={ stato.ultimo_utilizzo ? 'success' : 'info' }
			isDismissible={ false }
			style={ { maxWidth: '640px', marginBottom: '16px' } }
		>
			{ stato.ultimo_utilizzo
				? sprintf(
						/* translators: %s: date and time of the last connection. */
						__(
							'Last connection of push_contempt_mcp: %s.',
							'push-contempt'
						),
						new Date(
							stato.ultimo_utilizzo * 1000
						).toLocaleString()
				  )
				: __(
						'Credentials generated, but push_contempt_mcp has not connected from here yet.',
						'push-contempt'
				  ) }
		</Notice>
	);
}
