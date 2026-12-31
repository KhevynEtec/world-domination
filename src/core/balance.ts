// Todas as constantes de balanceamento. Ajuste aqui, sem mexer nas regras.
import type { Diff, Eq, Profile } from './types';
export const B = {
  // economia (Cr = créditos de jogo, por mês)
  E_K: 10, BASE: 2, TAX: 0.14, ADMIN: 0.056, ADMIN_EXTRA: 0.02, TRADE: 0.01, TRADE_DECAY: 0.88,
  INTEREST: 0.008, BUDGET_STEP: 0.01, DIPLO_STEP: 0.004, OCCUPATION: 0.025, INDUSTRY: 0.05,
  INVEST_COST: 0.45, INVEST_RETURN: 0.012, SLOTS: 3, SLOT_E: 150, SLOT_MAX: 8, IMPORT_EXTRA: 0.25,
  // freios contra acúmulo sem fim
  RESERVE_MONTHS: 12, RESERVE_LOSS: 0.04,          // caixa acima de N meses de receita perde valor
  PORTFOLIO_BASE: 95, PORTFOLIO_E: 10, PORTFOLIO_SPHERE: 3, // teto de investimento externo: economia própria e de associados
  ARMY_CAP: 2.2, ARMY_CONQ: 0.6, ARMY_OVER: 0.65,    // teto de arsenal; o que passa dele quase não soma força
  DEBT_WAR: 3, DEBT_DESERT: 0.02, INSOLV_MONTHS: 9, // dívida em meses de receita
  // recursos naturais
  DEP_INCOME: 0.4, DEP_PAYBACK: 30, DEP_FINDS: 3,
  // militar
  ARS_K: 5, CASA: 1.18, RESERVE_DEF: 0.5, BAR_K: 22, BAR_MAX: 25, FAR: 0.65, SEA: 0.85, MAX_ALLIES: 3, CALL_INFL: 80, CALL_COST: 10, CALL_PCT: 35, SEAT_STAB: 8, SEAT_EXH: 10, CEDE_BAR: 20, SIEGE_MONTHS: 2, SIEGE_MAX: 0.35, RING_EXH: 2, CAP_SIEGE: 75, SIEGE_ATK: 0.92, WAR_WARNING: 1, TRUCE: 24,
  THREAT_DECAY: 0.9, NAV_LIFT: 6,
  // diplomacia
  PI_MAX: 40, SPHERE: 25, ASSOC: 50, ASSOC_LOSE: 40, INTEGRATE: 80, INTEGRATE_MONTHS: 36, INTEGRATE_GDP: 0.05, INTEGRATE_GAP: 18, NAPS: 4,
  LEAD: 0.8, COALITION: 55, COALITION_NEAR: 35, COALITION_GAP: 24, COALITION_NOTICE: 3, COALITION_REL: -30, COALITION_ALLY: 14, INVEST_GAP: 6, // progresso que assusta os rivais; ameaça que provoca coalizão, fôlego entre elas, meses de aviso, relação máxima de quem ataca, ameaça extra por aliado a mais; meses entre níveis no mesmo país
  // ultimato: custo em influência, meses até a resposta, espera entre dois, maior província exigível, tamanho do possível vassalo, incerteza da resposta, espera para pedir lado ao jogador
  ULT_PI: 6, ULT_MONTHS: 3, ULT_GAP: 14, ULT_PROV: 0.2, ULT_VASSAL: 0.3, ULT_GRIT: 14, ULT_SIDE: 10,
  // doutrinas: mês em que cada escolha abre, e custo em influência
  CON_FROM: 9, CON_TIME: 3, CON_REST: 4, CON_PI: 8, CON_WAIT: 12, CON_SURE: 5, CON_BAN: 14, CON_LAW: 24, CON_ARMS: 0.2, CON_FUND: 0.5, CON_FUND_RICH: 0.2, CON_WEIGHT: 0.35, CON_FEAR: 38, CON_WAR: 5, CON_LEAD: 6, CON_LOSING: 15, GRUDGE: 12, NOTICE_NAP: 6, NOTICE_ALLY: 12, // conselho mundial: primeira sessão, campanha, descanso, custo de propor, espera entre propostas, certeza para votar, meses de sanção e de regra, preço das armas, crescimento, peso na sanção, ameaça que gera pauta, idade da guerra, apoio ganho, saldo em que quem atacou já está perdendo; meses sem reassinar tratado rompido; trégua depois de romper pacto e aliança
  GEN_MAX: 3, GEN_PI: 6, GEN_HONOR: 4, GEN_XP: [8, 24, 48], GEN_WIN: 8, GEN_STAR: 0.03, GEN_HIT: 0.05, GEN_WEAK: 45, // generais: limite, custo de nomear e de aposentar com honras, fama de cada estrela, fama por vitória, força por estrela, risco mensal de ferimento recuando, estabilidade que abre caminho a um levante
  DOCT_AT: [6, 36, 84], DOCT_PI: 10,
  // espionagem: meses de uma operação, validade do que se descobriu e do motivo, espera depois de ser pego, primeiro mês da IA contra o jogador
  SPY_MONTHS: 2, INTEL: 12, PROOF: 18, SPY_WAIT: 12, SPY_FROM: 24,
  // grupos internos: apoio, irritação e limite da crise; primeira cobrança e intervalo; recusa, promessa cumprida e quebrada; agrado
  GRP_GLAD: 70, GRP_MAD: 30, GRP_CRISIS: 20, GRP_FIRST: 9, GRP_GAP: 10, GRP_NO: 12, GRP_KEPT: 22, GRP_BROKE: 28, GRP_COURT: 14, GRP_PI: 5,
  // rebeliões: integração que as impede, custo de negociar, quanto cada resposta reduz
  REB_SAFE: 60, REB_PI: 4, REB_TALK: 35, REB_FORCE: 50,
  // pressão sobre quem fica parado (nunca antes de PRESS_FROM)
  PRESS_FROM: 24, PRESS_GAP: 30, PRESS_HOARD: 8, PRESS_CASH: 0.3, PRESS_FORCE: 1.3, POACH: 0.06, POACH_SAFE: 15,
  PRIDE: 6, PRIDE_MONTHS: 48, // estabilidade ao fundar uma nação
  QUIET_NO: 24, QUIET_LATE: 12, IDLE_HINT: 5, // meses sem repetir proposta recusada ou ignorada; meses de receita parados que viram sugestão
  FOCUS_GAP: 3, FOCUS_AGAIN: 24, // meses entre focos e até repetir o mesmo
  BID_FROM: 30, BID_LEAD: 0.4, BID_SAFE: 40, BID_AGAIN: 36, // disputa por parceiros: primeiro mês, progresso econômico que a provoca, influência que protege, meses de sossego depois de cobrir
  LEAD_SMALL: 15, DEP_INFL: 50, // porte que qualquer país consegue liderar; influência que ajuda a criar dependência
  // vitórias
  V_MIL_SHARE: 0.118, V_MIL_MONTHS: 6, V_ECO_MONTHS: 24, V_ECO_DEPS: 14, V_ECO_DEPS_MIN: 7, V_ECO_MIN_MONTH: 84, V_MANDATE: 80, AI_MANDATE: 0.3, AI_RUSH_FROM: 160, AI_RUSH_TO: 310, AI_GOAL: 2.4, DEP: 0.25,
};
/** O que cada dificuldade muda. Tudo o que está aqui aparece escrito para quem joga: nada de vantagem escondida.
 * income: receita do jogador. goal: metas de vitória do jogador. fear: soma ao limite de ameaça que provoca coalizão.
 * bid: meses mínimos entre disputas por parceiros. rush: velocidade dos rivais na corrida pela vitória. */
