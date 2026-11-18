<?php
/**
 * Attributi e combinazioni di un prodotto variabile da creare (nessuna chiamata WordPress/DB).
 *
 * @package PushContempt
 */

namespace PushContempt;

/**
 * Decide se gli attributi proposti per un prodotto variabile sono validi e,
 * se lo sono, quali varianti nascono: tutte le combinazioni dei valori, nell'ordine
 * degli attributi. E' il controllo che sta fra "l'assistente ha ricavato degli
 * attributi" e "il plugin crea dei prodotti": qualunque errore (valori doppi,
 * attributi vuoti, troppe combinazioni) si ferma qui, prima di scrivere
 * qualsiasi cosa.
 */
class VariantiProdotto {

	/**
	 * Quante varianti al massimo: un hosting condiviso ha tempi di esecuzione
	 * brevi, e oltre questo numero un prodotto diventa ingestibile da wp-admin.
	 */
	const MAX_VARIANTI = 50;

	/**
	 * Quanti attributi al massimo (taglia, colore, memoria... oltre non ha senso).
	 */
	const MAX_ATTRIBUTI = 4;

	/**
	 * Lunghezza massima del nome di un attributo o di un valore.
	 */
	const MAX_LUNGHEZZA = 100;

	/**
	 * Attributi normalizzati, combinazioni ed eventuali errori.
	 *
	 * @param mixed $attributi Elenco di `{ nome, valori[] }` come arriva dalla richiesta.
	 *
	 * @return array{attributi: array, combinazioni: array, errori: string[]}
	 *         `combinazioni`: per ogni variante, nome attributo => valore. Se
	 *         `errori` non e' vuoto, `attributi` e `combinazioni` non vanno usati.
	 */
	public static function analizza( $attributi ): array {
		$errori = array();
		$esito  = array(
			'attributi'    => array(),
			'combinazioni' => array(),
			'errori'       => array(),
		);

		if ( ! is_array( $attributi ) || array() === $attributi ) {
			$esito['errori'][] = __( 'A variable product needs at least one attribute (for example Color with its values).', 'push-contempt' );
			return $esito;
		}
		if ( count( $attributi ) > self::MAX_ATTRIBUTI ) {
			/* translators: 1: number of attributes given, 2: maximum number of attributes. */
			$errori[] = sprintf( __( 'Too many attributes (%1$d): at most %2$d.', 'push-contempt' ), count( $attributi ), self::MAX_ATTRIBUTI );
		}

		$visti_nomi = array();
		foreach ( array_values( $attributi ) as $posizione => $attributo ) {
			$nome = self::pulisci( is_array( $attributo ) ? ( $attributo['nome'] ?? '' ) : '' );
			if ( '' === $nome ) {
				/* translators: %d: position of the attribute. */
				$errori[] = sprintf( __( 'Attribute no. %d has no name.', 'push-contempt' ), $posizione + 1 );
				continue;
			}
			$chiave = mb_strtolower( $nome );
			if ( isset( $visti_nomi[ $chiave ] ) ) {
				/* translators: %s: attribute name. */
				$errori[] = sprintf( __( 'The attribute «%s» appears more than once.', 'push-contempt' ), $nome );
				continue;
			}
			$visti_nomi[ $chiave ] = true;
			if ( mb_strlen( $nome ) > self::MAX_LUNGHEZZA ) {
				/* translators: %s: attribute name. */
				$errori[] = sprintf( __( 'The name of the attribute «%s» is too long.', 'push-contempt' ), $nome );
			}

			$valori = self::valori( $nome, $attributo['valori'] ?? null, $errori );
			if ( array() !== $valori ) {
				$esito['attributi'][] = array(
					'nome'   => $nome,
					'valori' => $valori,
				);
			}
		}

		if ( array() !== $errori ) {
			$esito['attributi'] = array();
			$esito['errori']    = $errori;
			return $esito;
		}

		$numero = 1;
		foreach ( $esito['attributi'] as $attributo ) {
			$numero *= count( $attributo['valori'] );
		}
		if ( $numero > self::MAX_VARIANTI ) {
			$esito['attributi'] = array();
			/* translators: 1: number of combinations, 2: maximum number of variations. */
			$esito['errori'] = array( sprintf( __( 'There are %1$d combinations: at most %2$d variations. Reduce the values or split into several products.', 'push-contempt' ), $numero, self::MAX_VARIANTI ) );
			return $esito;
		}

		$esito['combinazioni'] = self::combina( $esito['attributi'] );
		return $esito;
	}

	/**
	 * I valori di un attributo, ripuliti e senza doppioni (ignorando le maiuscole).
	 *
	 * @param string $nome   Nome dell'attributo (per i messaggi).
	 * @param mixed  $valori Valori proposti.
	 * @param array  $errori Errori trovati, aggiornati per riferimento.
	 */
	private static function valori( string $nome, $valori, array &$errori ): array {
		if ( ! is_array( $valori ) || array() === $valori ) {
			/* translators: %s: attribute name. */
			$errori[] = sprintf( __( 'The attribute «%s» has no value.', 'push-contempt' ), $nome );
			return array();
		}
		$puliti = array();
		$visti  = array();
		foreach ( $valori as $valore ) {
			$valore = self::pulisci( is_scalar( $valore ) ? (string) $valore : '' );
			if ( '' === $valore ) {
				/* translators: %s: attribute name. */
				$errori[] = sprintf( __( 'The attribute «%s» has an empty value.', 'push-contempt' ), $nome );
				continue;
			}
			if ( mb_strlen( $valore ) > self::MAX_LUNGHEZZA ) {
				/* translators: 1: value, 2: attribute name. */
				$errori[] = sprintf( __( 'The value «%1$s» of the attribute «%2$s» is too long.', 'push-contempt' ), $valore, $nome );
				continue;
			}
			$chiave = mb_strtolower( $valore );
			if ( isset( $visti[ $chiave ] ) ) {
				/* translators: 1: value, 2: attribute name. */
				$errori[] = sprintf( __( 'The value «%1$s» of the attribute «%2$s» appears more than once.', 'push-contempt' ), $valore, $nome );
				continue;
			}
			$visti[ $chiave ] = true;
			$puliti[]         = $valore;
		}
		return $puliti;
	}

	/**
	 * Tutte le combinazioni dei valori, il primo attributo cambia piu' lentamente.
	 *
	 * @param array $attributi Attributi gia' validati: elenco di `{ nome, valori[] }`.
	 */
	private static function combina( array $attributi ): array {
		$combinazioni = array( array() );
		foreach ( $attributi as $attributo ) {
			$nuove = array();
			foreach ( $combinazioni as $base ) {
				foreach ( $attributo['valori'] as $valore ) {
					$nuove[] = $base + array( $attributo['nome'] => $valore );
				}
			}
			$combinazioni = $nuove;
		}
		return $combinazioni;
	}

	/**
	 * Testo senza spazi in testa/coda e con gli spazi interni ridotti a uno.
	 *
	 * @param string $testo Testo da pulire.
	 */
	private static function pulisci( string $testo ): string {
		return trim( (string) preg_replace( '/\s+/u', ' ', $testo ) );
	}
}
