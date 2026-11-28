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

export const demandasRoutes = Router();

demandasRoutes.use(
  authenticate,
  requireTermAccepted,
  requireRoles('Medico', 'Enfermeiro', 'Tecnico', 'ACS'),
  requireTeamScope
);

const CATEGORIAS = [
  'Puerperio',
  'Pre_Natal',
  'Acamado',
  'Curativo',
  'Busca_Ativa',
  'Vacinacao',
  'Hipertensao_Diabetes',
  'Idoso',
  'Visita_Domiciliar',
] as const;

const PRIORIDADES = ['Urgente', 'Atencao', 'Programado', 'Rotina'] as const;
const STATUS_LIST = ['Recebida', 'Em_Andamento', 'Resolvida', 'Cancelada'] as const;

const filtroQuerySchema = z.object({
  status: z.enum(STATUS_LIST).optional(),
  categoria: z.enum(CATEGORIAS).optional(),
  prioridade: z.enum(PRIORIDADES).optional(),
});

const criarDemandaSchema = z
  .object({
    paciente_id: z.string().uuid(),
    responsavel_id: z.string().uuid().nullable().optional(),
    categoria: z.enum(CATEGORIAS),
    prioridade: z.enum(PRIORIDADES).default('Rotina'),
    data_prevista: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato YYYY-MM-DD')
      .nullable()
      .optional(),
    obs_operacional: z
      .string()
      .trim()
      .max(200, 'obs_operacional não pode ultrapassar 200 caracteres (apenas logística).')
      .nullable()
      .optional(),
  })
  .strict();

const atualizarStatusSchema = z
  .object({
    status: z.enum(STATUS_LIST),
    obs_operacional: z
      .string()
      .trim()
      .max(200, 'obs_operacional não pode ultrapassar 200 caracteres (apenas logística).')
      .nullable()
      .optional(),
    responsavel_id: z.string().uuid().nullable().optional(),
    prioridade: z.enum(PRIORIDADES).optional(),
  })
  .strict();

/**
 * GET /api/demandas
 * Lista demandas isoladas à equipe do profissional com filtros seguros (status, categoria, prioridade).
 */
demandasRoutes.get('/', async (req, res) => {
  const parsedQuery = filtroQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    res.status(400).json({
      error: 'FILTRO_INVALIDO',
      details: parsedQuery.error.flatten().fieldErrors,
    });
    return;
  }

  const user = req.user!;
  const { status, categoria, prioridade } = parsedQuery.data;

  const conditions: string[] = ['d.unidade_id = $1', 'd.equipe_id = $2'];
  const params: unknown[] = [user.unidadeId, user.equipeId];

  if (status) {
    params.push(status);
    conditions.push(`d.status = $${params.length}::status_demanda`);
  }
  if (categoria) {
    params.push(categoria);
    conditions.push(`d.categoria = $${params.length}::categoria_demanda`);
  }
  if (prioridade) {
    params.push(prioridade);
    conditions.push(`d.prioridade = $${params.length}::prioridade_demanda`);
  }

  try {
    const result = await pool.query(
      `SELECT d.id, d.paciente_id, p.nome AS paciente_nome, p.microarea,
              d.unidade_id, d.equipe_id, d.criado_por_id, d.responsavel_id,
              d.categoria, d.prioridade, d.status, d.data_prevista,
              d.obs_operacional, d.concluida_em, d.criado_em, d.atualizado_em
         FROM demandas d
         JOIN pacientes p ON p.id = d.paciente_id
        WHERE ${conditions.join(' AND ')}
        ORDER BY d.criado_em DESC`,
      params
    );

    res.status(200).json({
      total: result.rowCount,
      demandas: result.rows,
    });
  } catch (err) {
    console.error('Erro ao listar demandas:', err);
    res.status(500).json({ error: 'ERRO_INTERNO' });
  }
});

/**
 * POST /api/demandas
 * RBAC: Médico e Enfermeiro criam demandas, definem prioridade e atribuem responsáveis na própria equipe.
 */
