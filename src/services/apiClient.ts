import {
  ApiDemanda,
  ApiEquipe,
  ApiPaciente,
  ApiProfissionalItem,
  ApiRelatorioResumo,
  AuthProfissional,
  CargoProfissional,
  CategoriaDemanda,
  LoginResponse,
  PrioridadeDemanda,
  StatusDemanda,
} from '../types/api';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const DEFAULT_API_BASE_URL = 'http://127.0.0.1:3333';

let currentBaseUrl = DEFAULT_API_BASE_URL;
let currentToken: string | null = null;
let onUnauthorizedHandler: ((reason?: string) => void) | null = null;

export const apiConfig = {
  setBaseUrl(url: string) {
    currentBaseUrl = url.trim().replace(/\/+$/, '') || DEFAULT_API_BASE_URL;
  },
  getBaseUrl() {
    return currentBaseUrl;
  },
  setToken(token: string | null) {
    currentToken = token;
  },
  setUnauthorizedHandler(handler: ((reason?: string) => void) | null) {
    onUnauthorizedHandler = handler;
  },
};

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT';
    body?: unknown;
    skipAuth?: boolean;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (!options.skipAuth && currentToken) {
    headers.Authorization = `Bearer ${currentToken}`;
  }

  let response: Response;
  try {
    response = await fetch(`${currentBaseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      'REDE_INDISPONIVEL',
      `Não foi possível conectar à API em ${currentBaseUrl}. Verifique se o backend está rodando.`
    );
  }

  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;

  if (!response.ok) {
    const code = typeof data.error === 'string' ? data.error : 'ERRO_API';
    const message =
      typeof data.message === 'string'
        ? data.message
        : `Falha na requisição (${response.status}).`;

    if (response.status === 401 && !options.skipAuth && onUnauthorizedHandler) {
      onUnauthorizedHandler(message);
    }

    throw new ApiError(response.status, code, message);
  }

  return data as T;
}

export const apiClient = {
  // Autenticação (Login fechado)
  login(cpf_ou_matricula: string, senha: string): Promise<LoginResponse> {
    return request<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: { cpf_ou_matricula, senha },
      skipAuth: true,
    });
  },

  acceptTerm(): Promise<{ message: string; aceitou_termo_em: string }> {
    return request('/api/auth/aceitar-termo', {
      method: 'POST',
      body: { aceito: true },
    });
  },

  getMe(): Promise<AuthProfissional & { precisa_aceitar_termo: boolean }> {
    return request('/api/auth/me');
  },

  logout(): Promise<{ message: string }> {
    return request('/api/auth/logout', { method: 'POST' });
  },

  // Pacientes (isolados à equipe do profissional; sem dados clínicos)
  listPacientes(): Promise<{ total: number; pacientes: ApiPaciente[] }> {
    return request('/api/pacientes');
  },

  getPaciente(id: string): Promise<ApiPaciente> {
    return request(`/api/pacientes/${id}`);
  },

  createPaciente(payload: {
    nome: string;
    data_nascimento: string;
    cns?: string | null;
    endereco: string;
    telefone?: string | null;
    microarea: string;
  }): Promise<ApiPaciente> {
    return request('/api/pacientes', {
      method: 'POST',
      body: payload,
    });
  },

  // Demandas (lista fechada + obs_operacional <= 200 chars)
  listDemandas(filters?: {
    status?: StatusDemanda;
    categoria?: CategoriaDemanda;
    prioridade?: PrioridadeDemanda;
  }): Promise<{ total: number; demandas: ApiDemanda[] }> {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.categoria) params.append('categoria', filters.categoria);
    if (filters?.prioridade) params.append('prioridade', filters.prioridade);
    const qs = params.toString();
    return request(`/api/demandas${qs ? `?${qs}` : ''}`);
  },

  createDemanda(payload: {
    paciente_id: string;
    categoria: CategoriaDemanda;
    prioridade: PrioridadeDemanda;
    data_prevista?: string | null;
    obs_operacional?: string | null;
  }): Promise<ApiDemanda> {
    return request('/api/demandas', {
      method: 'POST',
      body: payload,
    });
  },

  updateDemandaStatus(
    id: string,
    payload: {
      status: StatusDemanda;
      obs_operacional?: string | null;
      prioridade?: PrioridadeDemanda;
    }
  ): Promise<ApiDemanda> {
    return request(`/api/demandas/${id}/status`, {
      method: 'PATCH',
      body: payload,
    });
  },

  // Gestão de Profissionais (Exclusivo Gestor — Soft Delete obrigatório)
  listProfissionais(): Promise<{
    total: number;
    profissionais: ApiProfissionalItem[];
  }> {
    return request('/api/profissionais');
  },

  listEquipes(): Promise<{ equipes: ApiEquipe[] }> {
    return request('/api/profissionais/equipes');
  },

  createProfissional(payload: {
    equipe_id?: string | null;
    nome: string;
    cpf_ou_matricula: string;
    senha: string;
    cargo: CargoProfissional;
  }): Promise<ApiProfissionalItem> {
    return request('/api/profissionais', {
      method: 'POST',
      body: payload,
    });
  },

  deactivateProfissional(id: string): Promise<{
    message: string;
    profissional: Pick<
      ApiProfissionalItem,
      'id' | 'nome' | 'cargo' | 'ativo' | 'data_desligamento'
    >;
  }> {
    return request(`/api/profissionais/${id}/desativar`, {
      method: 'PATCH',
    });
  },

  // Relatórios 100% Anonimizados (Exclusivo Gestor)
  getRelatorioResumo(): Promise<ApiRelatorioResumo> {
    return request('/api/relatorios/resumo');
  },
};
