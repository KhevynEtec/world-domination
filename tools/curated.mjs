// VALORES DE JOGO e listas curadas. Nada aqui é apresentado ao jogador como dado oficial.
const L = (s) => s.trim().split(/\s+/);

// Nomes em pt-BR onde o Natural Earth traz pt-PT ou nome longo
export const NAMES = {
  YEM: 'Iêmen', VNM: 'Vietnã', CYM: 'Ilhas Cayman', SWZ: 'Essuatíni', SVN: 'Eslovênia', SYC: 'Seicheles', ROU: 'Romênia', POL: 'Polônia',
  SAH: 'Saara Ocidental', MCO: 'Mônaco', MUS: 'Maurício', MDG: 'Madagascar', MKD: 'Macedônia do Norte', LVA: 'Letônia', KEN: 'Quênia',
  IRL: 'Irlanda', IRN: 'Irã', NCL: 'Nova Caledônia', EST: 'Estônia', FRO: 'Ilhas Faroé', CZE: 'Tchéquia', CYN: 'Chipre do Norte',
  COD: 'RD Congo', COG: 'Congo', MMR: 'Mianmar', BEN: 'Benin', BLR: 'Belarus', ARM: 'Armênia', CAF: 'Rep. Centro-Africana', DOM: 'Rep. Dominicana',
  KAS: 'Siachen', PYF: 'Polinésia Francesa', BLM: 'São Bartolomeu', MDA: 'Moldávia', BHR: 'Bahrein', KGZ: 'Quirguistão', TLS: 'Timor-Leste',
  ATF: 'Terras Austrais Francesas', SGS: 'Geórgia do Sul', IOT: 'Território Britânico do Índico', SXM: 'Sint Maarten', DJI: 'Djibuti', MWI: 'Malaui', AIA: 'Anguila',
};
export const CAPITALS = {
  KAZ: 'Astana', TUN: 'Túnis', THA: 'Bangkok', AND: 'Andorra la Vella', PLW: 'Ngerulmud', TCD: "N'Djamena", ESP: 'Madri', FIN: 'Helsinque', GEO: 'Tbilisi', DOM: 'São Domingos', PYF: 'Papeete', MDV: 'Malé', SDS: 'Juba', NRU: 'Yaren', CYN: 'Nicósia do Norte', BRA: 'Brasília', USA: 'Washington, D.C.', GBR: 'Londres', PSX: 'Ramallah', MCO: 'Mônaco', IRN: 'Teerã', RUS: 'Moscou',
  VNM: 'Hanói', YEM: 'Sanaã', POL: 'Varsóvia', KEN: 'Nairóbi', CZE: 'Praga', DNK: 'Copenhague', NLD: 'Amsterdã', BOL: 'Sucre / La Paz', LKA: 'Sri Jayawardenepura Kotte',
  EST: 'Tallinn', LVA: 'Riga', JOR: 'Amã', OMN: 'Mascate', BHR: 'Manama', DJI: 'Djibuti', PRK: 'Pyongyang', LBY: 'Trípoli', ISL: 'Reykjavik', KWT: 'Kuwait', SMR: 'San Marino', SGP: 'Singapura', ETH: 'Adis Abeba', TJK: 'Duchambé', UZB: 'Tashkent', ZMB: 'Lusaka',
  SAU: 'Riad', AFG: 'Cabul', ARM: 'Ierevan', TKM: 'Asgabate', ROU: 'Bucareste', SVN: 'Liubliana', IND: 'Nova Délhi', KOR: 'Seul', ISR: 'Jerusalém', ZAF: 'Pretória', CIV: 'Yamoussoukro', TZA: 'Dodoma', NGA: 'Abuja', MMR: 'Naypyidaw', BDI: 'Gitega',
};

