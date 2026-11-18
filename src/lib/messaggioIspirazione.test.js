import {
	AREE_ISPIRAZIONE,
	LIVELLI_SOMIGLIANZA,
	messaggioIspirazione,
} from './messaggioIspirazione';

const concorrente = {
	sito: 'euronics.it',
	url: 'https://www.euronics.it/telefonia/',
	data: '2026-10-26',
	punteggio: 7,
	aree: {
		titoli: { punteggio: 8 },
		meta_description: { punteggio: 6 },
	},
};

const prodotti = [
	{
		id: 11,
		titolo: 'iPhone 16',
		parola_chiave_focus: 'iphone 16 ricondizionato',
	},
	{ id: 12, titolo: 'Pixel 8a', parola_chiave_focus: null },
];

const crea = ( extra = {} ) =>
	messaggioIspirazione( {
		prodotti,
		concorrente,
		aree: [ 'titoli', 'meta_description' ],
		livello: '',
		...extra,
	} );

describe( 'messaggioIspirazione', () => {
	it( 'nomina il concorrente, la data e i punteggi delle aree scelte', () => {
		const messaggio = crea();

		expect( messaggio ).toContain( 'the competitor site euronics.it' );
		expect( messaggio ).toContain( 'https://www.euronics.it/telefonia/' );
		expect( messaggio ).toContain( 'analyzed on 2026-10-26' );
		expect( messaggio ).toContain( 'overall score 7/9' );
		expect( messaggio ).toContain( 'SEO titles 8/9, meta description 6/9' );
	} );

	it( 'elenca i prodotti con id e parola chiave focus, o "nessuna" se manca', () => {
		const messaggio = crea();

		expect( messaggio ).toContain(
			'- iPhone 16 (ID 11), current focus keyword: iphone 16 ricondizionato'
		);
		expect( messaggio ).toContain(
			'- Pixel 8a (ID 12), current focus keyword: none'
		);
	} );

	it( "chiede di tracciare l'origine e di controllare la somiglianza prima di applicare", () => {
		const messaggio = crea();

		expect( messaggio ).toContain( 'origine="competitor euronics.it"' );
		expect( messaggio ).toContain( 'controlla_somiglianza' );
		expect( messaggio ).toContain( 'ORIGINAL texts' );
	} );

	it( 'con un livello fissato lo passa come soglia', () => {
		const messaggio = crea( { livello: '4' } );

		expect( messaggio ).toContain(
			'maximum level of similarity I accept is 4 out of 9'
		);
		expect( messaggio ).not.toContain(
			'I will choose the level of similarity I accept after seeing the results'
		);
	} );

	it( "senza livello lo lascia scegliere all'utente e vieta di applicare prima", () => {
		const messaggio = crea( { livello: '' } );

		expect( messaggio ).toContain(
			'I will choose the level of similarity I accept after seeing the results'
		);
		expect( messaggio ).toContain(
			'do not apply anything until I tell you'
		);
	} );

	it( 'per le aree non scelte dice di lasciare i valori attuali', () => {
		const messaggio = crea( { aree: [ 'titoli' ] } );

		expect( messaggio ).toContain(
			'Rewrite the SEO titles of the products'
		);
		expect( messaggio ).toContain(
			'For meta description do not follow the competitor'
		);
		expect( messaggio ).not.toContain( 'meta description 6/9' );
	} );

	it( 'se tutte le aree sono scelte non nomina aree da lasciare', () => {
		expect( crea() ).not.toContain( 'do not follow the competitor' );
	} );

	it( 'usa valori di riserva quando mancano indirizzo, data o punteggi', () => {
		const messaggio = crea( {
			concorrente: { sito: 'tomato.it', aree: {} },
		} );

		expect( messaggio ).toContain( 'https://tomato.it' );
		expect( messaggio ).toContain( 'unknown date' );
		expect( messaggio ).toContain( 'overall score —/9' );
		expect( messaggio ).toContain( 'SEO titles —/9' );
	} );
} );

describe( "scelte offerte all'utente", () => {
	it( "le aree sono solo quelle che corrispondono a campi che l'assistente scrive", () => {
		expect( AREE_ISPIRAZIONE.map( ( a ) => a.chiave ) ).toEqual( [
			'titoli',
			'meta_description',
		] );
	} );

	it( 'il primo livello di somiglianza è "lo decido io" e gli altri sono numeri da 0 a 9', () => {
		expect( LIVELLI_SOMIGLIANZA[ 0 ].valore ).toBe( '' );
		LIVELLI_SOMIGLIANZA.slice( 1 ).forEach( ( livello ) => {
			expect( Number( livello.valore ) ).toBeGreaterThanOrEqual( 0 );
			expect( Number( livello.valore ) ).toBeLessThanOrEqual( 9 );
		} );
	} );
} );
