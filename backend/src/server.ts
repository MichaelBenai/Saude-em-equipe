import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

app.listen(env.API_PORT, env.API_HOST, () => {
  console.log(
    `🚀 API Saúde em Equipe rodando em http://${env.API_HOST}:${env.API_PORT} (JWT expira em ${env.JWT_EXPIRES_IN})`
  );
});