// Recursos: -2 (dependente) a +2 (grande excedente). Ordem: energia, alimentos, minerais, tecnologia
const R = {};
const put = (k, v, s) => L(s).forEach((c) => ((R[c] ??= [0, 0, 0, 0])[k] = v));
put(0, 2, 'SAU RUS USA CAN NOR QAT ARE KWT IRQ IRN VEN KAZ DZA AGO NGA BRN AZE TKM LBY GNQ GUY');
put(0, 1, 'BRA AUS COL ECU MYS IDN OMN COG GAB TTO BOL MOZ TCD SDS BHR MEX TLS UZB PRY BTN GHA MMR');
put(0, -1, 'CHN FRA GBR ESP POL TUR THA PHL PAK UKR ZAF CHL MAR KEN SWE FIN CHE AUT HUN CZE ROU GRC PRT DNK NLD VNM');
put(0, -2, 'JPN KOR TWN DEU ITA SGP BEL LUX IND LBN JOR MLT CYP IRL HKG LKA CUB');
put(1, 2, 'BRA USA ARG CAN AUS UKR FRA RUS NZL PRY URY THA');
put(1, 1, 'IND KAZ VNM ROU HUN BGR LTU LVA DNK NLD POL MMR CIV PAK ECU CHL ZAF URY SRB BOL MDA UGA ESP');
put(1, -1, 'JPN KOR GBR ITA DZA NGA MEX IRN VEN PRK CUB COD SDN ETH BEL CHN NOR PRT ISR MAR CHE PER');
put(1, -2, 'SAU ARE QAT KWT BHR OMN YEM EGY SGP LBN SOM HTI AFG LBY IRQ JOR DJI ERI SDS MDV BRB MLT MCO SMR VAT AND SYR PSX KIR TUV NRU MHL FSM');
put(2, 2, 'AUS BRA CHL PER COD ZAF CHN RUS CAN GIN ZMB BWA MNG');
put(2, 1, 'USA IND IDN KAZ UKR BOL NAM ARG MEX PHL GHA MRT SLE ZWE MAR GAB NER BFA MLI TZA SWE UZB PNG NCL JAM CUB MDG PRK VNM MMR AFG TJK KGZ SUR NAM TUR LBR');
put(2, -1, 'DEU FRA GBR ITA ESP NLD POL THA BGD EGY SAU ARE CHE AUT CZE DNK HUN PAK LUX');
put(2, -2, 'JPN KOR TWN SGP BEL ISR LUX MLT MCO VAT SMR QAT KWT BHR LBN');
put(3, 2, 'USA JPN KOR TWN DEU CHN CHE SWE NLD ISR SGP GBR FRA FIN');
put(3, 1, 'CAN DNK AUT BEL IRL ITA NOR AUS LUX ESP CZE EST ISL IND POL NZL SVN MLT RUS');
export const RESOURCES = R;
export const resourceFor = (id, inc, km2) => R[id] ? [...R[id].slice(0, 3), R[id][3] || (inc >= 5 ? -2 : inc >= 4 ? -1 : inc === 3 ? -1 : 0)] : [-1, km2 < 3000 ? -1 : 0, km2 < 30000 ? -1 : 0, inc >= 5 ? -2 : -1];

// Blocos (fotografia aproximada de 2025; ver docs/DATA_SOURCES.md)
export const BLOCS = {
  OTAN: L('USA CAN GBR FRA DEU ITA ESP PRT BEL NLD LUX DNK NOR ISL GRC TUR POL CZE HUN SVK SVN ROU BGR EST LVA LTU HRV ALB MNE MKD FIN SWE'),
  UE: L('FRA DEU ITA ESP PRT BEL NLD LUX DNK GRC POL CZE HUN SVK SVN ROU BGR EST LVA LTU HRV FIN SWE AUT IRL CYP MLT'),
  BRICS: L('BRA RUS IND CHN ZAF EGY ETH IRN ARE IDN'),
  Mercosul: L('BRA ARG URY PRY BOL'),
  ASEAN: L('IDN MYS SGP THA PHL VNM LAO KHM MMR BRN TLS'),
  'União Africana': [], // preenchido por continente
  'Liga Árabe': L('SAU ARE QAT KWT BHR OMN YEM IRQ JOR LBN SYR PSX EGY LBY TUN DZA MAR MRT SDN SOM DJI COM'),
  CCG: L('SAU ARE QAT KWT BHR OMN'),
  OTSC: L('RUS BLR KAZ KGZ TJK'),
  CARICOM: L('ATG BHS BRB BLZ DMA GRD GUY HTI JAM KNA LCA VCT SUR TTO'),
};
export const BLOC_REL = { OTAN: 25, UE: 25, BRICS: 10, Mercosul: 20, ASEAN: 20, 'União Africana': 10, 'Liga Árabe': 10, CCG: 20, OTSC: 20, CARICOM: 20 };

