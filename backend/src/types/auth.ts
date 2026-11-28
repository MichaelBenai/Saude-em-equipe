export type CargoProfissional =
  | 'Gestor'
  | 'Medico'
  | 'Enfermeiro'
  | 'Tecnico'
  | 'ACS';

export type AcaoAuditoria =
  | 'LEITURA_PACIENTE'
  | 'CRIACAO'
  | 'EDICAO'
  | 'EXCLUSAO'
  | 'LOGIN'
  | 'LOGOUT'
  | 'ACEITE_TERMO'
  | 'DESLIGAMENTO_PROFISSIONAL';

export interface AuthenticatedProfessional {
  id: string;
  unidadeId: string;
  equipeId: string | null;
  nome: string;
  cpfOuMatricula: string;
  cargo: CargoProfissional;
  ativo: boolean;
  aceitouTermoEm: string | null;
}

export interface JwtPayloadData {
  sub: string;
  unidadeId: string;
  equipeId: string | null;
  cargo: CargoProfissional;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedProfessional;
    }
  }
}
