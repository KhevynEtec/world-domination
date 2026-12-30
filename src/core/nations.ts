// Nações e províncias que se podem formar. Inspiração histórica ou hipotética; condições e efeitos são valores de jogo.
import type { CountryId, TerritoryId } from './types';
export type Art = 'o' | 'a' | 'os' | 'as' | '';
export interface Nation {
  id: string; name: string; art: Art; by: CountryId[]; // quem pode fundar
  need: TerritoryId[]; min: number; // quantos de `need` é preciso controlar
  kind: 'nation' | 'province'; // província: só o território muda de nome
  note: string;
}
const w = (s: string) => s.split(' ');
const n = (id: string, name: string, art: Art, by: string, need: string, note: string, min = w(need).length): Nation => ({ id, name, art, by: w(by), need: w(need), min, kind: 'nation', note });
const p = (id: string, name: string, art: Art, by: string, need: string, note: string): Nation => ({ id, name, art, by: w(by), need: w(need), min: w(need).length, kind: 'province', note });
export const NATIONS: Nation[] = [
  // Américas
  p('cisplatina', 'Cisplatina', 'a', 'BRA', 'URY', 'Província do Império do Brasil entre 1821 e 1828.'),
  p('oriental', 'Província Oriental', 'a', 'ARG', 'URY', 'Nome do território nas Províncias Unidas do Rio da Prata.'),
  n('prata', 'Províncias Unidas do Prata', 'as', 'ARG URY PRY BOL', 'ARG URY PRY BOL', 'Baseada no Vice-Reino do Rio da Prata, de 1776.'),
  n('grancolombia', 'Grã-Colômbia', 'a', 'COL VEN ECU PAN', 'COL VEN ECU PAN', 'República de Simón Bolívar, de 1819 a 1831.'),
  n('perubolivia', 'Confederação Peru-Boliviana', 'a', 'PER BOL', 'PER BOL', 'Existiu de 1836 a 1839.'),
  n('centroamerica', 'República Centro-Americana', 'a', 'GTM HND SLV NIC CRI', 'GTM HND SLV NIC CRI', 'República federal de 1823 a cerca de 1840.'),
  n('sulamerica', 'União Sul-Americana', 'a', 'BRA ARG COL CHL PER VEN', 'BRA ARG URY PRY BOL PER CHL ECU COL VEN GUY SUR', 'Cenário hipotético de integração do continente.', 9),
  n('norteamerica', 'União Norte-Americana', 'a', 'USA CAN MEX', 'USA CAN MEX', 'Cenário hipotético.'),
  // Europa
  n('urss', 'União Soviética', 'a', 'RUS', 'RUS UKR BLR KAZ UZB TKM KGZ TJK GEO ARM AZE MDA EST LVA LTU', 'As quinze repúblicas da URSS, de 1922 a 1991.', 9),
  n('iugoslavia', 'Iugoslávia', 'a', 'SRB HRV SVN BIH MKD MNE', 'SRB HRV SVN BIH MKD MNE', 'Federação dos Bálcãs, dissolvida nos anos 1990.'),
  n('tchecoslovaquia', 'Tchecoslováquia', 'a', 'CZE SVK', 'CZE SVK', 'Existiu de 1918 a 1992.'),
  n('polonialituania', 'Comunidade Polaco-Lituana', 'a', 'POL LTU', 'POL LTU BLR', 'União de 1569 a 1795.'),
  n('austriahungria', 'Áustria-Hungria', 'a', 'AUT HUN', 'AUT HUN CZE SVK SVN HRV BIH', 'Monarquia dupla de 1867 a 1918.', 6),
  n('kalmar', 'União de Kalmar', 'a', 'DNK SWE NOR', 'DNK SWE NOR', 'Coroas nórdicas unidas entre 1397 e 1523.'),
  n('iberia', 'União Ibérica', 'a', 'ESP PRT', 'ESP PRT', 'Coroas unidas de 1580 a 1640.'),
  n('reinounidopba', 'Reino de Portugal, Brasil e Algarves', 'o', 'PRT', 'PRT BRA', 'Reino Unido criado em 1815.'),
  n('benelux', 'Benelux', 'o', 'NLD BEL LUX', 'NLD BEL LUX', 'Hoje é uma cooperação; aqui vira um só Estado.'),
  n('europa', 'Estados Unidos da Europa', 'os', 'DEU FRA ITA ESP POL NLD BEL', 'DEU FRA ITA ESP PRT POL NLD BEL LUX AUT CZE SVK HUN SVN HRV ROU BGR GRC DNK SWE FIN IRL EST LVA LTU', 'Cenário hipotético de federação europeia.', 14),
  n('roma', 'Império Romano', 'o', 'ITA', 'ITA FRA ESP PRT GRC ALB HRV TUR SYR ISR LBN EGY LBY TUN DZA', 'Terras em volta do Mediterrâneo na Antiguidade.', 9),
  n('britanico', 'Império Britânico', 'o', 'GBR', 'GBR IRL CAN AUS NZL IND ZAF NGA KEN EGY MYS', 'Antigas possessões britânicas.', 7),
  // África
  n('mali', 'Império do Mali', 'o', 'MLI', 'MLI SEN GMB GIN', 'Império da África Ocidental a partir do século XIII.'),
  n('africaoriental', 'Federação da África Oriental', 'a', 'KEN TZA UGA RWA BDI', 'KEN TZA UGA RWA BDI', 'Projeto debatido na região; aqui, hipotético.'),
  n('magreb', 'União do Magreb', 'a', 'MAR DZA TUN LBY', 'MAR DZA TUN LBY MRT', 'Baseada na organização criada em 1989.', 4),
  // Oriente Médio e Ásia
  n('rau', 'República Árabe Unida', 'a', 'EGY SYR', 'EGY SYR', 'União de Egito e Síria, de 1958 a 1961.'),
  n('otomano', 'Império Otomano', 'o', 'TUR', 'TUR GRC BGR SYR IRQ LBN ISR JOR EGY LBY TUN', 'Encerrado em 1922.', 6),
  n('persa', 'Império Persa', 'o', 'IRN', 'IRN IRQ AFG TKM AZE ARM TJK', 'Terras de antigos impérios persas.', 4),
  n('arabia', 'União da Arábia', 'a', 'SAU ARE OMN YEM', 'SAU YEM OMN ARE QAT BHR KWT', 'Cenário hipotético da península.', 5),
  n('coreia', 'Coreia Unificada', 'a', 'KOR PRK', 'KOR PRK', 'Península dividida desde 1945.'),
  n('mongol', 'Império Mongol', 'o', 'MNG', 'MNG CHN KAZ UZB TKM KGZ TJK IRN RUS', 'Império do século XIII.', 5),
  n('indochina', 'União da Indochina', 'a', 'VNM LAO KHM', 'VNM LAO KHM', 'Cenário hipotético com os três vizinhos.'),
  n('maphilindo', 'Maphilindo', 'a', 'IDN MYS PHL', 'IDN MYS PHL', 'Confederação proposta em 1963.'),
  // Oceania
  n('australasia', 'Australásia', 'a', 'AUS NZL', 'AUS NZL', 'Cenário hipotético; nome já usado por equipes olímpicas conjuntas.'),
];
export const NATION: Record<string, Nation> = Object.fromEntries(NATIONS.map((x) => [x.id, x]));
export const nationsBy = (c: CountryId) => NATIONS.filter((x) => x.by.includes(c));
