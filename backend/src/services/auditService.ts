import { Request } from 'express';
import { pool } from '../config/database';
import { AcaoAuditoria } from '../types/auth';

interface AuditEntry {
  profissionalId: string;
  acao: AcaoAuditoria;
  tabela: string;
  registroId: string;
  ip: string;
}

/**
 * Extrai e normaliza o IP do cliente para o tipo INET do PostgreSQL.
 */
export function extractClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.ip || req.socket.remoteAddress || '127.0.0.1';

  // Converte IPv4-mapped IPv6 (ex: ::ffff:127.0.0.1) em IPv4 limpo
  if (raw.startsWith('::ffff:')) {
    return raw.slice(7);
  }
  return raw || '127.0.0.1';
}

/**
 * Grava um evento imutável (append-only) na tabela logs_auditoria.
 * Nunca faz UPDATE ou DELETE (bloqueados também via trigger no PostgreSQL).
 */
export async function registrarAuditoria(entry: AuditEntry): Promise<void> {
  await pool.query(
    `INSERT INTO logs_auditoria (profissional_id, acao, tabela, registro_id, ip)
     VALUES ($1, $2::acao_auditoria, $3, $4, $5::inet)`,
    [
      entry.profissionalId,
      entry.acao,
      entry.tabela,
      entry.registroId,
      entry.ip,
    ]
  );
}
