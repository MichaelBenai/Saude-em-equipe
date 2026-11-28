import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { checkDatabaseHealth } from './config/database';
import { env } from './config/env';
import { authRoutes } from './routes/authRoutes';
import { pacientesRoutes } from './routes/pacientesRoutes';
import { demandasRoutes } from './routes/demandasRoutes';
import { profissionaisRoutes } from './routes/profissionaisRoutes';
import { relatoriosRoutes } from './routes/relatoriosRoutes';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: false,
    })
  );
  app.use(express.json({ limit: '100kb' }));

  // Rota pública apenas para monitoramento de disponibilidade (sem dados pessoais)
  app.get('/api/health', async (_req, res) => {
    try {
      const dbOk = await checkDatabaseHealth();
      res.status(200).json({ status: 'ok', database: dbOk ? 'connected' : 'error' });
    } catch {
      res.status(503).json({ status: 'degraded', database: 'disconnected' });
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/pacientes', pacientesRoutes);
  app.use('/api/demandas', demandasRoutes);
  app.use('/api/profissionais', profissionaisRoutes);
  app.use('/api/relatorios', relatoriosRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: 'ROTA_NAO_ENCONTRADA' });
  });

  // Handler global de erro: nunca expõe stack trace ou detalhes internos de SQL ao cliente
  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error('Erro não tratado na API:', err.message);
      res.status(500).json({
        error: 'ERRO_INTERNO',
        message: 'Ocorreu um erro interno ao processar a solicitação.',
      });
    }
  );

  return app;
}
