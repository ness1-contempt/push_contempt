import { TabPanel } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import BlogTab from './BlogTab';
import CaricaProdottiTab from './CaricaProdottiTab';
import ContenutiTab from './ContenutiTab';
import ImpostazioniTab from './ImpostazioniTab';
import PanoramicaTab from './PanoramicaTab';
import PrezziTab from './PrezziTab';
import SaluteCatalogoTab from './SaluteCatalogoTab';
import ScorteTab from './ScorteTab';
import SeoStatoTab from './SeoStatoTab';
import VenditeTab from './VenditeTab';

const TABS = [
	{ name: 'panoramica', title: __( 'Overview', 'push-contempt' ) },
	{ name: 'impostazioni', title: __( 'Settings', 'push-contempt' ) },
	{
		name: 'carica-prodotti',
		title: __( 'Upload products', 'push-contempt' ),
	},
	{ name: 'seo', title: __( 'SEO', 'push-contempt' ) },
	{ name: 'contenuti', title: __( 'Content', 'push-contempt' ) },
	{ name: 'blog', title: __( 'Blog', 'push-contempt' ) },
	{ name: 'prezzi', title: __( 'Prices', 'push-contempt' ) },
	{ name: 'scorte', title: __( 'Stock', 'push-contempt' ) },
	{ name: 'vendite', title: __( 'Sales', 'push-contempt' ) },
	{ name: 'salute-catalogo', title: __( 'Catalog health', 'push-contempt' ) },
];

// Tab che chiamano direttamente la REST API del plugin, sempre disponibili
// anche senza sessione AI collegata.
const CONTENUTI = {
	panoramica: PanoramicaTab,
	impostazioni: ImpostazioniTab,
	'carica-prodotti': CaricaProdottiTab,
	seo: SeoStatoTab,
	contenuti: ContenutiTab,
	blog: BlogTab,
	prezzi: PrezziTab,
	scorte: ScorteTab,
	vendite: VenditeTab,
	'salute-catalogo': SaluteCatalogoTab,
};

export default function App() {
	// Tab controllata (non solo "initialTabName") per permettere ai riquadri
	// della Panoramica di saltare direttamente a una tab di dettaglio; il
	// cambio di "key" forza TabPanel a ripartire dalla nuova tab attiva.
	const [ tabAttiva, setTabAttiva ] = useState( 'panoramica' );

	return (
		<div className="push-contempt-app">
			<TabPanel
				key={ tabAttiva }
				tabs={ TABS }
				initialTabName={ tabAttiva }
				onSelect={ setTabAttiva }
			>
				{ ( tab ) => (
					<Contenuto
						nomeTab={ tab.name }
						onNavigate={ setTabAttiva }
					/>
				) }
			</TabPanel>
		</div>
	);
}

function Contenuto( { nomeTab, onNavigate } ) {
	const Tab = CONTENUTI[ nomeTab ];
	return <Tab onNavigate={ onNavigate } />;
}