export const DIFF: Record<Diff, { name: string; desc: string; income: number; goal: number; fear: number; bid: number; rush: number }> = {
  facil: { name: 'Fácil', desc: 'Impostos rendem 15% mais e metas de vitória 15% menores. O mundo demora mais a se unir contra você.', income: 1.15, goal: 0.85, fear: 10, bid: 14, rush: 0.7 },
  normal: { name: 'Normal', desc: 'Você e os rivais seguem as mesmas regras de impostos.', income: 1, goal: 1, fear: 0, bid: 8, rush: 1 },
  dificil: { name: 'Difícil', desc: 'Impostos rendem 10% menos e metas 10% maiores. Rivais disputam seus parceiros e se unem contra você mais cedo.', income: 0.9, goal: 1.1, fear: -8, bid: 5, rush: 1.3 },
};
export const RES_NAMES = ['Energia', 'Alimentos', 'Minerais', 'Tecnologia'] as const;
export interface EqDef { id: Eq; name: string; cost: number; atk: number; def: number; keep: number; months: number; desc: string }
export const EQ: Record<Eq, EqDef> = {
  arm: { id: 'arm', name: 'Blindados', cost: 10, atk: 10, def: 8, keep: 0.006, months: 2, desc: 'Os únicos que ocupam território. Sem eles a ofensiva não avança.' },
  air: { id: 'air', name: 'Aviação', cost: 14, atk: 16, def: 7, keep: 0.010, months: 4, desc: 'Ataque mais forte, mas as baterias inimigas derrubam.' },
  bat: { id: 'bat', name: 'Baterias', cost: 6, atk: 0, def: 9, keep: 0.004, months: 1, desc: 'Defesa barata e antiaérea. Não atacam.' },
  nav: { id: 'nav', name: 'Navios', cost: 18, atk: 6, def: 8, keep: 0.009, months: 6, desc: 'Levam a força pelo mar e protegem a costa.' },
};
export const PROFILE: Record<Profile, { name: string; desc: string; minR: number; mil: number; mix: Record<Eq, number>; budget: [inv: number, soc: number, dip: number, mil: number]; tired: number }> = {
  exp: { name: 'Expansionista', desc: 'Forte diante dos vizinhos; busca território.', minR: 1.35, mil: 0.7, mix: { arm: 0.5, air: 0.25, bat: 0.1, nav: 0.15 }, budget: [1, 2, 1, 2], tired: 75 },
  equ: { name: 'Equilibrado', desc: 'Faz um pouco de tudo.', minR: 1.8, mil: 0.45, mix: { arm: 0.35, air: 0.2, bat: 0.3, nav: 0.15 }, budget: [2, 2, 1, 1], tired: 60 },
  eco: { name: 'Econômico', desc: 'Prioriza comércio, indústria e investimento.', minR: 2.8, mil: 0.3, mix: { arm: 0.2, air: 0.2, bat: 0.4, nav: 0.2 }, budget: [3, 2, 1, 1], tired: 45 },
  dip: { name: 'Diplomático', desc: 'Busca influência, alianças e acordos.', minR: 9, mil: 0.3, mix: { arm: 0.25, air: 0.2, bat: 0.4, nav: 0.15 }, budget: [2, 2, 3, 1], tired: 40 },
  def: { name: 'Defensivo', desc: 'Cercado por vizinhos mais fortes; prioriza proteção.', minR: 9, mil: 0.6, mix: { arm: 0.2, air: 0.1, bat: 0.6, nav: 0.1 }, budget: [2, 2, 1, 2], tired: 70 },
};
