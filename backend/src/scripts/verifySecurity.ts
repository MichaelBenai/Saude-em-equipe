import http from 'http';
import { createApp } from '../app';
import { pool } from '../config/database';

interface HttpResult {
  status: number;
  body: Record<string, unknown>;
}

async function request(
  baseUrl: string,
  method: string,
  path: string,
  token?: string,
  body?: unknown
): Promise<HttpResult> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, body: json };
}

function assert(condition: boolean, label: string, detail?: unknown): void {
  if (!condition) {
    console.error(`❌ FALHOU: ${label}`, detail ?? '');
    process.exitCode = 1;
    throw new Error(`Falha na asserção: ${label}`);
  }
  console.log(`✅ [OK] ${label}`);
}

async function main() {
  const app = createApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Falha ao obter porta de teste');
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    // Garante pré-condição do teste de trava de primeiro acesso (preservando estado original ao final)
    const tecPrev = await pool.query<{ aceitou_termo_em: string | null }>(
      `SELECT aceitou_termo_em FROM profissionais WHERE id = '33333333-3333-4333-8333-333333333304'`
    );
    const prevTermoEm = tecPrev.rows[0]?.aceitou_termo_em ?? null;
    await pool.query(
      `UPDATE profissionais SET aceitou_termo_em = NULL WHERE id = '33333333-3333-4333-8333-333333333304'`
    );

    // 1. Health check
    const health = await request(baseUrl, 'GET', '/api/health');
    assert(health.status === 200 && health.body.database === 'connected', 'GET /api/health conectado ao PostgreSQL');

    // 2. Login inválido bloqueado
    const badLogin = await request(baseUrl, 'POST', '/api/auth/login', undefined, {
      cpf_ou_matricula: 'MAT-ENF-003',
      senha: 'SenhaErrada123',
    });
    assert(badLogin.status === 401, 'Login com senha incorreta retorna 401');

    // 3. Login válido (Enfermeiro ESF 01)
    const enfLogin = await request(baseUrl, 'POST', '/api/auth/login', undefined, {
      cpf_ou_matricula: 'MAT-ENF-003',
      senha: 'Piloto@2026',
    });
    assert(
      enfLogin.status === 200 && typeof enfLogin.body.token === 'string' && enfLogin.body.precisa_aceitar_termo === false,
      'Login Enfermeiro (ESF 01) retorna JWT de 30m e termo já aceito'
    );
    const enfToken = enfLogin.body.token as string;

    // 4. Trava de Primeiro Acesso (Técnica Beatriz: aceitou_termo_em = NULL)
    const tecLogin = await request(baseUrl, 'POST', '/api/auth/login', undefined, {
      cpf_ou_matricula: 'MAT-TEC-004',
      senha: 'Piloto@2026',
    });
    assert(
      tecLogin.status === 200 && tecLogin.body.precisa_aceitar_termo === true,
      'Login Técnico sinaliza precisa_aceitar_termo = true'
    );
    const tecToken = tecLogin.body.token as string;

    const tecBlocked = await request(baseUrl, 'GET', '/api/demandas', tecToken);
    assert(
      tecBlocked.status === 403 && tecBlocked.body.error === 'TERMO_NAO_ACEITO',
      'Trava de primeiro acesso bloqueia /api/demandas antes do aceite do Termo (403)'
    );

    const aceitar = await request(baseUrl, 'POST', '/api/auth/aceitar-termo', tecToken, {
      aceito: true,
    });
    assert(aceitar.status === 200, 'POST /api/auth/aceitar-termo libera acesso');

    const tecAllowed = await request(baseUrl, 'GET', '/api/demandas', tecToken);
    assert(
      tecAllowed.status === 200 && tecAllowed.body.total === 2,
      'Após aceitar termo, Técnico acessa somente as 2 demandas da própria equipe (ESF 02)'
    );

    // 5. Isolamento por Equipe (Enfermeiro ESF 01 vê apenas 10 pacientes da ESF 01 e NÃO vê paciente da ESF 02)
    const enfPacientes = await request(baseUrl, 'GET', '/api/pacientes', enfToken);
    assert(
      enfPacientes.status === 200 && enfPacientes.body.total === 10,
      'Isolamento de equipe: Enfermeiro ESF 01 lista exatamente 10 pacientes da ESF 01'
    );

    const crossTeamPatient = await request(
      baseUrl,
      'GET',
      '/api/pacientes/44444444-4444-4444-8444-444444444411', // paciente da ESF 02
      enfToken
    );
    assert(
      crossTeamPatient.status === 404,
      'Isolamento de equipe: Enfermeiro ESF 01 recebe 404 ao tentar acessar paciente da ESF 02'
    );

    // 6. Rejeição de campo clínico (Princípio da Necessidade / Não é Prontuário)
    const clinicalFieldAttempt = await request(baseUrl, 'POST', '/api/pacientes', enfToken, {
      nome: 'Teste Clinico',
      data_nascimento: '1990-01-01',
      endereco: 'Rua Teste, 10',
      microarea: 'Microárea 01',
      diagnostico: 'Campo proibido',
    });
    assert(
      clinicalFieldAttempt.status === 400,
      'Validação LGPD rejeita campo clínico não permitido (diagnostico -> 400)'
    );

    // 7. RBAC: ACS não pode concluir demanda nem listar profissionais
    const acsLogin = await request(baseUrl, 'POST', '/api/auth/login', undefined, {
      cpf_ou_matricula: 'MAT-ACS-005',
      senha: 'Piloto@2026',
    });
    const acsToken = acsLogin.body.token as string;

    const acsTryResolve = await request(
      baseUrl,
      'PATCH',
      '/api/demandas/55555555-5555-4555-8555-555555555501/status',
      acsToken,
      { status: 'Resolvida' }
    );
    assert(
      acsTryResolve.status === 403,
      'RBAC bloqueia ACS tentando marcar demanda como Resolvida (403)'
    );

    const acsTryProf = await request(baseUrl, 'GET', '/api/profissionais', acsToken);
    assert(
      acsTryProf.status === 403,
      'RBAC bloqueia ACS tentando acessar gestão de profissionais (403)'
    );

    // 8. RBAC Gestor: bloqueado de ler fichas nominais, autorizado em profissionais e relatório anonimizado
    const gestorLogin = await request(baseUrl, 'POST', '/api/auth/login', undefined, {
      cpf_ou_matricula: 'MAT-GEST-001',
      senha: 'Piloto@2026',
    });
    const gestorToken = gestorLogin.body.token as string;

    const gestorPacientes = await request(baseUrl, 'GET', '/api/pacientes', gestorToken);
    assert(
      gestorPacientes.status === 403,
      'RBAC bloqueia Gestor de acessar fichas nominais de pacientes (403)'
    );

    const gestorRelatorio = await request(baseUrl, 'GET', '/api/relatorios/resumo', gestorToken);
    assert(
      gestorRelatorio.status === 200 && gestorRelatorio.body.anonimizado === true,
      'Gestor acessa GET /api/relatorios/resumo 100% anonimizado'
    );

    const gestorProf = await request(baseUrl, 'GET', '/api/profissionais', gestorToken);
    const profList = (gestorProf.body.profissionais as Array<Record<string, unknown>>) ?? [];
    assert(
      gestorProf.status === 200 &&
        profList.length === 5 &&
        profList.every((p) => p.senha_hash === undefined),
      'Gestor lista 5 profissionais sem jamais expor senha_hash'
    );

    // 9. Auditoria gravada automaticamente na tabela logs_auditoria
    const auditSummary = await pool.query<{ acao: string; total: number }>(
      `SELECT acao::text AS acao, COUNT(*)::int AS total
         FROM logs_auditoria
        GROUP BY acao
        ORDER BY acao ASC`
    );
    const acoes = auditSummary.rows.map((r) => r.acao);
    assert(
      acoes.includes('LOGIN') && acoes.includes('ACEITE_TERMO') && acoes.includes('LEITURA_PACIENTE'),
      'logs_auditoria registrou automaticamente LOGIN, ACEITE_TERMO e LEITURA_PACIENTE'
    );
    console.log('📊 Resumo logs_auditoria:', auditSummary.rows);

    // Restaura o estado anterior da MAT-TEC-004
    await pool.query(
      `UPDATE profissionais SET aceitou_termo_em = $1 WHERE id = '33333333-3333-4333-8333-333333333304'`,
      [prevTermoEm]
    );
    console.log('♻️  Estado anterior da MAT-TEC-004 restaurado.');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
