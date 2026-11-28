import fs from 'fs';
import path from 'path';
import { pool } from '../config/database';
import { env } from '../config/env';

function resolveDatabaseFile(relativePath: string): string {
  const candidates = [
    path.resolve(__dirname, '../../../database', relativePath),
    path.resolve(process.cwd(), '../database', relativePath),
    path.resolve(process.cwd(), 'database', relativePath),
  ];

  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      return filePath;
    }
  }

  throw new Error(
    `Arquivo SQL não encontrado (${relativePath}). Caminhos testados: ${candidates.join(', ')}`
  );
}

async function runSqlFile(label: string, relativePath: string): Promise<void> {
  const filePath = resolveDatabaseFile(relativePath);
  const sql = fs.readFileSync(filePath, 'utf8');
  console.log(`▶️  Executando ${label} (${relativePath})...`);
  await pool.query(sql);
  console.log(`✅ ${label} aplicado com sucesso.`);
}

async function main() {
  console.log(
    `🔧 Iniciando db:setup (NODE_ENV=${env.NODE_ENV}, DB_SSL=${env.useDbSsl})...`
  );

  try {
    await runSqlFile(
      'Migration inicial das 6 tabelas LGPD',
      'migrations/001_initial_schema.sql'
    );
    await runSqlFile(
      'Seed fictício do Piloto MVP',
      'seeds/001_pilot_seed.sql'
    );

    const summary = await pool.query<{ tabela: string; total: number }>(`
      SELECT 'unidades' AS tabela, COUNT(*)::int AS total FROM unidades
      UNION ALL SELECT 'equipes', COUNT(*)::int FROM equipes
      UNION ALL SELECT 'profissionais', COUNT(*)::int FROM profissionais
      UNION ALL SELECT 'pacientes', COUNT(*)::int FROM pacientes
      UNION ALL SELECT 'demandas', COUNT(*)::int FROM demandas
      UNION ALL SELECT 'logs_auditoria', COUNT(*)::int FROM logs_auditoria
    `);

    console.log('📊 Estado atual do banco:');
    for (const row of summary.rows) {
      console.log(`   - ${row.tabela}: ${row.total}`);
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('❌ Falha no db:setup:', err instanceof Error ? err.message : err);
  process.exit(1);
});
