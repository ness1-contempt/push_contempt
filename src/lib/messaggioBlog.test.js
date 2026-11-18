import { messaggioBlog } from './messaggioBlog';

describe( 'messaggioBlog', () => {
	it( 'dice quanti articoli scrivere, al singolare e al plurale', () => {
		expect( messaggioBlog( 1 ) ).toContain(
			"Write an article for the shop's blog"
		);
		expect( messaggioBlog( 4 ) ).toContain(
			"Write 4 articles for the shop's blog"
		);
	} );

	it( 'parte dal brief e dal contesto salvati nel plugin e chiede il piano prima di scrivere', () => {
		const testo = messaggioBlog( 3 );

		expect( testo ).toContain( 'leggi_brief_blog' );
		expect( testo ).toContain( 'contesto_blog' );
		expect( testo ).toContain( 'wait for my ok' );
	} );

	it( 'vieta dati inventati, immagini generate e la pubblicazione', () => {
		const testo = messaggioBlog( 3 );

		expect( testo ).toContain(
			'no invented data, statistics, quotes or product features'
		);
		expect( testo ).toContain( 'must not be generated' );
		expect( testo ).toContain( 'Do not publish anything' );
	} );

	it( 'salva con crea_articolo_bozza', () => {
		expect( messaggioBlog( 2 ) ).toContain( 'crea_articolo_bozza' );
	} );

	it( 'chiede le regole AEO/GEO solo se sono attive nel brief', () => {
		expect( messaggioBlog( 3, true ) ).toContain( 'regole_aeo_geo' );
		expect( messaggioBlog( 3 ) ).toContain( 'AEO and GEO' );
		expect( messaggioBlog( 3, false ) ).not.toContain( 'AEO' );
	} );
} );