// Relações especiais: valor de jogo, nota neutra
export const PAIRS = [
  ['RUS', 'UKR', -95, 'conflito armado'], ['ISR', 'PSX', -85, 'conflito prolongado'], ['ISR', 'IRN', -90, 'tensão regional'], ['PRK', 'KOR', -80, 'armistício sem paz'],
  ['CHN', 'TWN', -80, 'disputa sobre status'], ['IND', 'PAK', -80, 'disputa da Caxemira'], ['USA', 'IRN', -75, 'sanções e tensão'], ['USA', 'PRK', -80, 'sanções e tensão'],
  ['USA', 'RUS', -60, 'rivalidade estratégica'], ['USA', 'CHN', -40, 'rivalidade comercial'], ['ARM', 'AZE', -65, 'disputa territorial'], ['GRC', 'TUR', -40, 'disputas no Egeu'],
  ['CYP', 'CYN', -70, 'ilha dividida'], ['CYP', 'TUR', -60, 'ilha dividida'], ['CYN', 'TUR', 80, 'laços estreitos'], ['SRB', 'KOS', -75, 'disputa sobre status'], ['MAR', 'DZA', -60, 'fronteira fechada'],
  ['SOM', 'SOL', -65, 'disputa sobre status'], ['VEN', 'GUY', -65, 'disputa de Essequibo'], ['USA', 'CUB', -60, 'embargo'], ['USA', 'VEN', -60, 'sanções e tensão'],
  ['IND', 'CHN', -40, 'disputa de fronteira'], ['JPN', 'PRK', -65, 'tensão regional'], ['JPN', 'CHN', -30, 'disputas marítimas'], ['ETH', 'ERI', -45, 'histórico de guerra'], ['SDN', 'SDS', -40, 'separação recente'],
  ['RWA', 'COD', -60, 'tensão na fronteira'], ['GBR', 'ARG', -30, 'disputa das Malvinas'], ['PHL', 'CHN', -40, 'Mar do Sul da China'], ['UKR', 'BLR', -50, 'tensão regional'], ['SAU', 'IRN', -40, 'rivalidade regional'], ['PAK', 'AFG', -40, 'tensão na fronteira'],
  ['RUS', 'BLR', 85, 'laços estreitos'], ['RUS', 'CHN', 50, 'parceria estratégica'], ['PRK', 'CHN', 55, 'parceria histórica'], ['PRK', 'RUS', 60, 'parceria militar'], ['USA', 'ISR', 80, 'parceria estratégica'], ['USA', 'JPN', 75, 'tratado de segurança'], ['USA', 'KOR', 75, 'tratado de segurança'],
  ['USA', 'AUS', 75, 'tratado de segurança'], ['USA', 'GBR', 80, 'parceria histórica'], ['USA', 'TWN', 60, 'cooperação'], ['PAK', 'CHN', 65, 'parceria estratégica'], ['BRA', 'PRT', 50, 'laços históricos'], ['FRA', 'DEU', 75, 'eixo europeu'], ['AUS', 'NZL', 80, 'laços estreitos'], ['IRN', 'SYR', 10, 'relação em transição'],
];
export const START_ALLIES = [['USA', 'JPN'], ['USA', 'KOR'], ['USA', 'AUS'], ['USA', 'GBR'], ['USA', 'DEU'], ['USA', 'CAN'], ['USA', 'POL'], ['FRA', 'DEU'], ['FRA', 'ITA'], ['FRA', 'BEL'], ['FRA', 'LUX'], ['DEU', 'LUX'], ['GBR', 'NOR'], ['GBR', 'EST'], ['RUS', 'BLR'], ['RUS', 'KAZ'], ['RUS', 'KGZ'], ['PRK', 'CHN'], ['PRK', 'RUS'], ['AUS', 'NZL'], ['CYN', 'TUR'], ['TUR', 'AZE'], ['SAU', 'KWT'], ['SAU', 'BHR'], ['ESP', 'PRT'], ['ITA', 'VAT'], ['ITA', 'SMR'], ['FRA', 'MCO'], ['CHE', 'LIE'], ['ESP', 'AND'], ['DEU', 'POL'], ['GBR', 'NLD'], ['SWE', 'FIN'], ['EST', 'LVA'], ['LVA', 'LTU'], ['LTU', 'POL'], ['ROU', 'POL'], ['GRC', 'CYP'], ['GRC', 'FRA']];

// Ajuste militar (0,3 a 2) sobre a curva PIB x população
export const MIL_MULT = { PRK: 2, ISR: 1.9, RUS: 1.8, UKR: 1.7, PAK: 1.4, IRN: 1.3, TUR: 1.3, KOR: 1.3, SGP: 1.3, GRC: 1.3, USA: 1.45, VNM: 1.2, EGY: 1.2, FIN: 1.2, TWN: 1.2, POL: 1.15, CUB: 1.2, SYR: 1.2, ERI: 1.6, JPN: 0.8, DEU: 0.85, MEX: 0.6, IRL: 0.4, AUT: 0.7, ISL: 0.3, CRI: 0.3, PAN: 0.4, MUS: 0.3, VAT: 0.3, LIE: 0.3, AND: 0.3, NGA: 0.8, IDN: 0.85, ARG: 0.7, HTI: 0.4, LUX: 0.7 };

