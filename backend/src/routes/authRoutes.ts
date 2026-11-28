import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { pool } from '../config/database';
import { env } from '../config/env';
import { authenticate } from '../middlewares/authMiddleware';
import { extractClientIp, registrarAuditoria } from '../services/auditService';
import { CargoProfissional, JwtPayloadData } from '../types/auth';

export const authRoutes = Router();

// Proteção contra força bruta no login (em produção ajustar para max: 5)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'MUITAS_TENTATIVAS',
    message: 'Muitas tentativas de login. Aguarde alguns minutos e tente novamente.',
  },
});

const loginSchema = z
  .object({
    cpf_ou_matricula: z.string().trim().min(3).max(30),
    senha: z.string().min(6).max(128),
  })
  .strict();

const aceitarTermoSchema = z
  .object({
    aceito: z.literal(true, {
      errorMap: () => ({
        message: 'É obrigatório confirmar aceito = true para o Termo de Confidencialidade.',
      }),
    }),
  })
  .strict();

/**
 * POST /api/auth/login
 * Login fechado (não existe rota pública de cadastro).
 * Credenciais trafegam somente no corpo JSON, nunca na URL.
 */
authRoutes.post('/login', loginLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'DADOS_INVALIDOS',
      message: 'Informe cpf_ou_matricula e senha válidos.',
    });
    return;
  }

  const { cpf_ou_matricula, senha } = parsed.data;

  try {
    const result = await pool.query<{
      id: string;
      unidade_id: string;
      equipe_id: string | null;
      nome: string;
      cpf_ou_matricula: string;
      senha_hash: string;
      cargo: CargoProfissional;
      ativo: boolean;
      aceitou_termo_em: string | null;
    }>(
      `SELECT id, unidade_id, equipe_id, nome, cpf_ou_matricula, senha_hash, cargo, ativo, aceitou_termo_em
         FROM profissionais
        WHERE cpf_ou_matricula = $1`,
      [cpf_ou_matricula]
    );

    const prof = result.rows[0];

    // Resposta genérica para não revelar se o usuário existe ou está inativo
    if (!prof || !prof.ativo) {
      res.status(401).json({
        error: 'CREDENCIAIS_INVALIDAS',
        message: 'Credenciais inválidas ou acesso inativo.',
      });
      return;
    }

    const senhaValida = await bcrypt.compare(senha, prof.senha_hash);
    if (!senhaValida) {
      res.status(401).json({
        error: 'CREDENCIAIS_INVALIDAS',
        message: 'Credenciais inválidas ou acesso inativo.',
      });
      return;
    }

    const payload: JwtPayloadData = {
      sub: prof.id,
      unidadeId: prof.unidade_id,
      equipeId: prof.equipe_id,
      cargo: prof.cargo,
    };

    const signOptions: SignOptions = {
      expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    };

    const token = jwt.sign(payload, env.JWT_SECRET, signOptions);

    await registrarAuditoria({
      profissionalId: prof.id,
      acao: 'LOGIN',
      tabela: 'profissionais',
      registroId: prof.id,
      ip: extractClientIp(req),
    });

    res.status(200).json({
      token,
      expira_em: env.JWT_EXPIRES_IN,
      precisa_aceitar_termo: prof.aceitou_termo_em === null,
      profissional: {
        id: prof.id,
        nome: prof.nome,
        cargo: prof.cargo,
        unidade_id: prof.unidade_id,
        equipe_id: prof.equipe_id,
        aceitou_termo_em: prof.aceitou_termo_em,
      },
    });
  } catch (err) {
    console.error('Erro no login:', err);
    res.status(500).json({ error: 'ERRO_INTERNO' });
  }
});

/**
 * POST /api/auth/aceitar-termo
 * Libera o primeiro acesso registrando a data/hora UTC do aceite do Termo de Confidencialidade.
 */
authRoutes.post('/aceitar-termo', authenticate, async (req, res) => {
  const parsed = aceitarTermoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'TERMO_INVALIDO',
      details: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const userId = req.user!.id;

    const result = await pool.query<{ aceitou_termo_em: string }>(
      `UPDATE profissionais
          SET aceitou_termo_em = COALESCE(aceitou_termo_em, NOW())
        WHERE id = $1 AND ativo = TRUE
        RETURNING aceitou_termo_em`,
      [userId]
    );

    await registrarAuditoria({
      profissionalId: userId,
      acao: 'ACEITE_TERMO',
      tabela: 'profissionais',
      registroId: userId,
      ip: extractClientIp(req),
    });

    res.status(200).json({
      message: 'Termo de Confidencialidade aceito com sucesso.',
      aceitou_termo_em: result.rows[0]?.aceitou_termo_em,
    });
  } catch (err) {
    console.error('Erro ao aceitar termo:', err);
    res.status(500).json({ error: 'ERRO_INTERNO' });
  }
});

/**
 * GET /api/auth/me
 * Retorna o perfil autenticado (nunca expõe senha_hash).
 */
authRoutes.get('/me', authenticate, (req, res) => {
  const user = req.user!;
  res.status(200).json({
    id: user.id,
    nome: user.nome,
    cpf_ou_matricula: user.cpfOuMatricula,
    cargo: user.cargo,
    unidade_id: user.unidadeId,
    equipe_id: user.equipeId,
    precisa_aceitar_termo: user.aceitouTermoEm === null,
    aceitou_termo_em: user.aceitouTermoEm,
  });
});

/**
 * POST /api/auth/logout
 * Registra o encerramento da sessão em logs_auditoria (o cliente descarta o JWT).
 */
authRoutes.post('/logout', authenticate, async (req, res) => {
  try {
    await registrarAuditoria({
      profissionalId: req.user!.id,
      acao: 'LOGOUT',
      tabela: 'profissionais',
      registroId: req.user!.id,
      ip: extractClientIp(req),
    });

    res.status(200).json({ message: 'Logout registrado com sucesso.' });
  } catch (err) {
    console.error('Erro no logout:', err);
    res.status(500).json({ error: 'ERRO_INTERNO' });
  }
});
