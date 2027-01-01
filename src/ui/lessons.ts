// Dicas de primeira vez: cada assunto é explicado quando aparece, nunca antes. O que já foi visto fica no aparelho.
import { warsOf, type Game } from '../core/game';
import { flag } from '../save/save';
import type { UI } from './store';

export interface Part { at: string; t: string; p: string }
interface Lesson { id: string; when: (g: Game, u: UI) => boolean; parts: Part[] }
const panel = (k: string) => (_: Game, u: UI) => u.panel === k, map = (f: (g: Game) => boolean) => (g: Game, u: UI) => !u.panel && f(g);
/** Em ordem de importância: aparece uma por vez. */
const LESSONS: Lesson[] = [
  { id: 'guerra', when: map((g) => warsOf(g, g.s.player).length > 0), parts: [{ at: '[data-g=guerra]', t: 'Você está em guerra', p: 'Esta faixa mostra quem avança. Toque nela para escolher tropas, postura e o alvo.' }] },
  { id: 'oferta', when: map((g) => g.s.offers.length > 0), parts: [{ at: '[data-g=oferta]', t: 'Chegou uma proposta', p: 'Outro país quer algo de você. Toque para ler e responder. Algumas têm prazo.' }] },
  { id: 'estab', when: map((g) => g.s.c[g.s.player].stab < 40), parts: [{ at: '[data-g=estab]', t: 'Estabilidade baixa', p: 'Abaixo de 40, o povo pode se revoltar. Toque para ver o que está puxando para baixo.' }] },
  { id: 'rebelde', when: map(() => true), parts: [{ at: '[data-g=povo]', t: 'Um grupo está insatisfeito', p: 'Militares, empresários e povo cobram você. Toque para ver o que cada um quer.' }] },
  { id: 'conselho', when: map(() => true), parts: [{ at: '[data-g=conselho]', t: 'O mundo vai votar', p: 'O conselho mundial decide sanções e ordens. Toque para votar e buscar apoio.' }] },
  { id: 'foco', when: map(() => true), parts: [{ at: '[data-g=foco]', t: 'Foco nacional', p: 'Escolha um objetivo com prazo. Cumprir dá uma recompensa. Um de cada vez.' }] },
  { id: 'eco', when: panel('eco'), parts: [
    { at: '.sheetb .stats', t: 'Suas contas', p: 'O saldo é o que entra menos o que sai por mês. Se ficar negativo por muito tempo, as compras param.' },
    { at: '.sheetb .steps', t: 'Onde gastar', p: 'Investimento faz a economia crescer. Gasto social segura a estabilidade. Diplomatas dão influência.' }] },
  { id: 'mil', when: panel('mil'), parts: [
    { at: '.sheetb .shop', t: 'Compre equipamento', p: 'Cada tipo serve para uma coisa: blindados avançam, aviões apoiam, baterias defendem, navios atravessam o mar. A entrega demora.' },
    { at: '.sheetb .tabs', t: 'Compare antes de atacar', p: 'Em Forças você vê se os vizinhos são mais fortes. Em Generais, quem comanda.' }] },
  { id: 'res', when: panel('res'), parts: [
    { at: '.sheetb .reshead', t: 'Suas equipes', p: 'Cada obra ocupa uma equipe. Aqui você vê quanto as jazidas rendem e quantas equipes estão livres.' },
    { at: '.sheetb .deps', t: 'Suas jazidas', p: 'Toque em uma para ver o custo, o prazo e quanto ela passa a render.' }] },
  { id: 'dip', when: panel('dip'), parts: [{ at: '.sheetb .stats', t: 'Influência e votos', p: 'Influência paga acordos e missões, e enche até 40: não deixe parada. Votos contam para vencer pela diplomacia.' }] },
  { id: 'pais', when: (g, u) => u.panel === 'country' && !!u.sel && u.sel !== g.s.player, parts: [
    { at: '.sheetb .relrow', t: 'Como vocês estão', p: 'Relação é simpatia. Influência é o quanto você pesa lá dentro. Com 25% de dependência, o país conta para a vitória.' },
    { at: '.sheetb .quick', t: 'O que dá para fazer', p: 'Embaixo de cada ação está a resposta de hoje. Toque para ver custo, efeito e motivo.' }] },
  { id: 'win', when: panel('win'), parts: [{ at: '.sheetb .path', t: 'Três formas de vencer', p: 'Basta completar uma. A barra mostra o quanto você já andou em cada caminho.' }] },
  { id: 'ult', when: panel('fate'), parts: [{ at: '.sheetb .fates', t: 'O país se rendeu', p: 'Você escolhe o destino dele. Compare saldo, estabilidade e ameaça antes de assinar.' }] },
];
let seen = new Set((flag('licoes') ?? '').split(',')), month = -1;
const save = () => flag('licoes', [...seen].filter(Boolean).join(','));
export const relearn = () => { seen = new Set(); month = -1; save(); };
/** A lição que cabe agora, se o que ela explica está mesmo na tela. No mapa, uma por mês. */
export function lessonFor(g: Game, u: UI): Lesson | null {
  if (seen.has('*') || (!u.panel && month === g.s.month)) return null;
  return LESSONS.find((l) => !seen.has(l.id) && l.when(g, u) && document.querySelector(`.app ${l.parts[0].at}`)) ?? null;
}
export function learned(l: { id: string }, g: Game, u: UI) { seen.add(l.id); if (!u.panel) month = g.s.month; save(); }
export type { Lesson };
