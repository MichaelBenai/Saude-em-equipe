export type CargoProfissional =
  | 'Gestor'
  | 'Medico'
  | 'Enfermeiro'
  | 'Tecnico'
  | 'ACS';

export type CategoriaDemanda =
  | 'Puerperio'
  | 'Pre_Natal'
  | 'Acamado'
  | 'Curativo'
  | 'Busca_Ativa'
  | 'Vacinacao'
  | 'Hipertensao_Diabetes'
  | 'Idoso'
  | 'Visita_Domiciliar';

export type PrioridadeDemanda = 'Urgente' | 'Atencao' | 'Programado' | 'Rotina';

export type StatusDemanda =
  | 'Recebida'
  | 'Em_Andamento'
  | 'Resolvida'
  | 'Cancelada';

export const CATEGORIA_LABELS: Record<CategoriaDemanda, string> = {
  Puerperio: 'Puerpério',
  Pre_Natal: 'Pré-natal',
  Acamado: 'Acamado',
  Curativo: 'Curativo',
  Busca_Ativa: 'Busca Ativa',
  Vacinacao: 'Vacinação',
  Hipertensao_Diabetes: 'Hipertensão / Diabetes',
  Idoso: 'Idoso',
  Visita_Domiciliar: 'Visita Domiciliar',
};

export const PRIORIDADE_LABELS: Record<PrioridadeDemanda, string> = {
  Urgente: 'Urgente',
  Atencao: 'Atenção',
  Programado: 'Programado',
  Rotina: 'Rotina',
};

export const STATUS_LABELS: Record<StatusDemanda, string> = {
  Recebida: 'Recebida',
  Em_Andamento: 'Em andamento',
  Resolvida: 'Resolvida',
  Cancelada: 'Cancelada',
};

export const CARGO_LABELS: Record<CargoProfissional, string> = {
  Gestor: 'Gestor(a) da UBS',
  Medico: 'Médico(a)',
  Enfermeiro: 'Enfermeiro(a)',
  Tecnico: 'Técnico(a) de Enfermagem',
  ACS: 'Agente Comunitário de Saúde (ACS)',
};

export interface AuthProfissional {
  id: string;
  nome: string;
  cpf_ou_matricula?: string;
  cargo: CargoProfissional;
  unidade_id: string;
  equipe_id: string | null;
  aceitou_termo_em: string | null;
}

export interface LoginResponse {
  token: string;
  expira_em: string;
  precisa_aceitar_termo: boolean;
  profissional: AuthProfissional;
}

export interface ApiPaciente {
  id: string;
  unidade_id: string;
  equipe_id: string;
  nome: string;
  data_nascimento: string;
  cns: string | null;
  endereco: string;
  telefone: string | null;
  microarea: string;
  criado_em: string;
}

export interface ApiDemanda {
  id: string;
  paciente_id: string;
  paciente_nome?: string;
  microarea?: string;
  unidade_id: string;
  equipe_id: string;
  criado_por_id: string;
  responsavel_id: string | null;
  categoria: CategoriaDemanda;
  prioridade: PrioridadeDemanda;
  status: StatusDemanda;
  data_prevista: string | null;
  obs_operacional: string | null;
  concluida_em: string | null;
  criado_em: string;
  atualizado_em?: string;
}

export interface ApiProfissionalItem {
  id: string;
  unidade_id: string;
  equipe_id: string | null;
  nome: string;
  cpf_ou_matricula: string;
  cargo: CargoProfissional;
  horarios: Record<string, string>;
  ativo: boolean;
  data_desligamento: string | null;
  aceitou_termo_em: string | null;
  criado_em: string;
}

export interface ApiEquipe {
  id: string;
  nome: string;
  ativo: boolean;
}

export interface ApiRelatorioResumo {
  unidade_id: string;
  anonimizado: boolean;
  total_equipes_ativas: number;
  pacientes_por_equipe: Array<{ equipe: string; total_pacientes: number }>;
  demandas_por_status: Array<{ status: StatusDemanda; total: number }>;
  demandas_por_categoria: Array<{ categoria: CategoriaDemanda; total: number }>;
}
