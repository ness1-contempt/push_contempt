<?php
/**
 * Scelta della categoria "principale" di un prodotto per l'export del catalogo
 * (nessuna chiamata WordPress/DB).
 *
 * @package PushContempt
 */

namespace PushContempt;

/**
 * Un prodotto in piu' categorie ha una sola cartella vera: quella della categoria
 * principale. Regola: la categoria primaria impostata da Yoast, se c'e' tra quelle del
 * prodotto; altrimenti la piu' profonda nell'albero; a parita' di profondita' la prima
 * nell'ordine ricevuto (quello di WooCommerce).
 */
class CategoriaPrincipale {

	/**
	 * Posizione della categoria principale nell'elenco.
	 *
	 * @param array<int, array{id: int, percorso: string[]}> $categorie       Categorie del prodotto, nell'ordine di WooCommerce.
	 * @param int                                            $primaria_yoast Id della categoria primaria di Yoast (0 = nessuna).
	 *
	 * @return int|null Indice in $categorie, null se l'elenco e' vuoto.
	 */
	public static function indice( array $categorie, int $primaria_yoast = 0 ): ?int {
		if ( array() === $categorie ) {
			return null;
		}

		$categorie = array_values( $categorie );

		if ( $primaria_yoast > 0 ) {
			foreach ( $categorie as $i => $categoria ) {
				if ( (int) $categoria['id'] === $primaria_yoast ) {
					return $i;
				}
			}
		}

		$migliore = 0;
		foreach ( $categorie as $i => $categoria ) {
			if ( count( $categoria['percorso'] ) > count( $categorie[ $migliore ]['percorso'] ) ) {
				$migliore = $i;
			}
		}
		return $migliore;
	}
}
