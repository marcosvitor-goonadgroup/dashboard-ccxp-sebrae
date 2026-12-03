// ============================================================
// Dataset enviado ao navegador (já sanitizado no servidor — sem dados pessoais)
// ============================================================

import type { GameKey } from "../lib/evento"

export type CheckinStatus = "validado" | "pendente" | "recusado"

export interface Evento {
  nome: string
  inicio: string | null
  fim: string | null
  status: string | null
}

/** Ativação do Strapi = um game do estande */
export interface Jogo {
  id: number
  /** document_id do Strapi — chave estável entre versões */
  doc: string
  /** Nome público do game (ex.: "Trilha Games Pro") */
  nome: string
  /** Nome interno da ativação no Strapi (ex.: "Horda Empreendedora") */
  nomeInterno: string
  chave: GameKey | null
  logo: string | null
  cor: string
  pontos: number
  ordem: number
  modoValidacao: string
}

export interface Participante {
  id: number
  criadoEm: string
  faixaEtaria: string | null
  aceitaSms: boolean | null
  aceitouRegulamento: boolean
}

export interface Checkin {
  id: number
  em: string
  validadoEm: string | null
  status: CheckinStatus
  metodo: string
  pontos: number
  jogoId: number | null
  userId: number | null
}

export interface Partida {
  id: number
  em: string
  jogoId: number | null
  modo: string
  score: number
  duracaoMs: number | null
  userId: number | null
}

export interface TransacaoPontos {
  em: string
  delta: number
  origem: string
  userId: number | null
  jogoId: number | null
  /** Transação gerada por novo recorde pessoal num game */
  recorde: boolean
}

/** Configuração da Miniatura sem o nome digitado pela pessoa */
export type MiniaturaConfig = Record<string, string | number | boolean>

export interface Miniatura {
  id: number
  em: string
  status: string
  finalizadaEm: string | null
  userId: number | null
  config: MiniaturaConfig
}

export interface ExclusaoValidacao {
  em: string
  jogoId: number | null
  pontos: number
}

export interface PostoStaff {
  nome: string
  ativo: boolean
  vistoEm: string | null
  funcao: string
}

/**
 * Vídeo do "Meu Multiverso" (schema orquestrador). Sem URLs, refs de arquivo,
 * taskId nem respostas de texto livre.
 */
export interface Video {
  /** participantId do orquestrador = id do up_users no Strapi */
  userId: number | null
  /** status da fila (QUEUED, IMAGE, SCENE, VIDEO, FINISHING, READY, FAILED) */
  status: string
  estilo: string
  criadoEm: string
  prontoEm: string | null
  /** quando o vídeo foi revelado na tela do estande */
  reveladoEm: string | null
  /** quantas vezes o vídeo foi gerado (>1 = refeito) */
  geracoes: number
  erro: boolean
  /** segundos por etapa */
  tempos: { cenario: number | null; video: number | null; final: number | null; total: number | null }
  /** só as perguntas de múltipla escolha */
  respostas: { superpoder: string | null; onde: string | null; mostrar: string | null }
}

/** Selfie enviada para o vídeo: só os consentimentos (a foto nunca sai do servidor) */
export interface Selfie {
  userId: number | null
  em: string
  consentimentoImagem: boolean
  consentimentoBiometrico: boolean
  removida: boolean
}

export interface CcxpDataset {
  geradoEm: string
  evento: Evento | null
  jogos: Jogo[]
  participantes: Participante[]
  checkins: Checkin[]
  partidas: Partida[]
  transacoes: TransacaoPontos[]
  miniaturas: Miniatura[]
  exclusoes: ExclusaoValidacao[]
  postos: PostoStaff[]
  contasEquipeIgnoradas: number
  /** false quando o schema do orquestrador não respondeu (o resto do painel segue funcionando) */
  videosDisponiveis: boolean
  videos: Video[]
  selfies: Selfie[]
}

// ============================================================
// Filtros
// ============================================================

export interface DashboardFilters {
  /** YYYY-MM-DD no fuso do evento */
  dia: string
  /** id da ativação (game) */
  jogoId?: number
}

export interface FilterOptions {
  dias: { valor: string; rotulo: string }[]
  jogos: Jogo[]
}

// ============================================================
// Visão calculada
// ============================================================

export interface Kpis {
  participantes: number
  jogadores: number
  partidas: number
  partidasTotem: number
  checkinsValidados: number
  checkinsPendentes: number
  checkinsRecusados: number
  miniaturas: number
  /** quem criou a Miniatura e também jogou algum game no recorte */
  miniaturaEJogou: number
  pontos: number
  recordes: number
  maiorScore: { score: number; jogoId: number | null; duracaoMs: number | null; em: string } | null
}

export interface FunnelStage {
  etapa: string
  descricao: string
  total: number
}

export interface SerieDiaria {
  dia: string
  rotulo: string
  cadastros: number
  partidas: number
  /** partidas do dia por id do game */
  partidasPorJogo: Record<number, number>
  miniaturas: number
  /** vídeos do Meu Multiverso iniciados no dia */
  videos: number
}

export interface ResumoJogo {
  jogo: Jogo
  partidas: number
  jogadores: number
  checkinsValidados: number
  checkinsPendentes: number
  recorde: number | null
  scoreMedio: number | null
  duracaoMediaMs: number | null
  pontos: number
}

export interface LinhaRanking {
  posicao: number
  jogo: Jogo | null
  score: number
  duracaoMs: number | null
  modo: string
  em: string
  /** quantas partidas essa pessoa jogou nesse game */
  tentativas: number
}

export interface Contagem {
  chave: string
  rotulo: string
  total: number
}

export interface CategoriaMiniatura {
  chave: string
  rotulo: string
  opcoes: Contagem[]
}

export interface DashboardView {
  recorte: boolean
  kpis: Kpis
  funil: FunnelStage[]
  diario: SerieDiaria[]
  jogos: ResumoJogo[]
  /** games com partidas registradas (séries dos gráficos de partidas), respeitando o filtro de game */
  jogosComPartidas: Jogo[]
  ranking: LinhaRanking[]
  partidasPorHora: { hora: string; porJogo: Record<number, number>; total: number }[]
  modos: Contagem[]
  statusCheckins: Record<CheckinStatus, number>
  miniaturaCategorias: CategoriaMiniatura[]
  cadastrosPorHora: { hora: string; total: number }[]
  faixas: Contagem[]
  faixasInformadas: number
  optinSms: { sim: number; nao: number; semResposta: number }
  regulamento: { aceitou: number; total: number }
  operacao: {
    postosAtivos: number
    postosTotal: number
    exclusoes: number
    pontosRemovidos: number
  }
  videos: VideosView
}

export interface VideosView {
  disponivel: boolean
  total: number
  prontos: number
  emProducao: number
  falharam: number
  revelados: number
  refeitos: number
  /** pessoas distintas com vídeo */
  pessoas: number
  /** média de segundos do início ao vídeo pronto */
  tempoMedio: number | null
  estilos: (Contagem & { imagem: string | null })[]
  /** fila atual por status (só os que têm vídeos) */
  fila: Contagem[]
  etapas: { chave: string; rotulo: string; media: number | null }[]
  respostas: { chave: string; rotulo: string; eyebrow: string; opcoes: Contagem[]; respondidas: number }[]
  selfies: { total: number; biometria: number; imagem: number; removidas: number }
}
