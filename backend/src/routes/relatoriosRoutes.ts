import { Router } from 'express';
import { pool } from '../config/database';
import {
  authenticate,
  requireRoles,
  requireTermAccepted,
} from '../middlewares/authMiddleware';

export const relatoriosRoutes = Router();

// Exclusivo Gestor: retorna APENAS números agregados e 100% anonimizados
relatoriosRoutes.use(authenticate, requireTermAccepted, requireRoles('Gestor'));

/**
 * GET /api/relatorios/resumo
 * Indicadores numéricos anonimizados da UBS (zero dados nominais de pacientes).
 */
relatoriosRoutes.get('/resumo', async (req, res) => {
  const unidadeId = req.user!.unidadeId;

  try {
    const [equipesRes, pacientesPorEquipeRes, demandasStatusRes, demandasCategoriaRes] =
      await Promise.all([
        pool.query(
          `SELECT COUNT(*)::int AS total_equipes_ativas
             FROM equipes
            WHERE unidade_id = $1 AND ativo = TRUE`,
          [unidadeId]
        ),
        pool.query(
          `SELECT e.nome AS equipe, COUNT(p.id)::int AS total_pacientes
             FROM equipes e
             LEFT JOIN pacientes p ON p.equipe_id = e.id
            WHERE e.unidade_id = $1
            GROUP BY e.id, e.nome
            ORDER BY e.nome ASC`,
          [unidadeId]
        ),
        pool.query(
          `SELECT status, COUNT(*)::int AS total
             FROM demandas
            WHERE unidade_id = $1
            GROUP BY status
            ORDER BY status ASC`,
          [unidadeId]
        ),
        pool.query(
          `SELECT categoria, COUNT(*)::int AS total
             FROM demandas
            WHERE unidade_id = $1
            GROUP BY categoria
            ORDER BY total DESC`,
          [unidadeId]
        ),
      ]);

    res.status(200).json({
      unidade_id: unidadeId,
      anonimizado: true,
      total_equipes_ativas: equipesRes.rows[0]?.total_equipes_ativas ?? 0,
      pacientes_por_equipe: pacientesPorEquipeRes.rows,
      demandas_por_status: demandasStatusRes.rows,
      demandas_por_categoria: demandasCategoriaRes.rows,
    });
  } catch (err) {
    console.error('Erro ao gerar relatório anonimizado:', err);
    res.status(500).json({ error: 'ERRO_INTERNO' });
  }
});
