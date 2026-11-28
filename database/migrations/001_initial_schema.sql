-- ============================================================================
-- Migration 001: Esquema Inicial — App de Demandas de Saúde (SUS / UBS)
-- Conformidade: docs/ARQUITETURA_LGPD.md e GEMINI.md
-- Banco alvo: PostgreSQL 16+ (100% idempotente para execução via db:setup)
-- ============================================================================

BEGIN;

-- Extensão para geração de UUID v4 seguro (evita IDs sequenciais previsíveis)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. TIPOS FECHADOS (ENUMs) — Princípio da Necessidade / RBAC / Não-Prontuário
-- ============================================================================

DO $$
BEGIN
  CREATE TYPE cargo_profissional AS ENUM (
    'Gestor',
    'Medico',
    'Enfermeiro',
    'Tecnico',
    'ACS'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE categoria_demanda AS ENUM (
    'Puerperio',
    'Pre_Natal',
    'Acamado',
    'Curativo',
    'Busca_Ativa',
    'Vacinacao',
    'Hipertensao_Diabetes',
    'Idoso',
    'Visita_Domiciliar'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE prioridade_demanda AS ENUM (
    'Urgente',
    'Atencao',
    'Programado',
    'Rotina'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE status_demanda AS ENUM (
    'Recebida',
    'Em_Andamento',
    'Resolvida',
    'Cancelada'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE acao_auditoria AS ENUM (
    'LEITURA_PACIENTE',
    'CRIACAO',
    'EDICAO',
    'EXCLUSAO',
    'LOGIN',
    'LOGOUT',
    'ACEITE_TERMO',
    'DESLIGAMENTO_PROFISSIONAL'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================================
-- 2. FUNÇÕES AUXILIARES DE INTEGRIDADE E SEGURANÇA NO BANCO
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_atualizar_timestamp_utc()
RETURNS TRIGGER AS $$
BEGIN
  NEW.atualizado_em = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_bloquear_delete_profissional()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Exclusão física proibida em profissionais. Use Soft Delete (ativo = false e data_desligamento).';
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_bloquear_alteracao_auditoria()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'A tabela logs_auditoria é imutável (append-only). Operações de % são proibidas.', TG_OP;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 3. TABELAS CENTRAIS (6 TABELAS)
-- ============================================================================

-- Tabela 1: unidades (UBS / Postos de Saúde)
CREATE TABLE IF NOT EXISTS unidades (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome           VARCHAR(150) NOT NULL,
  cnes           VARCHAR(7)   NOT NULL UNIQUE,
  ativo          BOOLEAN      NOT NULL DEFAULT TRUE,
  criado_em      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  atualizado_em  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_unidades_cnes_formato CHECK (cnes ~ '^[0-9]{7}$')
);

DROP TRIGGER IF EXISTS trg_unidades_atualizado_em ON unidades;
CREATE TRIGGER trg_unidades_atualizado_em
  BEFORE UPDATE ON unidades
  FOR EACH ROW EXECUTE FUNCTION fn_atualizar_timestamp_utc();

-- Tabela 2: equipes (Barreira principal de isolamento entre equipes da UBS)
CREATE TABLE IF NOT EXISTS equipes (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id     UUID         NOT NULL REFERENCES unidades(id) ON DELETE RESTRICT,
  nome           VARCHAR(120) NOT NULL,
  ativo          BOOLEAN      NOT NULL DEFAULT TRUE,
  criado_em      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  atualizado_em  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_equipes_unidade_nome UNIQUE (unidade_id, nome),
  CONSTRAINT uq_equipes_id_unidade   UNIQUE (id, unidade_id)
);

CREATE INDEX IF NOT EXISTS idx_equipes_unidade_id ON equipes (unidade_id);

DROP TRIGGER IF EXISTS trg_equipes_atualizado_em ON equipes;
CREATE TRIGGER trg_equipes_atualizado_em
  BEFORE UPDATE ON equipes
  FOR EACH ROW EXECUTE FUNCTION fn_atualizar_timestamp_utc();

-- Tabela 3: profissionais (RBAC, Hash forte, Aceite do Termo e Soft Delete)
CREATE TABLE IF NOT EXISTS profissionais (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id         UUID               NOT NULL REFERENCES unidades(id) ON DELETE RESTRICT,
  equipe_id          UUID,
  nome               VARCHAR(150)       NOT NULL,
  cpf_ou_matricula   VARCHAR(30)        NOT NULL UNIQUE,
  senha_hash         TEXT               NOT NULL,
  cargo              cargo_profissional NOT NULL,
  horarios           JSONB              NOT NULL DEFAULT '{}'::jsonb,
  ativo              BOOLEAN            NOT NULL DEFAULT TRUE,
  data_desligamento  TIMESTAMPTZ,
  aceitou_termo_em   TIMESTAMPTZ,
  criado_em          TIMESTAMPTZ        NOT NULL DEFAULT NOW(),
  atualizado_em      TIMESTAMPTZ        NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_profissionais_equipe_unidade
    FOREIGN KEY (equipe_id, unidade_id)
    REFERENCES equipes (id, unidade_id)
    ON DELETE RESTRICT,

  CONSTRAINT chk_profissionais_equipe_obrigatoria
    CHECK (cargo = 'Gestor' OR equipe_id IS NOT NULL),

  CONSTRAINT chk_profissionais_senha_hash_minimo
    CHECK (char_length(senha_hash) >= 50),

  CONSTRAINT chk_profissionais_soft_delete
    CHECK (
      (ativo = TRUE  AND data_desligamento IS NULL) OR
      (ativo = FALSE AND data_desligamento IS NOT NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_profissionais_unidade_equipe ON profissionais (unidade_id, equipe_id);
CREATE INDEX IF NOT EXISTS idx_profissionais_ativo          ON profissionais (ativo);

DROP TRIGGER IF EXISTS trg_profissionais_atualizado_em ON profissionais;
CREATE TRIGGER trg_profissionais_atualizado_em
  BEFORE UPDATE ON profissionais
  FOR EACH ROW EXECUTE FUNCTION fn_atualizar_timestamp_utc();

DROP TRIGGER IF EXISTS trg_profissionais_bloquear_delete ON profissionais;
CREATE TRIGGER trg_profissionais_bloquear_delete
  BEFORE DELETE ON profissionais
  FOR EACH ROW EXECUTE FUNCTION fn_bloquear_delete_profissional();

-- Tabela 4: pacientes (Somente identificação e endereço — ZERO dados clínicos)
CREATE TABLE IF NOT EXISTS pacientes (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id       UUID         NOT NULL,
  equipe_id        UUID         NOT NULL,
  nome             VARCHAR(150) NOT NULL,
  data_nascimento  DATE         NOT NULL,
  cns              VARCHAR(15),
  endereco         VARCHAR(255) NOT NULL,
  telefone         VARCHAR(20),
  microarea        VARCHAR(40)  NOT NULL,
  criado_em        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  atualizado_em    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_pacientes_equipe_unidade
    FOREIGN KEY (equipe_id, unidade_id)
    REFERENCES equipes (id, unidade_id)
    ON DELETE RESTRICT,

  CONSTRAINT uq_pacientes_id_equipe_unidade
    UNIQUE (id, equipe_id, unidade_id),

  CONSTRAINT chk_pacientes_cns_formato
    CHECK (cns IS NULL OR cns ~ '^[0-9]{15}$')
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_pacientes_cns_unidade
  ON pacientes (unidade_id, cns)
  WHERE cns IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_pacientes_equipe_microarea ON pacientes (equipe_id, microarea);
CREATE INDEX IF NOT EXISTS idx_pacientes_unidade_id       ON pacientes (unidade_id);

DROP TRIGGER IF EXISTS trg_pacientes_atualizado_em ON pacientes;
CREATE TRIGGER trg_pacientes_atualizado_em
  BEFORE UPDATE ON pacientes
  FOR EACH ROW EXECUTE FUNCTION fn_atualizar_timestamp_utc();

-- Tabela 5: demandas (Lista fechada de categorias + obs logística <= 200 chars)
CREATE TABLE IF NOT EXISTS demandas (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  paciente_id      UUID               NOT NULL,
  unidade_id       UUID               NOT NULL,
  equipe_id        UUID               NOT NULL,
  criado_por_id    UUID               NOT NULL REFERENCES profissionais(id) ON DELETE RESTRICT,
  responsavel_id   UUID               REFERENCES profissionais(id) ON DELETE RESTRICT,
  categoria        categoria_demanda  NOT NULL,
  prioridade       prioridade_demanda NOT NULL DEFAULT 'Rotina',
  status           status_demanda     NOT NULL DEFAULT 'Recebida',
  data_prevista    DATE,
  obs_operacional  VARCHAR(200),
  concluida_em     TIMESTAMPTZ,
  criado_em        TIMESTAMPTZ        NOT NULL DEFAULT NOW(),
  atualizado_em    TIMESTAMPTZ        NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_demandas_paciente_equipe_unidade
    FOREIGN KEY (paciente_id, equipe_id, unidade_id)
    REFERENCES pacientes (id, equipe_id, unidade_id)
    ON DELETE RESTRICT,

  CONSTRAINT chk_demandas_obs_tamanho
    CHECK (obs_operacional IS NULL OR char_length(obs_operacional) <= 200)
);

CREATE INDEX IF NOT EXISTS idx_demandas_equipe_status  ON demandas (equipe_id, status, prioridade);
CREATE INDEX IF NOT EXISTS idx_demandas_unidade_data   ON demandas (unidade_id, data_prevista);
CREATE INDEX IF NOT EXISTS idx_demandas_paciente_id    ON demandas (paciente_id);
CREATE INDEX IF NOT EXISTS idx_demandas_responsavel_id ON demandas (responsavel_id);

DROP TRIGGER IF EXISTS trg_demandas_atualizado_em ON demandas;
CREATE TRIGGER trg_demandas_atualizado_em
  BEFORE UPDATE ON demandas
  FOR EACH ROW EXECUTE FUNCTION fn_atualizar_timestamp_utc();

-- Tabela 6: logs_auditoria (Imutável / Append-Only — Rastreabilidade LGPD)
CREATE TABLE IF NOT EXISTS logs_auditoria (
  id               BIGSERIAL      PRIMARY KEY,
  profissional_id  UUID           NOT NULL REFERENCES profissionais(id) ON DELETE RESTRICT,
  acao             acao_auditoria NOT NULL,
  tabela           VARCHAR(60)    NOT NULL,
  registro_id      TEXT           NOT NULL,
  ip               INET           NOT NULL,
  data_hora_utc    TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_logs_auditoria_profissional_data ON logs_auditoria (profissional_id, data_hora_utc DESC);
CREATE INDEX IF NOT EXISTS idx_logs_auditoria_tabela_registro   ON logs_auditoria (tabela, registro_id);
CREATE INDEX IF NOT EXISTS idx_logs_auditoria_data_hora         ON logs_auditoria (data_hora_utc DESC);

DROP TRIGGER IF EXISTS trg_logs_auditoria_imutavel ON logs_auditoria;
CREATE TRIGGER trg_logs_auditoria_imutavel
  BEFORE UPDATE OR DELETE ON logs_auditoria
  FOR EACH ROW EXECUTE FUNCTION fn_bloquear_alteracao_auditoria();

COMMIT;
