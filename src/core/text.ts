// Artigos e contrações em português para nomes de países.
import type { CountryId } from './types';
import { alias, name } from './world';
const set = (s: string) => new Set(s.split(' '));
const NONE = set('PRT CUB ISR AGO MOZ CPV SGP AND MCO SMR LUX MLT CYP CYN GHA MDG MMR BRB BLZ HND SLV TWN OMN TLS STP KNA VCT LCA ATG GRD TTO TUV KIR NRU PLW VUT TON WSM FJI LIE DJI UGA RWA BGD MUS BFA SWZ BWA');
const PL_M = set('USA ARE NLD CMR'), PL_F = set('PHL BHS MDV COM SYC MHL SLB');
const MASC_A = set('KEN KHM LKA PAN CAN'), FEM = set('COD CAF DOM CIV PRK KOR ZAF MKD GIN GNQ GNB PNG SLE BIH');
const kind = (id: CountryId): string => alias(id)?.art ?? (NONE.has(id) ? '' : PL_M.has(id) ? 'os' : PL_F.has(id) ? 'as' : FEM.has(id) || (/a$/.test(name(id)) && !MASC_A.has(id)) ? 'a' : 'o');
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const o = (id: CountryId) => { const k = kind(id); return (k ? k + ' ' : '') + name(id); };
export const O = (id: CountryId) => cap(o(id));
export const de = (id: CountryId) => { const k = kind(id); return (k ? 'd' + k : 'de') + ' ' + name(id); };
/** 'pelo Brasil', 'por Portugal'. */
export const por = (id: CountryId) => { const k = kind(id); return (k ? 'pel' + k : 'por') + ' ' + name(id); };
export const em = (id: CountryId) => { const k = kind(id); return (k ? 'n' + k : 'em') + ' ' + name(id); };
export const ao = (id: CountryId) => { const k = kind(id); return (k === '' ? 'a' : k === 'o' ? 'ao' : k === 'os' ? 'aos' : k === 'a' ? 'à' : 'às') + ' ' + name(id); };
export const plural = (id: CountryId) => { const k = kind(id); return k === 'os' || k === 'as'; };
export const list = (ids: CountryId[]) => (ids.length < 2 ? ids.map(name).join('') : ids.slice(0, -1).map(name).join(', ') + ' e ' + name(ids[ids.length - 1]));
