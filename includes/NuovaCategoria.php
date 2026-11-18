<?php
/**
 * Regole per creare una categoria da sola (nessuna chiamata WordPress/DB).
 *
 * @package PushContempt
 */

namespace PushContempt;

/**
 * Stesse regole delle cartelle dei prodotti: un nome di categoria esiste UNA volta sola
 * in tutto l'albero (anche in un altro ramo), al massimo `PercorsoCategorie::MAX_LIVELLI`
 * livelli, nome non vuoto e non troppo lungo. Lavora sull'elenco `{ id, nome, madre }`.
 */
class NuovaCategoria {

	/**
	 * Il piano per creare la categoria, o l'errore.
	 *
	 * @param array[] $categorie Tutte le categorie `{ id, nome, madre }`.
	 * @param mixed   $nome      Nome richiesto.
	 * @param int     $madre     Categoria madre (0 = radice).
	 *
	 * @return array{errore?: array{codice: string, messaggio: string, stato: int}, piano?: array}
	 */
	public static function pianifica( array $categorie, $nome, int $madre ): array {
		// phpcs:ignore WordPress.WP.AlternativeFunctions.strip_tags_strip_tags -- logica pura, senza WordPress (wp_strip_all_tags non c'e').
		$nome = trim( (string) preg_replace( '/\s+/u', ' ', strip_tags( is_scalar( $nome ) ? (string) $nome : '' ) ) );
		if ( '' === $nome ) {
			return self::errore( 'nome_vuoto', __( 'The category name is empty.', 'push-contempt' ), 400 );
		}
		if ( mb_strlen( $nome ) > PercorsoCategorie::MAX_LUNGHEZZA ) {
			/* translators: %d: maximum number of characters. */
			return self::errore( 'nome_troppo_lungo', sprintf( __( 'The category name is too long (at most %d characters).', 'push-contempt' ), PercorsoCategorie::MAX_LUNGHEZZA ), 400 );
		}

		$per_id = array_column( $categorie, null, 'id' );
		if ( $madre > 0 && ! isset( $per_id[ $madre ] ) ) {
			/* translators: %d: category ID. */
			return self::errore( 'madre_non_trovata', sprintf( __( 'No category with ID %d to put it under.', 'push-contempt' ), $madre ), 404 );
		}

		$chiave = PercorsoCategorie::normalizza( $nome );
		foreach ( $categorie as $categoria ) {
			if ( PercorsoCategorie::normalizza( (string) $categoria['nome'] ) === $chiave ) {
				return self::errore(
					'nome_gia_esistente',
					sprintf(
						/* translators: 1: category name, 2: where the category already is. */
						__( 'The category «%1$s» already exists: %2$s. A category name exists only once in the tree: a second one is not created (to put it under another one, move it).', 'push-contempt' ),
						$nome,
						SpostamentoCategoria::percorso( $categorie, (int) $categoria['id'] )
					),
					409
				);
			}
		}

		$antenati = SpostamentoCategoria::catena( $per_id, $madre );
		$livello  = count( $antenati ) + 1;
		if ( $livello > PercorsoCategorie::MAX_LIVELLI ) {
			/* translators: 1: level of the new category, 2: maximum number of levels. */
			return self::errore( 'troppi_livelli', sprintf( __( 'The category would be at level %1$d: at most %2$d.', 'push-contempt' ), $livello, PercorsoCategorie::MAX_LIVELLI ), 400 );
		}

		$nomi_madre = array_map( static fn( int $id ): string => $per_id[ $id ]['nome'], $antenati );
		return array(
			'piano' => array(
				'nome'          => $nome,
				'madre'         => $madre,
				'livello'       => $livello,
				'percorso_dopo' => implode( ' > ', array_merge( $nomi_madre, array( $nome ) ) ),
			),
		);
	}

	/**
	 * Un errore nel formato di uscita.
	 *
	 * @param string $codice    Identificativo stabile.
	 * @param string $messaggio Spiegazione.
	 * @param int    $stato     Codice HTTP.
	 */
	private static function errore( string $codice, string $messaggio, int $stato ): array {
		return array(
			'errore' => array(
				'codice'    => $codice,
				'messaggio' => $messaggio,
				'stato'     => $stato,
			),
		);
	}
}
