// Nomes inventados para os personagens do jogo, no jeito de cada região. Combinações sorteadas: nenhuma representa pessoa real.
import type { CountryId } from './types';
import { C } from './world';
type Pool = [men: string, women: string, family: string, familyFirst?: 1];
const P: Record<string, Pool> = {
  pt: ['Álvaro Caetano Duarte Elias Inácio Norberto Otávio Raul', 'Aurora Beatriz Celina Dalva Irene Lídia', 'Arantes Brandão Camargo Falcão Lacerda Meireles Nogueira Paiva Queirós Sampaio Tavares Vilela'],
  es: ['Baltasar Damián Efraín Gonzalo Joaquín Leandro Ramiro Tomás', 'Abril Carmen Elvira Inés Marisol Pilar', 'Aguirre Bermúdez Cifuentes Escobedo Figueroa Iriarte Ledesma Montoya Olmos Quiroga Salvatierra Zárate'],
  en: ['Albert Clifford Edmund Gordon Harold Miles Russell Walter', 'Agnes Clara Edith Florence Judith Vivian', 'Ashford Blackwood Carver Fairbanks Hargrove Langley Mercer Pemberton Radcliffe Thornton Whitlock Yates'],
  fr: ['Armand Bastien Étienne Gaspard Lucien Olivier Rémy Thibault', 'Adèle Claire Hélène Margot Odile Solange', 'Beaumont Carrel Delacourt Fontaine Garnier Lacombe Marchand Perrault Rochefort Sauvage Tessier Vauclair'],
  de: ['Albrecht Dietmar Friedrich Gerhard Konrad Lothar Rainer Ulrich', 'Anneliese Greta Ingrid Helga Liesel Ursula', 'Adler Brandt Eckhart Falk Hartmann Kessler Lindner Reuter Steiner Vogt Winkler Ziegler'],
  it: ['Aldo Cesare Edoardo Fausto Lorenzo Renato Silvio Vittorio', 'Bianca Chiara Fiorella Giulia Ornella Silvana', 'Barbieri Caruso Donati Ferrante Galli Lombardi Marchetti Orsini Palmieri Rinaldi Santoro Valenti'],
  no: ['Anders Birger Einar Gunnar Henrik Leif Sigurd Torsten', 'Astrid Freja Gudrun Ingeborg Signe Solveig', 'Aasen Bergström Dahl Ekholm Falkner Hagen Lindqvist Nordahl Rasmussen Solberg Strand Vinter'],
  sl: ['Andrej Bogdan Damir Emil Ivo Milan Stefan Viktor', 'Danica Irina Jelena Ludmila Milena Vera', 'Antonić Baran Dragan Horvat Kolar Markov Novak Orlić Petrak Sokol Urban Zelenko'],
  ru: ['Arkadi Boris Dmitri Gennadi Leonid Matvei Pavel Semion', 'Darya Galina Ksenia Marina Olga Tamara', 'Belov Danilenko Gromov Kirilenko Lebedenko Morozov Orlenko Rudenko Sidorenko Tarasenko Vlasenko Zimin'],
  gr: ['Andreas Christos Dimitris Ilias Kostas Leandros Petros Stavros', 'Despina Eleni Ioanna Katerina Sofia Zoi', 'Alexiou Dimou Galanis Kallas Laskaris Manos Nikolaou Pappas Raptis Stathis Vlachos Zervas'],
  ar: ['Adel Bashir Faris Hisham Jalal Karim Nabil Tariq', 'Amira Dalia Hanan Layla Nadia Samira', 'Al-Amin Al-Bakri Darwish Fakhouri Haddad Jabari Khoury Mansouri Najjar Qasim Sabbagh Zayani'],
  tr: ['Arda Cemal Emre Hakan Levent Orhan Serdar Turgut', 'Aylin Defne Elif Leyla Nermin Sevda', 'Akın Bozkurt Çelik Demirci Güneş Karaca Korkmaz Özkan Şahin Toprak Yaman Yıldırım'],
  ir: ['Arash Behrouz Dariush Farhad Jamshid Kaveh Ramin Siavash', 'Azadeh Golnar Laleh Mahin Parisa Shirin', 'Ardalan Bahrami Daneshvar Farahani Golzar Kazemi Moradi Nazari Rostami Sohrabi Tavakoli Zandi'],
  in: ['Anand Dev Harish Kiran Manoj Naveen Rohan Vikram', 'Anjali Kavita Leela Meena Priya Sunita', 'Bose Chandra Desai Iyer Kapur Mehta Nair Pillai Rao Sengupta Thapar Verma'],
  cn: ['Bowen Guoliang Haoran Jianming Kaiwen Liqiang Weimin Zhenhua', 'Lihua Meilin Qiuyan Shufen Xiulan Yating', 'Chen Fang Gao Han Lin Lu Shen Song Tang Wu Xu Zhou', 1],
  kr: ['Dong-hyun Gi-tae Hyun-woo Jae-seok Min-jun Sang-ho Tae-yang Young-ho', 'Eun-ji Hye-jin Ji-won Min-seo Soo-ah Yu-na', 'Bae Cho Han Hwang Jang Kang Kwon Lim Oh Seo Shin Yoon', 1],
  jp: ['Akira Daisuke Haruto Isamu Kenji Masaru Shigeru Takeshi', 'Akemi Haruka Keiko Michiko Sayuri Yoko', 'Arakawa Fujita Hayashi Ishida Kuroda Matsuda Nakagawa Okabe Sakamoto Takeda Ueno Yamane'],
  mn: ['Batbayar Bold Erdene Ganbat Munkh Otgon Sukh Temur', 'Altan Bolor Khulan Narantuya Oyun Sarnai', 'Bayar Chuluun Dorj Enkh Gantulga Khasar Lkhagva Munkhbat Naran Purev Tsend Zorig'],
  sea: ['Arif Bayu Dimas Hadi Kusnan Rizal Surya Wira', 'Ayu Dewi Intan Kartini Melati Ratna', 'Anwar Budiman Gunadi Hartono Ismail Kusuma Lestari Pranoto Rahmadi Santosa Utomo Wijayanto'],
  ph: ['Amado Benigno Crispin Dante Ernesto Isko Lauro Rodel', 'Amihan Corazon Dalisay Ligaya Marikit Tala', 'Abad Bautista Catapang Dimaguiba Galang Lacson Magsino Panganiban Salonga Tolentino Umali Villareal'],
  mk: ['Arun Bao Chai Duc Kiet Narong Somchai Thanh', 'Anong Hoa Kanya Linh Mali Thuy', 'Boonmee Bui Chanthara Dang Keo Lam Phan Rattana Sokha Suwan Truong Vongsa'],
  wa: ['Abdou Chidi Kofi Kwabena Mamadou Ousmane Sekou Tunde', 'Abena Adaeze Aïssata Fatou Ngozi Yaa', 'Adeyemi Balogun Boateng Coulibaly Diallo Eze Kamara Mensah Ndiaye Okafor Sarr Traoré'],
  ea: ['Baraka Daudi Haile Jabari Kamau Moses Otieno Tesfaye', 'Abeba Amani Grace Makena Neema Wanjiru', 'Abebe Chilongo Hassan Kiprop Mwangi Njoroge Ochieng Omondi Phiri Tembo Wafula Zewde'],
  ca: ['Cyprien Désiré Emery Fidèle Guy Honoré Pascal Théo', 'Béatrice Clémence Espérance Grâce Joséphine Rosine', 'Bemba Ekambi Ilunga Kabongo Lokwa Mbemba Moukoko Ngoma Nkodo Obiang Tshala Yombo'],
  sa: ['Bongani Jabu Kagiso Lwazi Sipho Tebogo Themba Vusi', 'Ayanda Busisiwe Lerato Naledi Thandi Zanele', 'Botha Dlamini Khumalo Mabaso Mokoena Ndlovu Nkosi Pretorius Sithole Tau Vilakazi Zwane'],
  ce: ['Aibek Azamat Daniyar Erlan Farrukh Nursultan Rustam Timur', 'Aigul Dilnoza Gulnara Madina Saule Zarina', 'Abdulin Beknazar Dosov Ermekov Iskanderov Karimov Mamatov Nurlanov Rahimov Sadykov Tulegenov Yusupov'],
  pa: ['Afa Ioane Manu Penaia Sione Tavita Viliami Waqa', 'Ana Litia Mele Salote Sina Tiare', 'Faleolo Kalani Latu Moala Naiqama Paepae Ravuvu Sefo Taufa Tuilagi Vaea Waqaniko'],
};
const SUB: Record<string, string> = { 'Southern Asia': 'in', 'Southern Africa': 'sa', 'Southern Europe': 'sl', 'Western Europe': 'fr', 'Middle Africa': 'ca', Caribbean: 'en', 'Western Asia': 'ar', 'Northern Africa': 'ar', 'South America': 'es', 'Australia and New Zealand': 'en', 'Eastern Europe': 'sl', 'Central America': 'es', 'Western Africa': 'wa', 'South-Eastern Asia': 'sea', 'Eastern Africa': 'ea', 'Northern America': 'en', 'Central Asia': 'ce', 'Eastern Asia': 'cn', 'Northern Europe': 'no', Melanesia: 'pa', Micronesia: 'pa', Polynesia: 'pa' };
const ONE: Record<string, string> = Object.fromEntries(Object.entries({ pt: 'BRA PRT AGO MOZ CPV GNB STP TLS', es: 'ESP AND CUB DOM GNQ', it: 'ITA SMR VAT MLT', de: 'DEU AUT LIE CHE', fr: 'HTI', gr: 'GRC CYP', tr: 'TUR CYN AZE', ir: 'IRN AFG TJK', ar: 'PAK MDV', ru: 'RUS UKR BLR', mn: 'MNG', kr: 'KOR PRK', jp: 'JPN', ph: 'PHL', mk: 'THA VNM LAO KHM MMR', cn: 'CHN TWN SGP', en: 'GBR IRL BLZ GUY', ea: 'SDN SOL SOM DJI' }).flatMap(([k, l]) => l.split(' ').map((c) => [c, k])));
/** Embaralha números inteiros num só, sem tocar no sorteio da partida. */
export function hash(...n: number[]) { let h = 0x811c9dc5; for (const x of n) { h = Math.imul(h ^ (x | 0), 0x01000193); h ^= h >>> 15; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 13; } return h >>> 0; }
export function person(c: CountryId, h: number): { n: string; f: boolean } {
  const p = P[ONE[c] ?? SUB[C[c].sub] ?? 'en'], f = h % 3 === 0, l = p[f ? 1 : 0].split(' '), k = p[2].split(' '), a = l[(h >>> 4) % l.length], b = k[(h >>> 12) % k.length];
  return { n: p[3] ? `${b} ${a}` : `${a} ${b}`, f };
}
