// Decisões internas ocasionais do jogador. Dados puros: acrescentar uma linha basta para criar outra.
import type { Path } from '../core/types';
export interface Effect { stab?: number; cr?: number; pi?: number; growth?: number; exh?: number; threat?: number; trust?: number; ind?: number } // cr em receitas mensais
export interface Dilemma { title: string; text: string; when?: 'war' | 'peace' | 'rich' | 'poor' | 'debt'; path?: Path; opts: { label: string; eff: Effect }[] }
export const DILEMMAS: Dilemma[] = [
  { title: 'Greve nos portos', text: 'Trabalhadores portuários pararam. O comércio está travado.', opts: [{ label: 'Negociar aumento', eff: { cr: -0.6, stab: 3 } }, { label: 'Encerrar à força', eff: { stab: -5, cr: 0.2 } }] },
  { title: 'Descoberta mineral', text: 'Uma jazida importante foi encontrada em área de preservação.', opts: [{ label: 'Explorar', eff: { cr: 1.5, stab: -4 } }, { label: 'Preservar', eff: { stab: 3, pi: 4 } }] },
  { title: 'Cúpula internacional', text: 'Seu país pode sediar uma cúpula de chefes de Estado.', opts: [{ label: 'Sediar', eff: { cr: -0.8, pi: 9, trust: 5 } }, { label: 'Recusar', eff: { cr: 0 } }] },
  { title: 'Escândalo de corrupção', text: 'Contratos públicos estão sob investigação.', opts: [{ label: 'Investigar a fundo', eff: { cr: -0.5, stab: 4, trust: 4 } }, { label: 'Abafar', eff: { stab: -6, trust: -4 } }] },
  { title: 'Safra recorde', text: 'A colheita superou todas as previsões.', opts: [{ label: 'Exportar o excedente', eff: { cr: 1.2 } }, { label: 'Baratear alimentos', eff: { stab: 5 } }] },
  { title: 'Desastre natural', text: 'Enchentes atingiram uma região populosa.', opts: [{ label: 'Reconstrução ampla', eff: { cr: -1.2, stab: 4 } }, { label: 'Ajuda mínima', eff: { cr: -0.2, stab: -6 } }] },
  { title: 'Indústria pede incentivo', text: 'Fabricantes querem isenções para ampliar a produção.', opts: [{ label: 'Conceder', eff: { cr: -0.8, ind: 4 } }, { label: 'Negar', eff: { stab: 1 } }] },
  { title: 'Protestos contra a guerra', text: 'Multidões pedem o fim do conflito.', when: 'war', opts: [{ label: 'Ouvir os protestos', eff: { stab: 4, exh: 5 } }, { label: 'Pedir união nacional', eff: { exh: -8, stab: -3 } }] },
  { title: 'Doações para o esforço de guerra', text: 'Empresários oferecem recursos em troca de contratos.', when: 'war', opts: [{ label: 'Aceitar', eff: { cr: 1.5, stab: -3 } }, { label: 'Recusar', eff: { stab: 2 } }] },
  { title: 'Credores pressionam', text: 'O mercado cobra um plano para a dívida.', when: 'debt', opts: [{ label: 'Cortar gastos já', eff: { cr: 1.5, stab: -6 } }, { label: 'Pedir paciência', eff: { trust: -5 } }] },
  { title: 'Fuga de talentos', text: 'Pesquisadores estão deixando o país.', when: 'peace', opts: [{ label: 'Financiar universidades', eff: { cr: -0.8, stab: 2, pi: 3 } }, { label: 'Não intervir', eff: { stab: -2 } }] },
  { title: 'Caixa cheio', text: 'O tesouro acumula reservas e a população cobra investimentos.', when: 'rich', opts: [{ label: 'Obras públicas', eff: { cr: -2, stab: 7 } }, { label: 'Manter a reserva', eff: { stab: -3 } }] },
];
