import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database';
import { env } from '../config/env';
import { CargoProfissional, JwtPayloadData } from '../types/auth';

/**
 * 1. Valida o JWT (expiração curta de 30m) e consulta o banco em tempo real
 *    para garantir que o profissional continua ativo (ativo = true).
 *    Risco evitado: profissional desligado (Soft Delete) continuar acessando
 *    enquanto o token antigo ainda não expirou.
 */
export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'NAO_AUTENTICADO',
      message: 'Token de autenticação ausente ou inválido.',
    });
    return;
  }

  const token = authHeader.slice(7).trim();

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayloadData;

    const result = await pool.query<{
      id: string;
      unidade_id: string;
      equipe_id: string | null;
      nome: string;
      cpf_ou_matricula: string;
      cargo: CargoProfissional;
      ativo: boolean;
      aceitou_termo_em: string | null;
    }>(
      `SELECT id, unidade_id, equipe_id, nome, cpf_ou_matricula, cargo, ativo, aceitou_termo_em
         FROM profissionais
        WHERE id = $1`,
      [decoded.sub]
    );

    const prof = result.rows[0];

    if (!prof || !prof.ativo) {
      res.status(401).json({
        error: 'ACESSO_REVOGADO',
        message: 'Profissional inativo ou não encontrado. Acesso bloqueado.',
      });
      return;
    }

    req.user = {
      id: prof.id,
      unidadeId: prof.unidade_id,
      equipeId: prof.equipe_id,
      nome: prof.nome,
      cpfOuMatricula: prof.cpf_ou_matricula,
      cargo: prof.cargo,
      ativo: prof.ativo,
      aceitouTermoEm: prof.aceitou_termo_em,
    };

    next();
  } catch {
    res.status(401).json({
      error: 'TOKEN_INVALIDO_OU_EXPIRADO',
      message: 'Sessão expirada ou token inválido. Faça login novamente.',
    });
  }
}

/**
 * 2. Trava de Primeiro Acesso (LGPD):
 *    Bloqueia todas as rotas operacionais até que aceitou_termo_em seja preenchido.
 */
export function requireTermAccepted(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: 'NAO_AUTENTICADO' });
    return;
  }

  if (!req.user.aceitouTermoEm) {
    res.status(403).json({
      error: 'TERMO_NAO_ACEITO',
      message:
        'Primeiro acesso bloqueado: é obrigatório aceitar o Termo de Confidencialidade antes de usar o sistema.',
    });
    return;
  }

  next();
}

/**
 * 3. RBAC Fechado: valida se o cargo do profissional tem permissão para a rota.
 */
export function requireRoles(...allowedRoles: CargoProfissional[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'NAO_AUTENTICADO' });
      return;
    }

    if (!allowedRoles.includes(req.user.cargo)) {
      res.status(403).json({
        error: 'PERMISSAO_NEGADA',
        message: `O cargo '${req.user.cargo}' não possui permissão para esta operação.`,
      });
      return;
    }

    next();
  };
}

/**
 * 4. Isolamento por Equipe: exige que o usuário operacional esteja vinculado a uma equipe_id.
 */
export function requireTeamScope(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.user?.equipeId) {
    res.status(403).json({
      error: 'EQUIPE_NAO_VINCULADA',
      message:
        'Esta rota exige vínculo com uma equipe específica para garantir o isolamento dos dados.',
    });
    return;
  }

  next();
}