export const SUGGESTED = ['BRA', 'USA', 'JPN', 'IND', 'PRT', 'LUX'];

// PIB onde o Natural Earth traz valor em paridade de compra ou muito antigo: estimativa arredondada
export const GDP_EST = { TWN: [790, 2024], PRK: [18, 2023] };

// ---------- províncias (código ISO 3166-2) ----------
export const PROV_MERGE = { 'AU-X02~': 'AU-NSW' }; // Baía Jervis: 70 km², dentro de Nova Gales do Sul
// Nomes em pt-BR onde o Natural Earth traz pt-PT, nome longo ou ambíguo
export const PROV_NAMES = {
  'AU-SA': 'Austrália do Sul', 'AU-VIC': 'Victoria', 'AU-ACT': 'Camberra', 'BR-DF': 'Distrito Federal', 'CA-NB': 'Nova Brunswick', 'CA-QC': 'Quebec',
  'US-DC': 'Distrito de Colúmbia', 'US-NJ': 'Nova Jersey', 'US-NY': 'Nova York', 'US-LA': 'Louisiana', 'CN-XZ': 'Tibete', 'CN-SC': 'Sichuan',
  'IN-SK': 'Sikkim', 'IN-LA': 'Ladakh', 'IN-DL': 'Délhi', 'IN-AP': 'Andhra Pradesh', 'IN-OR': 'Odisha', 'IN-KA': 'Karnataka', 'IN-GJ': 'Gujarat', 'IN-DH': 'Dadrá e Damão',
  'RU-STA': 'Stavropol', 'RU-KR': 'Carélia', 'RU-KDA': 'Krasnodar', 'RU-KO': 'Komi', 'RU-ALT': 'Altai', 'RU-AL': 'República de Altai', 'RU-KYA': 'Krasnoiarsk', 'RU-ZAB': 'Transbaikal', 'RU-PRI': 'Primorie',
  'RU-YEV': 'Região Judaica', 'RU-KHA': 'Khabarovsk', 'RU-PER': 'Perm', 'RU-KAM': 'Kamtchatka', 'RU-CE': 'Chechênia', 'RU-SE': 'Ossétia do Norte', 'RU-NEN': 'Nenétsia', 'RU-CHU': 'Tchukotka', 'UA-43': 'Crimeia',
  'RU-MOW': 'Região de Moscou', 'RU-MOS': 'Moscou', 'ID-AC': 'Aceh', // na fonte, os códigos de Moscou cidade e região estão trocados
};
// Capitais que a fonte não marca ou traz com grafia de pt-PT
export const PROV_CAPS = {
  'AU-NT': 'Darwin', 'BR-BA': 'Salvador', 'BR-PA': 'Belém', 'CA-BC': 'Victoria', 'CA-PE': 'Charlottetown', 'CN-HI': 'Haikou', 'CN-FJ': 'Fuzhou', 'CN-SN': "Xi'an", 'US-AK': 'Juneau', 'US-MD': 'Annapolis', 'US-SC': 'Columbia',
  'ID-SR': 'Mamuju', 'ID-KR': 'Tanjung Pinang', 'ID-MA': 'Ambon', 'ID-MU': 'Sofifi', 'ID-PB': 'Manokwari', 'ID-NT': 'Kupang', 'ID-JI': 'Surabaya', 'ID-BA': 'Denpasar', 'ID-SN': 'Makassar', 'ID-SS': 'Palembang', 'ID-AC': 'Banda Aceh',
  'IN-GA': 'Panaji', 'IN-LD': 'Kavaratti', 'IN-HR': 'Chandigarh', 'IN-PB': 'Chandigarh', 'IN-DL': 'Nova Délhi', 'IN-MH': 'Mumbai',
  'RU-KR': 'Petrozavodsk', 'RU-KK': 'Abakan', 'RU-CHU': 'Anadyr', 'RU-LEN': 'Gatchina', 'RU-MOW': 'Krasnogorsk', 'RU-MOS': 'Moscou', 'RU-ARK': 'Arkhangelsk', 'RU-TA': 'Kazan',
};
