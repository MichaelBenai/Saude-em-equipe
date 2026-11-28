import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../config/database';
import {
  authenticate,
  requireRoles,
  requireTeamScope,
  requireTermAccepted,
} from '../middlewares/authMiddleware';
import { extractClientIp, registrarAuditoria } from '../services/auditService';

export const pacientesRoutes = Router();

// Todas as rotas de pacientes exigem sessão ativa, termo aceito, cargo operacional e equipe vinculada.
// Gestor NÃO acessa fichas nominais de pacientes (apenas relatórios anonimizados).
pacientesRoutes.use(
  authenticate,
  requireTermAccepted,
  requireRoles('Medico', 'Enfermeiro', 'Tecnico', 'ACS'),
  requireTeamScope
);

const uuidSchema = z.string().uuid();

// Schema estrito (rejeita qualquer campo extra/clínico como diagnostico, cid, evolucao)
const criarPacienteSchema = z
  .object({
    nome: z.string().trim().min(3).max(150),
    data_nascimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato YYYY-MM-DD'),
    cns: z
      .string()
      .regex(/^[0-9]{15}$/, 'CNS deve conter exatamente 15 dígitos numéricos')
      .nullable()
      .optional(),
    endereco: z.string().trim().min(5).max(255),
    telefone: z.string().trim().max(20).nullable().optional(),
    microarea: z.string().trim().min(2).max(40),
  })
  .strict();

/**
 * GET /api/pacientes
 * Lista apenas os pacientes da MESMA unidade e MESMA equipe do profissional autenticado.
 */
pacientesRoutes.get('/', async (req, res) => {
  const user = req.user!;

  try {
    const result = await pool.query(
      `SELECT id, unidade_id, equipe_id, nome, data_nascimento, cns, endereco, telefone, microarea, criado_em
         FROM pacientes
        WHERE unidade_id = $1
          AND equipe_id = $2
        ORDER BY nome ASC`,
      [user.unidadeId, user.equipeId]
    );

    await registrarAuditoria({
      profissionalId: user.id,
      acao: 'LEITURA_PACIENTE',
      tabela: 'pacientes',
      registroId: `lista_equipe:${user.equipeId}`,
      ip: extractClientIp(req),
    });

    res.status(200).json({
      total: result.rowCount,
      pacientes: result.rows,
    });
  } catch (err) {
    console.error('Erro ao listar pacientes:', err);
    res.status(500).json({ error: 'ERRO_INTERNO' });
  }
});

/**
 * GET /api/pacientes/:id
 * Busca um paciente específico validando isolamento de equipe e gravando auditoria individual.
 */
pacientesRoutes.get('/:id', async (req, res) => {
  const parsedId = uuidSchema.safeParse(req.params.id);
  if (!parsedId.success) {
    res.status(400).json({ error: 'ID_INVALIDO' });
    return;
  }

  const user = req.user!;

  try {
    const result = await pool.query(
      `SELECT id, unidade_id, equipe_id, nome, data_nascimento, cns, endereco, telefone, microarea, criado_em
         FROM pacientes
        WHERE id = $1
          AND unidade_id = $2
          AND equipe_id = $3`,
      [parsedId.data, user.unidadeId, user.equipeId]
    );

    const paciente = result.rows[0];
    if (!paciente) {
      res.status(404).json({
        error: 'PACIENTE_NAO_ENCONTRADO',
        message: 'Paciente não encontrado na sua equipe.',
      });
      return;
    }

    await registrarAuditoria({
      profissionalId: user.id,
      acao: 'LEITURA_PACIENTE',
      tabela: 'pacientes',
      registroId: paciente.id,
      ip: extractClientIp(req),
    });

    res.status(200).json(paciente);
  } catch (err) {
    console.error('Erro ao buscar paciente:', err);
    res.status(500).json({ error: 'ERRO_INTERNO' });
  }
});

/**
 * POST /api/pacientes
 * Cadastro rápido apenas com identificação e endereço (sem dados clínicos).
 * unidade_id e equipe_id vêm exclusivamente da sessão autenticada.
 */
pacientesRoutes.post('/', async (req, res) => {
  const parsed = criarPacienteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'DADOS_INVALIDOS',
      message: 'Apenas dados de identificação e endereço são permitidos (sem campos clínicos).',
      details: parsed.error.flatten(),
    });
    return;
  }

  const user = req.user!;
  const data = parsed.data;

  try {
    const result = await pool.query(
      `INSERT INTO pacientes (unidade_id, equipe_id, nome, data_nascimento, cns, endereco, telefone, microarea)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, unidade_id, equipe_id, nome, data_nascimento, cns, endereco, telefone, microarea, criado_em`,
      [
        user.unidadeId,
        user.equipeId,
        data.nome,
        data.data_nascimento,
        data.cns ?? null,
        data.endereco,
        data.telefone ?? null,
        data.microarea,
      ]
    );

    const novoPaciente = result.rows[0];

    await registrarAuditoria({
      profissionalId: user.id,
      acao: 'CRIACAO',
      tabela: 'pacientes',
      registroId: novoPaciente.id,
      ip: extractClientIp(req),
    });

    res.status(201).json(novoPaciente);
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr.code === '23505') {
      res.status(409).json({
        error: 'CNS_DUPLICADO',
        message: 'Já existe um paciente cadastrado com este CNS nesta UBS.',
      });
      return;
    }
    console.error('Erro ao cadastrar paciente:', err);
    res.status(500).json({ error: 'ERRO_INTERNO' });
  }
});
