import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

app.listen(env.API_PORT, '127.0.0.1', () => {
  console.log(
    `🚀 API Saúde em Equipe rodando em http://127.0.0.1:${env.API_PORT} (JWT expira em ${env.JWT_EXPIRES_IN})`
  );
});
