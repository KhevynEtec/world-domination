// Jazidas por território: VALOR DE JOGO (1 pequena, 2 grande, 3 gigante), curado por conhecimento geral de grandes produtores.
// Não é estatística oficial e aparece assim na tela.
export const DEPS = ['pet', 'gas', 'car', 'fer', 'cob', 'lit', 'rar', 'our', 'ter', 'mad'] as const;
export type Dep = (typeof DEPS)[number];
export interface DepDef { name: string; value: number; group: 0 | 1 | 2 | null; color: string; renew?: boolean; dirty?: boolean }
/** group: recurso estratégico que o avanço melhora (0 energia, 1 alimentos, 2 minerais). dirty: exploração máxima incomoda a população. */
export const DEP: Record<Dep, DepDef> = {
  pet: { name: 'Petróleo', value: 1, group: 0, color: '#D9A441', dirty: true },
  gas: { name: 'Gás natural', value: 0.8, group: 0, color: '#6FB7E8' },
  car: { name: 'Carvão', value: 0.4, group: 0, color: '#A9A39A', dirty: true },
  fer: { name: 'Ferro', value: 0.6, group: 2, color: '#D0694A' },
  cob: { name: 'Cobre', value: 0.7, group: 2, color: '#E08A4F' },
  lit: { name: 'Lítio', value: 0.8, group: 2, color: '#D6B8F0' },
  rar: { name: 'Terras raras', value: 0.9, group: 2, color: '#8F9BF2', dirty: true },
  our: { name: 'Ouro', value: 0.8, group: 2, color: '#F4D35E' },
  ter: { name: 'Terras férteis', value: 0.6, group: 1, color: '#8CCB5E', renew: true },
  mad: { name: 'Madeira', value: 0.35, group: null, color: '#4FA06A', renew: true, dirty: true },
};
export const K: Record<string, Dep> = { P: 'pet', G: 'gas', C: 'car', F: 'fer', U: 'cob', L: 'lit', R: 'rar', O: 'our', T: 'ter', M: 'mad' };
// 'x' depois do número: jazida conhecida, porém ainda sem exploração relevante.
const RAW = `
AFG U2xL2xR1xF1xO1|AGO P3G1F1O1T1M1|ALB P1U1M1|ARE P3G3|ARG P1G2L3U2xO1T3|ARM U1O1|AUS C3G3F3L3O3U2R2T2|AUT M2F1|AZE P2G3|BDI T1R1x
BEL T1|BEN T1|BFA O2T1|BGD G1T2|BGR C1U1T1|BHR P1G1|BIH C1M1F1|BLR T1M2|BLZ T1M1|BOL G2L3xF1O1T1M1|BRA P2G1F3O2L1R3xT3M3U1|BRN P2G2M1|BTN M1|BWA U1C1xO1
CAF O1M2xT1|CAN P3G3F2U1O3L1R1xT3M3C1|CHE T1|CHL U3L3F1M1|CHN C3P1G2F2R3L2O3T3U1M2|CIV O2T2M1P1|CMR P1M2T2F1x|COD U3L2xO2M3xR1xT2x|COG P2M2G1|COL C2P1O2T2M1|CRI T1M1|CUB T1U1|CYP G1x|CZE C1L1x|DEU C2T2M1L1x|DNK P1T1
DOM O1T1|DZA P2G3F1|ECU P2U1O1T1M1|EGY P1G2O1T1|ERI O1U1|ESP U1T2L1x|EST M1|ETH O1T2|FIN M3O1U1L1|FJI M1O1T1|FRA T3M2|GAB P2F1M3|GBR P2G2T1L1x|GEO U1T1|GHA O3P1T1M1|GIN F3xO2T1|GNB T1M1|GNQ P2G2M1|GRC C1T1
GRL R2xF1xO1xU1x|GTM T1M1O1|GUY P3xO1M2xT1|HND T1M1|HRV G1M1T1|HTI T1|HUN T2G1|IDN C3G2U3O2T2M3P1|IND C3F3T3R1xM1G1|IRL T1G1|IRN P3G3F2U1|IRQ P3G2T1|ISL T1|ISR G2|ITA T2G1|JAM T1|JOR U1x|JPN M2|KAZ P3G2C2U2R1xT2O2F1
KEN T2R1x|KGZ O2C1|KHM T1M1|KOR T1|KWT P3G1|LAO U1O1M2|LBN G1x|LBR F2M2O1T1|LBY P3G2|LKA T1|LSO T1|LTU M1T1|LVA M2T1|MAR T2U1|MDA T2|MDG T1M1R1xF1x|MEX P2G1U2O2L1xT2|MKD U1|MLI O3L2xT1F1x|MMR G2U1R2T2M2O1|MNG C3U2O1R1xF1
MOZ G3xC2T1M1R1x|MRT F2O1U1|MWI T1R1x|MYS P1G2M2T1|NAM U1O1L1xP1x|NER P1xO1C1|NGA P3G3T2M1F1xL1x|NIC O1T1M1|NLD G1T1|NOR P3G3F1M1|NPL T1|NZL T2M2O1G1|OMN P2G2U1|PAK G1C2xU2xT2|PAN U2xT1|PER U3O2G1F1M2T1|PHL U1O1T2|PNG G2U1O2M2|POL C3U1T2M1
PRK C2F1xR1xO1x|PRT L1xT1M1|PRY T2M1|PSX G1x|QAT G3P1|ROU G1T2M1P1|RUS P3G3C3F3U2O3R2xT3M3L1x|RWA T1|SAU P3G2O1U1x|SDN O2T2P1|SEN O1G1xP1T1|SGP |SLB M1O1|SLE F1T1|SLV T1|SOM P1xT1|SRB U1L1xT1C1|SDS P2T1x|STP P1x|SUR O2P1xM2x
SVK M1|SVN M1|SWE F3M3R1xU1|SWZ M1T1|SYR P1G1T1|TCD P1T1|TGO T1|THA G1T3M1L1x|TJK O1|TKM G3P1|TLS P1G1|TTO G2P1|TUN P1T1|TUR C1F1T2R1xO1|TWN |TZA O2G2xT1|UGA P1xT2O1|UKR C2F2T3G1L1x|URY T2M1|USA P3G3C3U2L1R2O2T3M3F2
UZB G2O2U1|VEN P3G2F2O1M1|VNM C1T2R2xM1P1|YEM P1G1|ZAF C3F2O2R1xT1|ZMB U3T1|ZWE L2O1T1C1|KOS C1L1x|SOL |CYN |NCL F1U1|SAH F1|GMB T1|COM T1|MNE M1C1|VUT M1T1|WSM T1|TON T1|VCT T1|DMA T1|GRD T1|LCA T1|MUS T1|BRB T1`;
export type Rich = Partial<Record<Dep, number>>;
/** Riqueza inicial e nível inicial de exploração (0 a 3). */
export const RICH0: Record<string, Rich> = {}, LEVEL0: Record<string, Rich> = {};
for (const row of RAW.split(/[|\n]/)) {
  const id = row.slice(0, 3), r: Rich = {}, l: Rich = {}; if (!id) continue;
  for (const m of row.slice(3).matchAll(/([PGCFULROTM])([123])(x?)/g)) { const d = K[m[1]], v = +m[2]; r[d] = v; l[d] = m[3] ? 0 : Math.max(1, v - 1); }
  RICH0[id] = r; LEVEL0[id] = l;
}
