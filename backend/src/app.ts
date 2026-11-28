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

  const allowedOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim());
  const localExpoOriginPattern =
    /^(https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?|exp:\/\/.+)$/;

  app.disable('x-powered-by');
  // Necessário atrás do proxy HTTPS do Railway para IP real em logs_auditoria e rate-limit
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        // Apps nativos (Expo Go Android/iOS) não enviam header Origin
        if (!origin) {
          callback(null, true);
          return;
        }
        if (
          allowedOrigins.includes('*') ||
          allowedOrigins.includes(origin) ||
          localExpoOriginPattern.test(origin)
        ) {
          callback(null, true);
          return;
        }
        callback(new Error('Origem não autorizada pelo CORS'));
      },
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