demandasRoutes.post(
  '/',
  requireRoles('Medico', 'Enfermeiro'),
  async (req, res) => {
    const parsed = criarDemandaSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'DADOS_INVALIDOS',
        details: parsed.error.flatten(),
      });
      return;
    }

    const user = req.user!;
    const data = parsed.data;

    try {
      // Verifica se o paciente pertence à mesma equipe/unidade antes de inserir
      const pacienteCheck = await pool.query(
        `SELECT id FROM pacientes WHERE id = $1 AND unidade_id = $2 AND equipe_id = $3`,
        [data.paciente_id, user.unidadeId, user.equipeId]
      );

      if (pacienteCheck.rowCount === 0) {
        res.status(404).json({
          error: 'PACIENTE_NAO_ENCONTRADO',
          message: 'Paciente não pertence à sua equipe.',
        });
        return;
      }

      // Se informou responsável, garante que está ativo e na mesma equipe
      if (data.responsavel_id) {
        const respCheck = await pool.query(
          `SELECT id FROM profissionais WHERE id = $1 AND unidade_id = $2 AND equipe_id = $3 AND ativo = TRUE`,
          [data.responsavel_id, user.unidadeId, user.equipeId]
        );
        if (respCheck.rowCount === 0) {
          res.status(400).json({
            error: 'RESPONSAVEL_INVALIDO',
            message: 'Responsável informado não está ativo nesta equipe.',
          });
          return;
        }
      }

      const result = await pool.query(
        `INSERT INTO demandas (
           paciente_id, unidade_id, equipe_id, criado_por_id, responsavel_id,
           categoria, prioridade, status, data_prevista, obs_operacional
         )
         VALUES ($1, $2, $3, $4, $5, $6::categoria_demanda, $7::prioridade_demanda, 'Recebida', $8, $9)
         RETURNING id, paciente_id, unidade_id, equipe_id, criado_por_id, responsavel_id,
                   categoria, prioridade, status, data_prevista, obs_operacional, criado_em`,
        [
          data.paciente_id,
          user.unidadeId,
          user.equipeId,
          user.id,
          data.responsavel_id ?? null,
          data.categoria,
          data.prioridade,
          data.data_prevista ?? null,
          data.obs_operacional ?? null,
        ]
      );

      const criada = result.rows[0];

      await registrarAuditoria({
        profissionalId: user.id,
        acao: 'CRIACAO',
        tabela: 'demandas',
        registroId: criada.id,
        ip: extractClientIp(req),
      });

      res.status(201).json(criada);
    } catch (err) {
      console.error('Erro ao criar demanda:', err);
      res.status(500).json({ error: 'ERRO_INTERNO' });
    }
  }
);

/**
 * PATCH /api/demandas/:id/status
 * RBAC:
 * - Médico / Enfermeiro: podem alterar prioridade, responsável e concluir/cancelar demandas.
 * - Técnico / ACS: podem atualizar status operacional ('Em_Andamento') e obs_operacional (<= 200 chars).
 */
demandasRoutes.patch('/:id/status', async (req, res) => {
  const idCheck = z.string().uuid().safeParse(req.params.id);
  if (!idCheck.success) {
    res.status(400).json({ error: 'ID_INVALIDO' });
    return;
  }

  const parsed = atualizarStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'DADOS_INVALIDOS',
      details: parsed.error.flatten(),
    });
    return;
  }

  const user = req.user!;
  const data = parsed.data;
  const isClinicoResponsavel =
    user.cargo === 'Medico' || user.cargo === 'Enfermeiro';

  if (!isClinicoResponsavel) {
    if (
      data.status === 'Resolvida' ||
      data.status === 'Cancelada' ||
      data.prioridade !== undefined ||
      data.responsavel_id !== undefined
    ) {
      res.status(403).json({
        error: 'PERMISSAO_NEGADA',
        message:
          'Apenas Médico ou Enfermeiro podem concluir/cancelar demandas, alterar prioridade ou trocar responsável.',
      });
      return;
    }
  }

  try {
    const result = await pool.query(
      `UPDATE demandas
          SET status = $1::status_demanda,
              obs_operacional = COALESCE($2, obs_operacional),
              prioridade = COALESCE($3::prioridade_demanda, prioridade),
              responsavel_id = COALESCE($4, responsavel_id),
              concluida_em = CASE
                WHEN $1::status_demanda = 'Resolvida' THEN NOW()
                ELSE concluida_em
              END
        WHERE id = $5
          AND unidade_id = $6
          AND equipe_id = $7
        RETURNING id, paciente_id, categoria, prioridade, status, obs_operacional, responsavel_id, concluida_em, atualizado_em`,
      [
        data.status,
        data.obs_operacional ?? null,
        data.prioridade ?? null,
        data.responsavel_id ?? null,
        idCheck.data,
        user.unidadeId,
        user.equipeId,
      ]
    );

    if (result.rowCount === 0) {
      res.status(404).json({
        error: 'DEMANDA_NAO_ENCONTRADA',
        message: 'Demanda não encontrada na sua equipe.',
      });
      return;
    }

    await registrarAuditoria({
      profissionalId: user.id,
      acao: 'EDICAO',
      tabela: 'demandas',
      registroId: idCheck.data,
      ip: extractClientIp(req),
    });

    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao atualizar demanda:', err);
    res.status(500).json({ error: 'ERRO_INTERNO' });
  }
});
