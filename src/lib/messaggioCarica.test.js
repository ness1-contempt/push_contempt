import { messaggioCarica } from './messaggioCarica';

describe( 'messaggioCarica', () => {
	it( 'usa il percorso dato o un segnaposto', () => {
		expect( messaggioCarica( '/home/a/Prodotti' ) ).toContain(
			'in /home/a/Prodotti:'
		);
		expect( messaggioCarica( '' ) ).toContain(
			'[PASTE THE FOLDER PATH HERE]'
		);
	} );

	it( 'spiega i prodotti variabili: tool, formato, anteprima con via libera, prezzo unico', () => {
		const testo = messaggioCarica( '/x' );

		expect( testo ).toContain( 'crea_prodotto_variabile' );
		expect( testo ).toContain(
			'varianti: Colore: Nero, Bianco | Memoria: 256 GB, 512 GB'
		);
		expect( testo ).toContain( 'preview' );
		expect( testo ).toContain( 'wait for my ok' );
		expect( testo ).toContain( 'without inventing' );
		expect( testo ).toContain( 'One price' );
	} );

	it( "spiega che le cartelle sono l'albero delle categorie e cosa fare in caso di conflitto", () => {
		const testo = messaggioCarica( '/x' );

		expect( testo ).toContain( 'Indumenti/Magliette/<Product>/' );
		expect( testo ).toContain( 'percorso_categoria' );
		expect( testo ).toContain( 'exist only once' );
		expect( testo ).toContain( 'do not upload those products' );
		expect( testo ).toContain( 'without solving it yourself' );
	} );
} );
