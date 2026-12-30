// Em que províncias fica cada jazida dos países divididos. VALOR DE JOGO, curado por conhecimento geral das regiões produtoras.
// Letra da jazida como em deposits.ts, depois as províncias (sem o prefixo do país). A primeira é a principal.
import { type Dep, K } from './deposits';
const RAW: Record<string, string> = {
  RU: 'P KHM YAN TA | G YAN KHM AST | C KEM SA IRK | F BEL KRS SVE | U KYA CHE ORE | O MAG KYA SA | R MUR SA | T KDA ROS STA | M IRK KYA ARK | L MUR',
  US: 'P TX ND NM | G PA TX LA | C WY WV KY | U AZ UT NM | L NV | R CA | O NV AK | T IA IL NE | M OR WA GA | F MN MI',
  IN: 'C JH OR CT | F OR CT KA | T PB UP HR | R KL AP | M MP CT | G GJ AS',
  ID: 'C KI KS SS | G PB KI RI | U PA NB | O PA NB | T JI JT | M KT PA | P RI',
  CN: 'P HL XJ SD | G SC SN XJ | F HE LN | R NM JX | L QH SC JX | O SD HA | T HA HL SD | U JX YN | M HL NM | C SX NM SN',
  BR: 'P RJ ES SP | G RJ AM | F PA MG | O MG PA | L MG | R GO MG | T MT PR RS | M PA AM | U PA',
  CA: 'P AB SK | G AB BC | F QC NL | U BC ON | O ON QC | L QC ON | R NT | T SK AB MB | M BC QC ON | C BC AB',
  ZA: 'C MP | F NC LP | O GT NW MP | R NC WC | T FS MP',
  AU: 'C QLD NSW | G WA QLD | F WA SA | L WA | O WA VIC | U SA QLD | R WA NT | T NSW VIC SA',
  AR: 'P Q U Z | G Q V | L Y A K | U J K | O J Z | T B S X', MX: 'P TAB CAM VER | G TAM VER | U SON | O SON ZAC | L SON | T SIN JAL MIC', FR: 'T CVL IDF GES | M NAQ ARA', DE: 'C NW BB SN | T NI BY | M BY BW | L BW SN',
  GB: 'P SCT | G SCT EE | T EE EM | L SW', IT: 'T 45 25 75 | G 77 45', ES: 'U AN | T CL AN CM | L EX', PL: 'C SL LB | U DS | T WP KP | M WN PD', UA: 'C 14 09 | F 12 | T 53 63 35 | G 63 53 | L 35 14',
  TR: 'C NEG EGE | F LES | T CEN EGE SUD | R CEN | O EGE', IR: 'P 10 06 | G 06 14 23 | F 15 25 | U 15 01', SA: 'P 04 | G 04 | O 02 03 | U 03', EG: 'P BA JS | G DK KFS | O BA | T DK BH SHR', NG: 'P SS | G SS SE | T NO NC NE | M SO SS | F NC | L NC',
  PK: 'G BA SD | C SD | U BA | T PB SD', JP: 'M HOK TOH', KZ: 'P ATY MAN AKT | G ZAP | C KAR PAV | U KAR VOS | R KUS | T AKM SEV KUS | O VOS AKM | F KUS', CO: 'C CES LAG | P MET CAS | O ANT CAU | T VAC CUN | M CHO CAQ', VE: 'P V B N | G B R | F F | O F | M F Z',
};
const ISO: Record<string, string> = { RU: 'RUS', US: 'USA', IN: 'IND', ID: 'IDN', CN: 'CHN', BR: 'BRA', CA: 'CAN', ZA: 'ZAF', AU: 'AUS', AR: 'ARG', MX: 'MEX', FR: 'FRA', DE: 'DEU', GB: 'GBR', IT: 'ITA', ES: 'ESP', PL: 'POL', UA: 'UKR', TR: 'TUR', IR: 'IRN', SA: 'SAU', EG: 'EGY', NG: 'NGA', PK: 'PAK', JP: 'JPN', KZ: 'KAZ', CO: 'COL', VE: 'VEN' };
/** HOST[território][jazida] = províncias que a abrigam. */
export const HOST: Record<string, Partial<Record<Dep, string[]>>> = {};
for (const k in RAW) { const h: Partial<Record<Dep, string[]>> = {}; for (const part of RAW[k].split(' | ')) { const [l, ...ps] = part.split(' '); h[K[l]] = ps.map((x) => `${k}-${x}`); } HOST[ISO[k]] = h; }
