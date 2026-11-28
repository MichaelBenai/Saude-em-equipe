import { createApp } from './app';
import { env } from './config/env';

const app = createApp();
const HOST = env.API_HOST || '0.0.0.0';

app.listen(env.port, HOST, () => {
  console.log(
    `🚀 API Saúde em Equipe rodando em http://${HOST}:${env.port} (NODE_ENV=${env.NODE_ENV}, DB_SSL=${env.useDbSsl}, JWT=${env.JWT_EXPIRES_IN})`
  );
});
