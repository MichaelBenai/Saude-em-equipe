import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool } from '../config/database';
import {
  authenticate,
  requireRoles,
  requireTermAccepted,
} from '../middlewares/authMiddleware';
import { extractClientIp, registrarAuditoria } from '../services/auditService';

export const profissionaisRoutes = Router();

// Gestão de profissionais é 100% exclusiva do perfil Gestor
profissionaisRoutes.use(
  authenticate,
  requireTermAccepted,
  requireRoles('Gestor')
);

const criarProfissionalSchema = z
  .object({
    equipe_id: z.string().uuid().nullable().optional(),
    nome: z.string().trim().min(3).max(150),
    cpf_ou_matricula: z.string().trim().min(3).max(30),
    senha: z.string().min(8, 'A senha deve ter no mínimo 8 caracteres').max(128),
    cargo: z.enum(['Gestor', 'Medico', 'Enfermeiro', 'Tecnico', 'ACS']),
    horarios: z.record(z.string()).optional(),
  })
  .strict();

/**
 * GET /api/profissionais/equipes
 * Lista as equipes ativas da UBS do Gestor para seleção no cadastro de profissionais.
 */
profissionaisRoutes.get('/equipes', async (req, res) => {
  const user = req.user!;

  try {
    const result = await pool.query(
      `SELECT id, nome, ativo
         FROM equipes
        WHERE unidade_id = $1 AND ativo = TRUE
        ORDER BY nome ASC`,
      [user.unidadeId]
    );

    res.status(200).json({ equipes: result.rows });
  } catch (err) {
    console.error('Erro ao listar equipes:', err);
    res.status(500).json({ error: 'ERRO_INTERNO' });
  }
});

/**
 * GET /api/profissionais
 * Lista os profissionais da mesma UBS do Gestor (nunca expõe senha_hash).
 */
profissionaisRoutes.get('/', async (req, res) => {
  const user = req.user!;

  try {
    const result = await pool.query(
      `SELECT id, unidade_id, equipe_id, nome, cpf_ou_matricula, cargo, horarios,
              ativo, data_desligamento, aceitou_termo_em, criado_em
         FROM profissionais
        WHERE unidade_id = $1
        ORDER BY ativo DESC, nome ASC`,
      [user.unidadeId]
    );

    res.status(200).json({
      total: result.rowCount,
      profissionais: result.rows,
    });
  } catch (err) {
    console.error('Erro ao listar profissionais:', err);
    res.status(500).json({ error: 'ERRO_INTERNO' });
  }
});

/**
 * POST /api/profissionais
 * Cadastra profissional com senha em hash bcrypt e aceitou_termo_em = NULL
 * (obrigando aceite do Termo de Confidencialidade no primeiro acesso).
 */
profissionaisRoutes.post('/', async (req, res) => {
  const parsed = criarProfissionalSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'DADOS_INVALIDOS',
      details: parsed.error.flatten(),
    });
    return;
  }

  const user = req.user!;
  const data = parsed.data;

  if (data.cargo !== 'Gestor' && !data.equipe_id) {
    res.status(400).json({
      error: 'EQUIPE_OBRIGATORIA',
      message: 'Profissionais operacionais precisam estar vinculados a uma equipe_id.',
    });
    return;
  }

  try {
    const senhaHash = await bcrypt.hash(data.senha, 10);

    const result = await pool.query(
      `INSERT INTO profissionais (
         unidade_id, equipe_id, nome, cpf_ou_matricula, senha_hash, cargo, horarios, ativo, aceitou_termo_em
       )
       VALUES ($1, $2, $3, $4, $5, $6::cargo_profissional, $7::jsonb, TRUE, NULL)
       RETURNING id, unidade_id, equipe_id, nome, cpf_ou_matricula, cargo, horarios, ativo, aceitou_termo_em, criado_em`,
      [
        user.unidadeId,
        data.equipe_id ?? null,
        data.nome,
        data.cpf_ou_matricula,
        senhaHash,
        data.cargo,
        JSON.stringify(data.horarios ?? {}),
      ]
    );

    const criado = result.rows[0];

    await registrarAuditoria({
      profissionalId: user.id,
      acao: 'CRIACAO',
      tabela: 'profissionais',
      registroId: criado.id,
      ip: extractClientIp(req),
    });

    res.status(201).json(criado);
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr.code === '23505') {
      res.status(409).json({
        error: 'MATRICULA_DUPLICADA',
        message: 'Já existe um profissional com este CPF ou matrícula.',
      });
      return;
    }
    if (pgErr.code === '23503') {
      res.status(400).json({
        error: 'EQUIPE_INVALIDA',
        message: 'A equipe informada não pertence a esta UBS.',
      });
      return;
    }
    console.error('Erro ao cadastrar profissional:', err);
    res.status(500).json({ error: 'ERRO_INTERNO' });
  }
});

/**
 * PATCH /api/profissionais/:id/desativar
 * Soft Delete obrigatório (ativo = false + data_desligamento = NOW()).
 * Bloqueio imediato na próxima requisição daquele profissional, preservando histórico e logs.
 */
profissionaisRoutes.patch('/:id/desativar', async (req, res) => {
  const idCheck = z.string().uuid().safeParse(req.params.id);
  if (!idCheck.success) {
    res.status(400).json({ error: 'ID_INVALIDO' });
    return;
  }

  const user = req.user!;

  if (idCheck.data === user.id) {
    res.status(400).json({
      error: 'AUTODESATIVACAO_PROIBIDA',
      message: 'Um gestor não pode desativar o próprio acesso.',
    });
    return;
  }

  try {
    const result = await pool.query(
      `UPDATE profissionais
          SET ativo = FALSE,
              data_desligamento = NOW()
        WHERE id = $1
          AND unidade_id = $2
          AND ativo = TRUE
        RETURNING id, nome, cargo, ativo, data_desligamento`,
      [idCheck.data, user.unidadeId]
    );

    if (result.rowCount === 0) {
      res.status(404).json({
        error: 'PROFISSIONAL_NAO_ENCONTRADO',
        message: 'Profissional ativo não encontrado nesta UBS.',
      });
      return;
    }

    await registrarAuditoria({
      profissionalId: user.id,
      acao: 'DESLIGAMENTO_PROFISSIONAL',
      tabela: 'profissionais',
      registroId: idCheck.data,
      ip: extractClientIp(req),
    });

    res.status(200).json({
      message: 'Profissional desativado via Soft Delete. Acesso revogado imediatamente.',
      profissional: result.rows[0],
    });
  } catch (err) {
    console.error('Erro ao desativar profissional:', err);
    res.status(500).json({ error: 'ERRO_INTERNO' });
  }
});
