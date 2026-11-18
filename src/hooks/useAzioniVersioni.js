import apiFetch from '@wordpress/api-fetch';
import { __, _n, sprintf } from '@wordpress/i18n';
import { useState } from '@wordpress/element';

/**
 * Le azioni sulle versioni di un prodotto (torna alla base, al precedente, usa
 * l'attuale come base), uguali per i campi SEO e per le descrizioni: conferma
 * all'utente, chiamata REST, esito da mostrare. Cosa cambia fra i due casi sta
 * nella configurazione `azioni`.
 *
 * @param {Object}   azioni     Per ogni azione: { path, dati, esitoOk, verbo, conferma( quanti ) }.
 * @param {Function} onEseguita Chiamata a operazione riuscita (ricarica l'elenco, azzera la selezione).
 * @return {{ inCorso: boolean, esito: ?Object, rimuoviEsito: Function, esegui: Function }} Stato e azione.
 */
export default function useAzioniVersioni( azioni, onEseguita ) {
	const [ inCorso, setInCorso ] = useState( false );
	const [ esito, setEsito ] = useState( null );

	const esegui = ( azione, ids ) => {
		const { path, dati, esitoOk, conferma, verbo } = azioni[ azione ];
		if ( ! window.confirm( conferma( ids.length ) ) ) {
			return;
		}
		setInCorso( true );
		setEsito( null );
		apiFetch( {
			path: `/push-contempt/v1${ path }`,
			method: 'POST',
			data: { ids, ...dati },
		} )
			.then( ( esiti ) => {
				const valori = Object.values( esiti );
				const fatti = valori.filter( ( e ) => esitoOk === e ).length;
				const gia = valori.filter( ( e ) => 'gia_in_uso' === e ).length;
				setEsito( {
					status: fatti + gia === ids.length ? 'success' : 'warning',
					testo:
						sprintf(
							/* translators: 1: what was done, 2: products where it was done, 3: products selected. */
							__( '%1$s: %2$d out of %3$d.', 'push-contempt' ),
							verbo,
							fatti,
							ids.length
						) +
						( gia
							? ' ' +
							  sprintf(
									/* translators: %d: number of products already identical. */
									_n(
										'%d already the same, left as it is.',
										'%d already the same, left as they are.',
										gia,
										'push-contempt'
									),
									gia
							  )
							: '' ),
				} );
				onEseguita();
			} )
			.catch( ( err ) =>
				setEsito( {
					status: 'error',
					testo:
						err.message ||
						__( 'Operation failed.', 'push-contempt' ),
				} )
			)
			.finally( () => setInCorso( false ) );
	};

	return { inCorso, esito, rimuoviEsito: () => setEsito( null ), esegui };
}
